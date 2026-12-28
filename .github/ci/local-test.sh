#!/usr/bin/env bash
set -euo pipefail
export ASTRO_BASE=/dev/ ASTRO_TELEMETRY_DISABLED=1
npm ci --no-audit --no-fund --ignore-scripts
npm run verify
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('dist/index.html','utf8').split('id="segnali"')[1].split('</section>')[0];
assert.deepEqual([...html.matchAll(/<p class="signal-action"[^>]*>([^<]+)<\/p>/g)].map(m=>m[1]),["Quanto puoi fare con l’hardware che possiedi già?","Il modello più potente è sempre quello più adatto al tuo lavoro?","Cosa succede ai tuoi dati dopo che premi Invio?"]);
assert.ok(!html.includes('signal-proof')&&!html.includes('llama.cpp'));
for(const key of ['ai-locale','dimensioni-modelli','controllo-dei-dati']) {
 assert.ok(html.includes('/dev/segnali/'+key+'/'));
 assert.ok(readFileSync('dist/segnali/'+key+'/index.html','utf8').includes('class="finding"'));
}
JS
