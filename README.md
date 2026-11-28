# Gestor de Vacaciones
Ver `CLAUDE.md`. Despliegue: Cloudflare Pages (build `bash scripts/build.sh`, salida `dist`), Supabase (Auth + Postgres) y Worker `keepalive`.

## Pasos manuales (una sola vez)
1. **Supabase → Authentication → Providers → Google**: activa y pega ID/secreto de Google Cloud. Redirect de Google: `https://slseymwmsjolnhbxmzvh.supabase.co/auth/v1/callback`.
2. **Authentication → URL Configuration**: Site URL y Redirect URLs = tu subdominio (`https://vacaciones.tudominio.com`).
3. **Authentication → Providers → Email**: desactiva «Allow new users to sign up» y crea tu usuario en Users (Add user).
4. **Cloudflare Pages**: conecta este repositorio. Build command `bash scripts/build.sh`, output `dist`. Añade el dominio personalizado.
5. **Datos**: en la app actual (artefacto) Histórico → exporta copia; en el sitio nuevo, Histórico → Restaurar copia.
