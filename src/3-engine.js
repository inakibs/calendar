/* Si algo falla al arrancar, se muestra el error en lugar de dejar la página en blanco */
addEventListener('error',e=>{const v=document.getElementById('view');if(v&&/Cargando|^\s*$/.test(v.textContent||''))v.innerHTML='<p class="sub"><b>Error al iniciar:</b> '+String(e.message||e).replace(/</g,'&lt;')+' ('+String(e.filename||'').split('/').pop()+':'+(e.lineno||'')+')</p>'});
'use strict';
/* ============ Utilidades ============ */
const MSD=864e5;
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const MESF=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'];
const DS=['L','M','X','J','V','S','D'];
const P=iso=>{const [y,m,d]=iso.split('-').map(Number);return Date.UTC(y,m-1,d)};
const I=t=>new Date(t).toISOString().slice(0,10);
const wdOf=iso=>(new Date(P(iso)).getUTCDay()+6)%7;
const addD=(iso,n)=>I(P(iso)+n*MSD);
const nat=(s,e)=>Math.round((P(e)-P(s))/MSD)+1;
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtN=(x,d=2)=>{if(Math.abs(x)<0.005)x=0;return new Intl.NumberFormat('es-ES',{maximumFractionDigits:d}).format(x)};
const fmtH=x=>fmtN(x)+' h';
const fd=iso=>iso?iso.split('-').reverse().join('/'):'—';
const fdl=iso=>{const t=new Date(P(iso));return DIAS[wdOf(iso)].slice(0,3)+' '+t.getUTCDate()+' '+MES[t.getUTCMonth()]};
const uid=()=>Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-4);
const todayIso=()=>window.__TODAY||(()=>{const n=new Date();return I(Date.UTC(n.getFullYear(),n.getMonth(),n.getDate()))})();
const yOf=iso=>+iso.slice(0,4);
const near=(a,b)=>Math.abs(a-b)<0.005;

/* ============ Calendario por defecto ============ */
const lastMonday=(Y,m)=>{let t=Date.UTC(Y,m+1,0);while(((new Date(t).getUTCDay()+6)%7)!==0)t-=MSD;return I(t)};
const firstFridaySep=Y=>{let t=Date.UTC(Y,8,1);while(((new Date(t).getUTCDay()+6)%7)!==4)t+=MSD;return I(t)};
const PRIORITY=['exception','holiday','weekend','eve','summer','friday','weekday'];
const RULE_NAME={exception:'Excepción puntual',holiday:'Festivo',weekend:'Fin de semana',eve:'Víspera de festivo',summer:'Periodo de verano',friday:'Viernes',weekday:'Lunes a jueves'};
const defaultCal=Y=>({configured:false,rules:{weekdayH:8.25,fridayH:7,eveH:7,summerH:7,weekendH:0,holidayH:0,summerStart:lastMonday(Y,5),summerEnd:firstFridaySep(Y),priority:[...PRIORITY]},holidays:[],exceptions:[]});
const KINDS={nacional:'Nacional',autonomico:'Autonómico (Navarra)',local:'Local (Pamplona)',extra:'Extraordinario',empresa:'Empresa / convenio',particular:'Excepción particular'};

/* ============ Estado ============ */
let S={years:{},periods:[],permits:[],calendars:{},catalog:[],log:[],meta:{}};
const dayCache=new Map(); const tmpCals={};
let dataVersion=0; /* cambia con cada modificación de los datos */
function bump(){dataVersion++;dayCache.clear();for(const k in tmpCals)delete tmpCals[k]}
const getCal=Y=>S.calendars[Y]||(tmpCals[Y]||(tmpCals[Y]=defaultCal(Y)));

/* ============ Motor de jornada ============ */
function holidayOn(iso){return getCal(yOf(iso)).holidays.find(h=>h.d===iso)||null}
function dayInfo(iso){
  let r=dayCache.get(iso); if(r)return r;
  const cal=getCal(yOf(iso)),R=cal.rules,wd=wdOf(iso);
  const ex=cal.exceptions.find(x=>x.d===iso), hol=holidayOn(iso), nh=holidayOn(addD(iso,1));
  const m={
    exception:ex?{h:+ex.h,label:'Excepción puntual'+(ex.note?': '+ex.note:'')}:null,
    holiday:hol?{h:R.holidayH,label:'Festivo: '+hol.name+' ('+(KINDS[hol.kind]||hol.kind)+')'}:null,
    weekend:wd>=5?{h:R.weekendH,label:'Fin de semana'}:null,
    eve:nh?{h:R.eveH,label:'Víspera de festivo ('+nh.name+')'}:null,
    summer:(iso>=R.summerStart&&iso<=R.summerEnd)?{h:R.summerH,label:'Periodo de verano ('+fd(R.summerStart)+' a '+fd(R.summerEnd)+')'}:null,
    friday:wd===4?{h:R.fridayH,label:'Viernes'}:null,
    weekday:wd<4?{h:R.weekdayH,label:'Lunes a jueves'}:null};
  const order=(R.priority&&R.priority.length?R.priority:PRIORITY);
  let rule=null; const matched=[];
  for(const k of order){if(m[k]){matched.push(k);if(!rule)rule=k}}
  const w=rule?m[rule]:{h:0,label:'Sin regla aplicable'};
  let type;
  if(rule==='holiday')type='fest'; else if(rule==='weekend')type='we';
  else if(near(w.h,R.weekdayH)&&w.h>0)type='h825'; else if(w.h>0&&w.h<R.weekdayH&&(near(w.h,R.fridayH)||near(w.h,R.eveH)||near(w.h,R.summerH)))type='h7';
  else type=w.h===0?'we':'oth';
  r={iso,h:w.h,rule,label:w.label,type,hol,matched,others:matched.slice(1).map(k=>RULE_NAME[k]+' ('+fmtN(m[k].h)+' h)'),wd,configured:cal.configured};
  dayCache.set(iso,r);return r;
}
const permitAt=(iso,list)=>{for(const p of (list||S.permits)){if(p.status==='cancel')continue;for(const g of p.segs||[])if(g.s&&g.e&&iso>=g.s&&iso<=g.e)return p}return null};
const vacAt=(iso,exceptId)=>S.periods.find(p=>p.s&&p.status!=='cancel'&&p.id!==exceptId&&iso>=p.s&&iso<=p.e)||null;
const effH=iso=>permitAt(iso)?0:dayInfo(iso).h;
function listDays(s,e){const a=[];for(let t=P(s),end=P(e);t<=end;t+=MSD)a.push(I(t));return a}
/* Horas que consume el periodo p un día d: jornada completa, o las horas por día pedidas (nunca más que la jornada) */
function dayH(p,d){const h=effH(d);if(p.hoursMode==='perday'){const x=+p.perDayH||0;return h>0?Math.min(x,h):0}return h}
function periodHours(p){
  if(!p.s)return +p.fixedHours||0;
  if(p.hoursMode==='fixed')return +p.fixedHours||0;
  return listDays(p.s,p.e).reduce((t,d)=>t+dayH(p,d),0);
}
function splitPeriod(p,today){
  const tot=periodHours(p);
  if(!p.s){const el=(p.year<yOf(today))?tot:0;return{tot,el}}
  if(p.e<today)return{tot,el:tot};
  if(p.s>=today)return{tot,el:0};
  const prev=addD(today,-1);
  if(p.hoursMode==='fixed')return{tot,el:tot*nat(p.s,prev)/nat(p.s,p.e)};
  return{tot,el:listDays(p.s,prev).reduce((t,d)=>t+dayH(p,d),0)};
}

/* ============ Generación de horas ============ */
function genAt(cfg,tIso){
  const a=+cfg.a, s=cfg.start, e=cfg.end;
  if(tIso>e)return a; if(tIso<=s)return 0;
  if(cfg.genMethod==='linear'){
    let n=0; const sd=new Date(P(s));
    for(let k=0;k<12;k++){const last=I(Date.UTC(sd.getUTCFullYear(),sd.getUTCMonth()+k+1,0)); if(last<tIso)n++}
    return a/12*Math.min(12,n);
  }
  const total=nat(s,e)>365?365:nat(s,e);
  return Math.min(a,Math.max(0,(P(tIso)-P(s))/MSD*a/total));
}

/* ============ Cálculo de ejercicio ============ */
let _lk=0;
function compute(Y){
  const cfg=S.years[Y]; if(!cfg)return null;
  let cC=+cfg.c;
  if(cfg.cLink&&S.years[Y-1]&&!_lk){_lk=1;try{const pr=compute(Y-1);if(pr)cC=Math.max(0,Math.round(pr.final*100)/100)}finally{_lk=0}}
  const today=todayIso(), total=+cfg.a+cC;
  const items=S.periods.filter(p=>p.year===Y&&p.status!=='cancel').map(p=>({p,...splitPeriod(p,today)}))
    .sort((x,y)=>(x.p.s||'0000').localeCompare(y.p.s||'0000')||(x.p.e||'').localeCompare(y.p.e||''));
  let carryLeft=cC, yearLeft=+cfg.a;
  const exp=cfg.carryExpiry||null;
  items.forEach(it=>{
    const h=it.tot, avail=(exp&&it.p.s&&it.p.s>exp)?0:carryLeft;
    let fc=0;
    const mode=cfg.consume||'oldest';
    if(it.p.src==='carry'||(mode==='manual'&&it.p.bag==='carry'))fc=Math.min(avail,h);
    else if(mode==='manual'&&it.p.bag==='year')fc=0;
    else if(mode==='current')fc=Math.min(avail,Math.max(0,h-Math.max(0,yearLeft)));
    else fc=Math.min(avail,h);
    it.fromCarry=fc;it.fromYear=h-fc;carryLeft-=fc;yearLeft-=(h-fc);
    it.consumed=it.p.confirmed?it.el:0; it.toConf=it.p.confirmed?0:it.el; it.fut=h-it.el;
    it.after=0;
  });
  let run=total; items.forEach(it=>{run-=it.tot;it.after=run});
  const sum=k=>items.reduce((t,it)=>t+it[k],0);
  const consumed=sum('consumed'), toConf=sum('toConf');
  const futBy=s=>items.filter(it=>(s==='plan'?it.p.status==='plan':s==='req'?it.p.status==='req':(it.p.status==='appr'||it.p.status==='done'))).reduce((t,it)=>t+it.fut,0);
  const plan=futBy('plan'),req=futBy('req'),appr=futBy('appr');
  const reserved=toConf+plan+req+appr;
  const closed=today>cfg.end;
  let gen=(yOf(today)<Y&&today<cfg.start)?0:genAt(cfg,today);
  if(closed)gen=+cfg.a;
  const carryLost=exp?Math.max(0,carryLeft):0;
  const lostNow=exp&&today>exp?carryLost:0;
  const realAvail=cC+gen-consumed-lostNow;
  const libre=realAvail-reserved;
  const final=total-consumed-reserved-carryLost;
  const tentativeHours=items.filter(it=>it.p.tentative).reduce((t,it)=>t+it.fut+it.toConf,0);
  // cobertura de reservas futuras
  let cum=consumed+toConf, warn=null;
  items.filter(it=>it.p.s&&it.fut>0.0001).forEach(it=>{
    cum+=it.fut; const at=it.p.s>today?it.p.s:today;
    const bal=cC+genAt(cfg,at)-cum-(exp&&at>exp?carryLost:0);
    if(bal<-0.005&&!warn)warn={it,bal};
  });
  // mensual
  const months=[]; let cumUsed=items.filter(it=>!it.p.s).reduce((t,it)=>t+it.tot,0), outside=cumUsed;
  const perMonth=Array.from({length:12},()=>({cons:0,res:0}));
  items.filter(it=>it.p.s).forEach(it=>{
    const days=listDays(it.p.s,it.p.e), fixed=it.p.hoursMode==='fixed';
    days.forEach(d=>{
      const h=fixed?it.tot/days.length:dayH(it.p,d);
      if(yOf(d)!==Y){outside+=h;return}
      const m=+d.slice(5,7)-1;
      if(d<today&&it.p.confirmed)perMonth[m].cons+=h; else perMonth[m].res+=h;
    });
  });
  for(let m=0;m<12;m++){
    const g0=genAt(cfg,m===0?cfg.start:I(Date.UTC(Y,m,1))), g1=genAt(cfg,I(Date.UTC(Y,m+1,1)));
    cumUsed+=perMonth[m].cons+perMonth[m].res;
    months.push({m,gen:g1-g0,cum:g1,cons:perMonth[m].cons,res:perMonth[m].res,saldo:cC+g1-cumUsed,future:I(Date.UTC(Y,m,1))>today});
  }
  return{Y,cfg:cC===+cfg.c?cfg:{...cfg,c:cC},total,items,consumed,toConf,plan,req,appr,reserved,gen,realAvail,libre,final,carryLost,warn,months,outside,closed,tentativeHours,
    sumH:sum('tot'),pend:+cfg.a-gen};
}

/* ============ Validaciones de un periodo ============ */
function validatePeriod(d){
  const errors=[],warnings=[],info=[];
  const days=(d.s&&d.e&&d.e>=d.s)?listDays(d.s,d.e):[];
  if(!d.s||!d.e)errors.push('Indica fecha inicial y final.');
  else if(d.e<d.s)errors.push('La fecha final es anterior a la inicial.');
  let hours=0,lab=0,permDays=0,zero=0;
  const rows=days.map(x=>{const inf=dayInfo(x),pm=permitAt(x),h=pm?0:dayH(d,x);
    hours+=h;if(h>0)lab++;if(pm)permDays++;if(h===0&&!pm)zero++;return{d:x,h,inf,pm}});
  if(d.hoursMode==='fixed')hours=+d.fixedHours||0;
  if(d.hoursMode==='perday'){const x=+d.perDayH||0;
    if(x<=0)errors.push('Indica cuántas horas por día quieres pedir.');
    else{const big=rows.filter(r=>r.inf.h>0&&x>r.inf.h).length;if(big)warnings.push(big+' día(s) tienen una jornada menor que '+fmtN(x)+' h: se cuenta solo la jornada de ese día.')}}
  if(days.length&&hours===0&&d.hoursMode!=='fixed')warnings.push('Ningún día del intervalo consume horas (todo son festivos, fines de semana o permisos).');
  if(zero)info.push(zero+' día(s) sin consumo (festivos o fin de semana).');
  if(permDays)warnings.push(permDays+' día(s) coinciden con un permiso: no consumen vacaciones y no se cuentan dos veces.');
  const others=S.periods.filter(o=>o.id!==d.id&&o.s&&o.status!=='cancel'&&d.s&&d.e&&o.s<=d.e&&o.e>=d.s);
  const dup=others.find(o=>o.s===d.s&&o.e===d.e);
  if(dup&&d.status!=='cancel'&&d.hoursMode!=='perday'&&dup.hoursMode!=='perday')errors.push('Ya existe un periodo con las mismas fechas ('+fd(dup.s)+' a '+fd(dup.e)+').');
  else if(others.length&&d.status!=='cancel')warnings.push((d.hoursMode==='perday'||others.some(o=>o.hoursMode==='perday')?'Coincide en fechas con ':'Se solapa con ')+others.map(o=>fd(o.s)+(o.s===o.e?'':' a '+fd(o.e))).join(', ')+'.');
  if(d.s&&d.e&&yOf(d.s)!==yOf(d.e))info.push('El periodo cruza de ejercicio; cada día usa el calendario de su año. Las horas se descuentan de la bolsa '+d.year+'.');
  if(d.s&&!S.calendars[yOf(d.s)]?.configured&&d.hoursMode!=='fixed')warnings.push('El calendario de '+yOf(d.s)+' no está configurado: sin festivos, las horas pueden ser mayores de lo real.');
  if(d.status==='done'&&d.s>todayIso())errors.push('No se puede marcar como disfrutado un periodo que aún no ha empezado.');
  return{errors,warnings,info,hours,lab,nat:days.length,rows,permDays};
}
function withPeriod(p,fn){
  const old=S.periods; const i=old.findIndex(x=>x.id===p.id);
  S.periods=i>=0?old.map(x=>x.id===p.id?p:x):[...old,p]; bump();
  try{return fn()}finally{S.periods=old;bump()}
}

/* ============ Permisos ============ */
function permitStats(pm){
  let nat_=0,lab=0,cover=0,days=[];
  (pm.segs||[]).forEach(g=>{if(g.s&&g.e&&g.e>=g.s)listDays(g.s,g.e).forEach(d=>{days.push(d);nat_++;const h=dayInfo(d).h;if(h>0){lab++;cover+=h}})});
  return{nat:nat_,lab,cover,days};
}

/* ============ Plan óptimo con un presupuesto de horas ============ */
/* Elige, entre todos los tramos posibles, el conjunto de tramos sin solaparse que da más días de descanso seguido sin pasar de las horas disponibles. */
function planBlockOf(s,e){
  const hOf=d=>{if(permitAt(d))return 0;const v=vacAt(d);if(v&&v.hoursMode!=='perday')return 0;return dayInfo(d).h};
  const days=listDays(s,e),wd=days.filter(d=>hOf(d)>0);
  if(!wd.length)return null;
  let bs=days[0],be=days[days.length-1];
  while(hOf(addD(bs,-1))===0)bs=addD(bs,-1);
  while(hOf(addD(be,1))===0)be=addD(be,1);
  const span=listDays(bs,be),pre=span.filter(d=>permitAt(d)||vacAt(d)).length;
  const hours=wd.reduce((t,d)=>t+hOf(d),0);
  return{vs:wd[0],ve:wd[wd.length-1],bs,be,hours,wk:wd.length,rest:span.length-pre,fixed:true};
}
/* Reparte las horas sobrantes reduciendo la jornada en días de 8,25 h justo antes de los tramos de vacaciones */
function planAdjust(blocks,left,adjH,minD,maxD){
  const out=[];if(!(adjH>0)||left<0.25)return out;
  const t0=minD&&minD>todayIso()?minD:todayIso(),used=new Set();
  blocks.forEach(b=>listDays(b.bs,b.be).forEach(d=>used.add(d)));
  // anclas: los tramos del plan y, si no basta, los festivos del ejercicio que van tras un día laborable
  const anch=blocks.map(b=>({d:b.vs}));
  if(maxD){listDays(t0,maxD).forEach(d=>{const inf=dayInfo(d),pv=addD(d,-1);if(inf.rule==='holiday'&&!used.has(d)&&dayInfo(pv).h>0&&!permitAt(pv)&&!vacAt(pv)&&!anch.some(x=>x.d===d))anch.push({d,hol:true})})}
  if(!anch.length)return out;
  const lists=anch.map(b=>{const l=[];let d=addD(b.d,-1),k=0;
    while(l.length<12&&k++<60&&d>=t0){if(!used.has(d)&&!permitAt(d)&&!vacAt(d)&&dayInfo(d).type==='h825'&&dayInfo(d).h>=adjH)l.push(d);d=addD(d,-1)}
    return l});
  let l=left;
  for(let k=0;k<12&&l>=0.25;k++)for(let i=0;i<anch.length&&l>=0.25;i++){
    const d=lists[i][k];if(!d||used.has(d))continue;
    const h=Math.floor(Math.min(adjH,l)*4+1e-6)/4;if(h<0.25)continue;
    used.add(d);out.push({d,h,jor:dayInfo(d).h-h,before:anch[i].d,hol:!!anch[i].hol});l-=h}
  return out.sort((a,b)=>a.d.localeCompare(b.d));
}
/* Análisis previo: huecos de días laborables entre bloques de descanso (festivos, fines de semana, permisos) */
function planGaps(from,to){
  const t0=todayIso(),A=addD(from<t0?t0:from,-40),B=addD(to,40);
  const arr=listDays(A,B).map(d=>{const pm=permitAt(d),vc=vacAt(d),inf=dayInfo(d);const off=!!pm||!!(vc&&vc.hoursMode!=='perday')||inf.h===0;return{d,h:off?0:inf.h,off,pre:!!pm||!!vc}});
  const out=[];let i=0;
  while(i<arr.length){
    if(arr[i].off){i++;continue}
    let j=i;while(j<arr.length&&!arr[j].off)j++;
    // hueco laborable arr[i..j-1]; descansos a cada lado
    let a=i-1;while(a>=0&&arr[a].off)a--;let b=j;while(b<arr.length&&arr[b].off)b++;
    const g=arr.slice(i,j);
    if(i>0&&j<arr.length&&g[0].d>=from&&g[g.length-1].d<=to&&g[0].d>=t0){
      const span=arr.slice(a+1,b),pre=span.filter(x=>x.pre).length,hours=g.reduce((t,x)=>t+x.h,0);
      out.push({ws:g[0].d,we:g[g.length-1].d,wk:g.length,hours,h825:g.filter(x=>x.h>7.25).length,bs:span[0].d,be:span[span.length-1].d,rest:span.length-pre,gain:span.length-pre-g.length});
    }
    i=j;
  }
  return out;
}
function optimizePlan(o,budgetH,x){
  x=x||{};
  const t0=todayIso(),from0=o.from<t0?t0:o.from,L=+x.L||0,E=x.E||null;
  const fixed=(x.fixed||[]).map(f=>planBlockOf(f.s<t0?t0:f.s,f.e)).filter(Boolean).sort((a,b)=>a.vs.localeCompare(b.vs));
  const empty={blocks:fixed,hours:0,rest:0,wk:0,n:0,carryUsed:0,fixedHours:0};
  const Hf=fixed.reduce((t,c)=>t+c.hours,0),Ef=fixed.filter(c=>E&&c.ve<=E).reduce((t,c)=>t+c.hours,0);
  let cands=[];const fixOff={};
  if(from0<=o.to){
    const extraOff=fixOff,F=new Set();
    fixed.forEach(f=>{listDays(f.vs,f.ve).forEach(d=>extraOff[d]=1);listDays(f.bs,f.be).forEach(d=>F.add(d))});
    cands=optimize({...o,diverse:false,top:1e9,obj:1,futureOnly:true,from:from0,extraOff})
      .map(r=>{const v=listDays(r.bs,r.be).filter(d=>!F.has(d)&&!permitAt(d)&&!vacAt(d)).length;return{...r,rest0:r.rest,rest:v,u:Math.round(r.hours*4),v}})
      .filter(c=>c.v>0&&c.wk>=(+o.minWk||1)&&(o.onlyFull===false||c.full))
      .filter(c=>o.max825===''||o.max825==null||listDays(c.vs,c.ve).filter(d=>!permitAt(d)&&!vacAt(d)&&!extraOff[d]&&dayInfo(d).h>7.25).length<=+o.max825);
  }
  cands.sort((a,b)=>a.be.localeCompare(b.be)||a.bs.localeCompare(b.bs));
  const G=o.gapMin===''||o.gapMin==null?3:Math.max(0,+o.gapMin);
  const isWk=d=>!permitAt(d)&&!(vacAt(d)&&vacAt(d).hoursMode!=='perday')&&!fixOff[d]&&dayInfo(d).h>0;
  const isBar=d=>!!permitAt(d)||!!vacAt(d)||!!fixOff[d];
  if(G>1){
    // no dejar 1..G-1 días laborables sueltos entre un tramo y un permiso/vacación ya existente o fijo
    const near=(be,dir)=>{let d=addD(be,dir),k=0,n=0;while(n<G+6&&k<G){if(isBar(d))return k>0&&k<G;if(isWk(d))k++;d=addD(d,dir);n++}return false};
    cands=cands.filter(c=>!near(c.be,1)&&!near(c.bs,-1));
  }
  const n=cands.length;
  const wdC={};let wdAcc=0;
  if(n){const lo=cands.reduce((m,c)=>c.bs<m?c.bs:m,cands[0].bs),hi=cands.reduce((m,c)=>c.be>m?c.be:m,cands[0].be);listDays(addD(lo,-1),addD(hi,1)).forEach(d=>{wdC[d]=wdAcc;if(isWk(d))wdAcc++})}
  const pred=cands.map((c,i)=>{let lo=0,hi=n-1,r=-1;while(lo<=hi){const m=(lo+hi)>>1;if(cands[m].be<c.bs&&wdC[c.bs]-wdC[cands[m].be]>=G){r=m;lo=m+1}else hi=m-1}return r});
  const val=c=>c.v*100000-c.u;
  const solve=bh=>{
    const B=Math.max(0,Math.floor(bh*4+1e-6)),W=B+1,f=new Int32Array((n+1)*W);
    for(let i=1;i<=n;i++){const c=cands[i-1],pb=(pred[i-1]+1)*W,base=i*W,prev=(i-1)*W;
      for(let b=0;b<=B;b++){let best=f[prev+b];if(c.u<=b){const t=val(c)+f[pb+b-c.u];if(t>best)best=t}f[base+b]=best}}
    const pick=[];let i=n,b=B;
    while(i>0){if(f[i*W+b]===f[(i-1)*W+b]){i--}else{const c=cands[i-1];pick.push(c);b-=c.u;i=pred[i-1]+1}}
    return pick.reverse();
  };
  const early=l=>l.filter(c=>E&&c.ve<=E).reduce((t,c)=>t+c.hours,0);
  const score=l=>[l.reduce((t,c)=>t+c.rest,0),-l.reduce((t,c)=>t+c.hours,0)];
  const better=(a,b)=>{const x=score(a),y=score(b);return x[0]>y[0]||(x[0]===y[0]&&x[1]>y[1])};
  const base=Math.max(0,budgetH-Hf);
  let best=solve(base);
  if(L>0&&E){
    // el arrastre solo se aprovecha con horas disfrutadas antes de que caduque
    let bh=base+L;
    for(let k=0;k<5;k++){
      const sol=solve(bh),used=Math.min(L,Ef+early(sol)),hrs=sol.reduce((t,c)=>t+c.hours,0);
      if(hrs+Hf<=budgetH+used+1e-6){if(better(sol,best))best=sol;break}
      const nb=base+used;if(nb>=bh-1e-6)break;bh=nb;
    }
  }
  const blocks=[...fixed.map(c=>({...c})),...best.map(c=>({...c}))].sort((a,b)=>a.vs.localeCompare(b.vs));
  const claimed=new Set();
  blocks.forEach(c=>{const ds=listDays(c.bs,c.be).filter(d=>!claimed.has(d)&&!permitAt(d)&&!vacAt(d));ds.forEach(d=>claimed.add(d));c.rest=ds.length});
  const total=blocks.reduce((t,c)=>t+c.hours,0),eh=Ef+early(best),carryUsed=Math.min(L,eh);
  const bud=budgetH+carryUsed;
  let acc=0;blocks.forEach(c=>{acc+=c.hours;c.acc=acc;c.left=bud-acc});
  const adjust=planAdjust(blocks,bud-total,+x.adj||0,from0,o.to),adjHours=adjust.reduce((t,a)=>t+a.h,0);
  return{adjust,adjHours,blocks,hours:total,rest:blocks.reduce((t,c)=>t+c.rest,0),wk:blocks.reduce((t,c)=>t+c.wk,0),n,carryUsed,budget:bud,fixedHours:Hf,over:Hf>budgetH+Math.min(L,Ef)};
}

/* Plan por prioridades: 1) huecos completos entre descansos con días de 7 h; 2) días de 7 h seguidos o junto a festivos y fines de semana;
   3) las horas que sobran se piden como reducción de jornada en días de 8,25 h previos a los tramos */
function planPrio(o,budgetH,x){
  x=x||{};const t0=todayIso(),key=b=>b.vs+'|'+b.ve;
  const userK=new Set((x.fixed||[]).map(f=>planBlockOf(f.s<t0?t0:f.s,f.e)).filter(Boolean).map(key));
  const t1=optimizePlan({...o,onlyFull:true,max825:0},budgetH,{...x,adj:0});
  const t1K=new Set(t1.blocks.filter(b=>!userK.has(key(b))).map(key));
  const t2=optimizePlan({...o,onlyFull:false,max825:0},budgetH,{...x,fixed:t1.blocks.map(b=>({s:b.vs,e:b.ve}))});
  t2.blocks.forEach(b=>{b.tier=userK.has(key(b))?0:t1K.has(key(b))?1:2;b.fixed=b.tier===0});
  return t2;
}

/* ============ Optimizador ============ */
function optimize(o){
  const from=o.from,to=o.to, mar=20;
  const A=addD(from,-mar),B=addD(to,mar);
  const arr=listDays(A,B).map(d=>{
    const pm=permitAt(d),vc0=vacAt(d),vc=vc0&&vc0.hoursMode!=='perday'?vc0:null,inf=dayInfo(d);
    const h=pm||vc||(o.extraOff&&o.extraOff[d])?0:inf.h;
    return{d,h,off:h===0,inf,pm,vc};
  });
  const idx={};arr.forEach((x,i)=>idx[x.d]=i);
  const W=[];arr.forEach((x,i)=>{if(!x.off&&x.d>=from&&x.d<=to&&(!o.futureOnly||x.d>=todayIso()))W.push(i)});
  const out=[];
  for(let a=0;a<W.length;a++){
    let hours=0;
    for(let b=a;b<W.length&&b-a<o.maxDays;b++){
      hours+=arr[W[b]].h;
      // el tramo debe ser de días laborables consecutivos (solo separados por días libres)
      let ok=true;for(let k=W[b-1]+1;b>a&&k<W[b];k++){if(!arr[k].off){ok=false;break}}
      if(!ok)break;
      if(o.maxHours&&hours>o.maxHours)break;
      let s=W[a],e=W[b];while(s>0&&arr[s-1].off)s--;while(e<arr.length-1&&arr[e+1].off)e++;
      const rest=e-s+1; if(rest<o.minRest)continue;
      const wk=b-a+1;
      const full=!!(arr[W[a]-1]&&arr[W[a]-1].off&&arr[W[b]+1]&&arr[W[b]+1].off);
      out.push({vs:arr[W[a]].d,ve:arr[W[b]].d,bs:arr[s].d,be:arr[e].d,hours,wk,rest,eff:rest/hours,free:rest-wk,full});
    }
  }
  const cmp={
    1:(x,y)=>y.rest-x.rest||x.hours-y.hours,
    2:(x,y)=>x.hours-y.hours||y.rest-x.rest,
    3:(x,y)=>y.eff-x.eff||y.rest-x.rest,
    4:(x,y)=>y.free-x.free||y.eff-x.eff,
    5:(x,y)=>(y.full-x.full)||y.eff-x.eff||y.rest-x.rest}[o.obj];
  out.sort(cmp);
  let res=out;
  if(o.diverse){res=[];for(const c of out){if(res.every(r=>c.be<r.bs||c.bs>r.be))res.push(c);if(res.length>=o.top)break}}
  else res=out.slice(0,o.top);
  res.forEach(r=>{
    const comp={we:0,fest:[],perm:0,vac:0};
    listDays(r.bs,r.be).forEach(d=>{const x=arr[idx[d]];if(!x)return;if(x.pm)comp.perm++;else if(x.vc)comp.vac++;else if(x.inf.rule==='holiday')comp.fest.push(x.inf.hol.name);else if(x.inf.type==='we'||x.inf.rule==='weekend')comp.we++});
    r.comp=comp;
  });
  return res;
}
// ampliar un permiso: vacaciones antes / después / ambos extremos
function extendPermit(pm,maxK){
  const st=permitStats(pm); if(!st.days.length)return null;
  const s=st.days[0],e=st.days[st.days.length-1];
  const isOff=d=>{const v=vacAt(d);return effH(d)===0||!!(v&&v.hoursMode!=='perday')};
  let bs=s;while(isOff(addD(bs,-1)))bs=addD(bs,-1);
  let be=e;while(isOff(addD(be,1)))be=addD(be,1);
  const baseRest=nat(bs,be);
  // días laborables hacia atrás y adelante
  const before=[],after=[];
  let d=addD(bs,-1);while(before.length<maxK){if(!isOff(d))before.push({d,h:effH(d)});d=addD(d,-1);if(P(bs)-P(d)>60*MSD)break}
  d=addD(be,1);while(after.length<maxK){if(!isOff(d))after.push({d,h:effH(d)});d=addD(d,1);if(P(d)-P(be)>60*MSD)break}
  const spanBefore=k=>{if(!k)return bs;let x=before[k-1].d;while(isOff(addD(x,-1)))x=addD(x,-1);return x};
  const spanAfter=k=>{if(!k)return be;let x=after[k-1].d;while(isOff(addD(x,1)))x=addD(x,1);return x};
  const rows=[];
  for(let a=0;a<=Math.min(maxK,before.length);a++)for(let b=0;b<=Math.min(maxK,after.length);b++){
    const hours=before.slice(0,a).reduce((t,x)=>t+x.h,0)+after.slice(0,b).reduce((t,x)=>t+x.h,0);
    const from=spanBefore(a),to=spanAfter(b),total=nat(from,to);
    rows.push({a,b,hours,from,to,total,gain:total-baseRest,eff:hours?(total-baseRest)/hours:0,kind:a&&b?'ambos':a?'antes':b?'despues':'base'});
  }
  return{permit:pm,permFrom:s,permTo:e,bs,be,baseRest,rows,before,after};
}
