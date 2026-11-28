/* ============ Persistencia (capacidad db) ============ */
let DB=null,saveTimer=null,saving=false,memBackup=null; const dirty=new Set();
const DOCMAP={years:'app/years',periods:'app/periods',permits:'app/permits',calendars:'app/calendars',catalog:'app/catalog',log:'app/log',meta:'app/meta'};
function setSave(msg,bad){const el=$('#saveSt');if(el){el.textContent=msg;el.className='savest'+(bad?' bad':'')}}
async function initDB(){
  try{if(!window.claude||!claude.use)return null;
    return await Promise.race([claude.use('db'),new Promise(r=>setTimeout(()=>r(null),6000))])}catch(e){return null}
}
async function loadAll(){
  if(!DB)return false; const out={};let any=false;
  await Promise.race([
    Promise.all(Object.entries(DOCMAP).map(async([k,p])=>{const s=await DB.doc(p).get();if(s.exists){out[k]=s.data().data;any=true}})),
    new Promise((_,rej)=>setTimeout(()=>rej(new Error('Tiempo de espera agotado')),10000))]);
  if(any)S={...S,...out};
  return any;
}
function save(...keys){
  keys.forEach(k=>dirty.add(k));
  if(!DB){setSave('Sin persistencia: los cambios se pierden al cerrar',true);return}
  clearTimeout(saveTimer);saveTimer=setTimeout(flush,400);
}
async function flush(){
  if(saving){saveTimer=setTimeout(flush,300);return}
  saving=true;setSave('Guardando…');
  try{for(const k of [...dirty]){dirty.delete(k);await DB.doc(DOCMAP[k]).set({data:S[k]})}setSave('Guardado')}
  catch(e){setSave('Error al guardar: '+(e&&(e.message||e.code)||e),true)}
  saving=false;
}
async function autoBackup(){
  const json=JSON.stringify(S);memBackup={t:new Date().toISOString(),json};
  if(DB){try{await DB.doc('app/backup').set({t:memBackup.t,json})}catch(e){}}
}
function logAct(a,d){S.log.unshift({t:new Date().toISOString(),a,d});if(S.log.length>400)S.log.length=400}
function mutate(a,d,keys,fn){fn();bump();logAct(a,d);save(...keys,'log');render()}
function toast(msg){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,3200)}

/* ============ UI estado ============ */
const ui={view:'dashboard',year:null,viewTable:false,
  cal:{mode:'year',month:0,sel:[],anchor:null,range:false},
  vac:{filter:'all',editing:null,draft:null,delId:null,show:'year'},
  per:{tab:'registros',editing:null,draft:null,cat:null,catDraft:null,delId:null},
  opt:{sel:[],anchor:null,perDay:0,budget:'',minWk:1,max825:'',fixed:[],fixS:'',fixE:'',plan:null,planKey:'',obj:1,minRest:3,maxDays:7,maxHours:'',from:'',to:'',futureOnly:true,diverse:true,top:12,permitId:null,maxK:5,res:null},
  cfg:{tab:'jornada',hDraft:null,holEdit:null,exEdit:null,date:'',confirmCopy:false},
  hist:{tests:null,confirm:null,msg:''}};
const empty=()=>!S.meta||!S.meta.imported&&!Object.keys(S.years).length;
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
  const v=ui.view; $$('nav.side a').forEach(a=>{if(a.dataset.v===v)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  const el=$('#view');
  if(!Object.keys(S.years).length&&v!=='historico'){el.innerHTML=VIEWS.onboarding();return}
  el.innerHTML=VIEWS[v]();
  if(VIEWS[v+'_post'])VIEWS[v+'_post']();
}
function go(v){ui.view=v;if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);render();window.scrollTo(0,0)}
addEventListener('hashchange',()=>{const v=location.hash.slice(1);if(VIEWS[v]&&v!==ui.view){ui.view=v;render()}});

/* ============ Eventos delegados ============ */
const ACT={};
document.addEventListener('click',e=>{
  const a=e.target.closest('a[data-v]'); if(a){e.preventDefault();go(a.dataset.v);return}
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
