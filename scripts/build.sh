#!/usr/bin/env bash
# Genera dist/ (index.html + iconos) a partir de src/ y public/
set -euo pipefail
cd "$(dirname "$0")/../src"
mkdir -p ../dist
{
  cat 1-head.html 2-body.html gate.html
  echo '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"></script>'
  echo "<script>"; cat config.js; echo "</script>"
  echo "<script>"; cat auth.js; echo "</script>"
  echo "<script>"
  cat 3-engine.js 4-data.js 4b-fuentes.js 5-core.js 5b-shell.js 6-dash.js 7-cal.js 8-vac.js 9-perm.js 9b-norm.js 10-opt.js 11-cfg.js 12-hist.js
  echo "</script>"
  echo "</body>"
  echo "</html>"
} > ../dist/index.html
cp ../public/* ../dist/
echo "dist/index.html $(wc -c < ../dist/index.html) bytes"
