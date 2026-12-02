// Asistente de normativa: reenvía la consulta a la API de Anthropic con la clave guardada como secreto.
// Despliegue: supabase functions deploy asistente  (verify_jwt activo: solo usuarios con sesión).
// Secretos: ANTHROPIC_API_KEY (obligatorio) y ASSISTANT_MODEL (opcional, por defecto claude-haiku-5-5).
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Método no permitido", code: "err" }, 405);
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json({ error: "Falta ANTHROPIC_API_KEY", code: "no_key" }, 200);

  let body: { system?: unknown; messages?: unknown };
  try { body = await req.json(); } catch { return json({ error: "JSON no válido", code: "err" }, 400); }
  const system = typeof body.system === "string" ? body.system.slice(0, 30000) : "";
  const raw = Array.isArray(body.messages) ? body.messages.slice(-12) : [];
  const messages = raw
    .filter((m: any) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m: any) => ({ role: m.role, content: String(m.content).slice(0, 4000) }));
  if (!messages.length || messages[0].role !== "user" || messages[messages.length - 1].role !== "user") {
    return json({ error: "Conversación no válida", code: "err" }, 400);
  }

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: Deno.env.get("ASSISTANT_MODEL") || "claude-haiku-5-5",
      max_tokens: 700,
      system,
      messages,
    }),
  });
  if (r.status === 429) return json({ error: "Demasiadas consultas", code: "rate" }, 429);
  if (!r.ok) return json({ error: "Error del proveedor de IA", code: "err" }, 502);
  const out = await r.json();
  const text = (out.content || []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("\n").trim();
  return json({ text });
});
