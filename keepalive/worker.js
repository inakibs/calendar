// Worker con cron: una consulta mínima a Supabase para que el proyecto gratuito no se pause por inactividad.
export default {
  async scheduled(_event, env, ctx) { ctx.waitUntil(ping(env)); },
  async fetch(_req, env) { const r = await ping(env); return new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json' } }); },
};
async function ping(env) {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/keepalive?select=id&limit=1`, {
    headers: { apikey: env.SUPABASE_KEY, Authorization: `Bearer ${env.SUPABASE_KEY}` },
  });
  const out = { status: res.status, at: new Date().toISOString() };
  console.log('keepalive', JSON.stringify(out));
  return out;
}
