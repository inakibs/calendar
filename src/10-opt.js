/* ============ Optimizador ============ */
const OBJ={1:'Máximo de días consecutivos',2:'Menor consumo de horas',3:'Mayor eficiencia (días libres por hora)',4:'Aprovechamiento de festivos y fines de semana',5:'Puentes completos (cubrir todos los laborables entre dos descansos)'};
function optParams(){
  const o=ui.opt,Y=ui.year,t=todayIso(),cur=yOf(t)===Y;
  return{obj:+o.obj,minRest:+o.minRest||2,maxDays:Math.max(1,+o.maxDays||5),minWk:Math.max(1,+o.minWk||1),gapMin:o.gapMin===''||o.gapMin==null?3:Math.max(0,+o.gapMin),onlyFull:o.onlyFull!==false,max825:o.max825===''||o.max825==null?'':Math.max(0,+o.max825),maxHours:o.maxHours===''?0:+o.maxHours,from:o.from||(cur?t:Y+'-01-01'),to:o.to||Y+'-12-31',futureOnly:o.futureOnly,diverse:o.diverse,top:Math.max(1,+o.top||10)};
}
function runOpt(){ui.opt.res=optimize(optParams())}
function planCalc(R){
  const o=ui.opt,p=optParams(),avail=Math.max(0,R?R.final:0),auto=o.budget===''||o.budget==null,b=auto?avail:Math.max(0,+o.budget||0);
  const adj=o.adj===false?0:(o.adjH===''||o.adjH==null?2:+o.adjH),L=auto&&R?R.carryLost||0:0,E=R&&R.cfg?R.cfg.carryExpiry:null,fx=o.fixed||[];
  const key=[ui.year,b,L,E,JSON.stringify(fx),adj,o.mode,p.minRest,p.maxDays,p.minWk,p.gapMin,p.max825,p.onlyFull,p.maxHours,p.from,p.to,dataVersion,todayIso()].join('|');
  if(o.planKey!==key){o.planKey=key;o.plan=(o.mode==='max'?optimizePlan:planPrio)({...p},b,{fixed:fx,L,E,adj})}
  return{plan:o.plan,avail,budget:b,L,E};
}
ACT['opt-long']=()=>{ui.opt.minWk=4;ui.opt.maxDays=10;ui.opt.max825=0;ui.opt.res=null;render()};
ACT['opt-fix']=()=>{const o=ui.opt,s=o.fixS,e=o.fixE||o.fixS;if(!s||!/^\d{4}-\d\d-\d\d$/.test(s))return toast('Indica la fecha de inicio');if(e<s)return toast('La fecha final es anterior a la inicial');o.fixed=[...(o.fixed||[]),{s,e}];o.fixS='';o.fixE='';render()};
ACT['opt-unfix']=el=>{ui.opt.fixed=(ui.opt.fixed||[]).filter((f,i)=>i!==+el.dataset.i);render()};
function gapsPanel(plan){
  const p=optParams(),gs=planGaps(p.from,p.to),used=new Set();
  plan.blocks.forEach(b=>listDays(b.vs,b.ve).forEach(d=>used.add(d)));
  if(!gs.length)return '';
  const rows=gs.map(g=>({...g,eff:g.gain/g.hours,inPlan:used.has(g.ws)}));
  return `<details style="margin-top:14px"><summary><b>Huecos entre festivos y fines de semana (${rows.length})</b> · base del cálculo</summary><p class="sub" style="margin:8px 0">El optimizador parte de estos huecos: cada uno es un conjunto de días laborables entre dos descansos. Cubrirlo entero une los descansos de los dos lados. Ordenados por días libres ganados por hora.</p><div class="scroll"><table style="min-width:700px"><thead><tr><th>Hueco laborable</th><th class="r">Días</th><th class="r">Horas</th><th>Descanso resultante</th><th class="r">Total</th><th class="r">Libres ganados</th><th class="r">Por hora</th><th></th></tr></thead><tbody>${rows.sort((a,b)=>b.eff-a.eff||a.ws.localeCompare(b.ws)).map(g=>`<tr><td>${fdl(g.ws)}${g.ws===g.we?'':' → '+fdl(g.we)}</td><td class="r">${g.wk}</td><td class="r">${fmtN(g.hours)}${g.h825?` <span class="note" style="margin:0">(${g.h825}×8,25)</span>`:''}</td><td>${fdl(g.bs)} → ${fdl(g.be)}</td><td class="r">${g.rest}</td><td class="r"><b>${g.gain}</b></td><td class="r">${fmtN(Math.round(g.eff*100)/100)}</td><td>${g.inPlan?'<span class="pill">En el plan</span>':''}</td></tr>`).join('')}</tbody></table></div></details>`;
}
function planSection(R){
  const {plan,avail,budget,L,E}=planCalc(R),o=ui.opt,Y=ui.year,t=todayIso(),fx=o.fixed||[],p=optParams();
  const bl=plan.blocks,adjN=(plan.adjust||[]).length,tot=plan.budget!=null?plan.budget:budget,left=tot-plan.hours-(plan.adjHours||0);
  const tierLab=r=>r.tier===0?'<span class="pill">Fijo</span>':r.tier===1?'<span class="pill done">1 · Hueco entre festivos</span>':r.tier===2?'<span class="pill plan">2 · Junto a festivo / fin de semana</span>':'';
  const adv=`<details class="adv" ${o.advOpen?'open':''}><summary>Filtros avanzados</summary><div class="form" style="margin-top:12px">
    <label class="f">Modo<select data-f="opt.mode"><option value="prio" ${o.mode!=='max'?'selected':''}>Por prioridades (7 h primero)</option><option value="max" ${o.mode==='max'?'selected':''}>Máximo de días de descanso</option></select></label>
    <label class="f">Mín. días laborables por tramo<input type="number" min="1" max="30" data-f="opt.minWk" value="${o.minWk||1}"></label>
    <label class="f">Máx. días laborables por tramo<input type="number" min="1" max="30" data-f="opt.maxDays" value="${o.maxDays}"></label>
    <label class="f">Mín. días laborables entre tramos<input type="number" min="0" max="10" data-f="opt.gapMin" value="${o.gapMin===''||o.gapMin==null?3:o.gapMin}"></label>
    <label class="f">Mín. días de descanso seguidos<input type="number" min="2" max="30" data-f="opt.minRest" value="${o.minRest}"></label>
    <label class="f">Horas a reducir por día (jornada)<input type="number" step="0.25" min="0.25" max="8" data-f="opt.adjH" value="${o.adjH===''||o.adjH==null?2:o.adjH}"></label>
    ${o.mode==='max'?`<label class="f">Máx. días de 8,25 h por tramo<input type="number" min="0" max="30" data-f="opt.max825" value="${o.max825??''}" placeholder="sin límite"></label><label class="ck"><input type="checkbox" data-f="opt.onlyFull" ${o.onlyFull===false?'':'checked'}> Solo puentes completos</label>`:''}
    <label class="f">Desde<input type="date" data-f="opt.from" value="${o.from||p.from}"></label><label class="f">Hasta<input type="date" data-f="opt.to" value="${o.to||p.to}"></label>
    <div class="full"><button class="btn2 sm" data-act="opt-long">Preferir tramos largos (mín. 4, máx. 10 días)</button></div></div></details>`;
  return `<section class="panel"><div class="panel-h"><div><h2>Plan óptimo con tus horas</h2><p class="sub">Parte de todos los festivos y los huecos laborables entre ellos y reparte solo las horas que te quedan desde hoy (${fd(t)}), ya descontado lo disfrutado y lo reservado. No se aplica nada hasta que lo añadas.</p></div></div>
   <ol class="prio"><li><b>1.</b> Huecos completos entre festivos o fines de semana con días de 7 h.</li><li><b>2.</b> Días de 7 h seguidos o pegados a festivos y fines de semana.</li><li><b>3.</b> Con las horas que sobran: reducir la jornada en días de 8,25 h previos a los tramos.</li></ol>
   <div class="legend" style="margin:0 0 14px"><span>Disponible en ${Y} <b>${fmtH(avail)}</b></span><span>A repartir <b>${fmtH(budget)}</b>${plan.carryUsed?` + <b>${fmtH(plan.carryUsed)}</b> de arrastre`:''}</span><span>Usadas <b>${fmtH(plan.hours+(plan.adjHours||0))}</b></span><span>Sobran <b>${fmtH(left)}</b></span><span>Descanso <b>${plan.rest} días</b></span></div>
   ${L>0&&E?`<p class="note" style="margin:0 0 14px">Tienes ${fmtH(L)} de arrastre que caducan el ${fd(E)}. ${plan.carryUsed>=L?'El plan lo aprovecha entero con tramos antes de esa fecha.':plan.carryUsed>0?'El plan aprovecha '+fmtH(plan.carryUsed)+' con tramos antes de esa fecha.':'Si disfrutas horas antes de esa fecha se suman a lo que puedes repartir.'}</p>`:''}${plan.over?'<div class="alert" style="margin-bottom:14px"><b>!</b><span>Los tramos fijos superan las horas disponibles.</span></div>':''}
   <div class="form basic" style="margin-bottom:12px;align-items:end">
    <label class="f">Horas a repartir<input type="number" step="0.25" min="0" data-f="opt.budget" value="${o.budget??''}" placeholder="todas (${fmtN(avail)})"></label>
    <label class="f">Fijar tramo: desde<input type="date" data-f="opt.fixS" value="${o.fixS||''}" min="${t}"></label>
    <label class="f">hasta (vacío = un día)<input type="date" data-f="opt.fixE" value="${o.fixE||''}" min="${o.fixS||t}"></label>
    <div><button class="btn2" data-act="opt-fix">Fijar en el plan</button></div>
    <label class="ck full"><input type="checkbox" data-f="opt.adj" ${o.adj===false?'':'checked'}> Completar las horas sobrantes reduciendo la jornada</label></div>
   ${fx.length?`<div class="actions" style="margin-bottom:12px">${fx.map((f,i)=>`<span class="pill">${fd(f.s)}${f.e===f.s?'':' → '+fd(f.e)} <button class="btn sm" data-act="opt-unfix" data-i="${i}" aria-label="Quitar tramo fijo">Quitar</button></span>`).join('')}</div>`:''}
   ${adv}
   <div style="margin-top:18px"></div>
   ${bl.length||adjN?`${bl.length?`<div class="scroll"><table style="min-width:860px"><thead><tr><th>#</th><th>Vacaciones</th><th class="r">Horas</th><th>Descanso seguido</th><th class="r">Días</th><th class="r">Acumulado</th><th class="r">Quedan</th><th></th></tr></thead><tbody>${bl.map((r,i)=>`<tr><td>${i+1}</td><td>${tierLab(r)}<div><b>${fdl(r.vs)}${r.vs===r.ve?'':' → '+fdl(r.ve)}</b></div><div class="note" style="margin:0">${r.wk} día(s) laborable(s) · ${fmtN(r.hours/r.wk)} h/día</div></td><td class="r">${fmtN(r.hours)}</td><td>${fdl(r.bs)} → ${fdl(r.be)}</td><td class="r"><b>${r.rest}</b></td><td class="r">${fmtN(r.acc)}</td><td class="r">${fmtN(r.left)}</td><td><div class="actions"><button class="btn sm" data-act="opt-add" data-s="${r.vs}" data-e="${r.ve}">Añadir</button><button class="btn2 sm" data-act="opt-pick" data-s="${r.vs}" data-e="${r.ve}">Ver</button></div></td></tr>`).join('')}
    <tr><td></td><td><b>Total</b></td><td class="r"><b>${fmtN(plan.hours)}</b></td><td>${bl.length} tramos</td><td class="r"><b>${plan.rest}</b></td><td></td><td class="r"><b>${fmtN(tot-plan.hours)}</b></td><td></td></tr></tbody></table></div>`:''}
    ${plan.adjust&&plan.adjust.length?`<h3 style="margin:18px 0 6px;font-size:15px">3 · Reducción de jornada: ${fmtH(plan.adjHours)}</h3><p class="sub" style="margin:0 0 8px">No llegan para otro día completo, así que se piden unas horas en días de 8,25 h justo antes de un festivo o de un tramo (salir antes).</p><div class="scroll"><table style="min-width:520px"><thead><tr><th>Día</th><th class="r">Horas a pedir</th><th class="r">Jornada ese día</th><th>Antes de</th></tr></thead><tbody>${plan.adjust.map(a=>`<tr><td><b>${fdl(a.d)}</b></td><td class="r">${fmtN(a.h)}</td><td class="r">${fmtN(a.jor)} h</td><td>${fd(a.before)}${a.hol?' (festivo)':''}</td></tr>`).join('')}</tbody></table></div>`:''}
    <div class="actions" style="margin-top:14px"><button class="btnp" data-act="opt-plan-add">Añadir el plan completo como planificado</button></div>
    ${bl.length?`${gapsPanel(plan)}
    <p class="note">«Días» son los días seguidos de descanso que consigues en cada tramo (con fines de semana y festivos contiguos; no se cuentan los que ya tienes como vacaciones o permiso).</p>`:''}`
   :budget<=0?emptyBox('spark','No quedan horas por repartir','Ya tienes comprometidas todas las horas de este ejercicio.',`${S.years[Y+1]?`<button type="button" class="btnp" data-act="year" data-y="${Y+1}">Ir a ${Y+1}</button>`:''}<a class="btn2" href="#vacaciones" data-v="vacaciones">Revisar periodos</a>`)
   :emptyBox('spark','Sin propuestas con estos filtros','Ningún tramo cumple los filtros desde hoy. Baja el mínimo de días o amplía las fechas.')}</section>`;
}
ACT['opt-plan-add']=()=>{const {plan}=planCalc(compute(ui.year));if(plan.blocks.length||(plan.adjust||[]).length)planPeriods([...plan.blocks.map(r=>({s:r.vs,e:r.ve})),...(plan.adjust||[]).map(a=>({s:a.d,e:a.d,perDayH:a.h}))],'Plan del optimizador')};
FIELD.opt=(k,v,el,et)=>{
  if(['budget','minWk','maxDays','fixS','fixE','adjH','max825','onlyFull','mode','minRest','from','to','gapMin'].includes(k)){ui.opt[k]=v;if(k!=='maxDays')ui.opt.res=ui.opt.res;if(et==='change'){ui.opt.res=null;const sc=window.scrollY;render();window.scrollTo(0,sc)}return}
  if(k==='perDayMode'){ui.opt.perDay=v==='1'?(+ui.opt.perDay||4):0;const sc=window.scrollY;render();window.scrollTo(0,sc);return}
  if(k==='perDay'){ui.opt.perDay=Math.max(0,+v||0);const sc=window.scrollY;render();window.scrollTo(0,sc);const i=document.querySelector('[data-f="opt.perDay"]');if(i){i.focus();i.setSelectionRange&&0}return}
  ui.opt[k]=v;if(el.tagName==='SELECT'||el.type==='checkbox'){if(k!=='permitId'&&k!=='maxK'){ui.opt.res=null}render()}};
ACT['opt-run']=()=>{runOpt();render()};
function describeBlock(r){
  const c=r.comp,fest=[...new Set(c.fest)],parts=[];
  if(c.we)parts.push(c.we+' día(s) de fin de semana');
  if(c.fest.length)parts.push(c.fest.length+' festivo(s) ('+fest.join(', ')+')');
  if(c.perm)parts.push(c.perm+' día(s) de permiso');
  if(c.vac)parts.push(c.vac+' día(s) de vacaciones ya planificadas');
  return `Gastas ${r.wk} día(s) laborable(s) (${fmtH(r.hours)}) y consigues ${r.rest} días seguidos${parts.length?': '+parts.join(', '):''}. Cada día libre te cuesta ${fmtN(r.hours/r.rest)} h.${r.full?' Puente completo: no queda ningún laborable suelto a los lados.':''}`;
}
function planPeriods(list,desc){
  const added=[];
  for(const x of list){
    const pd=x.perDayH>0,d={id:undefined,year:S.years[yOf(x.s)]?yOf(x.s):ui.year,s:x.s,e:x.e,status:'plan',hoursMode:pd?'perday':'calc',perDayH:pd?x.perDayH:0,desc};
    const v=validatePeriod(d);if(v.errors.length){toast(v.errors[0]);return false}
    added.push({id:uid(),year:d.year,s:x.s,e:x.e,desc,status:'plan',confirmed:false,hoursMode:d.hoursMode,perDayH:d.perDayH,fixedHours:0,reqDate:'',apprDate:'',notes:'Propuesta del optimizador.',ref:'',tentative:false,bag:'auto',src:'',flag:''});
  }
  mutate('Propuesta añadida',added.map(p=>`${fd(p.s)} a ${fd(p.e)} · ${fmtH(periodHours(p))}`).join(' | ')+' · Planificado',['periods'],()=>{S.periods=[...S.periods,...added]});
  ui.opt.res=null;render();toast('Añadido al calendario como planificado');return true;
}
ACT['opt-add']=el=>{planPeriods([{s:el.dataset.s,e:el.dataset.e}],'Propuesta del optimizador')};
ACT['opt-ext-add']=el=>{
  const pm=S.permits.find(p=>p.id===ui.opt.permitId),ex=pm&&extendPermit(pm,+ui.opt.maxK||5);if(!ex)return;
  const a=+el.dataset.a,b=+el.dataset.b,L=[];
  if(a)L.push({s:ex.before[a-1].d,e:ex.before[0].d});
  if(b)L.push({s:ex.after[0].d,e:ex.after[b-1].d});
  planPeriods(L,'Ampliación del permiso ('+(a&&b?'antes y después':a?'antes':'después')+')');
};

/* ---- Calendario del optimizador: mismos colores y celdas que Calendario ---- */
function optRest(sel,partial){
  const off=d=>{const v=vacAt(d);return !!permitAt(d)||!!(v&&v.hoursMode!=='perday')||dayInfo(d).h===0},s=sel[0],e=sel[sel.length-1];
  let a=s,b=e;while(off(addD(a,-1)))a=addD(a,-1);while(off(addD(b,1)))b=addD(b,1);
  return{bs:a,be:b,rest:nat(a,b)};
}
function optSelPanel(R){
  const sel=[...ui.opt.sel].sort();
  if(!sel.length)return `<div class="panel"><h3>Elige las fechas</h3><p class="sub">Pulsa el primer día y después el último para seleccionar el rango, o con Mayús pulsa el último directamente. Los días con borde discontinuo son los que habría que pedir según el plan de arriba.</p></div>`;
  const s=sel[0],e=sel[sel.length-1],days=listDays(s,e);
  const pdh=+ui.opt.perDay||0,d={year:S.years[yOf(s)]?yOf(s):ui.year,s,e,status:'plan',hoursMode:pdh>0?'perday':'calc',perDayH:pdh,desc:'',confirmed:false,fixedHours:0};
  const v=validatePeriod(d),lab=days.filter(x=>effH(x)>0).length,hrs=days.reduce((t,x)=>t+dayH(d,x),0),rb=optRest(sel,pdh>0),final=R?R.final:0;
  const one=s===e&&ui.opt.anchor;
  return `<div class="panel"><div class="eyebrow">${one?'Primer día elegido':'Selección'}</div><h3 style="font-size:18px">${one?fdl(s):`${fdl(s)} → ${fdl(e)}`}</h3>
   ${one?'<p class="sub">Pulsa el último día del rango.</p>':''}
   <dl><dt>Cómo pedirlo</dt><dd><select data-f="opt.perDayMode" aria-label="Tipo de petición"><option value="0" ${pdh>0?'':'selected'}>Días completos</option><option value="1" ${pdh>0?'selected':''}>Horas por día</option></select> ${pdh>0?`<input type="number" step="0.25" min="0.25" style="width:70px" data-f="opt.perDay" value="${pdh}" aria-label="Horas por día"> h/día`:''}</dd><dt>Horas</dt><dd><b>${fmtH(hrs)}</b></dd><dt>Días laborables</dt><dd>${lab} de ${days.length} naturales</dd>
   <dt>Descanso seguido</dt><dd><b>${rb.rest} días</b> · ${fdl(rb.bs)} → ${fdl(rb.be)}${hrs?`<div class="note" style="margin:2px 0 0">${fmtN(hrs/rb.rest)} h por día de descanso</div>`:''}</dd>
   <dt>Saldo de ${ui.year}</dt><dd>${fmtH(final)} → <b>${fmtH(final-hrs)}</b>${final-hrs<0?' <span class="pill dud">Saldo negativo</span>':''}</dd></dl>
   ${[...v.errors].map(x=>`<div class="alert" style="margin-top:8px"><b>!</b><span>${esc(x)}</span></div>`).join('')}${v.warnings.map(x=>`<div class="note" style="margin:8px 0 0">${esc(x)}</div>`).join('')}
   <div class="actions" style="margin-top:12px"><button class="btnp sm" data-act="opt-cal-add" ${v.errors.length||one?'disabled':''}>Añadir como planificado</button><button class="btn2 sm" data-act="opt-cal-vac" ${one?'disabled':''}>Abrir en Vacaciones</button><button class="btn sm" data-act="opt-cal-clear">Limpiar</button></div>
   <p class="note" style="margin:10px 0 0">No se guarda nada hasta que pulses «Añadir como planificado».</p></div>`;
}
/* Días del plan que de verdad hay que pedir: solo los que consumen horas (ni festivos, ni fines de semana, ni permisos). Las reducciones llevan además sus horas. */
function planMarks(plan){
  const mark={},reduce={};
  const pide=d=>{if(permitAt(d))return false;const v=vacAt(d);return !(v&&v.hoursMode!=='perday')&&dayInfo(d).h>0};
  plan.blocks.forEach(r=>listDays(r.vs,r.ve).forEach(d=>{if(pide(d))mark[d]=1}));
  (plan.adjust||[]).forEach(a=>{if(pide(a.d)){mark[a.d]=1;reduce[a.d]=a.h}});
  return{mark,reduce};
}
function optCalendar(R,res){
  const o={sel:ui.opt.sel,act:'opt-day',...planMarks(planCalc(R).plan),markLabel:'a pedir según el plan'},Y=ui.year,cal=getCal(Y);
  return `<section class="panel"><div class="panel-h"><div><h2>Elegir fechas en el calendario</h2><p class="sub">Mismo calendario y colores que en Calendario. Selecciona un rango y mira al momento horas, descanso seguido y saldo.</p></div></div>
   <div class="legcal"><span><i style="background:var(--c825)"></i>8,25 h</span><span><i style="background:var(--c7)"></i>7 h</span><span><i style="background:var(--cfe)"></i>Festivo</span><span><i style="background:var(--cwe)"></i>Fin de semana</span>
   <span><i class="b bp"></i>Vacaciones planificadas</span><span><i class="b bq"></i>Solicitadas</span><span><i class="b ba"></i>Aprobadas</span><span><i class="b bd"></i>Disfrutadas</span><span><i class="b bm"></i>Permiso</span><span><i class="mkl"></i>Horas que tienes que pedir (media casilla: reducción de jornada)</span></div>
   ${!cal.configured?`<div class="alert" style="margin-bottom:16px"><b>!</b><span>El calendario de ${Y} no está configurado: se aplican las reglas base sin festivos.</span></div>`:''}
   <div class="calwrap"><div class="months">${Array.from({length:12},(_,m)=>monthHtml(Y,m,false,o)).join('')}</div><div class="sidepanel${ui.opt.sel.length?' has-sel':''}">${optSelPanel(R)}</div></div></section>`;
}
ACT['opt-day']=(el,e)=>{
  const d=el.dataset.d,o=ui.opt;
  if(o.anchor&&o.anchor!==d){const a=[o.anchor,d].sort();o.sel=listDays(a[0],a[1]);o.anchor=null}
  else if(e.shiftKey&&o.sel.length&&!o.anchor){const a=[o.sel[0],d].sort();o.sel=listDays(a[0],a[1])}
  else{o.sel=[d];o.anchor=d}
  const sc=window.scrollY;render();window.scrollTo(0,sc);
};
ACT['opt-cal-clear']=()=>{ui.opt.sel=[];ui.opt.anchor=null;render()};
ACT['opt-cal-add']=()=>{const sel=[...ui.opt.sel].sort();if(sel.length&&!ui.opt.anchor&&planPeriods([{s:sel[0],e:sel[sel.length-1],perDayH:+ui.opt.perDay||0}],'Selección en el optimizador')){ui.opt.sel=[];ui.opt.anchor=null;render()}};
ACT['opt-cal-vac']=()=>{const sel=[...ui.opt.sel].sort();if(!sel.length||ui.opt.anchor)return;newVacDraft({s:sel[0],e:sel[sel.length-1],...(+ui.opt.perDay>0?{hoursMode:'perday',perDayH:+ui.opt.perDay}:{})});go('vacaciones')};
ACT['opt-pick']=el=>{ui.opt.sel=listDays(el.dataset.s,el.dataset.e);ui.opt.anchor=null;render();const c=document.querySelector('.sidepanel');if(c)c.scrollIntoView({block:'center',behavior:'smooth'})};
VIEWS.optimizador=()=>{
  const Y=ui.year,R=compute(Y),o=ui.opt,p=optParams();
  if(!o.res)runOpt();
  const res=o.res,final=R?R.final:0;
  const pms=S.permits.filter(x=>x.status!=='cancel'&&permitStats(x).days.length);
  if(!o.permitId||!pms.find(x=>x.id===o.permitId))o.permitId=pms[0]?pms[0].id:null;
  const pm=pms.find(x=>x.id===o.permitId),ex=pm?extendPermit(pm,Math.max(1,+o.maxK||5)):null;
  const num=(k,l,ph)=>`<label class="f">${l}<input type="number" step="any" data-f="opt.${k}" value="${o[k]}" ${ph?`placeholder="${ph}"`:''}></label>`;
  const rowsOf=arr=>arr.map(r=>`<tr><td>${r.a?r.a+' antes':''}${r.a&&r.b?' + ':''}${r.b?r.b+' después':''}</td><td class="r">${fmtN(r.hours)}</td><td class="r"><b>${r.total}</b></td><td class="r">+${r.gain}</td><td class="r">${r.hours?fmtN(r.hours/r.gain):'—'}</td><td>${fdl(r.from)} → ${fdl(r.to)}</td><td class="r">${fmtN(final-r.hours)}</td><td><button class="btn sm" data-act="opt-ext-add" data-a="${r.a}" data-b="${r.b}">Planificar</button></td></tr>`).join('');
  const tbl=(title,arr)=>`<h3 style="margin-top:20px">${title}</h3>${arr.length?`<div class="scroll"><table style="min-width:760px"><thead><tr><th>Vacaciones</th><th class="r">Horas</th><th class="r">Días seguidos</th><th class="r">Ganados</th><th class="r">h por día ganado</th><th>Descanso total</th><th class="r">Saldo restante</th><th></th></tr></thead><tbody>${rowsOf(arr)}</tbody></table></div>`:'<p class="sub">Sin días laborables disponibles en ese lado.</p>'}`;
  let ext='';
  if(ex){
    const rows=ex.rows,before=rows.filter(r=>r.kind==='antes'),after=rows.filter(r=>r.kind==='despues'),both=rows.filter(r=>r.kind==='ambos').sort((x,y)=>y.eff-x.eff||y.total-x.total).slice(0,8);
    ext=`<section class="panel"><div class="panel-h"><div><h2>Ampliar un permiso</h2><p class="sub">El permiso ya cubre sus días y su fin de semana contiguo. Aquí se compara qué ocurre si añades vacaciones antes, después o en ambos extremos.</p></div></div>
    <div class="form" style="margin-bottom:14px"><label class="f">Permiso<select data-f="opt.permitId">${pms.map(x=>`<option value="${x.id}" ${x.id===o.permitId?'selected':''}>${esc(x.type)} · ${fd(x.segs[0].s)}</option>`).join('')}</select></label>${num('maxK','Días laborables máximos por lado')}</div>
    <div class="msg"><b>Sin vacaciones adicionales:</b> ${ex.baseRest} días naturales seguidos (${fdl(ex.bs)} → ${fdl(ex.be)}). El permiso va del ${fd(ex.permFrom)} al ${fd(ex.permTo)} y consume 0 h.</div>
    ${tbl('Vacaciones antes del permiso',before)}${tbl('Vacaciones después del permiso',after)}${tbl('Vacaciones en ambos extremos (mejores combinaciones)',both)}
    <p class="note">«Ganados» son los días de descanso seguidos que se suman a los ${ex.baseRest} de base. Las horas se calculan día a día con el calendario laboral.</p></section>`;
  }else ext=`<section class="panel"><h2>Ampliar un permiso</h2><p class="sub">No hay permisos activos con fechas. Crea uno en Permisos para analizar cómo ampliarlo.</p></section>`;
  return head('Optimizador','Propuestas de vacaciones')+planSection(R)+optCalendar(R,res)+
  `<details class="panel altd" ${o.altOpen?'open':''}><summary><b>Búsqueda avanzada por criterio en ${Y}</b> <span class="sub">(alternativas sueltas, sin plan)</span></summary><div class="panel-h" style="margin-top:12px"><div><h2 style="display:none">Alternativas</h2><p class="sub">Evalúa todos los tramos de días laborables consecutivos, cuenta el descanso seguido que producen (con fines de semana, festivos, permisos y vacaciones ya planificadas) y los ordena según tu criterio. No se aplica nada automáticamente.</p></div></div>
   <div class="form"><label class="f full">Criterio<select data-f="opt.obj">${Object.entries(OBJ).map(([k,l])=>`<option value="${k}" ${+o.obj===+k?'selected':''}>${l}</option>`).join('')}</select></label>
   ${num('minRest','Mínimo de días seguidos')}${num('maxDays','Máx. días laborables')}${num('maxHours','Máx. horas (opcional)','sin límite')}${num('top','Propuestas a mostrar')}
   <label class="f">Desde<input type="date" data-f="opt.from" value="${o.from||p.from}"></label><label class="f">Hasta<input type="date" data-f="opt.to" value="${o.to||p.to}"></label>
   <div class="full" style="display:flex;flex-wrap:wrap;gap:8px 24px"><label class="ck"><input type="checkbox" data-f="opt.futureOnly" ${o.futureOnly?'checked':''}> Solo fechas futuras</label><label class="ck"><input type="checkbox" data-f="opt.diverse" ${o.diverse?'checked':''}> Una propuesta por bloque de descanso</label></div></div>
   <div class="actions" style="margin:16px 0"><button class="btnp" data-act="opt-run">Buscar propuestas</button><span class="sub">Saldo proyectado de ${Y}: <b>${fmtH(final)}</b></span></div>
   ${!S.calendars[Y]||!S.calendars[Y].configured?`<div class="alert" style="margin-bottom:14px"><b>!</b><span>El calendario de ${Y} no está configurado: sin festivos, los resultados serán incompletos.</span></div>`:''}
   ${res.length?`<div class="rank">${res.map((r,i)=>`<div class="card"><div><div class="eyebrow">#${i+1} · Vacaciones</div><div class="hl">${fdl(r.vs)}${r.vs===r.ve?'':' → '+fdl(r.ve)}</div><div class="sub" style="font-size:13px">Descanso ${fdl(r.bs)} → ${fdl(r.be)}</div></div>
     <div><p style="margin:0">${describeBlock(r)}</p><p>${fmtH(r.hours)} · ${r.wk} laborables · saldo restante <b>${fmtH(final-r.hours)}</b>${final-r.hours<0?' <span class="pill dud">Saldo negativo</span>':''}</p><div class="actions"><button class="btn sm" data-act="opt-add" data-s="${r.vs}" data-e="${r.ve}">Añadir como planificado</button><button class="btn2 sm" data-act="opt-pick" data-s="${r.vs}" data-e="${r.ve}">Ver en el calendario</button></div></div>
     <div class="big2">${r.rest}<small>días seguidos</small></div></div>`).join('')}</div>`:'<p class="sub">Ninguna combinación cumple los filtros. Baja el mínimo de días seguidos o amplía las fechas.</p>'}</details>`+ext;
};

document.addEventListener('toggle',e=>{const d=e.target;if(!d||!d.classList)return;if(d.classList.contains('adv'))ui.opt.advOpen=d.open;if(d.classList.contains('altd'))ui.opt.altOpen=d.open},true);
