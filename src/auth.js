/* Capa de acceso y datos con Supabase. Hace que la app use Supabase donde antes usaba la base del artefacto:
   expone claude.use('db') con la misma interfaz (doc(ruta).get()/set()) y bloquea el arranque hasta iniciar sesión. */
(function(){
  var cfg=window.APP_CONFIG||{};
  var gate=document.getElementById('gate'),msg=function(t,bad){var e=document.getElementById('gMsg');if(e){e.textContent=t||'';e.style.color=bad?'var(--cfe)':''}};
  function show(){document.documentElement.classList.remove('pend')}
  /* Si getSession no responde en 6 s (o Supabase no carga), se muestra el acceso en vez de una página en blanco */
  var fallback=setTimeout(function(){gate.hidden=false;show()},6000);
  var sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_KEY,{auth:{persistSession:true,detectSessionInUrl:true,autoRefreshToken:true}});
  var ready;var dbReady=new Promise(function(r){ready=r});
  function name(p){return String(p).replace(/^app\//,'')}
  var db={doc:function(p){var n=name(p);return{
    get:function(){return sb.from('app_docs').select('data').eq('doc',n).maybeSingle().then(function(r){if(r.error)throw r.error;var d=r.data;return{exists:!!d,data:function(){return d.data}}})},
    set:function(v){return sb.auth.getUser().then(function(u){if(!u.data||!u.data.user)throw new Error('Sesión caducada');return sb.from('app_docs').upsert({user_id:u.data.user.id,doc:n,data:v},{onConflict:'user_id,doc'})}).then(function(r){if(r.error)throw r.error})}}}};
  var dl={save:function(o){return new Promise(function(res,rej){try{var b=o.data instanceof Blob?o.data:new Blob([o.data]);var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=o.filename;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500);res({saved:true})}catch(e){rej(e)}})}};
  window.claude={use:function(n){return n==='db'?dbReady:n==='downloads'?Promise.resolve(dl):Promise.resolve(null)}};
  function logout(){sb.auth.signOut().then(function(){location.reload()})}
  function enter(session){
    clearTimeout(fallback);
    gate.hidden=true;show();ready(db);
    if(document.getElementById('logoutBtn'))return;
    var nav=document.querySelector('nav.side');
    var box=document.createElement('div');box.style.cssText='margin-top:auto;padding-top:16px;border-top:1px solid var(--grid);display:grid;gap:6px';
    var who=document.createElement('span');who.textContent=who.title=session.user.email||'';who.style.cssText='font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
    var b=document.createElement('button');b.type='button';b.textContent='Cerrar sesión';b.id='logoutBtn';b.className='btn2 sm';b.onclick=logout;
    box.appendChild(who);box.appendChild(b);nav.appendChild(box);
  }
  sb.auth.getSession().then(function(r){clearTimeout(fallback);if(r.data&&r.data.session)enter(r.data.session);else{gate.hidden=false;show()}});
  sb.auth.onAuthStateChange(function(ev,s){if(ev==='SIGNED_IN'&&s)enter(s)});
  document.getElementById('gGoogle').onclick=function(){sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin}}).then(function(r){if(r.error)msg(r.error.message,1)})};
  document.getElementById('gForm').onsubmit=function(e){e.preventDefault();msg('Entrando…');sb.auth.signInWithPassword({email:document.getElementById('em').value,password:document.getElementById('pw').value}).then(function(r){if(r.error)msg('No se pudo entrar: '+r.error.message,1)});return false};
  document.getElementById('gMagic').onclick=function(){var em=document.getElementById('em').value;if(!em){msg('Escribe tu correo primero',1);return}sb.auth.signInWithOtp({email:em,options:{emailRedirectTo:location.origin,shouldCreateUser:false}}).then(function(r){msg(r.error?'No se pudo enviar: '+r.error.message:'Te hemos enviado el enlace. Revisa tu correo.',!!r.error)})};
})();
