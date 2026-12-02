/* ============ Normativa: Estatuto de los Trabajadores + XX Convenio estatal de ingeniería ============ */
const CONV={
  name:'XX Convenio colectivo nacional de empresas de ingeniería; oficinas de estudios técnicos; inspección, supervisión y control técnico y de calidad',
  boe:'BOE núm. 59, de 10/03/2023 (BOE-A-2023-6346)',url:'https://www.boe.es/buscar/act.php?id=BOE-A-2023-6346',
  status:'Vigencia 2021-2024. Según fuentes secundarias sigue en ultraactividad mientras se negocia el XXI Convenio: confirma si hay texto nuevo antes de tramitar.',
  checked:'2026-11-26'
};
/* Lo que dice el convenio de cada permiso del catálogo (texto leído en el convenio; art. 24.1 salvo indicación) */
const CONV_PERMITS={
  matrimonio:{ref:'Art. 24.1.a',dur:'15 días naturales',unit:'natural',applies:'igual',note:'Igual que el Estatuto.'},
  grave:{ref:'Art. 24.1.b',dur:'2 días laborables (4 si el desplazamiento supera 200 km ida y vuelta)',unit:'laborable',applies:'et',note:'Parientes hasta segundo grado. El Estatuto da 5 días: prevalece lo más favorable.'},
  fallecimiento:{ref:'Art. 24.1.b',dur:'2 días laborables (4 con desplazamiento)',unit:'laborable',applies:'et',note:'Para cónyuge, progenitores e hijos el convenio mejora el Estatuto: ver «Fallecimiento de cónyuge, progenitores o hijos».'},
  traslado:{ref:'Art. 24.1.d',dur:'1 día laborable',unit:'laborable',applies:'conv',note:'Aclara que es día laborable.'},
  deber:{ref:'Art. 24.1.e',dur:'Tiempo indispensable',unit:'horas',applies:'igual',note:'Deber inexcusable de carácter público y personal.'}
};
const NEW_CATALOG=()=>{const v='2026-11-26',u=CONV.url;const c=(id,name,legal,dur,unit,crit,extra)=>Object.assign({id,name,legal,dur,unit,crit,url:u,verified:v,notes:'',quotaHours:null},extra||{});return[
  c('fallecimiento-nuclear','Fallecimiento de cónyuge, progenitores o hijos (convenio)','Art. 24.1.c XX Convenio','4 días laborables','laborable','Días laborables','',{notes:'Mejora el Estatuto (2 días, 4 con desplazamiento).'}),
  c('examenes','Exámenes (estudios regulares para un título)','Art. 15.1.a XX Convenio','Los permisos necesarios para concurrir a exámenes','horas','Tiempo necesario; sin duración fija en el texto'),
  c('formacion','Formación profesional para el empleo','Art. 15.1 XX Convenio','20 horas anuales (acumulables hasta 5 años)','horas','Horas retribuidas',{quotaHours:20}),
  c('sinsueldo','Permiso sin sueldo','Art. 26 XX Convenio','Hasta 1 mes al año, en dos periodos de 15 días naturales como máximo','natural','NO retribuido: no consume vacaciones, pero tampoco se cobra y puede afectar a la generación de vacaciones',{notes:'Comprueba en el texto del convenio las condiciones y el preaviso exigidos.'})
];};
function migrateCatalog(st){
  const have=new Set((st.catalog||[]).map(c=>c.id)),add=NEW_CATALOG().filter(c=>!have.has(c.id));
  if(add.length){const i=(st.catalog||[]).findIndex(c=>c.id==='otro');st.catalog.splice(i<0?st.catalog.length:i,0,...add)}
  return add.map(c=>c.id);
}
/* Qué se aplica: la duración y la unidad que debe proponer el formulario */
function applied(c){const k=CONV_PERMITS[c.id];if(k&&k.applies==='conv')return{dur:k.dur,unit:k.unit,ref:k.ref+' XX Convenio'};return{dur:c.dur,unit:c.unit,ref:c.legal}}
/* Otras condiciones del convenio (texto literal breve) */
const CONV_REF=[
  {id:'c-vac',t:'Vacaciones',ref:'Art. 23.1',q:'«23 días laborables de vacaciones anuales retribuidas»',n:'Tu bolsa se gestiona en horas; contrasta cómo se traducen esos 23 días en tu empresa.'},
  {id:'c-frac',t:'Fraccionamiento',ref:'Art. 23.2',q:'Pueden fraccionarse por acuerdo, con «al menos ocho días continuados laborales» al año si la persona trabajadora lo solicita',n:'Útil para planificar: al menos un bloque de 8 días laborables seguidos.'},
  {id:'c-jor',t:'Jornada anual',ref:'Art. 22.1',q:'«mil setecientas noventa y dos (1.792) horas» de trabajo efectivo al año, con un máximo de nueve horas ordinarias diarias',n:''},
  {id:'c-dic',t:'24 y 31 de diciembre',ref:'Art. 22.5',q:'No serán «laborables ni recuperables»',n:'Por eso el calendario los marca como festivo de empresa/convenio.'},
  {id:'c-irr',t:'Distribución irregular',ref:'Art. 22 bis',q:'Hasta 150 horas al año; las diferencias se compensan «dentro de los seis meses siguientes»',n:''},
  {id:'c-ssu',t:'Permiso sin sueldo',ref:'Art. 26',q:'Hasta un mes al año, fraccionable en dos periodos de quince días naturales',n:'No retribuido. Comprueba las condiciones en el texto.'},
  {id:'c-med',t:'Asistencia médica y asuntos propios',ref:'—',q:'No aparecen como permiso retribuido en el convenio',n:'Se rigen por el Estatuto o por lo pactado en tu empresa.'}
];
const revOf=id=>((S.meta&&S.meta.rev)||{})[id]||null;
const REVL={ok:['Revisado','okc'],diff:['Difiere','dud'],pend:['Sin revisar','']};
function revBadge(id){const r=revOf(id),st=r?r.state:'pend',l=REVL[st];return `<span class="pill ${st==='diff'?'dud':st==='ok'?'done':''}">${l[0]}</span>${r&&r.date?`<div class="note" style="margin:2px 0 0">${fd(r.date)}${r.note?' · '+esc(r.note):''}</div>`:''}`}
function revBtns(id){return `<div class="actions"><button class="btn sm" data-act="rev-set" data-id="${esc(id)}" data-k="ok">Revisado</button><button class="btn sm" data-act="rev-set" data-id="${esc(id)}" data-k="diff">Difiere</button></div>`}
ACT['rev-set']=el=>{const id=el.dataset.id,k=el.dataset.k;let note='';
  if(k==='diff'){note=prompt('¿En qué difiere? (opcional)','')||''}
  mutate('Revisión normativa',id+' → '+REVL[k][0],['meta'],()=>{S.meta=S.meta||{};S.meta.rev=S.meta.rev||{};S.meta.rev[id]={state:k,date:todayIso(),note}});};
const kindLbl={et:'Estatuto',conv:'Convenio',igual:'Igual'};
VIEWS.normativa=()=>{
  const cat=S.catalog.filter(c=>c.id!=='otro'),ids=[...cat.map(c=>c.id),...CONV_REF.map(x=>x.id)];
  const done=ids.filter(i=>revOf(i)&&revOf(i).state!=='pend').length;
  const rows=cat.map(c=>{const k=CONV_PERMITS[c.id],ap=k?k.applies:(/XX Convenio/.test(c.legal)?'conv':'et');
    return `<tr><td><b>${esc(c.name)}</b></td><td>${/XX Convenio/.test(c.legal)?'<span style="color:var(--muted)">—</span>':`${esc(c.dur)}<div class="note" style="margin:0">${esc(c.legal)}</div>`}</td>
    <td>${k?`${esc(k.dur)}<div class="note" style="margin:0">${esc(k.ref)}${k.note?' · '+esc(k.note):''}</div>`:/XX Convenio/.test(c.legal)?`${esc(c.dur)}<div class="note" style="margin:0">${esc(c.legal)}</div>`:'<span style="color:var(--muted)">No lo regula el texto leído</span>'}</td>
    <td><span class="pill ${ap==='igual'?'':'cur'}">${ap==='igual'?'Igual':ap==='conv'?'Convenio':'Estatuto'}</span></td><td>${revBadge(c.id)}</td><td>${revBtns(c.id)}</td></tr>`}).join('');
  return head('Normativa','Estatuto de los Trabajadores y convenio')+
  `<section class="panel"><div class="panel-h"><div><h2>Permisos: Estatuto frente a convenio</h2><p class="sub">Se aplica lo más favorable para la persona trabajadora. Los permisos nuevos del convenio ya están en el catálogo de Permisos y se pueden usar al registrar uno.</p></div></div>
   <div class="alert" style="margin-bottom:14px"><b>!</b><span>${esc(CONV.status)} Leído el ${fd(CONV.checked)} en <a href="${CONV.url}" target="_blank" rel="noopener">${esc(CONV.boe)}</a>. Esta tabla es una ayuda, no asesoramiento jurídico.</span></div>
   <div class="legend" style="margin:0 0 12px"><span>Revisados <b>${done} de ${ids.length}</b></span><span>Pulsa «Revisado» cuando lo hayas contrastado con el texto oficial, o «Difiere» si no coincide.</span></div>
   <div class="scroll"><table style="min-width:980px"><thead><tr><th>Permiso</th><th>Estatuto (art. 37)</th><th>Convenio</th><th>Se aplica</th><th>Revisión</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></section>
  <section class="panel"><div class="panel-h"><div><h2>Otras condiciones del convenio</h2><p class="sub">${esc(CONV.name)}</p></div></div>
   <div class="scroll"><table style="min-width:820px"><thead><tr><th>Tema</th><th>Artículo</th><th>Qué dice</th><th>Revisión</th><th></th></tr></thead><tbody>${CONV_REF.map(x=>`<tr><td><b>${esc(x.t)}</b></td><td>${esc(x.ref)}</td><td>${esc(x.q)}${x.n?`<div class="note" style="margin:0">${esc(x.n)}</div>`:''}</td><td>${revBadge(x.id)}</td><td>${revBtns(x.id)}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="panel"><div class="panel-h"><div><h2>¿Dudas sobre la normativa?</h2><p class="sub">El asistente está disponible en todas las secciones desde el menú lateral.</p></div><button type="button" class="btnp" data-act="asist-open">Abrir asistente</button></div></section>`;
};
function normContext(){
  const perm=S.catalog.filter(c=>c.id!=='otro').map(c=>{const k=CONV_PERMITS[c.id];return `- ${c.name}: Estatuto/catálogo → ${c.dur} (${c.legal}; criterio: ${c.crit})${k?`; Convenio ${k.ref} → ${k.dur}; se aplica: ${k.applies}. ${k.note}`:''}`}).join('\n');
  const conv=CONV_REF.map(x=>`- ${x.t} (${x.ref}): ${x.q}. ${x.n}`).join('\n');
  const pm=S.permits.filter(p=>p.status!=='cancel').map(p=>`- ${p.type}: ${(p.segs||[]).map(g=>g.s+' a '+g.e).join(', ')} (${p.status})`).join('\n')||'ninguno';
  return `Convenio: ${CONV.name}. ${CONV.boe}. ${CONV.status}\n\nPERMISOS\n${perm}\n\nOTRAS CONDICIONES DEL CONVENIO\n${conv}\n\nPERMISOS REGISTRADOS POR LA PERSONA\n${pm}`;
}
/* ---- Asistente: panel lateral disponible en toda la app ---- */
const chat={msgs:[],busy:false,err:''};
function asistRender(){
  const log=document.getElementById('chatLog');if(!log)return;
  log.innerHTML=(chat.msgs.length?chat.msgs.map(m=>`<div class="cmsg ${m.r}"><b>${m.r==='user'?'Tú':'Asistente'}</b><div>${esc(m.c).replace(/\n/g,'<br>')}</div></div>`).join(''):'<p class="sub">Responde solo con los permisos del Estatuto y los extractos del convenio que hay en la sección Normativa. No consulta internet ni sustituye al texto oficial. Ejemplos: «¿Cuántos días me corresponden por el matrimonio y puedo empezarlos más tarde?», «¿Qué diferencia hay entre el permiso sin sueldo y las vacaciones?»</p>')+(chat.busy?'<div class="cmsg bot"><b>Asistente</b><div>Pensando…</div></div>':'');
  const er=document.getElementById('chatErr');er.hidden=!chat.err;er.textContent=chat.err;
  document.getElementById('chatQ').disabled=chat.busy;document.getElementById('chatSend').disabled=chat.busy;
  document.getElementById('chatClear').hidden=!chat.msgs.length;
  log.scrollTop=log.scrollHeight;
}
function asistSet(on){
  const d=document.getElementById('asist');if(!d||d.hidden===!on)return;
  d.hidden=!on;document.getElementById('asistScrim').hidden=!on;
  $$('[data-act="asist-open"]').forEach(b=>b.setAttribute('aria-expanded',String(on)));
  if(on){closeMenus();asistRender();document.getElementById('chatQ').focus()}
}
ACT['asist-open']=()=>asistSet(document.getElementById('asist').hidden);
ACT['asist-close']=()=>asistSet(false);
ACT['chat-clear']=()=>{chat.msgs=[];chat.err='';asistRender()};
ACT['chat-send']=async()=>{
  const inp=document.getElementById('chatQ'),q=((inp&&inp.value)||'').trim();if(!q||chat.busy)return;
  if(!window.APP_AI){chat.err='El asistente no está disponible en esta sesión.';asistRender();return}
  chat.err='';chat.msgs.push({r:'user',c:q});inp.value='';chat.busy=true;asistRender();
  const sys=`Eres un asistente de consulta laboral para una persona trabajadora de Pamplona (Navarra) cuya empresa aplica el XX Convenio estatal de ingeniería y oficinas de estudios técnicos. Responde en español, breve y claro, usando SOLO los datos de abajo. Cita el artículo cuando lo tengas. Si algo no está en los datos, dilo y recomienda comprobarlo en el BOE o con la empresa; no inventes plazos ni importes. Recuerda que no es asesoramiento jurídico.\n\n${normContext()}`;
  let msgs=chat.msgs.slice(-12).map(m=>({role:m.r==='user'?'user':'assistant',content:m.c}));while(msgs.length&&msgs[0].role!=='user')msgs.shift();
  try{const r=await window.APP_AI(sys,msgs);chat.msgs.push({r:'bot',c:(r&&r.text)||'Sin respuesta.'})}
  catch(e){chat.err=e&&e.code==='no_key'?'El asistente aún no está activado: falta la clave de IA en el servidor.':e&&e.code==='rate'?'Demasiadas consultas seguidas: espera un momento.':e&&e.code==='auth'?'Tu sesión ha caducado. Vuelve a entrar.':'No se pudo obtener respuesta. Inténtalo de nuevo en un momento.'}
  chat.busy=false;asistRender();
};
addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.shiftKey&&e.target&&e.target.id==='chatQ'){e.preventDefault();ACT['chat-send']()}
  if(e.key==='Escape')asistSet(false);
});
