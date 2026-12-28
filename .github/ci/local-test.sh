#!/usr/bin/env bash
set -euo pipefail
export ASTRO_BASE=/dev/ ASTRO_TELEMETRY_DISABLED=1
npm ci --no-audit --no-fund --ignore-scripts
npm run verify
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('dist/research/model-capability/index.html','utf8');
const section=html.split('id="results"')[1].split('id="implication-title"')[0];
assert.ok(section.includes('href="/dev/updates/quanto-conviene-il-reasoning/"'));
assert.ok(readFileSync('dist/updates/quanto-conviene-il-reasoning/index.html','utf8').includes('Quanto conviene far ragionare'));
JS
