import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { selectLatestLocalCohort, projectMcbBundle } from '../src/scripts/mcbPortfolio.mjs';

const snapshot = JSON.parse(await readFile(new URL('../public/evidence/model-capability/v1/overview.json', import.meta.url), 'utf8'));

test('published portfolio preserves source provenance and model inventory', () => {
  assert.equal(snapshot.schema_version,'mcb-portfolio-v1');
  assert.match(snapshot.source.commit,/^[a-f0-9]{40}$/);
  assert.match(snapshot.source.blob_sha,/^[a-f0-9]{40}$/);
  assert.ok(Number.isFinite(Date.parse(snapshot.source.generated_at_utc)));
  assert.equal(snapshot.source.published_models,snapshot.models.length);
  assert.ok(snapshot.source.published_runs>=snapshot.models.length);
  assert.equal(new Set(snapshot.models.map(m=>m.model_signature)).size,snapshot.models.length);
  assert.ok(snapshot.cells.length>0);
  assert.ok(snapshot.frontier.points.every(p=>snapshot.models.some(m=>m.model_signature===p.model_signature)));
});
test('headline selects a matched complete core cohort from actual published measurements', () => {
  const cohort=selectLatestLocalCohort(snapshot);
  assert.ok(cohort && cohort.members.length>=2);
  assert.ok(cohort.members.every(m=>m.quality_coverage_complete && m.quality_coverage_capabilities===snapshot.capabilities.length &&
    m.execution_profile==='core' && m.deployment==='local' && m.hardware.cpu_model===cohort.hardware && m.observed_case_count===cohort.cases));
  const signature=m=>snapshot.decision.capability_summaries.filter(c=>c.model_signature===m.model_signature)
    .map(c=>[c.capability_id,c.benchmark_signature,c.sample_count,c.primary_metric]).sort((a,b)=>a[0].localeCompare(b[0]));
  for(const m of cohort.members) assert.deepEqual(signature(m),signature(cohort.highest));
  assert.equal(cohort.highest.overall_quality_score,Math.max(...cohort.members.map(m=>m.overall_quality_score)));
  assert.equal(cohort.fastest.latency_p50_ms,Math.min(...cohort.members.map(m=>m.latency_p50_ms)));
  if(snapshot.source.commit==='91ebd971e7e7aad4a065c69b3a889d28ae1fb34b'){
    assert.equal(snapshot.models.length,32);
    assert.equal(snapshot.cells.length,146);
    assert.equal(snapshot.source.published_runs,117);
    assert.equal(cohort.cases,508);
    assert.deepEqual(cohort.members.map(m=>m.model_key),['lfm2.5-24b-a2b-ud-q4-k-xl','gemma-4-12b-it-q4km','qwen4-35b-a3b-dwarfstar-q4']);
  }
});
test('partial coverage, changed dataset signatures and changed sample counts cannot produce a headline pair', () => {
  const cohort=selectLatestLocalCohort(snapshot);
  const a=cohort.members[0], b=cohort.members[1];
  const base={capabilities:snapshot.capabilities,decision:{
    model_summaries:[a,b],
    capability_summaries:snapshot.decision.capability_summaries.filter(row=>[a.model_signature,b.model_signature].includes(row.model_signature))
  }};
  assert.equal(selectLatestLocalCohort(base).members.length,2);
  for(const change of [
    d=>{d.decision.model_summaries[1].quality_coverage_complete=false},
    d=>{d.decision.capability_summaries.find(c=>c.model_signature===b.model_signature).benchmark_signature='other'},
    d=>{d.decision.capability_summaries.find(c=>c.model_signature===b.model_signature).sample_count--},
    d=>{d.decision.model_summaries[1].hardware.cpu_model='different host'},
    d=>{d.decision.model_summaries[1].overall_quality_score=null},
  ]){
    const fixture=structuredClone(base);
    change(fixture);
    assert.equal(selectLatestLocalCohort(fixture),null);
  }
  assert.throws(()=>projectMcbBundle({schema_version:'1'},{}),/incomplete/);
});

test('category coverage treats math versions as one category without double-weighting', async () => {
  const {getMcbCategoryCoverage}=await import('../src/scripts/mcbPortfolio.mjs');
  const capabilities=['intent-classification','mathematical-reasoning','mathematical-reasoning-v2','oos-calibration','qa-abstention','structured-output'];
  const row=(capability_id,normalized_quality_score)=>({model_signature:'m',capability_id,normalized_quality_score,sample_count:40});
  const base=[row(capabilities[0],100),row(capabilities[1],50),row(capabilities[3],100),row(capabilities[4],100),row(capabilities[5],100)];
  const calc=rows=>getMcbCategoryCoverage({capabilities,decision:{capability_summaries:rows}},'m');
  assert.equal(calc(base).complete,true);
  assert.equal(calc(base).count,5);
  assert.equal(calc(base).quality,90);
  assert.equal(calc([...base,row(capabilities[2],100)]).quality,95);
  assert.equal(calc(base.filter(r=>r.capability_id!==capabilities[1])).complete,false);
});
