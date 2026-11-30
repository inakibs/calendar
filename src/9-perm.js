/* ============ Permisos ============ */
const PSTATUS={plan:'Previsto',req:'Solicitado',appr:'Aprobado',done:'Disfrutado',cancel:'Cancelado'};
const UNITS={natural:'Días naturales',laborable:'Días laborables',horas:'Horas'};
const BOE='https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430';
function newPermDraft(o){
  const c=S.catalog[0]||{};o=o||{};
  ui.per.editing='new';
  const a=c.id?applied(c):{};ui.per.draft={catalogId:c.id||'',type:c.name||'',legal:a.dur||c.dur||'',agreed:a.dur||c.dur||'',agreedN:'',segs:[{s:o.s||'',e:o.e||''}],unit:a.unit||c.unit||'natural',crit:c.crit||'',continuous:true,status:'plan',docs:'',docsOk:false,hours:'',notes:''};
}
/* ── Duelo: parentesco, desplazamiento y fecha del fallecimiento ── */
const catOf=id=>S.catalog.find(c=>c.id===id);
const isDuelo=d=>d.catalogId==='fallecimiento'&&!!(catOf('fallecimiento')||{}).norma;
const factDay=d=>d.factDate||((d.segs||[])[0]||{}).s||todayIso();
const dueloOf=d=>isDuelo(d)?dueloRule(factDay(d),d.kin,!!d.travel):null;
/* Pone en el borrador lo que marca la regla; solo cuando cambia, para no pisar lo escrito a mano */
function applyDuelo(d,before){
  const r=dueloOf(d);if(!r||JSON.stringify(r)===JSON.stringify(before))return false;
  Object.assign(d,{legal:r.legal,agreed:r.agreed,agreedN:r.n,unit:r.unit,crit:r.crit});return true;
}
function normaWarns(d){
  const out=[],c=catOf(d.catalogId),s=((d.segs||[])[0]||{}).s;
  if(!c||!c.norma)return out;
  if(c.id==='ayuda-morir'){if(s&&s<c.norma)out.push(['!','Este permiso existe desde el '+fd(c.norma)+'.']);else out.push(['i',RDL42_AVISO+'.']);return out}
  if(!isDuelo(d))return out;
  const r=dueloOf(d);
  if(!r)return[['i','Elige el parentesco para calcular los días que corresponden.']];
  out.push(['i',r.note+(r.nueva?' '+RDL42_AVISO+'.':'')]);
  if(d.factDate&&s){
    if(s<d.factDate)out.push(['!','El permiso empieza antes de la fecha del fallecimiento.']);
    else if(r.nueva&&s>addD(d.factDate,28))out.push(['!','El permiso debe empezar dentro de las 4 semanas siguientes al fallecimiento (hasta el '+fd(addD(d.factDate,28))+').']);
  }
  return out;
}
function dueloFields(d){
  if(!isDuelo(d))return'';
  return `<label class="f full">Parentesco con la persona fallecida<select data-f="per.kin"><option value="">Elige el parentesco…</option>${Object.entries(KIN).map(([k,l])=>`<option value="${k}" ${k===d.kin?'selected':''}>${l}</option>`).join('')}</select></label>
   <label class="f">Fecha del fallecimiento<input type="date" data-f="per.factDate" value="${d.factDate||''}"><span class="note" style="margin:0">Si la dejas vacía se usa la fecha inicial.</span></label>
   ${d.kin==='resto'?`<label class="ck"><input type="checkbox" data-f="per.travel" ${d.travel?'checked':''}> Necesito desplazarme</label>`:''}`;
}
function permDur(pm){
  const st=permitStats(pm);
  if(pm.unit==='horas')return pm.hours===''||pm.hours==null?'—':fmtN(+pm.hours)+' h';
  return pm.unit==='laborable'?st.lab+' días laborables':st.nat+' días naturales';
}
function permPreview(){
  const d=ui.per.draft;if(!d)return'';
  const st=permitStats(d),errs=[],warns=[];
  d.segs.forEach((g,i)=>{if(!g.s||!g.e)errs.push('Tramo '+(i+1)+': indica fechas inicial y final.');else if(g.e<g.s)errs.push('Tramo '+(i+1)+': la fecha final es anterior a la inicial.')});
  if(d.unit==='natural'&&d.agreedN!==''&&+d.agreedN>0&&st.nat!==+d.agreedN)warns.push('Los '+st.nat+' días naturales no coinciden con la duración reconocida ('+d.agreedN+').');
  if(d.unit==='laborable'&&d.agreedN!==''&&+d.agreedN>0&&st.lab!==+d.agreedN)warns.push('Los '+st.lab+' días laborables no coinciden con la duración reconocida ('+d.agreedN+').');
  const days=new Set(st.days);
  const ov=S.periods.filter(p=>p.s&&p.status!=='cancel'&&st.days.some(x=>x>=p.s&&x<=p.e));
  if(ov.length)warns.push('Se solapa con vacaciones ('+ov.map(p=>fd(p.s)+(p.s===p.e?'':' a '+fd(p.e))).join(', ')+'). Los días del permiso no consumen vacaciones, así que no se cuentan dos veces.');
  const we=st.days.filter(x=>dayInfo(x).h===0).length;
  const cat=S.catalog.find(c=>c.id===d.catalogId),nw=normaWarns(d);
  nw.filter(w=>w[0]==='!').forEach(w=>warns.push(w[1]));
  return `<div class="prev"><div class="row"><span>Días naturales <b>${st.nat}</b></span><span>Días laborables <b>${st.lab}</b></span><span>Duración (${UNITS[d.unit]}) <b>${permDur(d)}</b></span><span>Consumo vacacional <b>0 h</b></span></div>
   <div class="note" style="margin:0">Cubre ${fmtH(st.cover)} de jornada en ${st.lab} días laborables sin gastar vacaciones. ${we} día(s) sin jornada (fin de semana o festivo) quedan incluidos dentro del permiso.</div>
   ${errs.map(t=>`<div class="alert bad"><b>✕</b><span>${esc(t)}</span></div>`).join('')}${warns.map(t=>`<div class="alert"><b>!</b><span>${esc(t)}</span></div>`).join('')}${nw.filter(w=>w[0]==='i').map(w=>`<div class="msg">${esc(w[1])}</div>`).join('')}
   ${cat&&cat.crit?`<div class="note" style="margin:0">Criterio de cómputo del catálogo: ${esc(cat.crit)}.</div>`:''}</div>`;
}
function permForm(){
  const d=ui.per.draft;
  return `<section class="panel" id="permForm"><div class="panel-h"><h2>${d.id?'Editar permiso':'Nuevo permiso'}</h2></div>
  <div class="form">
   <label class="f full">Tipo de permiso<select data-f="per.catalogId">${S.catalog.map(c=>`<option value="${esc(c.id)}" ${c.id===d.catalogId?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
   ${dueloFields(d)}
   <label class="f">Duración legal de referencia<input type="text" data-f="per.legal" value="${esc(d.legal)}"></label>
   <label class="f">Duración reconocida (convenio o empresa)<input type="text" data-f="per.agreed" value="${esc(d.agreed)}"></label>
   <label class="f">Duración reconocida (número)<input type="number" step="0.25" data-f="per.agreedN" value="${d.agreedN}" placeholder="Opcional"></label>
   <label class="f">Unidad<select data-f="per.unit">${Object.entries(UNITS).map(([k,l])=>`<option value="${k}" ${k===d.unit?'selected':''}>${l}</option>`).join('')}</select></label>
   ${d.unit==='horas'?`<label class="f">Horas del permiso<input type="number" step="0.25" data-f="per.hours" value="${d.hours}"></label>`:''}
   <label class="f">Estado<select data-f="per.status">${Object.entries(PSTATUS).map(([k,l])=>`<option value="${k}" ${k===d.status?'selected':''}>${l}</option>`).join('')}</select></label>
   <label class="f full">Criterio de cómputo<input type="text" data-f="per.crit" value="${esc(d.crit)}"></label>
   <div class="full"><label class="ck" style="margin-bottom:10px"><input type="checkbox" data-f="per.continuous" ${d.continuous?'checked':''}> Disfrute continuo (desmárcalo si se puede fraccionar en varios tramos)</label>
    ${d.segs.map((g,i)=>`<div class="form" style="margin-bottom:8px"><label class="f">${d.continuous?'Fecha inicial':'Tramo '+(i+1)+' · inicio'}<input type="date" data-f="per.seg.${i}.s" value="${g.s}"></label><label class="f">${d.continuous?'Fecha final':'Tramo '+(i+1)+' · fin'}<input type="date" data-f="per.seg.${i}.e" value="${g.e}"></label>${!d.continuous&&d.segs.length>1?`<div style="align-self:end"><button class="btn sm bad" data-act="per-segdel" data-i="${i}">Quitar tramo</button></div>`:''}</div>`).join('')}
    ${!d.continuous?`<button class="btn sm" data-act="per-segadd">Añadir tramo</button>`:''}</div>
   <label class="f full">Documentación justificativa<input type="text" data-f="per.docs" value="${esc(d.docs)}" placeholder="Ej.: libro de familia, certificado de matrimonio"></label>
   <label class="ck full"><input type="checkbox" data-f="per.docsOk" ${d.docsOk?'checked':''}> Documentación entregada</label>
   <label class="f full">Observaciones<textarea data-f="per.notes">${esc(d.notes)}</textarea></label></div>
  <div id="permPrev" style="margin:16px 0">${permPreview()}</div>
  <div class="actions"><button class="btnp" data-act="per-save">Guardar</button><button class="btn2" data-act="per-cancel">Cancelar edición</button></div></section>`;
}
FIELD.per=(k,v,el)=>{
  const d=ui.per.draft;if(!d)return;let full=el.tagName==='SELECT'||el.type==='checkbox';
  const before=dueloOf(d);
  if(k==='catalogId'){const c=S.catalog.find(x=>x.id===v);d.catalogId=v;delete d.kin;delete d.travel;delete d.factDate;if(c){const a=applied(c);d.type=c.name;d.legal=a.dur;d.agreed=a.dur;d.agreedN='';d.unit=a.unit;d.crit=c.crit}}
  else if(k.startsWith('seg.')){const[,i,f]=k.split('.');d.segs[+i][f]=v;if(f==='s'&&v&&!d.segs[+i].e)d.segs[+i].e=v;full=f==='s';applyDuelo(d,before)}
  else if(k==='kin'||k==='travel'){d[k]=v;applyDuelo(d,before)}
  /* la fecha se escribe por partes: se actualizan los campos sin volver a pintar el formulario */
  else if(k==='factDate'){d.factDate=v;full=false;if(applyDuelo(d,before))['legal','agreed','agreedN','unit','crit'].forEach(f=>{const x=$(`[data-f="per.${f}"]`);if(x)x.value=d[f]})}
  else if(k==='continuous'){d.continuous=v;if(v)d.segs=[d.segs[0]||{s:'',e:''}]}
  else d[k]=v;
  if(full){const sc=window.scrollY;render();window.scrollTo(0,sc)}else{const p=$('#permPrev');if(p)p.innerHTML=permPreview()}
};
ACT['per-segadd']=()=>{ui.per.draft.segs.push({s:'',e:''});render()};
ACT['per-segdel']=el=>{ui.per.draft.segs.splice(+el.dataset.i,1);render()};
ACT['per-new']=()=>{newPermDraft();render();$('#permForm')?.scrollIntoView({block:'start'})};
ACT['per-edit']=el=>{const p=S.permits.find(x=>x.id===el.dataset.id);if(!p)return;ui.per.editing=p.id;ui.per.draft=JSON.parse(JSON.stringify(p));render();$('#permForm')?.scrollIntoView({block:'start'})};
ACT['per-cancel']=()=>{ui.per.editing=null;ui.per.draft=null;render()};
ACT['per-save']=()=>{
  const d=ui.per.draft;if(!d)return;
  const bad=d.segs.find(g=>!g.s||!g.e||g.e<g.s);if(bad){toast('Revisa las fechas del permiso');return}
  if(!d.type){toast('Elige el tipo de permiso');return}
  const p={...d,id:d.id||uid(),segs:d.segs.filter(g=>g.s&&g.e).sort((a,b)=>a.s.localeCompare(b.s))};
  const isNew=!d.id;
  mutate(isNew?'Nuevo permiso':'Permiso modificado',`${p.type} · ${p.segs.map(g=>fd(g.s)+' a '+fd(g.e)).join(', ')} · ${permDur(p)} · 0 h de vacaciones`,['permits'],()=>{S.permits=isNew?[...S.permits,p]:S.permits.map(x=>x.id===p.id?p:x)});
  ui.per.editing=null;ui.per.draft=null;render();toast('Permiso guardado');
};
ACT['per-del']=el=>{
  if(ui.per.delId!==el.dataset.id){ui.per.delId=el.dataset.id;render();return}
  const p=S.permits.find(x=>x.id===el.dataset.id);ui.per.delId=null;
  mutate('Permiso eliminado',p.type,['permits'],()=>{S.permits=S.permits.filter(x=>x.id!==p.id)});
};
ACT['per-toggle']=el=>{const p=S.permits.find(x=>x.id===el.dataset.id);const c=p.status!=='cancel';
  mutate(c?'Permiso cancelado':'Permiso restaurado',p.type,['permits'],()=>{p.status=c?'cancel':'plan'})};
ACT['per-tab']=el=>{ui.per.tab=el.dataset.t;render()};
ACT['cat-unify']=()=>{if(ui.per.delId!=='unify'){ui.per.delId='unify';render();return}
  ui.per.delId=null;mutate('Catálogo de permisos','Duelo por fallecimiento unificado con las reglas del RDL 42/2026',['catalog','permits','meta'],()=>unifyDuelo(S))};
/* catálogo */
function newCatDraft(){ui.per.cat='new';ui.per.catDraft={id:uid(),name:'',legal:'',dur:'',unit:'natural',crit:'',url:BOE,verified:todayIso(),notes:'',quotaHours:null,isNew:true}}
FIELD.cat=(k,v,el)=>{const d=ui.per.catDraft;if(d)d[k]=v};
ACT['cat-new']=()=>{newCatDraft();render()};
ACT['cat-edit']=el=>{const c=S.catalog.find(x=>x.id===el.dataset.id);ui.per.cat=c.id;ui.per.catDraft={...c};render()};
ACT['cat-cancel']=()=>{ui.per.cat=null;ui.per.catDraft=null;render()};
ACT['cat-save']=()=>{const d=ui.per.catDraft;if(!d.name.trim()){toast('Indica el nombre del permiso');return}
  const c={...d};delete c.isNew;if(c.quotaHours===''||c.quotaHours==null)c.quotaHours=null;
  const old=catOf(c.id);if(old&&old.norma&&['dur','unit','crit','legal'].some(k=>String(old[k]??'')!==String(c[k]??'')))delete c.norma; /* pasa a ser una versión propia */
  mutate('Catálogo de permisos',(d.isNew?'Alta: ':'Modificado: ')+c.name,['catalog'],()=>{S.catalog=d.isNew?[...S.catalog,c]:S.catalog.map(x=>x.id===c.id?c:x)});
  ui.per.cat=null;ui.per.catDraft=null;render()};
ACT['cat-del']=el=>{if(ui.per.delId!==el.dataset.id){ui.per.delId=el.dataset.id;render();return}
  const c=S.catalog.find(x=>x.id===el.dataset.id);ui.per.delId=null;
  mutate('Catálogo de permisos','Eliminado: '+c.name,['catalog'],()=>{S.catalog=S.catalog.filter(x=>x.id!==c.id)})};
VIEWS.permisos=()=>{
  const t=ui.per.tab,Y=ui.year;
  const tabs=`<div class="tabs"><button data-act="per-tab" data-t="registros" aria-pressed="${t==='registros'}">Registros</button><button data-act="per-tab" data-t="catalogo" aria-pressed="${t==='catalogo'}">Catálogo legal</button></div>`;
  let body='';
  if(t==='registros'){
    const list=[...S.permits].sort((a,b)=>((a.segs[0]||{}).s||'').localeCompare((b.segs[0]||{}).s||''));
    const quota=S.catalog.filter(c=>c.quotaHours);
    body=!list.length&&!ui.per.editing?emptyBox('doc','No has registrado permisos','Los permisos no descuentan horas de vacaciones. Añade uno o consulta el catálogo.','<button type="button" class="btnp" data-act="per-new">Nuevo permiso</button><button type="button" class="btn2" data-act="per-tab" data-t="catalogo">Ver catálogo</button>')
    :`${ui.per.editing?permForm():''}
    <section class="panel"><div class="panel-h"><div><h2>Permisos registrados</h2><p class="sub">Los permisos no consumen vacaciones ni descuentan horas de ninguna bolsa, y no generan horas de recuperación. Los días de permiso en fin de semana o festivo quedan incluidos.</p></div></div>
    ${quota.map(c=>{const used=S.permits.filter(p=>p.catalogId===c.id&&p.status!=='cancel'&&p.segs.some(g=>g.s&&yOf(g.s)===Y)).reduce((a,p)=>a+(+p.hours||0),0);return `<div class="msg" style="margin-bottom:14px"><b>${esc(c.name)}</b> en ${Y}: ${fmtH(used)} usadas de ${fmtH(c.quotaHours)} de cupo anual (${fmtH(c.quotaHours-used)} restantes).</div>`}).join('')}
    ${list.length?`<div class="scroll"><table style="min-width:860px"><thead><tr><th>Tipo</th><th>Fechas</th><th class="r">Duración</th><th>Cubre</th><th>Estado</th><th>Documentación</th><th></th></tr></thead><tbody>${list.map(p=>{const st=permitStats(p);return `<tr><td><b>${esc(p.type)}</b><div class="note" style="margin:0">${esc(p.legal)}${p.agreed&&p.agreed!==p.legal?' · reconocido: '+esc(p.agreed):''}</div></td>
      <td>${p.segs.map(g=>fd(g.s)+' → '+fd(g.e)).join('<br>')}${p.continuous?'':'<div class="note" style="margin:0">Discontinuo</div>'}</td><td class="r">${permDur(p)}</td>
      <td>${fmtH(st.cover)}<div class="note" style="margin:0">0 h de vacaciones</div></td><td><span class="pill ${p.status==='cancel'?'cancel':'perm'}">${PSTATUS[p.status]}</span></td>
      <td>${p.docsOk?'<span class="okc">✓ Entregada</span>':'<span style="color:var(--muted)">Pendiente</span>'}${p.docs?`<div class="note" style="margin:0">${esc(p.docs)}</div>`:''}</td>
      <td><div class="actions"><button class="btn sm" data-act="per-edit" data-id="${p.id}">Editar</button><button class="btn sm" data-act="per-toggle" data-id="${p.id}">${p.status==='cancel'?'Restaurar':'Cancelar'}</button><button class="btn sm bad" data-act="per-del" data-id="${p.id}">${ui.per.delId===p.id?'Confirmar':'Eliminar'}</button></div></td></tr>`}).join('')}</tbody></table></div>`:'<p class="sub">Aún no hay permisos registrados.</p>'}</section>`;
  }else{
    const d=ui.per.catDraft;
    body=`${ui.per.cat?`<section class="panel"><h2>${d.isNew?'Nuevo permiso en el catálogo':'Editar permiso del catálogo'}</h2><div class="form" style="margin-top:12px">
     <label class="f full">Nombre<input type="text" data-f="cat.name" value="${esc(d.name)}"></label>
     <label class="f">Referencia normativa<input type="text" data-f="cat.legal" value="${esc(d.legal)}"></label>
     <label class="f">Duración legal de referencia<input type="text" data-f="cat.dur" value="${esc(d.dur)}"></label>
     <label class="f">Unidad por defecto<select data-f="cat.unit">${Object.entries(UNITS).map(([k,l])=>`<option value="${k}" ${k===d.unit?'selected':''}>${l}</option>`).join('')}</select></label>
     <label class="f">Cupo anual en horas (opcional)<input type="number" step="0.25" data-f="cat.quotaHours" value="${d.quotaHours??''}"></label>
     <label class="f full">Criterio de cómputo<input type="text" data-f="cat.crit" value="${esc(d.crit)}"></label>
     <label class="f full">Enlace a la fuente oficial<input type="text" data-f="cat.url" value="${esc(d.url)}"></label>
     <label class="f">Última verificación<input type="date" data-f="cat.verified" value="${d.verified||''}"></label>
     <label class="f full">Notas<textarea data-f="cat.notes">${esc(d.notes)}</textarea></label></div>
     <div class="actions" style="margin-top:14px"><button class="btnp" data-act="cat-save">Guardar</button><button class="btn2" data-act="cat-cancel">Cancelar</button></div></section>`:''}
    ${dueloPendiente(S)?`<div class="alert" style="margin-bottom:14px"><b>!</b><span>La norma del permiso por fallecimiento ha cambiado y tienes una versión propia. Al unificar, tus entradas de fallecimiento se sustituyen por una sola, «Duelo por fallecimiento».</span><button class="btn sm" data-act="cat-unify">${ui.per.delId==='unify'?'Confirmar':'Usar la regla nueva'}</button></div>`:''}
    <section class="panel"><div class="panel-h"><div><h2>Catálogo de permisos</h2><p class="sub">Una entrada por concepto, con lo que dicen el Estatuto de los Trabajadores y el convenio. La «duración reconocida» de cada registro refleja lo que se aplica en tu caso.</p></div><button class="btnp sm" data-act="cat-new">Añadir al catálogo</button></div>
    <div class="scroll"><table style="min-width:820px"><thead><tr><th>Permiso</th><th>Duración</th><th>Unidad</th><th>Criterio de cómputo</th><th>Fuente</th><th></th></tr></thead><tbody>${S.catalog.map(c=>{const k=CONV_PERMITS[c.id];return `<tr><td><b>${esc(c.name)}</b> ${pendTag(c)}${c.notes?`<div class="note" style="margin:0">${esc(c.notes)}</div>`:''}</td><td>${durHtml(c)}${k?`<div class="note" style="margin:4px 0 0"><b>Convenio:</b> ${k.applies==='igual'&&k.dur===c.dur?'igual que el Estatuto':esc(k.dur)}.${k.note?' '+esc(k.note):''}${k.applies==='et'?' Se aplica el Estatuto.':k.applies==='conv'?' Se aplica el convenio.':''}</div>`:''}${c.quotaHours?`<div class="note" style="margin:0">Cupo: ${fmtH(c.quotaHours)}/año</div>`:''}</td><td>${UNITS[c.unit]||''}</td><td>${esc(c.crit)}</td>
      <td>${esc(c.legal)}${k?`<div>${esc(k.ref)} XX Convenio</div>`:''}<div class="note" style="margin:0">${c.url&&/^https:\/\//.test(c.url)?`<a href="${esc(c.url)}" target="_blank" rel="noopener">BOE ↗</a>`:''}${k?` · <a href="${esc(CONV.url)}" target="_blank" rel="noopener">Convenio ↗</a>`:''} · verificado ${fd(c.verified)}</div></td>
      <td><div class="actions"><button class="btn sm" data-act="cat-edit" data-id="${esc(c.id)}">Editar</button><button class="btn sm bad" data-act="cat-del" data-id="${esc(c.id)}">${ui.per.delId===c.id?'Confirmar':'Eliminar'}</button></div></td></tr>`}).join('')}</tbody></table></div>
    <p class="note">Duelo y ayuda para morir: contrastados el 30/11/2026 con el <a href="${BOE_RDL42}" target="_blank" rel="noopener">BOE del Real Decreto-ley 42/2026</a>, en vigor desde el 26/11/2026 y pendiente de convalidación. Un fallecimiento anterior a esa fecha se calcula con las reglas anteriores. El resto de permisos del Estatuto se contrastó el 24/11/2026 (<a href="${BOE}" target="_blank" rel="noopener">BOE-A-2015-11430</a>). Confirma las duraciones antes de tramitar.</p></section>`;
  }
  return head('Permisos','Permisos laborales',t==='registros'?`<button class="btnp" data-act="per-new">Nuevo permiso</button>`:'')+tabs+body;
};
