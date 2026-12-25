import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, mkdtemp, writeFile, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { projectAdvancedScope, compareWithPrior, gitBlobSha, MCB_CONTRACT } from '../src/scripts/mcbAdvanced.mjs';
import { decideMcbAction, checkMcbSource } from '../scripts/check-mcb-source.mjs';
import { syncAdvanced } from '../scripts/sync-mcb-advanced.mjs';

const snapshot = JSON.parse(await readFile(new URL('../public/evidence/model-capability/v2/advanced.json', import.meta.url), 'utf8'));
const SHA = (c) => c.repeat(40);

test('published Advanced snapshot keeps provenance, contract and a complete aligned cohort', () => {
  assert.equal(snapshot.contract, MCB_CONTRACT);
  assert.match(snapshot.source.commit, /^[a-f0-9]{40}$/);
  assert.match(snapshot.source.blob_sha, /^[a-f0-9]{40}$/);
  assert.ok(snapshot.source.url.includes(snapshot.source.commit));
  const caps = snapshot.scope.capabilities;
  assert.equal(snapshot.scope.cases_per_configuration, caps.reduce((s, id) => s + snapshot.scope.expected_cases[id], 0));
  assert.equal(snapshot.counts.configurations, snapshot.models.length);
  assert.equal(new Set(snapshot.models.map((m) => m.model_signature)).size, snapshot.models.length);
  for (const m of snapshot.models) {
    assert.deepEqual(Object.keys(m.capabilities).sort(), caps);
    const mean = caps.reduce((s, id) => s + m.capabilities[id].normalized_quality_score, 0) / caps.length;
    assert.ok(Math.abs(mean - m.overall_quality_score) < 1e-6, m.model_key);
    assert.equal(m.observed_case_count, snapshot.scope.cases_per_configuration);
  }
  // Compact projection: no per-case outcomes, prompts or diagnostics.
  assert.ok(JSON.stringify(snapshot).length < 200000);
  assert.ok(!('binary_evidence' in snapshot) && !('diagnostics' in snapshot));
});

// Minimal synthetic bundle shaped like the contract, for the negative cases.
function fixture() {
  const caps = { a: 2, b: 2 };
  const row = (sig, key, scores, p50) => ({
    model_signature: sig, model_key: key, family: key, quantization: 'Q4', runtime_key: 'local', deployment: 'local',
    overall_quality_score: (scores[0] + scores[1]) / 2, observed_case_count: 4, quality_coverage_complete: true, failure_count: 0,
    latency_p50_ms: p50, latency_p95_ms: p50 * 2, observed_quality_latency_pareto: true, current_run_ids: ['r-' + key],
    latest_completed_at_utc: '2026-12-01T00:00:00Z', execution_environment: { cpu_model: 'Apple M6', total_memory_bytes: 1 },
  });
  const cell = (sig, id, value) => ({ model_signature: sig, capability_id: id, benchmark_signature: 'lineage-' + id, primary_metric: 'exact_match', normalized_quality_score: value, observed_case_count: 2, failure_count: 0, latency_p50_ms: 10, run_id: 'r' });
  return {
    schema_version: '1', generated_at_utc: '2026-12-25T00:00:00Z', runs: { 'r-x': {}, 'r-y': {} },
    overview: { comparison_scopes: { advanced: {
      expected_cases: caps, benchmark_signatures: { a: 'lineage-a', b: 'lineage-b' },
      coverage: [{ model_key: 'z', eligible: false, matched_capabilities: 1, issues: [{ capability_id: 'b', reason: 'missing_or_different_lineage' }] }],
      decision: {
        quality_policy: { aggregation: 'mean_normalized_primary_metric', coverage_requirement: 'complete', label: 'Advanced' },
        model_summaries: [row('s-x', 'x', [80, 60], 1000), row('s-y', 'y', [50, 50], 500)],
        capability_summaries: [cell('s-x', 'a', 80), cell('s-x', 'b', 60), cell('s-y', 'a', 50), cell('s-y', 'b', 50)],
      },
    } } },
  };
}
const source = { commit: SHA('a'), blob_sha: SHA('b') };

test('valid fixture projects, sorted by score, with excluded configurations and nulls preserved', () => {
  const out = projectAdvancedScope(fixture(), source);
  assert.deepEqual(out.models.map((m) => m.model_key), ['x', 'y']);
  assert.equal(out.counts.excluded, 1);
  assert.deepEqual(out.excluded[0].issues, [{ capability_id: 'b', reason: 'missing_or_different_lineage' }]);
  assert.equal(out.excluded[0].matched_capabilities, 1);
  assert.equal(out.models[0].parameters_b, null, 'absent means not measured, never zero');
});

test('contract violations fail closed', () => {
  const broken = [
    ['missing scope', (b) => { delete b.overview.comparison_scopes.advanced; }],
    ['bundle schema', (b) => { b.schema_version = '2'; }],
    ['score out of range', (b) => { b.overview.comparison_scopes.advanced.decision.model_summaries[0].overall_quality_score = 101; }],
    ['case count', (b) => { b.overview.comparison_scopes.advanced.decision.model_summaries[0].observed_case_count = 3; }],
    ['lineage', (b) => { b.overview.comparison_scopes.advanced.decision.capability_summaries[0].benchmark_signature = 'other'; }],
    ['mean', (b) => { b.overview.comparison_scopes.advanced.decision.capability_summaries[0].normalized_quality_score = 70; }],
    ['duplicate', (b) => { const d = b.overview.comparison_scopes.advanced.decision; d.model_summaries[1].model_signature = 's-x'; }],
    ['zero latency', (b) => { b.overview.comparison_scopes.advanced.decision.model_summaries[0].latency_p50_ms = 0; }],
    ['unresolved run', (b) => { b.overview.comparison_scopes.advanced.decision.model_summaries[0].current_run_ids = ['nope']; }],
    ['missing capability', (b) => { b.overview.comparison_scopes.advanced.decision.capability_summaries.pop(); }],
    ['single configuration', (b) => { const d = b.overview.comparison_scopes.advanced.decision; d.model_summaries.pop(); d.capability_summaries.splice(2); }],
  ];
  for (const [name, mutate] of broken) {
    const bundle = fixture(); mutate(bundle);
    assert.throws(() => projectAdvancedScope(bundle, source), /MCB advanced contract/, name);
  }
  assert.throws(() => projectAdvancedScope(fixture(), { commit: 'main', blob_sha: SHA('b') }), /exact commit/);
});

test('rollback guard: same bytes are a no-op, older or shrinking evidence is refused', () => {
  const current = projectAdvancedScope(fixture(), source);
  assert.equal(compareWithPrior(current, null), 'new');
  assert.equal(compareWithPrior(current, current), 'unchanged');
  const newer = { ...current, source: { ...current.source, blob_sha: SHA('c'), generated_at_utc: '2026-12-26T00:00:00Z' } };
  assert.equal(compareWithPrior(newer, current), 'changed');
  assert.throws(() => compareWithPrior(current, newer), /older/);
  const shrunk = { ...newer, models: newer.models.slice(0, 1) };
  assert.throws(() => compareWithPrior(shrunk, current), /left the cohort/);
});

test('daily gate: only a different source blob syncs; a stale live site redeploys; errors never pass as unchanged', () => {
  assert.equal(decideMcbAction({ sourceBlob: SHA('a'), committedBlob: SHA('a'), liveBlob: SHA('a') }), 'unchanged');
  assert.equal(decideMcbAction({ sourceBlob: SHA('b'), committedBlob: SHA('a'), liveBlob: SHA('a') }), 'sync');
  assert.equal(decideMcbAction({ sourceBlob: SHA('a'), committedBlob: null, liveBlob: null }), 'sync');
  assert.equal(decideMcbAction({ sourceBlob: SHA('a'), committedBlob: SHA('a'), liveBlob: null }), 'redeploy');
  assert.throws(() => decideMcbAction({ sourceBlob: undefined, committedBlob: SHA('a'), liveBlob: SHA('a') }));
});

test('gate reads metadata only and fails on API errors', async () => {
  const root = await mkdtemp(join(tmpdir(), 'mcb-gate-'));
  try {
    await mkdir(join(root, 'public/evidence/model-capability/v2'), { recursive: true });
    await writeFile(join(root, 'public/evidence/model-capability/v2/advanced.json'), JSON.stringify({ source: { blob_sha: SHA('a') } }));
    const calls = [];
    const ok = (body) => ({ ok: true, status: 200, json: async () => body });
    const fetcher = async (url) => {
      calls.push(String(url));
      if (url.includes('/commits/main')) return ok({ sha: SHA('c') });
      if (url.includes('/contents/')) return ok([{ name: 'dashboard-data.json', type: 'file', sha: SHA('a'), size: 12 }]);
      return ok({ source: { blob_sha: SHA('a') } });
    };
    const result = await checkMcbSource({ fetcher, root, token: '' });
    assert.equal(result.status, 'unchanged');
    assert.ok(!calls.some((u) => u.includes('raw.githubusercontent.com')), 'never downloads the bundle');
    await assert.rejects(checkMcbSource({ root, token: '', fetcher: async () => ({ ok: false, status: 503 }) }), /GitHub API 503/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('sync verifies the downloaded bytes against the observed blob before writing', async () => {
  const root = await mkdtemp(join(tmpdir(), 'mcb-sync-'));
  try {
    const bytes = Buffer.from(JSON.stringify(fixture()));
    const blob = await gitBlobSha(bytes);
    const fetcher = async () => ({ ok: true, status: 200, arrayBuffer: async () => bytes });
    await assert.rejects(syncAdvanced({ commit: SHA('a'), blob: SHA('d'), root, fetcher }), /do not match/);
    const first = await syncAdvanced({ commit: SHA('a'), blob, root, fetcher });
    assert.equal(first.status, 'new');
    assert.equal((await syncAdvanced({ commit: SHA('a'), blob, root, fetcher })).status, 'unchanged');
  } finally { await rm(root, { recursive: true, force: true }); }
});
