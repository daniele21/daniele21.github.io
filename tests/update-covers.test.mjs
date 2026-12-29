import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {resolveUpdateCover,defaultUpdateCover} from '../src/lib/update-covers.mjs';
test('explicit cover takes precedence over research-derived cover',()=>{
 assert.deepEqual(resolveUpdateCover({cover:'/images/a.png',coverAlt:'A',canonicalResearch:'model-capability'}),{path:'/images/a.png',alt:'A'});
});
test('all registered editorial cover files exist and research covers are 1200x675',async()=>{
 const sharp=(await import('sharp')).default;
 for(const data of ['image-generation','model-capability','privacy-anonymization','decision-benchmarks','inference-efficiency'].map(canonicalResearch=>({canonicalResearch})).concat([{}])){
  const cover=resolveUpdateCover(data);
  const file='public'+cover.path;
  assert.ok(existsSync(file),file);
  if(data.canonicalResearch){const m=await sharp(file).metadata();assert.deepEqual([m.width,m.height],[1200,675],file)}
 }
 assert.equal(resolveUpdateCover({relatedResearch:['model-capability']}).path,'/images/updates/covers/model-capability.png');
 assert.deepEqual(resolveUpdateCover({slug:'new-note'}),defaultUpdateCover);
});
