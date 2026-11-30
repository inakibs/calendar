/* ============ Vacaciones ============ */
function newVacDraft(o){
  const s=(o&&o.s)||'';let y=ui.year;if(s&&S.years[yOf(s)])y=yOf(s);
  ui.vac.editing='new';
  ui.vac.draft=Object.assign({year:y,s:'',e:'',desc:'',status:'plan',confirmed:false,hoursMode:'calc',perDayH:0,fixedHours:0,reqDate:'',apprDate:'',notes:'',ref:'',tentative:false,bag:'auto',src:'',flag:''},o||{});
}
function vacExtra(d){
  const errs=[];if(d.confirmed&&d.s&&d.s>todayIso())errs.push('No se puede confirmar el disfrute de días que aún no han llegado.');return errs;
}
function vacPreview(){
  const d=ui.vac.draft;if(!d)return'';
  const v=validatePeriod({...d}),ex=vacExtra(d);
  const base=compute(d.year);
  const after=d.s&&d.e&&d.e>=d.s?withPeriod({...d,id:d.id||'__new'},()=>compute(d.year)):null;
  const errs=[...v.errors,...ex],hrs=d.hoursMode==='fixed'?+d.fixedHours||0:v.hours;
  const neg=after&&after.final<-0.005&&d.status!=='cancel';
  return `<div class="prev"><div class="row"><span>Días naturales <b>${v.nat||0}</b></span><span>Laborables <b>${d.hoursMode==='fixed'?'—':v.lab}</b></span>${d.hoursMode==='perday'&&+d.perDayH>0?`<span>Por día <b>${fmtN(+d.perDayH)} h</b></span>`:''}<span>Horas <b>${fmtH(hrs)}</b></span>${after&&base?`<span>Saldo proyectado <b>${fmtH(base.final)} → ${fmtH(after.final)}</b></span>`:''}</div>
   ${errs.map(t=>`<div class="alert bad"><b>✕</b><span>${esc(t)}</span></div>`).join('')}
   ${v.warnings.map(t=>`<div class="alert"><b>!</b><span>${esc(t)}</span></div>`).join('')}
   ${neg?`<div class="alert"><b>!</b><span>El saldo proyectado quedaría en negativo (${fmtH(after.final)}).</span></div>`:''}
   ${v.info.map(t=>`<div class="note" style="margin:0">${esc(t)}</div>`).join('')}
   ${d.hoursMode==='fixed'?`<div class="note" style="margin:0">Horas fijadas a mano. «Recalcular con el calendario» las calcula día a día con las reglas del ejercicio.</div>`:''}
   ${v.rows.length&&v.rows.length<=62?`<details><summary>Desglose por día</summary><div class="scroll"><table style="min-width:420px"><thead><tr><th>Día</th><th class="r">Horas</th><th>Regla</th></tr></thead><tbody>${v.rows.map(r=>`<tr><td>${fdl(r.d)}</td><td class="r">${fmtN(r.h)}</td><td>${r.pm?'Permiso: '+esc(r.pm.type):esc(r.inf.label)}</td></tr>`).join('')}</tbody></table></div></details>`:''}</div>`;
}
function vacForm(){
  const d=ui.vac.draft,cfg=S.years[d.year];
  const years=Object.keys(S.years).map(Number).sort();
  return `<section class="panel" id="vacForm"><div class="panel-h"><h2>${d.id?'Editar periodo':'Nuevo periodo'}</h2><a class="tdesk" href="${TDESK}" target="_blank" rel="noopener">Abrir Timedesk ↗</a></div>
  <div class="form">
   <label class="f full">Descripción<input type="text" data-f="vac.desc" value="${esc(d.desc)}" placeholder="Ej.: Puente de agosto"></label>
   <label class="f">Fecha inicial<input type="date" data-f="vac.s" value="${d.s}"></label>
   <label class="f">Fecha final<input type="date" data-f="vac.e" value="${d.e}"></label>
   <label class="f">Bolsa del ejercicio<select data-f="vac.year">${years.map(y=>`<option value="${y}" ${y===d.year?'selected':''}>${y}</option>`).join('')}</select></label>
   <label class="f">Estado<select data-f="vac.status">${Object.entries(STATUS).map(([k,l])=>`<option value="${k}" ${k===d.status?'selected':''}>${l}</option>`).join('')}</select></label>
   ${cfg&&cfg.consume==='manual'?`<label class="f">Bolsa que se consume<select data-f="vac.bag"><option value="auto" ${d.bag==='auto'?'selected':''}>Automática</option><option value="carry" ${d.bag==='carry'?'selected':''}>Arrastre</option><option value="year" ${d.bag==='year'?'selected':''}>Año en curso</option></select></label>`:''}
   <label class="f">Fecha de solicitud oficial<input type="date" data-f="vac.reqDate" value="${d.reqDate||''}"></label>
   <label class="f">Fecha de aprobación<input type="date" data-f="vac.apprDate" value="${d.apprDate||''}"></label>
   <label class="f">Referencia o justificante<input type="text" data-f="vac.ref" value="${esc(d.ref)}"></label>
   <fieldset class="f full" style="border:0;padding:0;margin:0"><legend style="font:600 12px var(--f-body);color:var(--muted);margin-bottom:6px">Cómo se cuentan las horas</legend>
    <div class="tabs" role="group" style="margin:0 0 8px">${[['calc','Días completos'],['perday','Horas por día'],['fixed','Total de horas']].map(([k,l])=>`<button type="button" data-act="vac-mode" data-k="${k}" aria-pressed="${(d.hoursMode||'calc')===k}">${l}</button>`).join('')}</div>
    ${d.hoursMode==='perday'?`<label class="f">Horas por día laborable<input type="number" step="0.25" min="0.25" data-f="vac.perDayH" value="${d.perDayH||''}" placeholder="Ej.: 2"></label><p class="note" style="margin:6px 0 0">Sirve para un solo día (pon la misma fecha inicial y final) o para varios: cada día laborable descuenta esas horas, sin pasar de su jornada. Los festivos y fines de semana no cuentan.</p>`:''}
    ${d.hoursMode==='fixed'?`<label class="f">Total de horas<input type="number" step="0.25" data-f="vac.fixedHours" value="${d.fixedHours}"></label><p class="note" style="margin:6px 0 0">Total repartido a partes iguales entre los días del intervalo.</p>`:''}
    ${(d.hoursMode||'calc')==='calc'?`<p class="note" style="margin:0">Cada día laborable descuenta su jornada completa (7 h u 8,25 h según el calendario).</p>`:''}</fieldset>
   <div class="full" style="display:flex;flex-wrap:wrap;gap:8px 24px">
    <label class="ck"><input type="checkbox" data-f="vac.reqChk" ${d.status==='req'||d.status==='appr'||d.status==='done'?'checked':''}> Solicitado oficialmente en Timedesk</label>
    <label class="ck"><input type="checkbox" data-f="vac.confirmed" ${d.confirmed?'checked':''}> Disfrute efectivo confirmado (días transcurridos)</label>
    <label class="ck"><input type="checkbox" data-f="vac.tentative" ${d.tentative?'checked':''}> Por decidir (aún no sé si lo quiero)</label></div>
   <label class="f full">Observaciones<textarea data-f="vac.notes">${esc(d.notes)}</textarea></label>
  </div><div id="vacPrev" style="margin:16px 0">${vacPreview()}</div>
  <div class="actions"><button class="btnp" data-act="vac-save">Guardar</button><button class="btn2" data-act="vac-cancel">Cancelar edición</button>${d.hoursMode==='fixed'&&d.s?`<button class="btn" data-act="vac-recalc">Recalcular con el calendario</button>`:''}</div></section>`;
}
FIELD.vac=(k,v,el)=>{
  const d=ui.vac.draft;if(!d)return;const t=todayIso();
  if(k==='reqChk'){if(v){if(d.status==='plan')d.status='req';if(!d.reqDate)d.reqDate=t}else if(d.status==='req'){d.status='plan'}}
  else if(k==='status'){d.status=v;if(v==='done')d.confirmed=true;if(v==='req'&&!d.reqDate)d.reqDate=t;if(v==='appr'){if(!d.reqDate)d.reqDate=t;if(!d.apprDate)d.apprDate=t}}
  else if(k==='year')d.year=+v; else d[k]=v;
  if(k==='s'&&v&&(!d.e||d.e<v)){d.e=v}
  if(k==='s'&&v&&S.years[yOf(v)]&&!d.id)d.year=yOf(v);
  const full=el.tagName==='SELECT'||el.type==='checkbox'||k==='s';
  if(full){const sc=window.scrollY;render();window.scrollTo(0,sc)}else{const p=$('#vacPrev');if(p)p.innerHTML=vacPreview()}
};
ACT['vac-mode']=el=>{const d=ui.vac.draft;if(!d)return;const k=el.dataset.k;if(k===d.hoursMode)return;
  if(k==='fixed'&&d.hoursMode!=='fixed')d.fixedHours=periodHours({...d,hoursMode:d.hoursMode||'calc'})||d.fixedHours||0;
  if(k==='perday'&&!+d.perDayH)d.perDayH=4;
  d.hoursMode=k;const sc=window.scrollY;render();window.scrollTo(0,sc)};
ACT['vac-new']=()=>{newVacDraft();render();$('#vacForm')?.scrollIntoView({block:'start'})};
ACT['vac-edit']=el=>{const p=S.periods.find(x=>x.id===el.dataset.id);if(!p)return;ui.vac.editing=p.id;ui.vac.draft={...p};render();$('#vacForm')?.scrollIntoView({block:'start'})};
ACT['vac-cancel']=()=>{ui.vac.editing=null;ui.vac.draft=null;render()};
ACT['vac-recalc']=()=>{const d=ui.vac.draft;d.hoursMode='calc';render()};
ACT['vac-save']=()=>{
  const d=ui.vac.draft;if(!d)return;
  const v=validatePeriod({...d}),errs=[...v.errors,...vacExtra(d)];
  if(errs.length){toast(errs[0]);return}
  const p={...d,id:d.id||uid()};if(p.status==='done')p.confirmed=true;
  if(!p.confirmed&&p.status==='done')p.status='appr';
  const isNew=!d.id,hours=periodHours(p);
  mutate(isNew?'Nuevo periodo':'Periodo modificado',`${fd(p.s)} a ${fd(p.e)} · ${fmtH(hours)} · ${STATUS[p.status]}${p.tentative?' · por decidir':''}`,['periods'],()=>{
    S.periods=isNew?[...S.periods,p]:S.periods.map(x=>x.id===p.id?p:x)});
  ui.vac.editing=null;ui.vac.draft=null;render();toast('Periodo guardado');
};
ACT['vac-toggle']=el=>{
  const p=S.periods.find(x=>x.id===el.dataset.id);if(!p)return;
  const cancel=p.status!=='cancel';
  mutate(cancel?'Periodo cancelado':'Periodo restaurado',`${fd(p.s)} a ${fd(p.e)} · ${cancel?'se liberan '+fmtH(periodHours(p))+' reservadas':'vuelve a Planificado'}`,['periods'],()=>{p.prevStatus=cancel?p.status:undefined;p.status=cancel?'cancel':(p.prevStatus&&p.prevStatus!=='cancel'?p.prevStatus:'plan');if(cancel)p.confirmed=false});
  toast(cancel?'Periodo cancelado: horas liberadas':'Periodo restaurado');
};
ACT['vac-del']=el=>{
  if(ui.vac.delId!==el.dataset.id){ui.vac.delId=el.dataset.id;render();return}
  const p=S.periods.find(x=>x.id===el.dataset.id);ui.vac.delId=null;
  mutate('Periodo eliminado',`${fd(p.s)} a ${fd(p.e)} · ${fmtH(periodHours(p))}`,['periods'],()=>{S.periods=S.periods.filter(x=>x.id!==p.id)});
};
ACT['vac-confirm']=el=>{
  const p=S.periods.find(x=>x.id===el.dataset.id);if(!p)return;const on=el.checked,t=todayIso();
  if(on&&p.s&&p.s>t){el.checked=false;toast('Ese periodo aún no ha empezado');return}
  mutate(on?'Disfrute confirmado':'Disfrute desmarcado',`${fd(p.s)} a ${fd(p.e)}`,['periods'],()=>{p.confirmed=on;if(on&&p.e&&p.e<t)p.status='done';if(!on&&p.status==='done')p.status='appr'});
};
ACT['vac-filter']=el=>{ui.vac.filter=el.dataset.k;render()};
ACT['vac-q']=el=>{const p=S.periods.find(x=>x.id===el.dataset.id);if(!p)return;const k=el.dataset.k,t=todayIso();
  mutate('Estado de periodo',`${fd(p.s)} a ${fd(p.e)} → ${STATUS[k]}`,['periods'],()=>{p.status=k;if(k==='req'&&!p.reqDate)p.reqDate=t;if(k==='appr'){if(!p.reqDate)p.reqDate=t;if(!p.apprDate)p.apprDate=t}})};
VIEWS.vacaciones=()=>{
  const Y=ui.year,R=compute(Y),map={};if(R)R.items.forEach(it=>map[it.p.id]=it);
  const f=ui.vac.filter,t=todayIso();
  let list=S.periods.filter(p=>p.year===Y).sort((a,b)=>(a.s||'0').localeCompare(b.s||'0'));
  if(f!=='all')list=list.filter(p=>f==='cancel'?p.status==='cancel':f==='tent'?p.tentative:p.status!=='cancel'&&statusOf(p)[0]===f||(f==='appr'&&p.status==='done'&&false));
  const sums=R?`<div class="legend" style="margin:0 0 16px"><span>Disfrutadas <b>${fmtH(R.consumed)}</b></span><span>Planificadas <b>${fmtH(R.plan)}</b></span><span>Solicitadas <b>${fmtH(R.req)}</b></span><span>Aprobadas <b>${fmtH(R.appr)}</b></span>${R.toConf>0?`<span>Por confirmar <b>${fmtH(R.toConf)}</b></span>`:''}<span>Saldo proyectado <b>${fmtH(R.final)}</b></span></div>`:'';
  const rows=list.map(p=>{
    const it=map[p.id],st=statusOf(p),hrs=periodHours(p),vv=validatePeriod({...p}),can=p.status==='cancel';
    const nat_=p.s?nat(p.s,p.e):'—',lab=p.hoursMode==='fixed'||!p.s?'—':vv.lab;
    const origin=can||!it?'—':(it.fromCarry>0.001&&it.fromYear>0.001?`Arrastre ${fmtN(it.fromCarry)} + año ${fmtN(it.fromYear)}`:it.fromCarry>0.001?'Arrastre':'Año');
    const tdk=can?'':(p.status==='req'||p.status==='appr'||p.status==='done'?`<span class="okc">✓ ${p.status==='req'?'Solicitado':'Aprobado'}</span><div class="note" style="margin:0">${p.reqDate?'Solic. '+fd(p.reqDate):''}${p.apprDate?' · Aprob. '+fd(p.apprDate):''}</div>`:'<span style="color:var(--muted)">Sin solicitar</span>')+(p.status==='plan'||p.status==='req'?` <a class="btn sm" href="${TDESK}" target="_blank" rel="noopener">Timedesk ↗</a>`:'');
    const q=p.status==='plan'?`<button class="btn sm" data-act="vac-q" data-id="${p.id}" data-k="req">Marcar solicitado</button>`:p.status==='req'?`<button class="btn sm" data-act="vac-q" data-id="${p.id}" data-k="appr">Marcar aprobado</button>`:'';
    return `<tr><td>${p.s?(p.s===p.e?fd(p.s):fd(p.s)+' → '+fd(p.e)):'<span style="color:var(--muted)">Sin fecha</span>'}</td>
     <td>${esc(p.desc)||'<span style="color:var(--muted)">—</span>'}${p.tentative?' <span class="pill dud">Por decidir</span>':''}${p.flag?`<span class="flag" tabindex="0" title="${esc(p.flag)}" aria-label="${esc(p.flag)}">!</span>`:''}${p.src==='carry'?'':''}</td>
     <td class="r">${nat_}</td><td class="r">${lab}</td><td class="r"><b>${fmtN(hrs)}</b>${p.hoursMode==='fixed'?'<div class="note" style="margin:0">Total fijado</div>':p.hoursMode==='perday'?`<div class="note" style="margin:0">${fmtN(+p.perDayH)} h/día</div>`:''}</td><td>${origin}</td>
     <td><span class="pill ${st[0]}">${st[1]}</span>${!can&&p.s&&p.s<=t?`<label class="ck" style="margin-top:6px"><input type="checkbox" data-act="vac-confirm" data-id="${p.id}" ${p.confirmed?'checked':''}> Disfrutado</label>`:''}</td>
     <td>${tdk}</td>
     <td><div class="actions">${q}<button class="btn sm" data-act="vac-edit" data-id="${p.id}">Editar</button><button class="btn sm" data-act="vac-toggle" data-id="${p.id}">${can?'Restaurar':'Cancelar'}</button><button class="btn sm bad" data-act="vac-del" data-id="${p.id}">${ui.vac.delId===p.id?'Confirmar':'Eliminar'}</button></div></td></tr>`;
  }).join('');
  return head('Vacaciones','Periodos del ejercicio',`<button class="btnp" data-act="vac-new">Nuevo periodo</button>`)+
   (ui.vac.editing?vacForm():'')+
   (!ui.vac.editing&&!ui.vac.draft&&!S.periods.some(p=>p.year===Y)?emptyBox('sun',`Sin vacaciones en ${Y}`,'Tienes la bolsa entera por repartir. El optimizador puede proponerte los puentes.','<a class="btnp" href="#optimizador" data-v="optimizador">Ver propuestas</a><button type="button" class="btn2" data-act="vac-new">Nuevo periodo</button>'):
   `<section class="panel"><div class="panel-h"><div><h2>Periodos de ${Y}</h2><p class="sub">Las vacaciones futuras no se descuentan: quedan reservadas hasta que confirmes el disfrute. Cancelar un periodo libera sus horas.</p></div></div>${sums}
   <div class="tabs">${[['all','Todos'],['plan','Planificados'],['req','Solicitados'],['appr','Aprobados'],['done','Disfrutados'],['dud','Por confirmar'],['tent','Por decidir'],['cancel','Cancelados']].map(([k,l])=>`<button data-act="vac-filter" data-k="${k}" aria-pressed="${f===k}">${l}</button>`).join('')}</div>
   ${list.length?`<div class="scroll"><table style="min-width:980px"><thead><tr><th>Fechas</th><th>Descripción</th><th class="r">Nat.</th><th class="r">Lab.</th><th class="r">Horas</th><th>Origen</th><th>Estado</th><th>Timedesk</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="sub">No hay periodos con este filtro.</p>'}
   <p class="note">Sin API oficial de Timedesk localizada: la tramitación es asistida. Abres Timedesk, solicitas allí y marcas aquí el periodo como solicitado. La app no envía nada a Timedesk.</p></section>`);
};
