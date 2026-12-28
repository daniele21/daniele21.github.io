#!/usr/bin/env bash
set -euo pipefail
export ASTRO_BASE=/dev/ ASTRO_TELEMETRY_DISABLED=1
npm ci --no-audit --no-fund --ignore-scripts
npm run verify
for key in updates/modello-ai-piu-grande updates/the-future-of-ai-is-personal research/inference-efficiency research/model-capability research/privacy-anonymization; do
 page="dist/$key/index.html"
 grep -Eq '<strong[^>]*><em|<em[^>]*><strong' "$page"
 if grep -qF '***' "$page"; then exit 1; fi
done
