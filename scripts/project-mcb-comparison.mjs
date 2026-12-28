// node scripts/project-mcb-comparison.mjs dashboard-data.json <experiments commit SHA>
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const [, , file, commit] = process.argv;
assert.match(commit, /^[a-f0-9]{40}$/);
const input = readFileSync(file);
const blob = createHash('sha1').update('blob ' + input.length + '\0').update(input).digest('hex');
const data = JSON.parse(input);
const tasks = ['intent-classification','mathematical-reasoning','oos-calibration','qa-abstention','structured-output'];
const suites = {};
for (const key of ['core','advanced']) {
  const scope = data.overview.comparison_scopes[key];
  const ids = tasks.map(t => key === 'core' ? t : 'advanced-' + t);
  const counts = ids.map(id => scope.expected_cases[id]);
  assert.deepEqual(counts, key === 'core' ? [154,40,154,60,60] : [60,60,60,60,60]);
  const rows = scope.frontier.points.map(p => {
    const cells = scope.decision.capability_summaries.filter(c => c.model_signature === p.model_signature);
    assert.equal(cells.length, 5);
    const metrics = ids.map((id,i) => {
      const c = cells.find(x => x.capability_id === id);
      assert.equal(c.sample_count, counts[i]);
      const resources = data.runs[c.run_id].resources.filter(r => r.model_key === c.model_key && r.capability_id === id);
      assert.equal(resources.length, 1);
      const r = resources[0];
      return [c.normalized_quality_score,c.latency_p50_ms,r.process_rss_bytes_peak,c.failure_count];
    });
    assert.ok(Math.abs(metrics.reduce((n,x)=>n+x[0],0)/5-p.quality)<0.00001);
    assert.equal(Math.max(...metrics.map(x=>x[2])),p.peak_rss_bytes);
    metrics.unshift([p.quality,p.latency_p50_ms,p.peak_rss_bytes,cells.reduce((n,c)=>n+c.failure_count,0)]);
    for (const [q,t,m,f] of metrics) assert.ok(q>=0 && q<=100 && t>0 && m>0 && Number.isInteger(f));
    return {key:p.model_key,setting:p.requested_thinking,values:metrics.map(([q,t,m,f])=>[+q.toFixed(5),+t.toFixed(3),m,f])};
  });
  assert.ok(rows.length && new Set(rows.map(r=>r.key+'/'+r.setting)).size===rows.length);
  suites[key]={counts,rows};
}
writeFileSync('src/data/mcb-comparison.json',JSON.stringify({commit,blob,date:data.generated_at_utc.slice(0,10),suites},null,2)+'\n');
