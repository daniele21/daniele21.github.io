import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {selectModelLead,selectImageLead,selectDecisionLead,validRoutingSnapshot} from '../src/lib/research-lead-evidence.mjs';
const read=async p=>JSON.parse(await readFile(new URL('../public/evidence/'+p,import.meta.url),'utf8'));
const overview=await read('model-capability/v1/overview.json');
const imageManifest=await read('image-generation/v1/manifest.json');
const routing=await read('decision-benchmarks/v1/portfolio-summary.json');
test('image lead uses the manifest video and matched source/AI-enhanced pair',()=>{
 const {item,crop,video,examples}=selectImageLead(imageManifest);
 assert.equal(item.id,'pair-09:roi6');assert.equal(examples,5);assert.equal(crop.w,1/12);
 assert.ok(crop.x>=0&&crop.y>=0&&crop.x+crop.w<=1&&crop.y+crop.w<=1);
 assert.deepEqual(['original','refined'].map(role=>item.artifacts[role].file),['01-original.webp','01-refined.webp']);
 assert.deepEqual([video.file,video.poster,video.duration],['video.mp4','poster.webp',25]);
 assert.throws(()=>selectImageLead({...imageManifest,video:null}));
 assert.throws(()=>selectImageLead({...imageManifest,items:[]}));
});
test('lead model trade-off derives from the matched 508-case cohort',()=>{
 const model=selectModelLead(overview);
 assert.equal(model.hardware,'Apple M6');assert.equal(model.cases,508);assert.equal(model.capabilities,6);
 assert.deepEqual(model.rows.map(r=>r.overall_quality_score.toFixed(1)),['84.8','81.4','73.8']);
 assert.deepEqual(model.rows.map(r=>(r.latency_p50_ms/1000).toFixed(2)),['7.15','2.53','1.58']);
 assert.ok(model.maxLatency>0);assert.throws(()=>selectModelLead({...overview,capabilities:[]}));
});
test('intent lead uses public MCB accuracy on one signature and excludes JEV routing data',()=>{
 const d=selectDecisionLead(overview);assert.equal(d.cases,154);
 assert.deepEqual(d.rows.map(r=>(r.primary_value*100).toFixed(1)),['70.1','66.9','69.5']);
 assert.equal(new Set(d.rows.map(r=>r.benchmark_signature)).size,1);
 assert.ok(d.rows.every(r=>r.capability_id==='intent-classification'));
 assert.throws(()=>selectDecisionLead({...overview,cells:overview.cells.filter(c=>c!==overview.cells.find(r=>r.run_id===d.rows[0].run_id))}));
 assert.ok(validRoutingSnapshot(routing));assert.equal(routing.routing.comparison_group.model_count,4);
 assert.equal(routing.routing.other_runs[0].requests,24);
 assert.equal(validRoutingSnapshot({...routing,publication:{...routing.publication,restricted_jev_typesafe_clm_metrics_included:true}}),false);
});

