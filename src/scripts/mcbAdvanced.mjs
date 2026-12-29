// MCB public evidence, Advanced v1 scope (contract `advanced-public-v1`, owned by experiments:
// experiments/model-capability-benchmark/PUBLIC_CONTRACT.md).
//
// The website never rescores or reranks: it extracts the published, already aligned cohort and
// validates it as the contract describes. Anything unexpected fails closed, so the caller keeps the
// last good snapshot instead of publishing an empty or partial ranking.
export const MCB_CONTRACT = 'advanced-public-v1';
export const MCB_ADVANCED_SCHEMA = 'mcb-advanced-v1';
export const MCB_SOURCE = Object.freeze({
  repository: 'daniele21/experiments',
  branch: 'main',
  path: 'experiments/model-capability-benchmark/results/published/dashboard-data.json',
});

const finite = (value) => typeof value === 'number' && Number.isFinite(value);
const score = (value) => finite(value) && value >= 0 && value <= 100;
const latency = (value) => value === null || value === undefined || (finite(value) && value > 0);
const nullable = (value) => (value === undefined ? null : value);
const pick = (row, keys) => Object.fromEntries(keys.map((key) => [key, nullable(row?.[key])]));

function fail(message) {
  throw new Error('MCB advanced contract: ' + message);
}

/** Git blob SHA-1 of raw bytes, as GitHub reports it for a file. */
export async function gitBlobSha(bytes) {
  const { createHash } = await import('node:crypto');
  return createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
}

/**
 * Compact, validated projection of `overview.comparison_scopes.advanced`.
 * `source` carries provenance pinned by the caller: { commit, blob_sha }.
 */
export function projectAdvancedScope(bundle, source) {
  if (bundle?.schema_version !== '1') fail('unsupported bundle schema ' + JSON.stringify(bundle?.schema_version));
  if (!Number.isFinite(Date.parse(bundle.generated_at_utc))) fail('missing bundle generation time');
  if (!/^[a-f0-9]{40}$/.test(source?.commit || '') || !/^[a-f0-9]{40}$/.test(source?.blob_sha || '')) fail('source must pin an exact commit and blob SHA');
  const scope = bundle.overview?.comparison_scopes?.advanced;
  if (!scope) fail('missing advanced scope');
  const decision = scope.decision;
  const policy = decision?.quality_policy;
  if (policy?.aggregation !== 'mean_normalized_primary_metric' || policy?.coverage_requirement !== 'complete') fail('unexpected quality policy');

  const expected = scope.expected_cases;
  const capabilities = Object.keys(expected || {}).sort();
  if (capabilities.length < 1 || capabilities.some((id) => !Number.isInteger(expected[id]) || expected[id] <= 0)) fail('invalid expected_cases');
  const lineage = scope.benchmark_signatures || {};
  if (capabilities.some((id) => typeof lineage[id] !== 'string' || !lineage[id])) fail('missing benchmark signature');
  const totalCases = capabilities.reduce((sum, id) => sum + expected[id], 0);

  const summaries = decision?.model_summaries;
  const rows = decision?.capability_summaries;
  if (!Array.isArray(summaries) || !Array.isArray(rows)) fail('missing decision summaries');
  if (summaries.length < 2) fail('fewer than two ranked configurations');
  const runs = bundle.runs || {};

  const signatures = new Set();
  const models = summaries.map((row) => {
    const id = row.model_signature;
    if (typeof id !== 'string' || !id) fail('configuration without signature');
    if (signatures.has(id)) fail('duplicate configuration ' + id);
    signatures.add(id);
    if (typeof row.model_key !== 'string' || !row.model_key) fail('configuration without model_key ' + id);
    if (!score(row.overall_quality_score)) fail('score out of range for ' + row.model_key);
    if (row.observed_case_count !== totalCases) fail('case count mismatch for ' + row.model_key);
    if (row.quality_coverage_complete !== true) fail('incomplete coverage ranked for ' + row.model_key);
    if (!Number.isInteger(row.failure_count) || row.failure_count < 0) fail('invalid failure_count for ' + row.model_key);
    if (!latency(row.latency_p50_ms) || !latency(row.latency_p95_ms)) fail('invalid latency for ' + row.model_key);
    const runIds = row.current_run_ids;
    if (!Array.isArray(runIds) || runIds.length < 1 || runIds.some((run) => !Object.hasOwn(runs, run))) fail('unresolved run for ' + row.model_key);

    const cells = rows.filter((cell) => cell.model_signature === id);
    if (cells.length !== capabilities.length || new Set(cells.map((cell) => cell.capability_id)).size !== capabilities.length) fail('capability set mismatch for ' + row.model_key);
    for (const cell of cells) {
      if (!capabilities.includes(cell.capability_id)) fail('unknown capability ' + cell.capability_id);
      if (cell.benchmark_signature !== lineage[cell.capability_id]) fail('lineage mismatch for ' + row.model_key + ' / ' + cell.capability_id);
      if (!score(cell.normalized_quality_score)) fail('capability score out of range for ' + row.model_key);
      if (cell.observed_case_count !== expected[cell.capability_id]) fail('capability case count mismatch for ' + row.model_key);
      if (!latency(cell.latency_p50_ms)) fail('invalid capability latency for ' + row.model_key);
    }
    const mean = cells.reduce((sum, cell) => sum + cell.normalized_quality_score, 0) / cells.length;
    if (Math.abs(mean - row.overall_quality_score) > 1e-6) fail('overall score is not the capability mean for ' + row.model_key);

    const env = row.execution_environment;
    return {
      ...pick(row, ['model_signature', 'model_key', 'family', 'quantization', 'runtime_key', 'deployment', 'parameters_b', 'artifact_size_bytes',
        'configuration_id', 'source_model_signature', 'reasoning_budget', 'requested_thinking', 'sampling_policy',
        'overall_quality_score', 'observed_case_count', 'failure_count', 'latency_p50_ms', 'latency_p95_ms',
        'observed_quality_latency_pareto', 'latest_completed_at_utc']),
      current_run_ids: [...runIds],
      hardware: env ? pick(env, ['cpu_model', 'total_memory_bytes']) : null,
      capabilities: Object.fromEntries(cells.sort((a, b) => a.capability_id.localeCompare(b.capability_id)).map((cell) => [cell.capability_id,
        pick(cell, ['primary_metric', 'normalized_quality_score', 'failure_count', 'latency_p50_ms', 'run_id'])])),
    };
  });
  if (rows.some((cell) => !signatures.has(cell.model_signature))) fail('capability row for an unranked configuration');

  // Ineligible configurations are not ranked; keep the count and reasons so the page can say so.
  const coverage = Array.isArray(scope.coverage) ? scope.coverage : [];
  const excluded = coverage.filter((row) => row && row.eligible === false).map((row) => ({
    model_key: nullable(row.model_key), reasoning_budget: nullable(row.reasoning_budget),
    matched_capabilities: Number.isInteger(row.matched_capabilities) ? row.matched_capabilities : null,
    issues: Array.isArray(row.issues) ? row.issues.map((issue) => (issue && typeof issue === 'object'
      ? { capability_id: nullable(issue.capability_id), reason: nullable(issue.reason) } : { capability_id: null, reason: String(issue) })) : [],
  }));

  return {
    schema_version: MCB_ADVANCED_SCHEMA,
    contract: MCB_CONTRACT,
    source: {
      ...MCB_SOURCE,
      commit: source.commit,
      blob_sha: source.blob_sha,
      url: `https://github.com/${MCB_SOURCE.repository}/blob/${source.commit}/${MCB_SOURCE.path}`,
      generated_at_utc: bundle.generated_at_utc,
    },
    scope: {
      id: 'advanced',
      label: nullable(policy.label),
      quality_policy_id: nullable(policy.quality_policy_id),
      capabilities,
      expected_cases: Object.fromEntries(capabilities.map((id) => [id, expected[id]])),
      benchmark_signatures: Object.fromEntries(capabilities.map((id) => [id, lineage[id]])),
      cases_per_configuration: totalCases,
    },
    counts: { configurations: models.length, families: new Set(models.map((m) => m.family ?? m.model_key)).size, excluded: excluded.length },
    models: models.sort((a, b) => b.overall_quality_score - a.overall_quality_score || (a.latency_p50_ms ?? Infinity) - (b.latency_p50_ms ?? Infinity)),
    excluded,
  };
}

/**
 * Refuse to replace newer or larger evidence with older input (no rollback by a stale run).
 * Returns 'unchanged' when the exact same source bytes are already published.
 */
export function compareWithPrior(next, prior) {
  if (!prior) return 'new';
  if (prior.source?.blob_sha === next.source.blob_sha) return 'unchanged';
  if (Date.parse(next.source.generated_at_utc) < Date.parse(prior.source?.generated_at_utc)) fail('candidate is older than the published snapshot');
  const kept = new Set(next.models.map((m) => m.model_signature));
  const lost = (prior.models || []).filter((m) => !kept.has(m.model_signature)).map((m) => m.model_key);
  if (lost.length) fail('previously published configurations left the cohort: ' + lost.join(', '));
  return 'changed';
}
