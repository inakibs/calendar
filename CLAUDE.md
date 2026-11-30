# Gestor de Vacaciones

App multiusuario (UI en español) para horas de vacaciones (bolsa anual + arrastre), permisos, calendario laboral (plantilla de Navarra/Pamplona), optimizador y exportaciones. Cada persona solo ve sus datos.

## Estructura
- `src/*.js|html`: la app, en orden de carga: `1-head`, `2-body`, `gate`, `config`, `auth`, `3-engine` (motor de cálculo único), `4-data`, `4b-fuentes`, `5-core` (estado y guardado), `5b-shell` (menús, cargas, estados vacíos), `6-dash`, `7-cal`, `8-vac`, `9-perm`, `9b-norm`, `10-opt`, `11-cfg`, `12-hist` (arranque al final).
- `src/gate.html`, `src/auth.js`, `src/config.js`: pantalla de acceso y capa Supabase (expone `claude.use('db')` y `claude.use('downloads')`).
- `public/`: favicons; el build los copia a `dist/`.
- `scripts/build.sh`: genera `dist/`. Cloudflare Pages lo publica.
- `supabase/migrations`: esquema (tablas por entidad con RLS por usuario; funciones `bootstrap` y `apply_changes`). Ver `docs/base-de-datos.md`.
- `supabase/tests`: pruebas de la base (`bash supabase/tests/run.sh`).
- `keepalive/`: Worker con cron cada 3 días que consulta Supabase.

## Reglas del dominio (no romper)
- No inventar datos: marcar lo incierto. Un solo motor de cálculo (`compute`, `dayInfo`, `optimize`, `optimizePlan`).
- Las vacaciones futuras se reservan; se consumen solo si han pasado y están confirmadas. Los permisos no consumen vacaciones.
- Colores fijos: verde 7 h, azul 8,25 h, rojo festivo, gris fin de semana.
- El optimizador nunca aplica propuestas solo: el usuario las añade.
- Festivos, fines de semana y permisos no consumen horas: nunca se marcan como días a pedir. Las reducciones de jornada del plan sí se marcan, con sus horas.
- No trasladar automáticamente festivos de 2027 a otros años.
- Catálogo de permisos: una entrada por concepto, con Estatuto (`4-data.js`) y convenio (`CONV_PERMITS`); no duplicar entradas. Las reglas dependen de la fecha del hecho. Para cambiar el catálogo oficial, subir `CAT_REV` y ampliar `upgradeCatalog`: nunca sobrescribir lo editado a mano ni cambiar permisos ya registrados.
- El RDL 42/2026 está pendiente de convalidación: si se convalida o se deroga, actualizar catálogo y avisos.

## Datos y seguridad
- Solo claves públicas (publishable/anon) en el cliente. Nunca `service_role`.
- El repositorio no contiene datos personales: ni en el código, ni en pruebas, ni en capturas. Las pruebas usan datos ficticios.
- Toda tabla nueva lleva RLS con política por usuario y entra en las pruebas.
- No editar migraciones aplicadas: añadir otra.
- Si la carga falla, no se guarda nada ni se muestra como cuenta vacía.
- Un campo nuevo en el estado debe sobrevivir a guardar y volver a cargar.

## Pruebas
Las pruebas internas están en `12-hist.js` (tests en la app). Tras cambiar el motor, ejecutarlas. Tras cambiar el esquema o el guardado, ejecutar también las de `supabase/tests`.
