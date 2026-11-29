# Gestor de Vacaciones
Ver `CLAUDE.md`. Despliegue: Cloudflare Pages (build `bash scripts/build.sh`, salida `dist`), Supabase (Auth + Postgres) y Worker `keepalive`.

Producción: https://calendar.bujan.dev

## Pasos manuales (una sola vez)
1. **Google Cloud → Credenciales**: crea un cliente OAuth (aplicación web).
   - Origen autorizado de JavaScript: `https://calendar.bujan.dev`
   - URI de redirección autorizado: `https://slseymwmsjolnhbxmzvh.supabase.co/auth/v1/callback`
2. **Supabase → Authentication → Providers → Google**: actívalo y pega el ID y el secreto del cliente.
3. **Supabase → Authentication → URL Configuration**: Site URL `https://calendar.bujan.dev` y Redirect URLs `https://calendar.bujan.dev/**`.
4. **Supabase → Authentication**: desactiva «Allow new users to sign up».
5. **Cloudflare Pages**: conecta este repositorio con build command `bash scripts/build.sh` y output `dist`. Dominio personalizado: `calendar.bujan.dev`.

## Datos
Ya están migrados a la tabla `app_docs`; no hay que importar nada.
