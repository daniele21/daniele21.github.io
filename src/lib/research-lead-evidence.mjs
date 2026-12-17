import {selectLatestLocalCohort} from '../scripts/mcbPortfolio.mjs';
import {cropViewport} from '../scripts/imageGenerationEvidence.mjs';
export const routingSourceUrl='https://github.com/daniele21/experiments/blob/a2fccf4f44a17483d6c0780627b51cd50d690456/experiments/jev-vs-llm/results/published/portfolio-summary.json';
export const routingEvidencePath='/evidence/decision-benchmarks/v1/portfolio-summary.json';
export const imageEvidencePath='/evidence/image-generation/v1/';
export const mcbEvidencePath='/evidence/model-capability/v1/overview.json';
// The same MCB projection drives the lead, matched cohort and detailed explorer.
export function selectModelLead(overview){
 const cohort=selectLatestLocalCohort(overview);
 if(!cohort||cohort.members.length<2)throw Error('Missing comparable MCB cohort');
 const labels={
  'lfm2.5-24b-a2b-ud-q4-k-xl':'LFM2.5 24B A2B',
  'gemma-4-12b-it-q4km':'Gemma 4 12B',
  'qwen4-35b-a3b-dwarfstar-q4':'Qwen4 35B A3B'
 };
 return {...cohort,rows:cohort.members.map(row=>({...row,label:labels[row.model_key]||row.model_key})),maxLatency:Math.max(...cohort.members.map(r=>r.latency_p50_ms))};
}
export function selectImageLead(manifest){
 const item=manifest?.items?.find(i=>i.id==='pair-09:roi6');
 if(manifest?.version!==1||!item||!['original','refined'].every(role=>/^[a-z0-9-]+\.webp$/.test(item.artifacts?.[role]?.file||'')))throw Error('Missing image evidence pair');
 const video=manifest.video;
 if(!video||!(/^[a-z0-9-]+\.mp4$/.test(video.file))||!(/^[a-z0-9-]+\.webp$/.test(video.poster))||!Number.isFinite(video.duration)||video.duration<=0)throw Error('Missing image evidence video');
 const crop=cropViewport(item.region,item.region.zoom);
 return {item,crop,video,examples:manifest.items.length};
}
// Pinned MCB intent-classification rows. Same benchmark signature/sample count;
// matching model family, declared quantization and model ID are not a controlled runtime experiment.
export const intentSignature='sha256:benchmark:9ed670e7bf347a304b5a8e0f66561d1ef0fa44378a6ac03e3a663272121c3f0b';
export function selectDecisionLead(overview){
 const specs=[
  ['decisio-qwen3.5-4b-q4km','Decisio · Qwen3.5 4B'],
  ['qwen3.5-4b-q4km','Korgis · Qwen3.5 4B'],
  ['qwen3.5-9b-q4km','Korgis · Qwen3.5 9B']
 ];
 const rows=specs.map(([key,label])=>{
  const models=overview.models.filter(m=>m.model_key===key&&m.deployment==='local'&&m.quantization==='Q4_K_M');
  if(models.length!==1)throw Error('Missing unique decision model: '+key);
  const model=models[0];
  const cells=overview.cells.filter(c=>c.model_signature===model.model_signature&&c.capability_id==='intent-classification'&&c.primary_metric==='accuracy'&&c.benchmark_signature===intentSignature&&c.sample_count===154);
  if(cells.length!==1||!Number.isFinite(cells[0].primary_value)||cells[0].primary_value<0||cells[0].primary_value>1)throw Error('Missing matched intent result: '+key);
  return {...cells[0],label,key};
 });
 return {rows,cases:rows[0].sample_count};
}
export function validRoutingSnapshot(data){
 return data?.schema_version===1&&data.benchmark==='jev-vs-llm'&&data.publication?.restricted_jev_typesafe_clm_metrics_included===false&&data.publication?.raw_case_data_included===false&&Array.isArray(data.routing?.models);
}

