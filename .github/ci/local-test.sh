#!/usr/bin/env bash
set -euo pipefail
export ASTRO_BASE=/dev/ ASTRO_TELEMETRY_DISABLED=1
npm ci --no-audit --no-fund --ignore-scripts
npm run verify
for key in ai-locale dimensioni-modelli controllo-dei-dati; do
 grep -qF "/dev/segnali/$key/" dist/index.html
 page="dist/segnali/$key/index.html"
 grep -qF 'class="detail"' "$page"
 grep -qF 'class="source"' "$page"
done
