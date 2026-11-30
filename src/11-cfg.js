/* ============ Configuración laboral ============ */
const cfgCal=()=>{const Y=ui.year;return S.calendars[Y]||null};
function ensureHDraft(){const Y=ui.year;if(!ui.cfg.hDraft||ui.cfg.hDraft.Y!==Y){const c=JSON.parse(JSON.stringify(getCal(Y).rules));ui.cfg.hDraft={Y,r:c}}return ui.cfg.hDraft}
function saveCal(a,d,fn){
  const Y=ui.year;
  mutate(a,d,['calendars'],()=>{const c=S.calendars[Y]?S.calendars[Y]:(S.calendars[Y]=JSON.parse(JSON.stringify(getCal(Y))));c.configured=true;fn(c)});
}
FIELD.cfg=(k,v,el)=>{
  const c=ui.cfg;
  if(k.startsWith('h.')){ensureHDraft().r[k.slice(2)]=v;return}
  if(k.startsWith('hol.')){c.holEdit[k.slice(4)]=v;return}
  if(k.startsWith('ex.')){c.exEdit[k.slice(3)]=v;if(k==='ex.d')render();return}
  if(k.startsWith('yr.')){c.yDraft[k.slice(3)]=v;return}
  if(k==='date'){c.date=v;render();return}
  c[k]=v;
};
ACT['cfg-tab']=el=>{ui.cfg.tab=el.dataset.t;ui.cfg.confirmCopy=false;render()};
ACT['cfg-prio']=el=>{const r=ensureHDraft().r,i=+el.dataset.i,n=+el.dataset.n,p=r.priority;const j=i+n;if(j<0||j>=p.length)return;[p[i],p[j]]=[p[j],p[i]];render()};
ACT['cfg-prio-toggle']=el=>{const r=ensureHDraft().r,k=el.dataset.k;if(r.priority.includes(k)){if(r.priority.length<=1){toast('Debe quedar al menos una regla');return}r.priority=r.priority.filter(x=>x!==k)}else r.priority.push(k);render()};
ACT['cfg-save-rules']=()=>{
  const d=ensureHDraft().r;
  if(d.summerStart>d.summerEnd){toast('El verano termina antes de empezar');return}
  ['weekdayH','fridayH','eveH','summerH','weekendH','holidayH'].forEach(k=>{if(d[k]===''||d[k]<0||d[k]>24)d[k]=0});
  saveCal('Jornada configurada',`Ejercicio ${ui.year}: lunes-jueves ${fmtN(d.weekdayH)} h, viernes ${fmtN(d.fridayH)} h, víspera ${fmtN(d.eveH)} h, verano ${fmtN(d.summerH)} h (${fd(d.summerStart)} a ${fd(d.summerEnd)})`,c=>{c.rules=JSON.parse(JSON.stringify(d))});
  ui.cfg.hDraft=null;render();toast('Jornada guardada');
};
/* Plantillas compartidas: se añaden los festivos que falten, sin tocar los que ya haya */
const tplMissing=(t,Y)=>{const have=new Set(getCal(Y).holidays.map(h=>h.d));return tplHolidays(t).filter(h=>!have.has(h.d))};
ACT['cfg-tpl']=el=>{
  const t=TEMPLATES.find(x=>x.id===el.dataset.id);if(!t)return;const add=tplMissing(t,ui.year);if(!add.length)return;
  saveCal('Festivos añadidos',`${add.length} festivos de «${t.name}»`,c=>{c.holidays=[...c.holidays,...add].sort((a,b)=>a.d.localeCompare(b.d))});
  toast(add.length+' festivos añadidos');
};
ACT['cfg-copy-rules']=()=>{
  const Y=ui.year,prev=S.calendars[Y-1];if(!prev){toast('No hay calendario configurado en '+(Y-1));return}
  const r=JSON.parse(JSON.stringify(prev.rules));
  const sh=iso=>(Y)+iso.slice(4);r.summerStart=lastMonday(Y,5);r.summerEnd=firstFridaySep(Y);
  saveCal('Jornada copiada',`Reglas de ${Y-1} copiadas a ${Y} (verano recalculado: ${fd(r.summerStart)} a ${fd(r.summerEnd)})`,c=>{c.rules=r});
  ui.cfg.hDraft=null;render();toast('Reglas copiadas. Revisa las fechas de verano.');
};
ACT['cfg-copy-hol']=()=>{
  const Y=ui.year,prev=S.calendars[Y-1];if(!prev){toast('No hay calendario configurado en '+(Y-1));return}
  if(!ui.cfg.confirmCopy){ui.cfg.confirmCopy=true;render();return}
  ui.cfg.confirmCopy=false;
  saveCal('Festivos copiados',`${prev.holidays.length} festivos de ${Y-1} copiados a ${Y} con el mismo día y mes. Pendiente de revisar`,c=>{c.holidays=prev.holidays.map(h=>({d:Y+h.d.slice(4),name:h.name,kind:h.kind,note:'Copiado de '+(Y-1)+': revisar la fecha'})).filter(h=>I(P(h.d))===h.d)});
  render();toast('Festivos copiados: revisa las fechas');
};
ACT['hol-new']=()=>{ui.cfg.holEdit={d:'',name:'',kind:'nacional',note:'',old:null};render()};
ACT['hol-edit']=el=>{const h=getCal(ui.year).holidays.find(x=>x.d===el.dataset.d);ui.cfg.holEdit={...h,old:h.d};render()};
ACT['hol-cancel']=()=>{ui.cfg.holEdit=null;render()};
ACT['hol-save']=()=>{
  const h=ui.cfg.holEdit;if(!h.d||!h.name.trim()){toast('Indica fecha y nombre');return}
  if(yOf(h.d)!==ui.year){toast('La fecha debe ser de '+ui.year);return}
  if(getCal(ui.year).holidays.some(x=>x.d===h.d&&x.d!==h.old)){toast('Ya hay un festivo ese día');return}
  const old=h.old&&getCal(ui.year).holidays.find(x=>x.d===h.old);const n={d:h.d,name:h.name.trim(),kind:h.kind,note:h.note||'',...(old&&old.src&&old.d===h.d?{src:old.src}:{})};
  saveCal(h.old?'Festivo modificado':'Festivo añadido',`${fd(n.d)} · ${n.name} · ${KINDS[n.kind]}`,c=>{c.holidays=[...c.holidays.filter(x=>x.d!==h.old),n].sort((a,b)=>a.d.localeCompare(b.d))});
  ui.cfg.holEdit=null;render();
};
ACT['hol-del']=el=>{
  const d=el.dataset.d;if(ui.cfg.delKey!=='h'+d){ui.cfg.delKey='h'+d;render();return}
  ui.cfg.delKey=null;saveCal('Festivo eliminado',fd(d),c=>{c.holidays=c.holidays.filter(x=>x.d!==d)});render();
};
ACT['ex-edit']=el=>{const x=getCal(ui.year).exceptions.find(e=>e.d===el.dataset.d);ui.cfg.exEdit={...x,old:x.d};render()};
ACT['ex-new']=()=>{ui.cfg.exEdit={d:'',h:7,note:'',old:null};render()};
ACT['ex-cancel']=()=>{ui.cfg.exEdit=null;render()};
ACT['ex-save']=()=>{
  const x=ui.cfg.exEdit;if(!x.d||x.h===''){toast('Indica fecha y horas');return}
  if(yOf(x.d)!==ui.year){toast('La fecha debe ser de '+ui.year);return}
  if(!(+x.h>=0&&+x.h<=24)){toast('Las horas deben estar entre 0 y 24');return}
  const n={d:x.d,h:+x.h,note:x.note||''};
  saveCal(x.old?'Excepción modificada':'Excepción añadida',`${fd(n.d)} · ${fmtN(n.h)} h${n.note?' · '+n.note:''}`,c=>{c.exceptions=[...c.exceptions.filter(e=>e.d!==x.old&&e.d!==n.d),n].sort((a,b)=>a.d.localeCompare(b.d))});
  ui.cfg.exEdit=null;render();
};
ACT['ex-del']=el=>{const d=el.dataset.d;if(ui.cfg.delKey!=='e'+d){ui.cfg.delKey='e'+d;render();return}
  ui.cfg.delKey=null;saveCal('Excepción eliminada',fd(d),c=>{c.exceptions=c.exceptions.filter(x=>x.d!==d)});render()};
/* bolsa */
function ensureYDraft(){if(!ui.cfg.yDraft||ui.cfg.yDraft.Y!==ui.year){const c=S.years[ui.year];ui.cfg.yDraft={Y:ui.year,a:c.a,c:c.c,start:c.start,end:c.end,genMethod:c.genMethod,consume:c.consume,carryExpiry:c.carryExpiry||'',cLink:!!c.cLink}}return ui.cfg.yDraft}
ACT['yr-useprev']=()=>{const p=compute(ui.year-1);if(!p){toast('No hay ejercicio anterior');return}ensureYDraft().c=Math.round(p.final*100)/100;render()};
ACT['yr-save']=()=>{
  const d=ensureYDraft(),Y=ui.year;
  if(d.a===''||d.c===''||d.a<0){toast('Revisa las horas');return}
  if(d.end<d.start){toast('La fecha final es anterior a la inicial');return}
  mutate('Bolsa del ejercicio',`${Y}: asignadas ${fmtN(d.a)} h, arrastre ${fmtN(d.c)} h, generación ${d.genMethod==='linear'?'lineal mensual':'proporcional'}, consumo ${{oldest:'más antiguas primero',current:'ejercicio actual primero',manual:'manual'}[d.consume]}${d.carryExpiry?', caduca el '+fd(d.carryExpiry):''}`,['years'],()=>{
    Object.assign(S.years[Y],{a:+d.a,c:+d.c,start:d.start,end:d.end,genMethod:d.genMethod,consume:d.consume,carryExpiry:d.carryExpiry||null,cLink:!!d.cLink})});
  ui.cfg.yDraft=null;render();toast('Bolsa guardada');
};
ACT['yr-create']=()=>{
  const ys=Object.keys(S.years).map(Number),Y=Math.max(...ys)+1,p=S.years[Y-1],pr=compute(Y-1);
  mutate('Ejercicio creado',`${Y}: copia de la configuración de ${Y-1}; arrastre propuesto ${fmtH(pr?pr.final:0)} (cierre previsto de ${Y-1})`,['years','calendars'],()=>{
    S.years[Y]={a:p.a,c:Math.round((pr?pr.final:0)*100)/100,start:Y+'-01-01',end:Y+'-12-31',genMethod:p.genMethod,consume:p.consume,carryExpiry:null,xl:null,issues:[]};
    if(S.calendars[Y-1]){const r=JSON.parse(JSON.stringify(S.calendars[Y-1].rules));r.summerStart=lastMonday(Y,5);r.summerEnd=firstFridaySep(Y);S.calendars[Y]={configured:false,rules:r,holidays:[],exceptions:[]}}});
  setYear(Y);ui.cfg.yDraft=null;ui.cfg.hDraft=null;render();toast('Ejercicio '+Y+' creado: configura sus festivos');
};
VIEWS.configuracion=()=>{
  const Y=ui.year,c=ui.cfg,cal=getCal(Y),hd=ensureHDraft().r,yd=S.years[Y]?ensureYDraft():null;
  const tabs=[['jornada','Jornada y prioridad'],['festivos','Festivos'],['excepciones','Excepciones'],['bolsa','Bolsa del ejercicio'],['inspector','Inspector de fecha']];
  let body='';
  const hf=(k,l)=>`<label class="f">${l}<input type="number" step="0.25" min="0" max="24" data-f="cfg.h.${k}" value="${hd[k]}"></label>`;
  if(c.tab==='jornada'){
    body=`<section class="panel"><div class="panel-h"><div><h2>Jornada de ${Y}</h2><p class="sub">Las horas de cada tipo de día. Se aplican a todo el ejercicio sin tocar código.</p></div><div class="actions"><button class="btn sm" data-act="cfg-copy-rules">Copiar jornada de ${Y-1}</button></div></div>
     <div class="form">${hf('weekdayH','Lunes a jueves (h)')}${hf('fridayH','Viernes (h)')}${hf('eveH','Víspera de festivo (h)')}${hf('summerH','Periodo de verano (h)')}${hf('weekendH','Sábado y domingo (h)')}${hf('holidayH','Festivo (h)')}
     <label class="f">Inicio del verano<input type="date" data-f="cfg.h.summerStart" value="${hd.summerStart}"></label><label class="f">Fin del verano<input type="date" data-f="cfg.h.summerEnd" value="${hd.summerEnd}"></label></div>
     <h3 style="margin-top:24px">Prioridad de reglas</h3><p class="sub" style="margin-bottom:10px">Si varias reglas coinciden en una fecha, gana la primera de la lista. Desactiva una regla para que no se aplique.</p>
     <div class="rank">${hd.priority.map((k,i)=>`<div class="actions" style="padding:6px 10px"><b style="min-width:24px">${i+1}</b><span style="min-width:180px">${RULE_NAME[k]}</span><button class="btn sm" data-act="cfg-prio" data-i="${i}" data-n="-1" ${i===0?'disabled':''} aria-label="Subir">▲</button><button class="btn sm" data-act="cfg-prio" data-i="${i}" data-n="1" ${i===hd.priority.length-1?'disabled':''} aria-label="Bajar">▼</button><button class="btn sm" data-act="cfg-prio-toggle" data-k="${k}">Desactivar</button></div>`).join('')}
     ${PRIORITY.filter(k=>!hd.priority.includes(k)).map(k=>`<div class="actions" style="padding:6px 10px;opacity:.6"><b style="min-width:24px">—</b><span style="min-width:180px">${RULE_NAME[k]} (desactivada)</span><button class="btn sm" data-act="cfg-prio-toggle" data-k="${k}">Activar</button></div>`).join('')}</div>
     <div class="actions" style="margin-top:18px"><button class="btnp" data-act="cfg-save-rules">Guardar jornada</button></div>
     ${cal.configured?'':'<p class="note">Este ejercicio aún no está configurado. Al guardar quedará marcado como configurado.</p>'}</section>`;
  }else if(c.tab==='festivos'){
    const h=c.holEdit,prev=S.calendars[Y-1];
    body=`${h?`<section class="panel"><h2>${h.old?'Editar festivo':'Añadir festivo'}</h2><div class="form" style="margin-top:12px"><label class="f">Fecha<input type="date" data-f="cfg.hol.d" value="${h.d}"></label><label class="f">Nombre<input type="text" data-f="cfg.hol.name" value="${esc(h.name)}"></label>
      <label class="f">Clasificación<select data-f="cfg.hol.kind">${Object.entries(KINDS).filter(([k])=>k!=='particular').map(([k,l])=>`<option value="${k}" ${k===h.kind?'selected':''}>${l}</option>`).join('')}</select></label><label class="f">Nota<input type="text" data-f="cfg.hol.note" value="${esc(h.note||'')}"></label></div>
      <div class="actions" style="margin-top:14px"><button class="btnp" data-act="hol-save">Guardar</button><button class="btn2" data-act="hol-cancel">Cancelar</button></div></section>`:''}
     <section class="panel"><div class="panel-h"><div><h2>Festivos de ${Y}</h2><p class="sub">Nacionales, autonómicos de Navarra, locales de Pamplona, extraordinarios y de empresa. Las fechas no se trasladan solas de un año a otro.</p></div><div class="actions"><button class="btnp sm" data-act="hol-new">Añadir festivo</button>${TEMPLATES.filter(t=>t.year===Y&&tplMissing(t,Y).length).map(t=>`<button class="btn sm" data-act="cfg-tpl" data-id="${esc(t.id)}">Añadir festivos oficiales · ${esc(t.region)} (${tplMissing(t,Y).length})</button>`).join('')}${prev?`<button class="btn sm" data-act="cfg-copy-hol">${c.confirmCopy?'Confirmar copia (revisar después)':'Copiar festivos de '+(Y-1)}</button>`:''}</div></div>
     ${!cal.configured?`<div class="alert" style="margin-bottom:14px"><b>!</b><span>Sin festivos configurados en ${Y}. Añádelos para que el calendario y las horas sean correctos.</span></div>`:''}
     ${cal.holidays.length?`<div class="scroll"><table style="min-width:760px"><thead><tr><th>Fecha</th><th>Festivo</th><th>Clasificación</th><th>Nota y fuente</th><th></th></tr></thead><tbody>${cal.holidays.map(h=>`<tr><td>${fdl(h.d)} ${h.d.slice(0,4)}</td><td><b>${esc(h.name)}</b></td><td>${esc(KINDS[h.kind]||h.kind)}</td><td>${esc(h.note||'')}${srcHtml(h)}</td><td><div class="actions"><button class="btn sm" data-act="hol-edit" data-d="${h.d}">Editar</button><button class="btn sm bad" data-act="hol-del" data-d="${h.d}">${c.delKey==='h'+h.d?'Confirmar':'Eliminar'}</button></div></td></tr>`).join('')}</tbody></table></div>`:'<p class="sub">No hay festivos registrados.</p>'}</section>`;
  }else if(c.tab==='excepciones'){
    const x=c.exEdit;
    body=`${x?`<section class="panel"><h2>${x.old?'Editar excepción':'Nueva excepción de jornada'}</h2><div class="form" style="margin-top:12px"><label class="f">Fecha<input type="date" data-f="cfg.ex.d" value="${x.d}"></label><label class="f">Horas de ese día<input type="number" step="0.25" min="0" max="24" data-f="cfg.ex.h" value="${x.h}"></label><label class="f full">Motivo<input type="text" data-f="cfg.ex.note" value="${esc(x.note||'')}"></label></div>
      ${x.d?`<div class="msg" style="margin-top:12px">Ahora mismo esa fecha tiene <b>${fmtH(dayInfo(x.d).h)}</b> (${esc(dayInfo(x.d).label)}).</div>`:''}
      <div class="actions" style="margin-top:14px"><button class="btnp" data-act="ex-save">Guardar</button><button class="btn2" data-act="ex-cancel">Cancelar</button></div></section>`:''}
     <section class="panel"><div class="panel-h"><div><h2>Excepciones de ${Y}</h2><p class="sub">Cambian las horas de una fecha concreta y tienen la máxima prioridad por defecto: por ejemplo, un día de 8,25 h que pasa a 7 h o una jornada especial.</p></div><button class="btnp sm" data-act="ex-new">Nueva excepción</button></div>
     ${cal.exceptions.length?`<div class="scroll"><table style="min-width:520px"><thead><tr><th>Fecha</th><th class="r">Horas</th><th>Motivo</th><th></th></tr></thead><tbody>${cal.exceptions.map(e=>`<tr><td>${fdl(e.d)} ${e.d.slice(0,4)}</td><td class="r"><b>${fmtN(e.h)}</b></td><td>${esc(e.note||'')}</td><td><div class="actions"><button class="btn sm" data-act="ex-edit" data-d="${e.d}">Editar</button><button class="btn sm bad" data-act="ex-del" data-d="${e.d}">${c.delKey==='e'+e.d?'Confirmar':'Eliminar'}</button></div></td></tr>`).join('')}</tbody></table></div>`:'<p class="sub">No hay excepciones.</p>'}</section>`;
  }else if(c.tab==='bolsa'){
    const pv=compute(Y-1);
    body=yd?`<section class="panel"><div class="panel-h"><div><h2>Bolsa de ${Y}</h2><p class="sub">Cada ejercicio tiene su configuración. El saldo inicial total es la suma de las horas asignadas y las arrastradas.</p></div><button class="btn sm" data-act="yr-create">Crear ejercicio ${Math.max(...Object.keys(S.years).map(Number))+1}</button></div>
     <div class="form"><label class="f">Horas asignadas al ejercicio<input type="number" step="0.01" data-f="cfg.yr.a" value="${yd.a}"></label><label class="f">Horas arrastradas del anterior<input type="number" step="0.01" data-f="cfg.yr.c" value="${yd.c}"></label>
     <label class="f">Saldo inicial total<input type="text" value="${fmtN((+yd.a||0)+(+yd.c||0))} h" disabled></label>
     <label class="f">Inicio del ejercicio<input type="date" data-f="cfg.yr.start" value="${yd.start}"></label><label class="f">Fin del ejercicio<input type="date" data-f="cfg.yr.end" value="${yd.end}"></label>
     <label class="f">Generación de horas<select data-f="cfg.yr.genMethod"><option value="prop" ${yd.genMethod==='prop'?'selected':''}>Proporcional al tiempo transcurrido</option><option value="linear" ${yd.genMethod==='linear'?'selected':''}>Reparto lineal mensual (1/12 al cerrar cada mes)</option></select></label>
     <label class="f">Consumo del saldo<select data-f="cfg.yr.consume"><option value="oldest" ${yd.consume==='oldest'?'selected':''}>Primero las horas más antiguas</option><option value="current" ${yd.consume==='current'?'selected':''}>Primero las del ejercicio actual</option><option value="manual" ${yd.consume==='manual'?'selected':''}>Selección manual por periodo</option></select></label>
     <label class="ck full"><input type="checkbox" data-f="cfg.yr.cLink" ${yd.cLink?'checked':''}> Arrastre = saldo final del ejercicio anterior (se actualiza solo; ${S.years[ui.year-1]?'saldo de '+(ui.year-1)+': '+fmtH(Math.max(0,(compute(ui.year-1)||{final:0}).final)):'no hay ejercicio anterior'})</label>
     <label class="f">Caducidad del arrastre (opcional)<input type="date" data-f="cfg.yr.carryExpiry" value="${yd.carryExpiry||''}"></label></div>
     ${pv?`<div class="msg" style="margin-top:14px">Cierre previsto de ${Y-1}: <b>${fmtH(pv.final)}</b>${Math.abs(pv.final-yd.c)>0.01?` · distinto del arrastre indicado (${fmtH(yd.c)}). <button class="btn sm" data-act="yr-useprev">Usar el cierre previsto</button>`:' · coincide con el arrastre.'}</div>`:''}
     <div class="actions" style="margin-top:16px"><button class="btnp" data-act="yr-save">Guardar bolsa</button></div></section>`:'<section class="panel"><p class="sub">Este ejercicio no existe.</p></section>';
  }else{
    const d=c.date||todayIso(),inf=dayInfo(d),pm=permitAt(d);
    body=`<section class="panel"><h2>Inspector de fecha</h2><p class="sub" style="margin-bottom:14px">Muestra qué regla determina las horas de cualquier fecha y qué otras coinciden.</p>
     <div class="form"><label class="f">Fecha<input type="date" data-f="cfg.date" value="${d}"></label></div>
     <div class="prev" style="margin-top:14px"><div class="row"><span>Día <b>${DIAS[inf.wd]}</b></span><span>Horas <b>${fmtN(inf.h)}</b></span><span>Regla que decide <b>${esc(inf.label)}</b></span></div>
     ${inf.others.length?`<div class="note" style="margin:0">Otras reglas que coinciden y quedan descartadas por prioridad: ${esc(inf.others.join(', '))}.</div>`:'<div class="note" style="margin:0">Ninguna otra regla coincide.</div>'}
     ${pm?`<div class="alert"><b>!</b><span>Hay un permiso este día (${esc(pm.type)}): como vacaciones consumiría 0 h.</span></div>`:''}${!inf.configured?'<div class="note" style="margin:0">Calendario sin configurar para este año.</div>':''}</div></section>`;
  }
  return head('Configuración laboral','Calendario y reglas')+`<div class="tabs">${tabs.map(([k,l])=>`<button data-act="cfg-tab" data-t="${k}" aria-pressed="${c.tab===k}">${l}</button>`).join('')}</div>`+body;
};
