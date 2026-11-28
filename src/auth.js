/* Capa de acceso y datos con Supabase. Hace que la app use Supabase donde antes usaba la base del artefacto:
   expone claude.use('db') con la misma interfaz (doc(ruta).get()/set()) y bloquea el arranque hasta iniciar sesión. */
(function(){
  var cfg=window.APP_CONFIG||{};
  var gate=document.getElementById('gate'),msg=function(t,bad){var e=document.getElementById('gMsg');if(e){e.textContent=t||'';e.style.color=bad?'var(--cfe)':''}};
  var sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_KEY,{auth:{persistSession:true,detectSessionInUrl:true,autoRefreshToken:true}});
  var ready;var dbReady=new Promise(function(r){ready=r});
  function name(p){return String(p).replace(/^app\//,'')}
  var db={doc:function(p){var n=name(p);return{
    get:function(){return sb.from('app_docs').select('data').eq('doc',n).maybeSingle().then(function(r){if(r.error)throw r.error;var d=r.data;return{exists:!!d,data:function(){return d.data}}})},
    set:function(v){return sb.auth.getUser().then(function(u){if(!u.data||!u.data.user)throw new Error('Sesión caducada');return sb.from('app_docs').upsert({user_id:u.data.user.id,doc:n,data:v},{onConflict:'user_id,doc'})}).then(function(r){if(r.error)throw r.error})}}}};
  var dl={save:function(o){return new Promise(function(res,rej){try{var b=o.data instanceof Blob?o.data:new Blob([o.data]);var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=o.filename;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500);res({saved:true})}catch(e){rej(e)}})}};
  window.claude={use:function(n){return n==='db'?dbReady:n==='downloads'?Promise.resolve(dl):Promise.resolve(null)}};
  function logout(){sb.auth.signOut().then(function(){location.reload()})}
  function enter(){
    gate.hidden=true;ready(db);
    var b=document.createElement('button');b.textContent='Cerrar sesión';b.id='logoutBtn';b.className='btn2 sm';b.style.cssText='position:fixed;left:16px;bottom:16px;z-index:50';b.onclick=logout;document.body.appendChild(b);
  }
  sb.auth.getSession().then(function(r){if(r.data&&r.data.session)enter();else gate.hidden=false});
  sb.auth.onAuthStateChange(function(ev,s){if(ev==='SIGNED_IN'&&s&&gate&&!gate.hidden){enter()}});
  document.getElementById('gGoogle').onclick=function(){sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin}}).then(function(r){if(r.error)msg(r.error.message,1)})};
  document.getElementById('gForm').onsubmit=function(e){e.preventDefault();msg('Entrando…');sb.auth.signInWithPassword({email:document.getElementById('em').value,password:document.getElementById('pw').value}).then(function(r){if(r.error)msg('No se pudo entrar: '+r.error.message,1)});return false};
  document.getElementById('gMagic').onclick=function(){var em=document.getElementById('em').value;if(!em){msg('Escribe tu correo primero',1);return}sb.auth.signInWithOtp({email:em,options:{emailRedirectTo:location.origin,shouldCreateUser:false}}).then(function(r){msg(r.error?'No se pudo enviar: '+r.error.message:'Te hemos enviado el enlace. Revisa tu correo.',!!r.error)})};
})();
