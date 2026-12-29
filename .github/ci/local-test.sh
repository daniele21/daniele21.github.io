#!/usr/bin/env bash
set -euo pipefail
export ASTRO_TELEMETRY_DISABLED=1
unset ASTRO_BASE
npm ci --no-audit --no-fund --ignore-scripts
npm run verify
for key in segnali/ai-locale segnali/dimensioni-modelli segnali/controllo-dei-dati updates/modello-ai-piu-grande updates/the-future-of-ai-is-personal research/inference-efficiency research/model-capability research/privacy-anonymization; do
 test -s "dist/$key/index.html"
done
grep -qF 'href="/segnali/ai-locale/"' dist/index.html
if grep -qF 'href="/dev/' dist/index.html; then exit 1; fi
