/* Capa de acceso y datos con Supabase.
   claude.use('db') entrega el almacén {load, save, backup, lastBackup} cuando hay sesión. */
(function(){
  var cfg=window.APP_CONFIG||{};
  var gate=document.getElementById('gate'),msg=function(t,bad){var e=document.getElementById('gMsg');if(e){e.textContent=t||'';e.className='gmsg'+(bad?' bad':'')}};
  function show(){document.documentElement.classList.remove('pend')}
  function showGate(){gate.hidden=false;show()}
  var ready,dbReady=new Promise(function(r){ready=r}),uid=null;
  var dl={save:function(o){return new Promise(function(res,rej){try{var b=o.data instanceof Blob?o.data:new Blob([o.data]);var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=o.filename;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500);res({saved:true})}catch(e){rej(e)}})}};
  window.claude={use:function(n){return n==='db'?dbReady:n==='downloads'?Promise.resolve(dl):Promise.resolve(null)}};
  if(!window.supabase){showGate();msg('No se ha podido cargar el servicio de acceso. Revisa la conexión y recarga la página.',1);return}
  /* Si getSession no responde en 6 s, se muestra el acceso en vez de dejar la pantalla de carga */
  var fallback=setTimeout(showGate,6000);
  var sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_KEY,{auth:{persistSession:true,detectSessionInUrl:true,autoRefreshToken:true}});
  function fail(r){
    var x=r.error,e=new Error(x.message||'Error de la base de datos');
    e.conflict=x.code==='PT409';
    e.expired=r.status===401;
    e.offline=!e.conflict&&(!r.status||r.status>=500||r.status===408||r.status===429);
    return e;
  }
  /* Nunca se lee ni se guarda con una cuenta distinta de la que se cargó (p. ej. otra pestaña cambia de usuario) */
  function sameUser(){return sb.auth.getSession().then(function(r){
    var s=r.data&&r.data.session,e;
    if(!s){e=new Error('Sesión caducada');if(r.error&&(r.error.name==='AuthRetryableFetchError'||!r.error.status))e.offline=true;else e.expired=true;throw e}
    if(s.user.id!==uid){location.reload();e=new Error('Ha cambiado la cuenta');e.expired=true;throw e}
  })}
  function call(q){return sameUser().then(q).then(function(r){if(r.error)throw fail(r);return r.data})}
  var db={
    load:function(){return call(function(){return sb.rpc('bootstrap')})},
    save:function(rev,changes){return call(function(){return sb.rpc('apply_changes',{p_base_revision:rev,p_changes:changes})})},
    backup:function(copy){return call(function(){return sb.from('backups').insert({data:copy})})},
    lastBackup:function(){return call(function(){return sb.from('backups').select('data').order('id',{ascending:false}).limit(1).maybeSingle()}).then(function(d){return d?d.data:null})}
  };
  /* Asistente: pasa por /api/asistente (Cloudflare Pages Function + Workers AI); exige sesión */
  window.APP_AI=function(system,messages){
    return sb.auth.getSession().then(function(r){
      var t=r.data&&r.data.session&&r.data.session.access_token;
      if(!t){var e=new Error('Sin sesión');e.code='auth';throw e}
      return fetch('/api/asistente',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({system:system,messages:messages})})})
    .then(function(res){return res.json().catch(function(){return {}}).then(function(j){
      if(!res.ok||j.code){var e=new Error(j.error||'Error');e.code=j.code||(res.status===401?'auth':res.status===429?'rate':'err');throw e}
      return j})})};
  window.APP_LOGOUT=function(){var done=function(){location.reload()};sb.auth.signOut().then(done,done)};
  function enter(session){
    clearTimeout(fallback);
    if(uid){if(session.user.id!==uid)location.reload();return}
    uid=session.user.id;
    var m=session.user.user_metadata||{};
    window.APP_SESSION={email:session.user.email||'',name:m.full_name||m.name||'',avatar:m.avatar_url||m.picture||''};
    gate.hidden=true;show();ready(db);
  }
  sb.auth.getSession().then(function(r){clearTimeout(fallback);if(r.data&&r.data.session)enter(r.data.session);else showGate()},showGate);
  /* Fuera del propio aviso de Supabase para no bloquear su cola interna */
  sb.auth.onAuthStateChange(function(ev,s){setTimeout(function(){if(ev==='SIGNED_IN'&&s)enter(s);else if(ev==='SIGNED_OUT'&&uid)location.reload()},0)});
  var val=function(id){return document.getElementById(id).value};
  document.getElementById('gGoogle').onclick=function(){msg('Abriendo Google…');sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin}}).then(function(r){if(r.error)msg(r.error.message,1)})};
  document.getElementById('gForm').onsubmit=function(e){e.preventDefault();msg('Entrando…');sb.auth.signInWithPassword({email:val('em'),password:val('pw')}).then(function(r){if(r.error)msg(r.error.message==='Invalid login credentials'?'Correo o contraseña incorrectos.':'No se pudo entrar: '+r.error.message,1)});return false};
  document.getElementById('gEye').onclick=function(){var i=document.getElementById('pw'),on=i.type==='password';i.type=on?'text':'password';this.setAttribute('aria-pressed',String(on));this.setAttribute('aria-label',on?'Ocultar contraseña':'Mostrar contraseña');i.focus()};
  document.getElementById('gMagic').onclick=function(){
    var em=val('em');if(!em||!document.getElementById('em').checkValidity()){msg('Escribe tu correo primero.',1);return}
    msg('Enviando…');
    sb.auth.signInWithOtp({email:em,options:{emailRedirectTo:location.origin}}).then(function(r){
      if(!r.error){msg('Te hemos enviado el enlace. Revisa tu correo.');return}
      msg(/signups? (not allowed|are disabled|is disabled)/i.test(r.error.message)?'El registro de cuentas nuevas no está abierto todavía.':'No se pudo enviar: '+r.error.message,1)});
  };
})();
