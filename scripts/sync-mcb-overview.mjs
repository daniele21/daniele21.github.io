import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { projectMcbBundle, selectLatestLocalCohort } from '../src/scripts/mcbPortfolio.mjs';

// Pin the reviewed experiments commit; optionally pass a local copy of the exact bundle.
// Usage: npm run mcb:sync -- <experiments-commit-sha> [path/to/dashboard-data.json]
const [commit, local] = process.argv.slice(2);
if (!/^[a-f0-9]{40}$/.test(commit || '')) throw new Error('Provide an exact reviewed experiments commit SHA');
const repository = 'daniele21/experiments';
const path = 'experiments/model-capability-benchmark/results/published/dashboard-data.json';
const url = 'https://github.com/'+repository+'/blob/'+commit+'/'+path;
const raw = 'https://raw.githubusercontent.com/'+repository+'/'+commit+'/'+path;
const response = local ? null : await fetch(raw);
if (response && !response.ok) throw new Error('Published MCB source unavailable: '+response.status);
const bytes = local ? await readFile(local) : Buffer.from(await response.arrayBuffer());
const blob_sha = createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const snapshot = projectMcbBundle(JSON.parse(bytes.toString('utf8')), {repository,path,commit,blob_sha,url});
const output = resolve('public/evidence/model-capability/v1/overview.json');
const prior = await readFile(output,'utf8').then(JSON.parse).catch(error => {
  if(error.code === 'ENOENT') return null;
  throw error;
});
if(prior && (Date.parse(snapshot.source.generated_at_utc)<Date.parse(prior.source.generated_at_utc) ||
  snapshot.source.published_models<prior.source.published_models ||
  snapshot.source.published_runs<prior.source.published_runs)) {
  throw new Error('Refusing to replace published MCB evidence with an older or smaller inventory');
}
await mkdir(dirname(output),{recursive:true});
await writeFile(output,JSON.stringify(snapshot,null,2)+'\n');
const cohort=selectLatestLocalCohort(snapshot);
console.log(JSON.stringify({output,source:snapshot.source,cells:snapshot.cells.length,cohort:cohort?.members.map(row=>row.model_key)??[]},null,2));
