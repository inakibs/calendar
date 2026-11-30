/* ============ Persistencia ============ */
/* La base guarda una fila por cosa. Aquí se compara el estado con lo último guardado y solo se envían las diferencias. */
let DB=null,saveTimer=null,flushing=null,memBackup=null,retries=0;
let REV=0,SYNCED=null,PROFILE={},TEMPLATES=[];
let loadState='loading',loadError='',blocked=null; /* blocked: {type:'conflict'|'error'|'expired',msg} */
let unsure=[]; /* estados enviados cuya respuesta no llegó: pueden estar guardados o no */
const emptyState=()=>({years:{},periods:[],permits:[],calendars:{},catalog:[],log:[],meta:{}});
const clone=o=>JSON.parse(JSON.stringify(o));
const stable=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((o,k2)=>(o[k2]=x[k2],o),{}):x);
function diffState(a,b){
  const ch={};
  ['years','calendars'].forEach(k=>{
    const up={},del=Object.keys(a[k]).filter(y=>!(y in b[k]));
    Object.keys(b[k]).forEach(y=>{if(!(y in a[k])||stable(a[k][y])!==stable(b[k][y]))up[y]=b[k][y]});
    if(Object.keys(up).length||del.length)ch[k]={upsert:up,delete:del};
  });
  ['periods','permits'].forEach(k=>{
    const old=new Map(a[k].map(x=>[x.id,stable(x)])),ids=new Set(b[k].map(x=>x.id));
    const up=b[k].filter(x=>old.get(x.id)!==stable(x)),del=a[k].filter(x=>!ids.has(x.id)).map(x=>x.id);
    if(up.length||del.length)ch[k]={upsert:up,delete:del};
  });
  if(stable(a.catalog)!==stable(b.catalog))ch.catalog=b.catalog;
  const seen=new Set(a.log.map(stable)),nuevos=b.log.filter(l=>!seen.has(stable(l)));
  if(nuevos.length)ch.log=nuevos;
  if(stable(a.meta)!==stable(b.meta))ch.meta=b.meta;
  return ch;
}
const hasPending=()=>loadState==='ok'&&!!SYNCED&&(unsure.length>0||Object.keys(diffState(SYNCED,clone(S))).length>0);
/* Compara datos tal y como los devuelve la base: vacío, nulo, falso y ausente equivalen; '5' y 5 también. */
const plano=v=>Array.isArray(v)?v.map(plano):v&&typeof v==='object'?Object.keys(v).reduce((o,k)=>{const x=v[k];if(x!==undefined&&x!==null&&x!==''&&x!==false)o[k]=plano(x);return o},{}):typeof v==='string'&&/^-?\d+(\.\d+)?$/.test(v)?Number(v):v;
function sameData(a,b){
  const porId=l=>[...l].sort((x,y)=>String(x.id).localeCompare(String(y.id))),eq=(x,y)=>stable(plano(x))===stable(plano(y));
  return['years','calendars','catalog','meta'].every(k=>eq(a[k],b[k]))&&['periods','permits'].every(k=>eq(porId(a[k]),porId(b[k])))&&(!a.log[0]||b.log.some(l=>eq(a.log[0],l)));
}
const withTimeout=(p,ms)=>{let t;return Promise.race([p,new Promise((_,rej)=>t=setTimeout(()=>{const e=new Error('Tiempo de espera agotado');e.offline=true;rej(e)},ms))]).finally(()=>clearTimeout(t))};
function setSave(msg,bad){$$('[data-save]').forEach(el=>{el.textContent=msg;el.classList.toggle('bad',!!bad)})}
function banner(html){const el=$('#banner');if(!el)return;el.innerHTML=html||'';el.hidden=!html}
function block(type,msg){
  blocked={type,msg:msg||''};clearTimeout(saveTimer);saveTimer=null;setSave('Sin guardar',true);
  const t=type==='conflict'?'Hay una versión más reciente de tus datos, quizá guardada desde otro dispositivo. Recarga para continuar: el último cambio de aquí no se ha guardado.'
    :type==='expired'?'La sesión ha caducado. Recarga e inicia sesión de nuevo.'
    :'No se ha podido guardar ('+esc(msg)+'). Recarga para volver a la última versión guardada.';
  banner(`<span>${t}</span><button type="button" class="btnp sm" data-act="reload">Recargar</button>`);
}
function unblock(){blocked=null;banner('');setSave('Guardado')}
async function initDB(){try{return window.claude&&claude.use?await claude.use('db'):null}catch(e){return null}}
async function loadAll(){
  if(!DB)throw new Error('No hay conexión con la base de datos');
  const r=await withTimeout(DB.load(),20000);
  S={...emptyState(),...r.state};REV=r.revision;SYNCED=clone(S);unsure=[];PROFILE=r.profile||{};TEMPLATES=r.templates||[];
}
function save(){
  if(loadState!=='ok'||!DB||blocked)return;
  setSave('Guardando…');clearTimeout(saveTimer);saveTimer=setTimeout(flush,400);
}
/* Envía los cambios pendientes. Devuelve true si todo queda guardado. */
async function flush(){
  clearTimeout(saveTimer);saveTimer=null;
  while(flushing)await flushing;
  flushing=doFlush().finally(()=>{flushing=null});
  return flushing;
}
/* Tras un envío sin respuesta: mira qué tiene la base. Falso si lo que hay no es nuestro. */
async function reconcile(){
  const r=await withTimeout(DB.load(),20000);
  if(r.revision===REV)return true; /* no llegó nada */
  const server={...emptyState(),...r.state},hit=[...unsure].reverse().find(x=>sameData(x,server));
  if(!hit)return false;
  REV=r.revision;SYNCED=hit;return true;
}
async function doFlush(){
  if(blocked||!DB||loadState!=='ok')return false;
  for(let intento=0;;intento++){
    let enviado=null;
    try{
      if(unsure.length){setSave('Guardando…');if(!await reconcile()){block('conflict');return false}}
      const snap=clone(S),ch=diffState(SYNCED,snap);
      if(Object.keys(ch).length){setSave('Guardando…');enviado=snap;REV=await withTimeout(DB.save(REV,ch),20000);SYNCED=snap}
      unsure=[];
      if(retries){retries=0;banner('')}
      setSave('Guardado');return true;
    }catch(e){
      if(e.conflict&&unsure.length&&intento<2)continue; /* el envío anterior llegó mientras reintentábamos */
      if(e.conflict)block('conflict');
      else if(e.expired)block('expired');
      else if(e.offline){
        if(enviado&&(!unsure.length||stable(unsure[unsure.length-1])!==stable(enviado)))unsure=[...unsure,enviado].slice(-20);
        const wait=Math.min(30000,2000*2**retries++);clearTimeout(saveTimer);saveTimer=setTimeout(flush,wait);
        setSave('Sin conexión',true);banner('<span>Sin conexión: tus cambios están pendientes y se guardarán al recuperarla. No cierres la pestaña.</span><button type="button" class="btnp sm" data-act="save-now">Reintentar</button>');
      }else block('error',e.message||String(e));
      return false;
    }
  }
}
async function autoBackup(){
  memBackup={t:new Date().toISOString(),json:JSON.stringify(S)};
  if(!DB)return false;
  try{await withTimeout(DB.backup(memBackup),20000);return true}catch(e){return false}
}
/* Sustituye todos los datos (restaurar o recuperar una copia). Antes guarda otra copia. Devuelve null solo si queda guardado. */
async function replaceState(next,a,d){
  if(!await flush())return'Hay cambios sin guardar. Espera a que se guarden y vuelve a intentarlo.';
  if(!await autoBackup())return'No se ha podido guardar la copia previa, así que no se ha cambiado nada.';
  const prev=S;S=next;bump();logAct(a,d);
  if(await flush())return null;
  if(!blocked)return'Sin conexión: la copia se ve en pantalla, pero está pendiente de guardar. No cierres la pestaña.';
  const{type,msg}=blocked;S=prev;bump();
  if(type==='error'){unblock();return'La base de datos ha rechazado la copia ('+msg+'). No se ha cambiado nada.'}
  return type==='conflict'?'No se ha restaurado: hay una versión más reciente de tus datos. Recarga y vuelve a intentarlo.':'No se ha restaurado: la sesión ha caducado. Recarga e inicia sesión de nuevo.';
}
function logAct(a,d){S.log.unshift({t:new Date().toISOString(),a,d});if(S.log.length>400)S.log.length=400}
function mutate(a,d,keys,fn){fn();bump();logAct(a,d);save();render()}
function toast(msg){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,3200)}
let leaving=false;
addEventListener('beforeunload',e=>{if(!leaving&&hasPending()){e.preventDefault();e.returnValue=''}});
addEventListener('online',()=>{if(hasPending())flush()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&saveTimer)flush()});

/* ============ UI estado ============ */
const ui={view:'dashboard',year:null,viewTable:false,
  cal:{mode:'year',month:0,sel:[],anchor:null,range:false},
  vac:{filter:'all',editing:null,draft:null,delId:null,show:'year'},
  per:{tab:'registros',editing:null,draft:null,cat:null,catDraft:null,delId:null},
  opt:{sel:[],anchor:null,perDay:0,budget:'',minWk:1,max825:'',fixed:[],fixS:'',fixE:'',plan:null,planKey:'',obj:1,minRest:3,maxDays:7,maxHours:'',from:'',to:'',futureOnly:true,diverse:true,top:12,permitId:null,maxK:5,res:null},
  cfg:{tab:'jornada',hDraft:null,holEdit:null,exEdit:null,date:'',confirmCopy:false},
  hist:{tests:null,confirm:null,msg:''}};
function pickYear(){
  let y=null;try{y=+sessionStorage.getItem('vac.year')}catch(e){}
  const ys=Object.keys(S.years).map(Number);
  if(ys.includes(y))return y;
  const cy=+todayIso().slice(0,4);return ys.includes(cy)?cy:(ys.length?Math.max(...ys):cy);
}
function setYear(y){ui.year=y;try{sessionStorage.setItem('vac.year',String(y))}catch(e){}}
const yearBar=()=>{
  const ys=Object.keys(S.years).map(Number).sort(),cy=+todayIso().slice(0,4),past=ys.filter(y=>y<cy),act=ys.filter(y=>y>=cy);
  const chip=(y,l)=>`<button type="button" data-act="year" data-y="${y}" aria-pressed="${y===ui.year}">${y}${l?`<small>${l}</small>`:''}</button>`;
  const sel=past.length?`<label class="yp${ui.year<cy?' on':''}"><span class="sr">Años pasados</span><select data-f="yearsel" aria-label="Años pasados"><option value="">Años pasados…</option>${past.slice().reverse().map(y=>`<option value="${y}" ${y===ui.year?'selected':''}>${y}</option>`).join('')}</select></label>`:'';
  return `<div class="years" role="group" aria-label="Ejercicio">${sel}${act.map(y=>chip(y,y===cy?'actual':'')).join('')}</div>`;
};
const head=(t,sub,extra='')=>`<header class="top"><div><div class="eyebrow">${esc(sub||'')}</div><h1>${esc(t)}</h1></div><div class="actions">${yearBar()}${extra}</div></header>`;
const TDESK='https://www.timedesk.es/employee';
const STATUS={plan:'Planificado',req:'Solicitado',appr:'Aprobado',done:'Disfrutado',cancel:'Cancelado'};
function statusOf(p){
  const t=todayIso();
  if(p.status==='cancel')return['cancel','Cancelado'];
  if(p.confirmed&&p.e&&p.e<t)return['done','Disfrutado'];
  if(p.confirmed&&p.s&&p.s<=t)return['cur','En curso · parcial confirmado'];
  if(p.s&&p.e&&p.s<=t&&p.e>=t)return['cur','En curso'];
  if(p.s&&p.e<t&&!p.confirmed)return['dud','Por confirmar disfrute'];
  return[p.status==='done'?'appr':p.status,STATUS[p.status==='done'?'appr':p.status]];
}

/* ============ Router y render ============ */
const VIEWS={};
function render(){
  const v=ui.view; $$('[data-nav] a[data-v]').forEach(a=>{if(a.dataset.v===v)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  const el=$('#view');
  if(loadState!=='ok'){el.innerHTML=loadState==='error'?loadErrorView():skeletonView();return}
  if(!Object.keys(S.years).length&&v!=='historico'){el.innerHTML=VIEWS.onboarding();return}
  el.innerHTML=VIEWS[v]();
  if(VIEWS[v+'_post'])VIEWS[v+'_post']();
  afterRender(el);
}
function go(v){ui.view=v;if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);render();window.scrollTo(0,0)}
addEventListener('hashchange',()=>{const v=location.hash.slice(1);if(VIEWS[v]&&v!==ui.view){ui.view=v;render()}});

/* ============ Eventos delegados ============ */
const ACT={};
document.addEventListener('click',e=>{
  const a=e.target.closest('a[data-v]'); if(a){e.preventDefault();closeMenus();go(a.dataset.v);return}
  if(!e.target.closest('.me'))closeMe();
  const el=e.target.closest('[data-act]'); if(!el||el.disabled)return;
  const f=ACT[el.dataset.act]; if(f)f(el,e);
});
function fieldSet(root,key,val){
  const parts=key.split('.');let o=root;for(let i=0;i<parts.length-1;i++)o=o[parts[i]];o[parts[parts.length-1]]=val;
}
function readField(el){
  if(el.type==='checkbox')return el.checked;
  if(el.type==='number')return el.value===''?'':parseFloat(el.value);
  return el.value;
}
const FIELD={yearsel:(k,v)=>{if(v)ACT.year({dataset:{y:v}})}}; // scope -> (key,val,el)=>void
function onField(e){
  const el=e.target.closest('[data-f]'); if(!el)return;
  const [scope,...rest]=el.dataset.f.split('.');
  const h=FIELD[scope]; if(h)h(rest.join('.'),readField(el),el,e.type);
}
document.addEventListener('input',onField);
document.addEventListener('change',onField);
document.addEventListener('submit',e=>e.preventDefault());
