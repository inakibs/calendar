# Gestor de Vacaciones

App personal de un solo usuario (UI en español) para horas de vacaciones (bolsa anual + arrastre), permisos, calendario laboral de Navarra/Pamplona, optimizador y exportaciones.

## Estructura
- `src/*.js|html`: la app, en orden de carga: `1-head`, `2-body`, `3-engine` (motor de cálculo único), `4-data`, `4b-hist`, `5-core`, `6-dash`, `7-cal`, `8-vac`, `9-perm`, `9b-norm`, `10-opt`, `11-cfg`, `12-hist`.
- `src/gate.html`, `src/auth.js`, `src/config.js`: pantalla de acceso y capa Supabase (simula `claude.use('db')`).
- `scripts/build.sh`: genera `dist/index.html`. Cloudflare Pages publica `dist/`.
- `supabase/migrations`: esquema (tabla `app_docs` con RLS por usuario, `keepalive`).
- `keepalive/`: Worker con cron cada 3 días que consulta Supabase.

## Reglas del dominio (no romper)
- No inventar datos: marcar lo incierto. Un solo motor de cálculo (`compute`, `dayInfo`, `optimize`, `optimizePlan`).
- Las vacaciones futuras se reservan; se consumen solo si han pasado y están confirmadas. Los permisos no consumen vacaciones.
- Colores fijos: verde 7 h, azul 8,25 h, rojo festivo, gris fin de semana.
- El optimizador nunca aplica propuestas solo: el usuario las añade.
- No trasladar automáticamente festivos de 2027 a otros años.
- Solo claves públicas (publishable/anon) en el cliente. Nunca `service_role`.

## Pruebas
Las pruebas internas están en `12-hist.js` (tests en la app). Tras cambiar el motor, ejecutarlas.
