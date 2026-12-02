/* ============ Calendario ============ */
const srcList=h=>(h&&h.src||[]).map(k=>SRCREF[k]).filter(Boolean);
const srcLinks=l=>l.map(x=>x.u&&/^https:\/\//.test(x.u)?`<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a>`:esc(x.t)).join('<br>');
const srcHtml=h=>{const l=srcList(h);return l.length?`<div class="note" style="margin:4px 0 0"><b>Fuente</b><br>${srcLinks(l)}</div>`:''};
/* En el panel del día: las fuentes van plegadas para no llenar la pantalla */
const srcFold=h=>{const l=srcList(h);return l.length?`<details class="srcs"><summary>Fuentes (${l.length})</summary><div class="note">${srcLinks(l)}</div></details>`:''};
function dayCell(iso,big,o){
  o=o||{};
  const inf=dayInfo(iso),pm=permitAt(iso),vc=vacAt(iso),t=todayIso();
  const sel=(o.sel||ui.cal.sel).includes(iso),act=o.act||'day',mk=o.mark&&o.mark[iso]||'',red=o.reduce&&o.reduce[iso]||0;
  let bars='';
  if(vc||pm){
    const vcls=vc?(vc.confirmed&&iso<t?'bd':vc.status==='appr'||vc.status==='done'?'ba':vc.status==='req'?'bq':'bp'):'';
    bars=`<span class="bar">${vc?`<i class="${vcls}"></i>`:''}${pm?'<i class="bm"></i>':''}</span>`;
  }
  const title=`${fdl(iso)} · ${fmtN(inf.h)} h · ${inf.label}${mk?' · '+(o.markLabel||'propuesta')+(red?': reducir '+fmtN(red)+' h':''):''}${vc?' · vacaciones '+(STATUS[vc.status]||''):''}${pm?' · permiso':''}`;
  const hol=inf.hol?inf.hol.name:'';
  return `<button type="button" class="day c-${inf.type}${iso===t?' today':''}${sel?' sel':''}${mk?' mk':''}${red?' red':''}" data-act="${act}" data-d="${iso}" title="${esc(title)}" aria-label="${esc(title)}" aria-pressed="${sel}">${+iso.slice(8)}${red?`<span class="rh">−${fmtN(red)} h</span>`:''}${big?`<small>${inf.type==='we'&&!hol?'':fmtN(inf.h)+' h'}${hol?'<span class="hn"><br>'+esc(hol)+'</span>':''}</small>`:''}${bars}</button>`;
}
function monthHtml(Y,m,big,o){
  const first=`${Y}-${String(m+1).padStart(2,'0')}-01`,n=new Date(Date.UTC(Y,m+1,0)).getUTCDate(),off=wdOf(first);
  let h=DS.map(d=>`<div class="dh">${d}</div>`).join('');
  for(let i=0;i<off;i++)h+='<span class="day e"></span>';
  for(let d=1;d<=n;d++)h+=dayCell(`${Y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`,big,o);
  return `<div class="mini"><h4>${MESF[m]} ${Y}</h4><div class="mgrid">${h}</div></div>`;
}
function selSummary(){
  const sel=[...ui.cal.sel].sort();if(!sel.length)return null;
  const hrs=sel.reduce((t,d)=>t+effH(d),0),lab=sel.filter(d=>effH(d)>0).length,permD=sel.filter(d=>permitAt(d)).length;
  return{sel,s:sel[0],e:sel[sel.length-1],hrs,lab,permD,nat:sel.length};
}
function dayPanel(){
  const sm=selSummary();
  if(!sm)return `<div class="panel"><h3>Selecciona un día</h3><p class="sub">Pulsa un día para ver su jornada. Con Mayús o el modo rango puedes elegir varios y crear un periodo.</p></div>`;
  if(sm.nat===1){
    const d=sm.s,inf=dayInfo(d),pm=permitAt(d),vc=vacAt(d),dt=new Date(P(d));
    return `<div class="panel"><div class="eyebrow">Detalle del día</div><h3 style="font-size:18px">${DIAS[inf.wd]} ${dt.getUTCDate()} de ${MESF[dt.getUTCMonth()]} de ${dt.getUTCFullYear()}</h3>
    <dl><dt>Jornada</dt><dd><b>${fmtN(inf.h)} h</b> · ${inf.type==='fest'?'Festivo':inf.type==='we'?'Sin jornada':inf.type==='h825'?'Jornada de 8,25 h':inf.type==='h7'?'Jornada de 7 h':'Jornada especial'}</dd>
    <dt>Regla</dt><dd>${esc(inf.label)}${inf.others.length?`<div class="note clamp" title="${esc('También coincide: '+inf.others.join(', ')+'. Prevalece por prioridad.')}" style="margin:2px 0 0">También coincide: ${esc(inf.others.join(', '))}. Prevalece por prioridad.</div>`:''}</dd>
    ${inf.hol?`<dt>Festivo</dt><dd><b>${esc(inf.hol.name)}</b> · ${esc(KINDS[inf.hol.kind]||inf.hol.kind)}${inf.hol.note?`<div class="note clamp" title="${esc(inf.hol.note)}" style="margin:2px 0 0">${esc(inf.hol.note)}</div>`:''}${srcFold(inf.hol)}</dd>`:''}
    <dt>Vacaciones</dt><dd>${vc?`${esc(vc.desc||'Periodo')} · ${fd(vc.s)}→${fd(vc.e)} · ${statusOf(vc)[1]}`:'—'}</dd>
    <dt>Permiso</dt><dd>${pm?esc(pm.type):'—'}</dd>
    <dt>Si fuese vacaciones</dt><dd><b>${fmtN(effH(d))} h</b>${pm?' (cubierto por permiso)':''}${vc?' (ya incluido en un periodo)':''}</dd></dl>
    ${!inf.configured?'<p class="note">Calendario sin configurar: no hay festivos registrados para este año.</p>':''}
    <div class="actions" style="margin-top:12px"><button class="btnp sm" data-act="cal-create-vac">Crear periodo</button><button class="btn2 sm" data-act="cal-edit-day">Editar jornada</button><button class="btn sm" data-act="cal-clear">Limpiar</button></div></div>`;
  }
  return `<div class="panel"><div class="eyebrow">Selección</div><h3 style="font-size:18px">${sm.nat} días · ${fd(sm.s)} → ${fd(sm.e)}</h3>
   <dl><dt>Horas</dt><dd><b>${fmtH(sm.hrs)}</b> si se toman como vacaciones</dd><dt>Laborables</dt><dd>${sm.lab}</dd><dt>Sin consumo</dt><dd>${sm.nat-sm.lab} (fines de semana, festivos o permisos)</dd>${sm.permD?`<dt>Permiso</dt><dd>${sm.permD} día(s) cubiertos</dd>`:''}</dl>
   <div class="actions" style="margin-top:12px"><button class="btnp sm" data-act="cal-create-vac">Crear periodo de vacaciones</button><button class="btn2 sm" data-act="cal-create-perm">Crear permiso</button><button class="btn sm" data-act="cal-clear">Limpiar</button></div></div>`;
}
VIEWS.calendario=()=>{
  const Y=ui.year,c=ui.cal,cal=getCal(Y);
  const nav=c.mode==='month'?`<span class="mnav"><button class="btn sm" data-act="cal-m" data-n="-1" aria-label="Mes anterior">‹</button><b style="min-width:110px;text-align:center">${MESF[c.month]} ${Y}</b><button class="btn sm" data-act="cal-m" data-n="1" aria-label="Mes siguiente">›</button></span>`:'';
  return head('Calendario',cal.configured?'Calendario laboral configurado':'Calendario sin configurar',
   `<div class="tabs" style="margin:0"><button data-act="cal-mode" data-m="year" aria-pressed="${c.mode==='year'}">Año</button><button data-act="cal-mode" data-m="month" aria-pressed="${c.mode==='month'}">Mes</button></div>`)+
  `<section><div class="legcal"><span><i style="background:var(--c825)"></i>8,25 h</span><span><i style="background:var(--c7)"></i>7 h</span><span><i style="background:var(--cfe)"></i>Festivo</span><span><i style="background:var(--cwe)"></i>Fin de semana</span>
   <span><i class="b bp"></i>Vacaciones planificadas</span><span><i class="b bq"></i>Solicitadas</span><span><i class="b ba"></i>Aprobadas</span><span><i class="b bd"></i>Disfrutadas</span><span><i class="b bm"></i>Permiso</span></div>
   <div class="actions" style="margin-bottom:16px"><button class="btn sm" data-act="exp-cal-pdf" title="Descargar el calendario del año para imprimir">Calendario en PDF</button><label class="ck"><input type="checkbox" data-f="cal.range" ${c.range?'checked':''}> Modo rango (pulsa inicio y fin)</label>${nav}</div>
   ${!cal.configured?`<div class="alert" style="margin-bottom:16px"><b>!</b><span>El calendario de ${Y} no está configurado: se aplican las reglas base sin festivos. <a href="#configuracion" data-v="configuracion">Configurar</a></span></div>`:''}
   <div class="calwrap"><div class="months ${c.mode==='month'?'big':''}">${c.mode==='month'?monthHtml(Y,c.month,true):Array.from({length:12},(_,m)=>monthHtml(Y,m,false)).join('')}</div><div class="sidepanel${ui.cal.sel.length?' has-sel':''}">${dayPanel()}</div></div></section>`;
};
FIELD.cal=(k,v)=>{ui.cal[k]=v;ui.cal.anchor=null};
ACT['cal-mode']=el=>{ui.cal.mode=el.dataset.m;render()};
ACT['cal-m']=el=>{let m=ui.cal.month+ +el.dataset.n;if(m<0)m=11;if(m>11)m=0;ui.cal.month=m;render()};
ACT.day=(el,e)=>{
  const d=el.dataset.d,c=ui.cal;
  if((e.shiftKey||c.range)&&c.anchor&&c.anchor!==d){const a=[c.anchor,d].sort();c.sel=listDays(a[0],a[1]);c.anchor=c.range?null:c.anchor}
  else if(e.ctrlKey||e.metaKey){c.sel=c.sel.includes(d)?c.sel.filter(x=>x!==d):[...c.sel,d];c.anchor=d}
  else{c.sel=[d];c.anchor=d}
  const sc=window.scrollY;render();window.scrollTo(0,sc);
};
ACT['cal-clear']=()=>{ui.cal.sel=[];ui.cal.anchor=null;render()};
ACT['cal-create-vac']=()=>{const sm=selSummary();if(!sm)return;newVacDraft({s:sm.s,e:sm.e});go('vacaciones')};
ACT['cal-create-perm']=()=>{const sm=selSummary();if(!sm)return;newPermDraft({s:sm.s,e:sm.e});ui.per.tab='registros';go('permisos')};
ACT['cal-edit-day']=()=>{const sm=selSummary();if(!sm)return;ui.cfg.tab='excepciones';ui.cfg.exEdit={d:sm.s,h:effH(sm.s),note:''};ui.cfg.date=sm.s;go('configuracion')};

/* Pulsar fuera del calendario y del panel, o Escape, limpia la selección (día suelto o rango) */
document.addEventListener('click',e=>{
  if(ui.view!=='calendario'||(!ui.cal.sel.length&&!ui.cal.anchor))return;
  if(e.target.closest('.day,.sidepanel,.ck,.mnav,.tabs,.tabbar,.sheet,.scrim,.menu,.mebtn,.toast,.banner'))return;
  ACT['cal-clear']();
});
addEventListener('keydown',e=>{if(e.key==='Escape'&&ui.view==='calendario'&&(ui.cal.sel.length||ui.cal.anchor))ACT['cal-clear']()});
