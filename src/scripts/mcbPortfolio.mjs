// Deterministic public portfolio projection and conservative matched-cohort selection.
// Never rank partial or different benchmark signatures as a common leaderboard.
export function projectMcbBundle(bundle, source) {
  const overview = bundle?.overview;
  if (bundle?.schema_version !== '1' || !overview || overview.schema_version !== '2' ||
      !Array.isArray(overview.models) || !Array.isArray(overview.cells) ||
      !Array.isArray(overview.capabilities) || !Array.isArray(overview.frontier?.points) ||
      !Array.isArray(overview.decision?.model_summaries) ||
      !Array.isArray(overview.decision?.capability_summaries) ||
      !bundle.runs || !bundle.models || !Number.isFinite(Date.parse(bundle.generated_at_utc))) {
    throw new Error('Unsupported or incomplete published MCB bundle');
  }
  const pick = (row, keys) => Object.fromEntries(keys.map(key => [key, row[key] ?? null]));
  const modelKeys = ['model_key','model_signature','deployment','family','quantization','parameters_b'];
  const modelSummaries = overview.decision.model_summaries.map(row => ({
    ...pick(row, [...modelKeys,'overall_quality_score','latency_p50_ms','quality_coverage_capabilities','quality_total_capabilities','quality_coverage_complete','observed_case_count','execution_profile','failure_count','failure_rate','latest_completed_at_utc','result_policy','runtime_key']),
    hardware: pick(row.execution_environment || {}, ['cpu_model','total_memory_bytes']),
  }));
  const capKeys = ['model_signature','model_key','capability_id','benchmark_signature','sample_count','normalized_quality_score','latency_p50_ms','failure_count','primary_metric','primary_value','run_id'];
  const modelSignatures = new Set(overview.models.map(row => row.model_signature));
  if (modelSignatures.size !== Object.keys(bundle.models).length || Object.keys(bundle.models).some(key => !modelSignatures.has(key))) {
    throw new Error('Published model inventory does not match overview');
  }
  return {
    schema_version:'mcb-portfolio-v1',
    source: { ...source, generated_at_utc:bundle.generated_at_utc, published_models:Object.keys(bundle.models).length,published_runs:Object.keys(bundle.runs).length },
    capabilities:overview.capabilities,
    models:overview.models.map(row => pick(row, modelKeys)),
    cells:overview.cells.map(row => pick(row,['model_signature','capability_id','benchmark_signature','sample_count','run_id','primary_metric','primary_value'])),
    decision:{quality_policy:overview.decision.quality_policy,model_summaries:modelSummaries,capability_summaries:overview.decision.capability_summaries.map(row => pick(row,capKeys))},
    frontier:{points:overview.frontier.points.map(row => pick(row,[...modelKeys,'quality','latency_p50_ms','peak_rss_bytes','artifact_size_bytes','pareto_latency']))},
  };
}

export function selectLatestLocalCohort(data) {
  const groups = new Map();
  const total = data?.capabilities?.length || 0;
  if (total < 1) return null;
  const capabilityIds = new Set(data.capabilities);
  const rows = data.decision?.capability_summaries || [];
  const finite = value => typeof value === 'number' && Number.isFinite(value);
  for (const model of data.decision?.model_summaries || []) {
    if (model.deployment !== 'local' || model.execution_profile !== 'core' ||
        model.quality_coverage_complete !== true || model.quality_coverage_capabilities !== total ||
        !finite(model.overall_quality_score) || model.overall_quality_score < 0 || model.overall_quality_score > 100 ||
        !finite(model.latency_p50_ms) || model.latency_p50_ms <= 0 ||
        !model.hardware?.cpu_model || !finite(model.hardware.total_memory_bytes)) continue;
    const cells = rows.filter(row => row.model_signature === model.model_signature)
      .sort((a,b) => a.capability_id.localeCompare(b.capability_id));
    if (cells.length !== total || new Set(cells.map(row => row.capability_id)).size !== total ||
        cells.some(row => !capabilityIds.has(row.capability_id) || !row.benchmark_signature ||
          !Number.isInteger(row.sample_count) || row.sample_count <= 0 || !finite(row.normalized_quality_score)) ||
        cells.reduce((sum,row) => sum + row.sample_count,0) !== model.observed_case_count) continue;
    const key = JSON.stringify([model.hardware.cpu_model,model.hardware.total_memory_bytes,
      model.result_policy, cells.map(row => [row.capability_id,row.benchmark_signature,row.sample_count,row.primary_metric])]);
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(model);
  }
  const candidates = [...groups.values()].filter(group => group.length >= 2).sort((a,b) =>
    Math.max(...b.map(row => Date.parse(row.latest_completed_at_utc) || 0)) -
    Math.max(...a.map(row => Date.parse(row.latest_completed_at_utc) || 0)) || b.length - a.length);
  const group = candidates[0];
  if (!group) return null;
  const members = [...group].sort((a,b) => b.overall_quality_score-a.overall_quality_score || a.latency_p50_ms-b.latency_p50_ms);
  const highest = members[0];
  const fastest = [...members].sort((a,b) => a.latency_p50_ms-b.latency_p50_ms || b.overall_quality_score-a.overall_quality_score)[0];
  return {members,highest,fastest,hardware:highest.hardware.cpu_model,memory_bytes:highest.hardware.total_memory_bytes,capabilities:total,cases:highest.observed_case_count,qualityGap:highest.overall_quality_score-fastest.overall_quality_score,latencyRatio:highest.latency_p50_ms/fastest.latency_p50_ms};
}

// Capability categories are independent of benchmark dataset revisions.
// Keep the original published benchmark-level projection intact.
export const mcbCategoryId = id => id === 'mathematical-reasoning-v2' ? 'mathematical-reasoning' : id;
export function getMcbCategoryCoverage(data, signature) {
  const categories=[...new Set((data.capabilities || []).map(mcbCategoryId))];
  const byCategory=new Map();
  for(const row of data.decision?.capability_summaries || []) {
    if(row.model_signature!==signature || !Number.isFinite(row.normalized_quality_score) ||
       row.normalized_quality_score<0 || row.normalized_quality_score>100 || !(row.sample_count>0)) continue;
    const id=mcbCategoryId(row.capability_id);
    if(!categories.includes(id)) continue;
    if(!byCategory.has(id)) byCategory.set(id,new Map());
    byCategory.get(id).set(row.capability_id,row.normalized_quality_score);
  }
  const scores=categories.filter(id=>byCategory.has(id)).map(id=>{
    const values=[...byCategory.get(id).values()];
    return {id,quality:values.reduce((sum,v)=>sum+v,0)/values.length};
  });
  return {count:scores.length,total:categories.length,complete:categories.length>0&&scores.length===categories.length,missing:categories.filter(id=>!byCategory.has(id)),quality:scores.length?scores.reduce((sum,row)=>sum+row.quality,0)/scores.length:null,scores};
}
