import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {resolveUpdateCover,defaultUpdateCover} from '../src/lib/update-covers.mjs';
test('explicit cover takes precedence over research-derived cover',()=>{
 assert.deepEqual(resolveUpdateCover({cover:'/images/a.png',coverAlt:'A',canonicalResearch:'model-capability'}),{path:'/images/a.png',alt:'A'});
});
test('all registered editorial cover files exist and generated PNGs are 16:9',()=>{
 for(const data of ['image-generation','model-capability','privacy-anonymization','decision-benchmarks','inference-efficiency'].map(canonicalResearch=>({canonicalResearch})).concat([{slug:'small-decisions'},{}])){
  const cover=resolveUpdateCover(data);
  const file='public'+cover.path;
  assert.ok(existsSync(file),file);
  if(file.endsWith('.png')){const b=readFileSync(file);assert.equal(b.readUInt32BE(16),640);assert.equal(b.readUInt32BE(20),360);}
 }
 assert.equal(resolveUpdateCover({relatedResearch:['model-capability']}).path,'/images/updates/model-capability.png');
 assert.deepEqual(resolveUpdateCover({slug:'new-note'}),defaultUpdateCover);
});
