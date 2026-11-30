/* ============ Estructura: perfil, menús, cargas y tablas adaptables ============ */
const ic=n=>`<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const initials=s=>String(s||'').replace(/@.*/,'').split(/[\s._-]+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'·';
function paintProfile(){
  const se=window.APP_SESSION||{},name=PROFILE.name||se.name||(se.email||'').split('@')[0]||'Tu cuenta',photo=se.avatar||PROFILE.avatar||'';
  $$('[data-me]').forEach(el=>{
    const k=el.dataset.me;
    if(k==='name')el.textContent=el.title=name;
    else if(k==='email')el.textContent=el.title=se.email||'';
    else{el.textContent=initials(name);
      if(/^https:\/\//.test(photo)){const img=new Image();img.alt='';img.referrerPolicy='no-referrer';img.onload=()=>{el.textContent='';el.appendChild(img)};img.src=photo}}
  });
}
function closeMe(){const m=$('#meMenu');if(m&&!m.hidden){m.hidden=true;$('[data-act="me-menu"]').setAttribute('aria-expanded','false')}}
function setSheet(on){
  const sh=$('#sheet');if(!sh||sh.hidden===!on)return;
  sh.hidden=!on;$('#scrim').hidden=!on;document.body.classList.toggle('locked',on);
  $$('[data-act="sheet"]').forEach(b=>b.setAttribute('aria-expanded',String(on)));
  if(on)$('#sheet a')?.focus();
}
function closeMenus(){closeMe();setSheet(false)}
ACT['me-menu']=el=>{const m=$('#meMenu');m.hidden=!m.hidden;el.setAttribute('aria-expanded',String(!m.hidden))};
ACT.sheet=()=>setSheet($('#sheet').hidden);
ACT['sheet-close']=()=>setSheet(false);
addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus()});
ACT.logout=async()=>{
  closeMenus();
  if(hasPending()&&!await flush()&&!confirm('Hay cambios sin guardar. ¿Cerrar sesión igualmente?'))return;
  leaving=true;if(window.APP_LOGOUT)window.APP_LOGOUT();
};
ACT.reload=()=>{leaving=true;location.reload()};
ACT['save-now']=()=>{flush()};

/* ---- Cargas y estados vacíos ---- */
const skeletonView=()=>`<div class="skel" role="status"><span class="sr">Cargando tus datos…</span><div class="sk" style="height:44px;width:min(340px,70%)"></div><div class="sk" style="height:168px"></div><div class="skrow">${'<div class="sk" style="height:86px"></div>'.repeat(4)}</div><div class="sk" style="height:240px"></div></div>`;
const emptyBox=(icon,title,text,actions,cls='')=>`<section class="empty ${cls}"><div class="ico">${ic(icon)}</div><h2>${title}</h2><p>${text}</p>${actions?`<div class="row">${actions}</div>`:''}</section>`;
const loadErrorView=()=>emptyBox('off','No hemos podido cargar tus datos','Tus datos siguen guardados. Revisa la conexión y vuelve a intentarlo. No se guardará nada hasta que carguen.'+(loadError?`<small>${esc(loadError)}</small>`:''),'<button type="button" class="btnp" data-act="retry-load">Reintentar</button><button type="button" class="btn2" data-act="logout">Cerrar sesión</button>','err');

/* ---- Tablas: en móvil cada fila es una ficha y necesita el nombre de su columna ---- */
function afterRender(root){
  $$('table',root).forEach(t=>{
    const h=$$('thead th',t).map(x=>x.textContent.trim());if(!h.length)return;
    t.classList.add('cards');
    $$('tbody tr',t).forEach(tr=>[...tr.children].forEach((td,i)=>{if(h[i]&&td.colSpan===1)td.dataset.label=h[i]}));
  });
}
