#!/usr/bin/env bash
set -euo pipefail
export ASTRO_BASE=/dev/ ASTRO_TELEMETRY_DISABLED=1
npm ci --no-audit --no-fund --ignore-scripts
npm run verify
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync('dist/research/model-capability/index.html', 'utf8');
for (const term of ['Core v3', 'Advanced v1', '468 casi', 'Da dove vengono questi numeri?', 'Partirei da venti fatture reali.', '300 casi', 'Chi arriva primo tra i due Qwen?', '91,49', '84,32', '87,33', '90,00', 'data-mcb-live-link']) assert.ok(html.includes(term),term);
assert.ok(!html.includes('Explore the full benchmark'));
console.log('MCB article and Qwen comparison verified');
JS
