// Asistente de normativa: Cloudflare Pages Function (ruta /api/asistente) con Workers AI (plan gratuito).
// Requiere sesión de Supabase válida. Binding `AI` y variables SUPABASE_URL / SUPABASE_KEY (públicas) en el proyecto de Pages.
const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export async function onRequestPost({ request, env }) {
  const auth = request.headers.get('Authorization') || '';
  if (!/^Bearer\s+\S+/.test(auth)) return json({ error: 'Sin sesión', code: 'auth' }, 401);
  const u = await fetch(env.SUPABASE_URL + '/auth/v1/user', { headers: { apikey: env.SUPABASE_KEY, Authorization: auth } });
  if (!u.ok) return json({ error: 'Sesión no válida', code: 'auth' }, 401);
  if (!env.AI) return json({ error: 'Falta el binding de IA', code: 'no_key' }, 200);

  let body;
  try { body = await request.json(); } catch { return json({ error: 'JSON no válido', code: 'err' }, 400); }
  const system = typeof body.system === 'string' ? body.system.slice(0, 30000) : '';
  const messages = (Array.isArray(body.messages) ? body.messages.slice(-12) : [])
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 4000) }));
  if (!messages.length || messages[messages.length - 1].role !== 'user') return json({ error: 'Conversación no válida', code: 'err' }, 400);

  try {
    const r = await env.AI.run(MODEL, { messages: [{ role: 'system', content: system }, ...messages], max_tokens: 700 });
    const text = (r && (r.response || (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content)) || '').toString().trim();
    return json({ text });
  } catch (e) {
    const rate = /limit|quota|capacity|429/i.test(String(e && e.message));
    return json({ error: 'Error de IA', code: rate ? 'rate' : 'err' }, rate ? 429 : 502);
  }
}
