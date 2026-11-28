#!/usr/bin/env bash
# Genera dist/index.html (app + pantalla de acceso + capa Supabase) a partir de src/
set -euo pipefail
cd "$(dirname "$0")/../src"
mkdir -p ../dist
{
  cat 1-head.html 2-body.html gate.html
  echo '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"></script>'
  echo "<script>"; cat config.js; echo "</script>"
  echo "<script>"; cat gate-mo.js; echo "</script>"
  echo "<script>"; cat auth.js; echo "</script>"
  echo "<script>"
  cat 3-engine.js 4-data.js 4b-hist.js 5-core.js 6-dash.js 7-cal.js 8-vac.js 9-perm.js 9b-norm.js 10-opt.js 11-cfg.js 12-hist.js \
    | sed 's/setTimeout(()=>r(null),6000)/setTimeout(()=>r(null),900000)/'
  echo "</script>"
} > ../dist/index.html
echo "dist/index.html $(wc -c < ../dist/index.html) bytes"
