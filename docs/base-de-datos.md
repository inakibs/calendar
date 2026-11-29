# Base de datos

Supabase (Postgres 17). Cada persona solo puede leer y escribir sus propias filas (RLS). El cliente usa únicamente la clave pública.

## Modelo

```
auth.users
  └─ profiles                 nombre, avatar, metadatos de la app, revisión
       ├─ work_years          bolsa de cada ejercicio        (usuario, año)
       │    └─ vacation_periods                              (usuario, id)
       ├─ work_calendars      jornada de cada año            (usuario, año)
       │    ├─ holidays                                      (usuario, año, día)
       │    └─ day_exceptions                                (usuario, año, día)
       ├─ permit_types        catálogo propio de permisos    (usuario, id)
       ├─ permits                                            (usuario, id)
       │    └─ permit_segments                               (usuario, permiso, posición)
       ├─ activity_log        historial, solo crece
       └─ backups             copias de seguridad (se conservan 10)

calendar_templates            plantillas compartidas, solo lectura
app_docs                      modelo anterior: se conserva sin cambios
keepalive                     consulta periódica del Worker
```

Las columnas `extra` guardan los campos que la app envíe y el esquema aún no conozca, para no perder nada.

## Cómo habla la app con la base

| Función | Uso |
| --- | --- |
| `bootstrap()` | Carga inicial: crea el perfil, copia los datos antiguos si toca y devuelve `{revision, profile, templates, state}`. |
| `apply_changes(revisión, cambios)` | Guarda solo lo modificado, en una única transacción, y devuelve la nueva revisión. |

Ambas son `security invoker`: las políticas RLS se aplican también dentro de ellas.

**Conflictos.** Cada guardado indica la revisión sobre la que se hizo. Si otro dispositivo ha guardado antes, la base responde 409 (`conflict`) y no cambia nada: la app pide recargar.

## Paso desde `app_docs`

La primera carga con la versión nueva copia los documentos a las tablas. Mientras no se haya guardado nada con la versión nueva, si la versión antigua vuelve a escribir, la siguiente carga vuelve a copiar. Después del primer guardado nuevo, `app_docs` ya no se lee.

`app_docs` no se borra. Cuando lleves un tiempo usando la versión nueva y hayas exportado una copia, se puede eliminar en una migración aparte.

**Volver atrás.** La versión anterior sigue funcionando contra `app_docs`, pero no verá lo que se haya guardado con la nueva.

## Escala

- Una fila por periodo, permiso, festivo o apunte: guardar un cambio no reescribe el resto.
- Claves e índices empiezan por `user_id`, así que cada consulta solo recorre los datos de quien la hace.
- El historial se lee limitado a los 400 apuntes más recientes; las copias se podan solas.
- `bootstrap()` devuelve todos los ejercicios. Si algún día pesa demasiado, se puede cargar por año sin cambiar las tablas.

## Migraciones y pruebas

```
supabase/migrations/001_vacaciones_schema_inicial.sql
supabase/migrations/002_endurecer_y_backup.sql
supabase/migrations/003_arquitectura_multiusuario.sql
bash supabase/tests/run.sh      # Postgres temporal local + pruebas
```

`supabase/tests/huella.sql` devuelve una huella del esquema para comparar el proyecto remoto con las migraciones del repositorio.

Las tres migraciones ya están aplicadas en el proyecto. No edites una migración aplicada: añade otra.
