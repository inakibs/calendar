/* ============ Cuenta sin datos ============ */
const newDraft=()=>ui.nuevo||(ui.nuevo={open:false,year:+todayIso().slice(0,4),a:'',c:0,tpl:''});
const tplHolidays=t=>(t.holidays||[]).map(h=>({d:h.d,name:h.name,kind:h.kind,note:h.note||'',src:[...(h.src||[])]}));
VIEWS.onboarding=()=>{
  const d=newDraft();
  const intro=`<header class="top"><div><div class="eyebrow">Primeros pasos</div><h1>Tu calendario</h1></div></header>`;
  if(!d.open)return intro+emptyBox('cal','Aún no hay nada en tu calendario','Crea tu primer ejercicio con las horas anuales y el arrastre, o restaura una copia.','<button type="button" class="btnp" data-act="new-open">Crear ejercicio</button><a class="btn2" href="#historico" data-v="historico">Restaurar copia</a>');
  const ts=TEMPLATES.filter(t=>t.year===+d.year);
  return intro+`<section class="panel"><h2>Crear ejercicio</h2><p class="sub" style="margin-bottom:14px">La jornada empieza con 8,25 h de lunes a jueves y 7 h los viernes, las vísperas de festivo y el verano. Puedes cambiarlo en Configuración.</p>
  <div class="form"><label class="f">Año<input type="number" min="2000" max="2100" step="1" data-f="new.year" value="${d.year}"></label>
  <label class="f">Horas de vacaciones del año<input type="number" min="0" step="0.01" inputmode="decimal" data-f="new.a" value="${d.a}" placeholder="Por ejemplo, 176"></label>
  <label class="f">Horas arrastradas del año anterior<input type="number" step="0.01" inputmode="decimal" data-f="new.c" value="${d.c}"></label>
  <label class="f">Festivos<select data-f="new.tpl"><option value="">Los añadiré yo</option>${ts.map(t=>`<option value="${esc(t.id)}" ${t.id===d.tpl?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label></div>
  <div class="actions" style="margin-top:16px"><button type="button" class="btnp" data-act="new-year">Crear ejercicio</button><button type="button" class="btn2" data-act="new-close">Cancelar</button></div></section>`;
};
FIELD.new=(k,v,el,type)=>{newDraft()[k]=v;if(k==='year'&&type==='change')render()};
ACT['new-open']=()=>{newDraft().open=true;render()};
ACT['new-close']=()=>{newDraft().open=false;render()};
ACT['new-year']=()=>{
  const d=newDraft(),Y=+d.year;
  if(!Number.isInteger(Y)||Y<2000||Y>2100){toast('Revisa el año');return}
  if(d.a===''||!(+d.a>0)){toast('Indica las horas de vacaciones del año');return}
  const t=TEMPLATES.find(x=>x.id===d.tpl&&x.year===Y);
  ui.nuevo=null;setYear(Y);ui.view='dashboard';
  mutate('Ejercicio creado',`${Y}: ${fmtN(+d.a)} h asignadas y ${fmtN(+d.c||0)} h de arrastre${t?' · '+t.name:''}`,['years'],()=>{
    S.years[Y]={a:+d.a,c:+d.c||0,start:Y+'-01-01',end:Y+'-12-31',genMethod:'prop',consume:'oldest',carryExpiry:null,xl:null,issues:[]};
    if(!S.catalog.length)S.catalog=CATALOG0();
    if(t)S.calendars[Y]={...defaultCal(Y),configured:true,holidays:tplHolidays(t)}});
  history.replaceState(null,'','#dashboard');
};
ACT.year=el=>{setYear(+el.dataset.y);ui.cal.sel=[];ui.cal.anchor=null;ui.vac.editing=null;ui.opt.res=null;render()};

/* ============ Dashboard ============ */
/* Periodos con horas fijadas que difieren del cálculo día a día con el calendario cargado */
function fixedDiffs(Y){
  return S.periods.filter(p=>p.s&&p.hoursMode==='fixed'&&p.status!=='cancel'&&p.src!=='carry'&&!p.flag&&p.e>=todayIso()&&(yOf(p.s)===Y||yOf(p.e)===Y)).map(p=>{
    const ys=[...new Set([yOf(p.s),yOf(p.e)])];if(!ys.every(y=>S.calendars[y]&&S.calendars[y].configured))return null;
    const eng=listDays(p.s,p.e).reduce((t,d)=>t+effH(d),0),fx=+p.fixedHours||0;
    return Math.abs(eng-fx)>0.01?{p,eng,fx}:null}).filter(Boolean);
}
/* Avisos del ejercicio. Los de datos históricos solo salen en el ejercicio actual y los futuros; cada aviso se puede descartar (se vuelve a mostrar si cambian las cifras). */
const isAck=k=>!!((S.meta&&S.meta.ack)||{})[k];
function alertsFor(R,all){
  const out=[],Y=R.Y,cy=yOf(todayIso()),live=Y>=cy,prev=compute(Y-1);
  const add=(key,kind,html,dismiss)=>{if(all||!isAck(key))out.push([kind,html,key,dismiss!==false])};
  if(R.final<-0.005&&live)add('neg'+Y+':'+R.final.toFixed(2),'bad','El ejercicio cierra en negativo ('+fmtH(R.final)+').');
  else if(R.warn&&live)add('cov'+Y+':'+R.warn.it.p.id+R.warn.bal.toFixed(2),'warn','Las horas generadas no cubren «'+esc(R.warn.it.p.desc||'periodo')+'» del '+fd(R.warn.it.p.s)+': faltan '+fmtH(-R.warn.bal)+' en esa fecha.');
  if(R.toConf>0.005)add('conf'+Y+':'+R.toConf.toFixed(2),'warn',fmtH(R.toConf)+' de periodos ya transcurridos están pendientes de confirmar el disfrute. <a href="#vacaciones" data-v="vacaciones">Confirmar</a>',false);
  if(R.tentativeHours>0.005)add('tent'+Y+':'+R.tentativeHours.toFixed(2),'warn','Hay periodos marcados «por decidir» ('+fmtH(R.tentativeHours)+'). Si se descartan, el saldo proyectado sube a '+fmtH(R.final+R.tentativeHours)+'. <a href="#vacaciones" data-v="vacaciones">Revisar</a>');
  if(prev&&live&&Math.abs(prev.final-R.cfg.c)>0.01)add('carry'+Y+':'+R.cfg.c+':'+prev.final.toFixed(2),'warn','El arrastre de '+Y+' ('+fmtH(R.cfg.c)+') no coincide con el cierre calculado de '+(Y-1)+' ('+fmtH(prev.final)+'). Si es correcto, descarta el aviso; si no, corrígelo en <a href="#configuracion" data-v="configuracion">Configuración</a>.');
  if(live&&(!S.calendars[Y]||!S.calendars[Y].configured))add('cal'+Y,'warn','El calendario laboral de '+Y+' no está configurado: no hay festivos registrados. <a href="#configuracion" data-v="configuracion">Configurar</a>',false);
  const fd_=live?fixedDiffs(Y):[];if(fd_.length)add('fix'+Y+':'+fd_.map(x=>x.p.id+x.eng).join(),'warn',fd_.length+' periodo(s) futuros con horas fijadas difieren del calendario: '+fd_.map(x=>fd(x.p.s)+(x.p.e!==x.p.s?'→'+fd(x.p.e):'')+' (fijadas '+fmtH(x.fx)+', calendario '+fmtH(x.eng)+')').join('; ')+'. Abre el periodo y elige «Días completos» para recalcularlo. <a href="#vacaciones" data-v="vacaciones">Ir a Vacaciones</a>');
  const ov=R.items.filter((a,i)=>a.p.s&&a.p.hoursMode!=='perday'&&R.items.some((b,j)=>j!==i&&b.p.s&&b.p.hoursMode!=='perday'&&a.p.s<=b.p.e&&a.p.e>=b.p.s)).length;
  if(ov)add('ov'+Y+':'+ov,'warn',ov+' periodo(s) se solapan entre sí en este ejercicio.',false);
  return out;
}
ACT['alert-ack']=el=>{const k=el.dataset.k;mutate('Aviso descartado',k,['meta'],()=>{S.meta=S.meta||{};S.meta.ack=S.meta.ack||{};S.meta.ack[k]=todayIso()})};
ACT['alert-reset']=()=>{mutate('Avisos restaurados','',['meta'],()=>{if(S.meta)S.meta.ack={}})};
VIEWS.dashboard=()=>{
  const R=compute(ui.year); if(!R)return head('Dashboard','Sin ejercicio');
  const days7=Math.floor(Math.abs(R.realAvail)/7),rem=Math.abs(R.realAvail)%7;
  const al=alertsFor(R);
  let notes=`<p>Arrastre más horas generadas hasta hoy, menos lo ya disfrutado. Equivale a <strong>${R.realAvail<0?'−':''}${days7} días y ${fmtN(rem,1)} h</strong> de 7 h.</p>
   <p>Tras descontar las reservas (${fmtH(R.reserved)}): <strong class="num">${fmtH(R.libre)}</strong>. Saldo proyectado a fin de ejercicio: <strong class="num">${fmtH(R.final)}</strong>.</p>`;
  const sc=Math.max(R.total,R.consumed+R.reserved,1), w=v=>Math.max(0,v/sc*100)+'%';
  const free=Math.max(0,R.total-R.consumed-R.reserved-R.carryLost);
  const tick=(+R.cfg.c+R.gen)/sc*100;
  const items=R.items.filter(it=>it.p.s&&it.fut+it.toConf>0.001&&it.p.status!=='cancel').slice(0,4);
  const perm=S.permits.filter(p=>p.status!=='cancel').map(p=>({p,st:permitStats(p)})).filter(x=>x.st.days.length&&x.st.days[x.st.days.length-1]>=todayIso()).slice(0,3);
  const kp=(l,v,n)=>`<div><dt>${l}</dt><dd><span class="num">${fmtN(v)}</span><small>h${n?' · '+n:''}</small></dd></div>`;
  return head('Ejercicio '+ui.year,'Hoy '+fd(todayIso()),`<a class="tdesk" href="${TDESK}" target="_blank" rel="noopener">Abrir Timedesk ↗</a>`)+
  (al.length?`<section class="alerts" aria-label="Avisos">${al.map(([k,t,key,dis])=>`<div class="alert ${k==='bad'?'bad':''}"><b>!</b><span>${t}</span>${dis?`<button class="btn sm" data-act="alert-ack" data-k="${esc(key)}" style="margin-left:auto;flex:none">Descartar</button>`:''}</div>`).join('')}</section>`:'')+
  `<section><div class="hero"><div><div class="eyebrow">Saldo real disponible</div><div class="big">${fmtN(R.realAvail)}<span>h</span></div></div><div class="hero-notes">${notes}</div></div>
  <div class="tracks">
   <div><div class="track-label"><span class="eyebrow">Uso de la bolsa</span><span class="sub">Bolsa total ${fmtH(R.total)}</span></div>
   <div class="track" style="margin-top:20px"><div class="seg" style="width:${w(R.consumed)};background:var(--s1)"></div><div class="seg" style="width:${w(R.toConf)};background:repeating-linear-gradient(135deg,var(--s1) 0 3px,transparent 3px 7px)"></div><div class="seg" style="width:${w(R.req+R.appr)};background:var(--s2)"></div><div class="seg hatch-o" style="width:${w(R.plan)}"></div><div class="seg" style="width:${w(free)};background:var(--s3)"></div>${R.carryLost>0.001?`<div class="seg hatch" style="width:${w(R.carryLost)}" title="Arrastre que caduca"></div>`:''}
   ${!R.closed&&R.gen<R.cfg.a?`<div class="tick" style="left:${tick}%"></div><div class="tick-l ${tick>65?'right':tick<35?'left':''}" style="left:${tick}%">Generado hasta hoy · ${fmtH(+R.cfg.c+R.gen)}</div>`:''}</div>
   <div class="legend"><span><i style="background:var(--s1)"></i>Disfrutadas <b>${fmtH(R.consumed)}</b></span>${R.toConf>0?`<span><i style="background:repeating-linear-gradient(135deg,var(--s1) 0 2px,transparent 2px 4px)"></i>Por confirmar <b>${fmtH(R.toConf)}</b></span>`:''}<span><i style="background:var(--s2)"></i>Solicitadas y aprobadas <b>${fmtH(R.req+R.appr)}</b></span><span><i style="background:repeating-linear-gradient(135deg,var(--s2) 0 2px,transparent 2px 4px)"></i>Planificadas <b>${fmtH(R.plan)}</b></span><span><i style="background:var(--s3)"></i>Sin comprometer <b>${fmtH(R.final)}</b></span>${R.carryLost>0.001?`<span><i style="background:repeating-linear-gradient(135deg,var(--ink-fill) 0 2px,transparent 2px 4px)"></i>Arrastre que caduca <b>${fmtH(R.carryLost)}</b></span>`:''}</div></div>
   <div><div class="track-label"><span class="eyebrow">Generación</span><span class="sub">${R.cfg.genMethod==='linear'?'Reparto lineal mensual (al cierre de cada mes)':'Proporcional por días'}</span></div>
   <div class="track"><div class="seg" style="width:${w(R.cfg.c)};background:var(--text2)"></div><div class="seg" style="width:${w(R.gen)};background:var(--ink-fill)"></div><div class="seg hatch" style="width:${w(R.pend)}"></div></div>
   <div class="legend"><span><i style="background:var(--text2)"></i>Arrastre <b>${fmtH(R.cfg.c)}</b></span><span><i style="background:var(--ink-fill)"></i>Generadas este año <b>${fmtH(R.gen)}</b></span><span><i style="background:repeating-linear-gradient(135deg,var(--ink-fill) 0 2px,transparent 2px 4px)"></i>Por generar <b>${fmtH(R.pend)}</b></span></div></div>
  </div></section>
  <section class="kgroups" aria-label="Indicadores">
   <div class="kg"><h3 class="eyebrow">Bolsa</h3><dl>${kp('Horas anuales asignadas',R.cfg.a)}${kp('Horas arrastradas',R.cfg.c)}${kp('Saldo inicial total',R.total)}</dl></div>
   <div class="kg"><h3 class="eyebrow">Generación</h3><dl>${kp('Generadas hasta hoy',R.gen)}${kp('Pendientes de generar',R.pend)}</dl></div>
   <div class="kg"><h3 class="eyebrow">Compromisos</h3><dl>${kp('Planificadas',R.plan)}${kp('Solicitadas',R.req)}${kp('Aprobadas',R.appr)}</dl></div>
   <div class="kg"><h3 class="eyebrow">Uso y saldo</h3><dl>${kp('Disfrutadas',R.consumed)}${kp('Saldo real disponible',R.realAvail,'hoy')}${kp('Saldo proyectado fin de año',R.final,'previsión')}</dl></div>
  </section>
  <section class="panel"><div class="panel-h"><div><h2>Evolución mensual</h2><p class="sub">Horas por mes en ${R.Y}. El saldo parte del arrastre de ${fmtH(R.cfg.c)}; la línea discontinua es previsión.</p></div><button class="btn" data-act="viewtable">${ui.viewTable?'Ver gráfico':'Ver como tabla'}</button></div>
   ${ui.viewTable?`<div class="scroll"><table><thead><tr><th>Mes</th><th class="r">Generadas</th><th class="r">Acumuladas</th><th class="r">Consumidas</th><th class="r">Reservadas</th><th class="r">Saldo fin de mes</th></tr></thead><tbody>${R.months.map((m,i)=>`<tr><td>${MESF[i]}</td><td class="r">${fmtN(m.gen)}</td><td class="r">${fmtN(m.cum)}</td><td class="r">${fmtN(m.cons)}</td><td class="r">${fmtN(m.res)}</td><td class="r">${fmtN(m.saldo)}</td></tr>`).join('')}</tbody></table></div>`:
   `<div class="legend" style="margin:0 0 14px"><span><i style="background:var(--s1)"></i>Consumidas</span><span><i style="background:var(--s2)"></i>Reservadas</span><span><i style="background:var(--s3)"></i>Generadas acumuladas (sin arrastre)</span><span><i style="background:var(--text)"></i>Saldo disponible a fin de mes</span></div><div class="chartwrap" id="chartWrap"><svg id="chart" role="img" aria-label="Gráfico de evolución mensual"></svg><div class="tip" id="tip"></div></div>`}
   <p class="note">Cada día de un periodo se imputa a su mes.${R.outside>0?' '+fmtH(R.outside)+' se descuentan en este ejercicio pero no se dibujan (fechas de otro año o sin fecha).':''}</p></section>
  <section class="two"><div class="panel"><div class="panel-h"><h2>Próximos periodos</h2><a class="btn sm" href="#vacaciones" data-v="vacaciones">Ver todos</a></div>
   ${items.length||perm.length?`<ul class="issues">${items.map(it=>{const st=statusOf(it.p);return `<li><span class="pill ${st[0]}">${st[1]}</span><span><b>${fd(it.p.s)}${it.p.s===it.p.e?'':' → '+fd(it.p.e)}</b> · ${fmtH(it.tot)}${it.p.desc?' · '+esc(it.p.desc):''}${it.p.tentative?' <span class="pill dud">Por decidir</span>':''}</span></li>`}).join('')}${perm.map(x=>`<li><span class="pill perm">Permiso</span><span><b>${fd(x.st.days[0])} → ${fd(x.st.days[x.st.days.length-1])}</b> · ${esc(x.p.type)} · ${x.st.nat} días naturales · 0 h de vacaciones</span></li>`).join('')}</ul>`:'<p class="sub">No hay periodos ni permisos futuros en este ejercicio.</p>'}</div>
   <div class="panel"><h2>Resumen de permisos</h2><p class="sub" style="margin-bottom:12px">Los permisos no consumen vacaciones ni horas de la bolsa.</p>
   <dl style="margin:0;display:grid;grid-template-columns:auto 1fr;gap:6px 14px"><dt style="color:var(--muted)">Registrados</dt><dd style="margin:0">${S.permits.filter(p=>p.status!=='cancel').length}</dd><dt style="color:var(--muted)">Previstos</dt><dd style="margin:0">${S.permits.filter(p=>p.status==='plan').length}</dd></dl>
   <div class="actions" style="margin-top:14px"><a class="btn2 sm" href="#permisos" data-v="permisos">Gestionar permisos</a></div></div></section>`;
};
ACT.viewtable=()=>{ui.viewTable=!ui.viewTable;render()};
VIEWS.dashboard_post=()=>{if(!ui.viewTable)drawChart(compute(ui.year))};
let chartTimer;addEventListener('resize',()=>{clearTimeout(chartTimer);chartTimer=setTimeout(()=>{if(loadState==='ok'&&ui.view==='dashboard'&&$('#chart'))drawChart(compute(ui.year))},150)});
function niceMax(v){for(const s of [10,20,25,50,100,200])if(v<=s*5)return Math.ceil(v/s)*s;return Math.ceil(v/100)*100}
function drawChart(R){
  const svg=$('#chart');if(!svg)return;
  const M=R.months,W=Math.max(300,Math.min(760,Math.round($('#chartWrap').clientWidth)||760)),H=W<520?240:320,L=W<520?30:44,Rr=W<520?4:12,T=14,B=28,cw=(W-L-Rr)/12;
  const maxV=niceMax(Math.max(+R.cfg.a,...M.map(m=>m.cons+m.res),...M.map(m=>m.saldo),1));
  const y=v=>T+(H-T-B)*(1-v/maxV),cx=i=>L+cw*(i+.5);
  let g='';for(let k=0;k<=4;k++){const v=maxV/4*k;g+=`<line x1="${L}" x2="${W-Rr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--grid)"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end">${fmtN(v,0)}</text>`}
  let bars='',lab='';
  M.forEach((m,i)=>{const bw=Math.min(22,cw*.65),x=cx(i)-bw/2;
    if(m.cons>0.001)bars+=`<rect x="${x}" y="${y(m.cons)}" width="${bw}" height="${y(0)-y(m.cons)}" rx="3" fill="var(--s1)"/>`;
    if(m.res>0.001){const base=y(m.cons)-(m.cons>0.001?2:0),h=y(0)-y(m.res);bars+=`<rect x="${x}" y="${base-h}" width="${bw}" height="${h}" rx="3" fill="var(--s2)"/>`}
    lab+=`<text x="${cx(i)}" y="${H-8}" text-anchor="middle">${cw<26?MES[i][0].toUpperCase():MES[i]}</text>`});
  const pts=k=>M.map((m,i)=>[cx(i),y(m[k])]),path=a=>a.map((q,i)=>(i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)).join(' ');
  const cumP=pts('cum'),salP=pts('saldo'),fi=M.findIndex(m=>m.future),split=fi<0?M.length:Math.max(fi,1);
  const dash=fi<0?[]:salP.slice(split-1);
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  svg.innerHTML=g+bars+`<path d="${path(cumP)}" fill="none" stroke="var(--s3)" stroke-width="2"/><path d="${path(salP.slice(0,split))}" fill="none" stroke="var(--text)" stroke-width="2"/>`+(dash.length>1?`<path d="${path(dash)}" fill="none" stroke="var(--text)" stroke-width="2" stroke-dasharray="5 4"/>`:'')+
   salP.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="3.5" fill="var(--text)" stroke="var(--surface)" stroke-width="2"/>`).join('')+lab+
   `<line id="cross" x1="0" x2="0" y1="${T}" y2="${H-B}" stroke="var(--muted)" stroke-dasharray="3 3" visibility="hidden"/><rect id="hit" x="${L}" y="${T}" width="${W-L-Rr}" height="${H-T-B}" fill="transparent"/>`;
  const tip=$('#tip'),wrap=$('#chartWrap');
  const mv=ev=>{const r=svg.getBoundingClientRect(),sx=(ev.clientX-r.left)/r.width*W,i=Math.max(0,Math.min(11,Math.floor((sx-L)/cw))),m=M[i];
    const cr=$('#cross');cr.setAttribute('x1',cx(i));cr.setAttribute('x2',cx(i));cr.setAttribute('visibility','visible');
    tip.style.display='block';
    tip.innerHTML=`<b>${MESF[i]} ${R.Y}</b><div><span>Generadas en el mes</span><span>${fmtH(m.gen)}</span></div><div><span>Generadas acumuladas</span><span>${fmtH(m.cum)}</span></div><div><span>Consumidas</span><span>${fmtH(m.cons)}</span></div><div><span>Reservadas</span><span>${fmtH(m.res)}</span></div><div><span>Saldo a fin de mes</span><span>${fmtH(m.saldo)}</span></div>`;
    const px=cx(i)/W*r.width,tw=tip.offsetWidth;tip.style.top='20px';tip.style.left=(px+14+tw>wrap.clientWidth?Math.max(0,px-tw-14):px+14)+'px'};
  const hide=()=>{tip.style.display='none';const c=$('#cross');if(c)c.setAttribute('visibility','hidden')};
  const hit=$('#hit');hit.addEventListener('pointermove',mv);hit.addEventListener('pointerdown',mv);
  /* En táctil el tooltip se queda al levantar el dedo; se cierra al tocar fuera de la gráfica */
  hit.addEventListener('pointerleave',ev=>{if(ev.pointerType!=='touch')hide()});
  ['selectstart','contextmenu','dragstart'].forEach(t=>svg.addEventListener(t,ev=>ev.preventDefault()));
  if(!window._chartOut){window._chartOut=1;document.addEventListener('pointerdown',ev=>{if(!ev.target.closest('#chartWrap')){const t=$('#tip');if(t)t.style.display='none';const c=$('#cross');if(c)c.setAttribute('visibility','hidden')}})}
}
