#!/usr/bin/env bash
set -euo pipefail
export ASTRO_BASE=/dev/ ASTRO_TELEMETRY_DISABLED=1
npm ci --no-audit --no-fund --ignore-scripts
npm run verify
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
const path='updates/quanto-conviene-il-reasoning/';
const html=readFileSync('dist/'+path+'index.html','utf8');
assert.ok(html.includes('href="/dev/research/model-capability/"'));
assert.ok(readFileSync('dist/updates/index.html','utf8').includes('/dev/'+path));
for(const file of ['covers/quanto-conviene-il-reasoning.png','reasoning/qwen4.svg','reasoning/qwen38.svg','reasoning/gemma-loyal.svg']){
 const src='/images/updates/'+file;
 assert.ok(html.includes('src="/dev'+src+'"'),file);
 assert.ok(statSync('dist'+src).size>500);
}
assert.ok(!html.includes('<table'));
console.log('Reasoning staging article, archive, cover and all three charts verified');
JS
