#!/usr/bin/env bash
# Levanta un Postgres temporal, aplica las migraciones y ejecuta las pruebas. Requiere los binarios de PostgreSQL.
set -euo pipefail
cd "$(dirname "$0")/.."
BIN=${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin | tail -1)}
DIR=$(mktemp -d); AS=""
if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; AS="runuser -u postgres --"; fi
trap '$AS "$BIN/pg_ctl" -D "$DIR/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DIR"' EXIT
$AS "$BIN/initdb" -D "$DIR/db" -U postgres -E UTF8 >/dev/null
$AS "$BIN/pg_ctl" -D "$DIR/db" -o "-k $DIR -c listen_addresses=''" -l "$DIR/log" -w start >/dev/null
for f in tests/00_entorno_local.sql migrations/*.sql tests/10_pruebas.sql; do
  psql -q -h "$DIR" -U postgres -d postgres -v ON_ERROR_STOP=1 -o /dev/null -f "$f" 2>&1 | sed -E 's/^psql:[^ ]+ NOTICE:  //'
done
echo "Pruebas de base de datos: correctas"
