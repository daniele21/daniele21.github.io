#!/usr/bin/env bash
set -euo pipefail
export ASTRO_BASE=/dev/ ASTRO_TELEMETRY_DISABLED=1
npm ci --no-audit --no-fund --ignore-scripts
npm run verify
for key in ai-locale dimensioni-modelli controllo-dei-dati; do
 page="dist/segnali/$key/index.html"
 grep -qF 'class="finding"' "$page"
 grep -qF '<strong>' "$page"
 if grep -qF '**' "$page"; then exit 1; fi
done
