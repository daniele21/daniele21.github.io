#!/usr/bin/env bash
set -euo pipefail
export ASTRO_BASE=/dev/ ASTRO_TELEMETRY_DISABLED=1
npm ci --no-audit --no-fund --ignore-scripts
npm run verify
page=dist/updates/modello-ai-piu-grande/index.html
for file in covers/modello-ai-piu-grande.png size/intenti.svg size/calcoli.svg; do
 test -s "dist/images/updates/$file"
 grep -qF "/dev/images/updates/$file" "$page"
done
grep -qF '/dev/research/model-capability/' "$page"
grep -qF '/dev/updates/quanto-conviene-il-reasoning/' "$page"
