#!/usr/bin/env bash
set -euo pipefail
export ASTRO_BASE=/dev/ ASTRO_TELEMETRY_DISABLED=1
npm ci --no-audit --no-fund --ignore-scripts
npm run verify
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
const path='updates/cache-e-inferenza/';
const html=readFileSync('dist/'+path+'index.html','utf8');
assert.ok(html.includes('href="/dev/research/inference-efficiency/"'));
const primary=readFileSync('dist/research/inference-efficiency/index.html','utf8');
assert.ok(primary.includes('href="/dev/'+path+'"'));
for(const [page,file] of [[primary,'covers/inference-efficiency.png'],[primary,'inference/static2.svg'],[primary,'inference/maximum.svg'],[html,'covers/cache-e-inferenza.png'],[html,'inference/cache.svg']]){
 const src='/images/updates/'+file;
 assert.ok(page.includes('src="/dev'+src+'"'),file);
 assert.ok(statSync('dist'+src).size>500);
}
JS
