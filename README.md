# Gestor de Vacaciones

Horas de vacaciones (bolsa anual y arrastre), permisos, calendario laboral, optimizador y exportaciones. Cada persona entra con su cuenta y solo ve sus datos. Ahora con asisente de IA.

Producción: https://calendar.bujan.dev

Reglas del proyecto en `CLAUDE.md`; modelo de datos en `docs/base-de-datos.md`.

## Desarrollo
```
bash scripts/build.sh          # genera dist/ (index.html y favicons)
bash supabase/tests/run.sh     # pruebas de la base de datos (necesita PostgreSQL local)
```
`src/config.js` lleva la URL de Supabase y la clave **pública** (ver `config.example.js`). Las pruebas del motor se ejecutan desde la app: Histórico → «Ejecutar pruebas».

## Despliegue
Cloudflare Pages (build `bash scripts/build.sh`, salida `dist`), Supabase (Auth + Postgres) y el Worker `keepalive`. Al fusionar en `main` se publica producción.

Las migraciones de `supabase/migrations` se aplican **antes** de publicar el código que las usa. No edites una migración ya aplicada: añade otra.

## Pasos manuales (una sola vez)
1. **Google Cloud → Credenciales**: crea un cliente OAuth (aplicación web).
   - Origen autorizado de JavaScript: `https://calendar.bujan.dev`
   - URI de redirección autorizado: `https://slseymwmsjolnhbxmzvh.supabase.co/auth/v1/callback`
2. **Supabase → Authentication → Providers → Google**: actívalo y pega el ID y el secreto del cliente.
3. **Supabase → Authentication → URL Configuration**: Site URL `https://calendar.bujan.dev` y Redirect URLs `https://calendar.bujan.dev/**`.
4. **Cloudflare Pages**: conecta este repositorio con build command `bash scripts/build.sh` y output `dist`. Dominio personalizado: `calendar.bujan.dev`.

## Abrir la app a más personas
Mientras «Allow new users to sign up» esté desactivado, solo entran las cuentas que ya existen. Antes de activarlo:

1. **Correo propio (SMTP)** en Supabase → Authentication: el servicio de correo incluido es solo para pruebas y no sirve para enviar enlaces de acceso a terceros.
2. **Google Cloud → pantalla de consentimiento OAuth**: publica la aplicación; en modo de prueba solo entran los usuarios de prueba.
3. **Supabase → Authentication**: activa la protección de contraseñas filtradas si tu plan la ofrece.
4. **Supabase → Authentication**: activa «Allow new users to sign up».

Una cuenta nueva empieza vacía: crea su primer ejercicio y puede añadir los festivos oficiales de una plantilla. La sección Normativa y los enlaces a Timedesk siguen pensados para una empresa y un convenio concretos.

## Datos
La primera carga copia los datos de la tabla antigua `app_docs` a las tablas nuevas; no hay que importar nada. `app_docs` se conserva sin cambios, pero la versión anterior de la app no verá lo que se guarde desde la nueva.
