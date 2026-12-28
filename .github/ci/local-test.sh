#!/usr/bin/env bash
set -euo pipefail
export ASTRO_BASE=/dev/ ASTRO_TELEMETRY_DISABLED=1
npm ci --no-audit --no-fund --ignore-scripts
npm run verify
for key in ai-locale dimensioni-modelli controllo-dei-dati; do
 grep -qF "/dev/segnali/$key/" dist/index.html
 grep -qF 'id="sphere"' "dist/segnali/$key/index.html"
done
for path in research/inference-efficiency research/privacy-anonymization research/model-capability updates/modello-ai-piu-grande updates/the-future-of-ai-is-personal; do
 grep -qF "/dev/$path/" dist/segnali/*/index.html
 test -s "dist/$path/index.html"
done
