// Daily MCB gate: is there new public evidence to publish? Reads metadata only (no bundle download,
// no npm install). Compares the exact source file blob on experiments/main with the snapshot committed
// in this repository and the one actually served by the live site.
//
// Writes `status`, `commit` and `blob` to $GITHUB_OUTPUT and a short report to $GITHUB_STEP_SUMMARY.
// Any API or network failure exits non-zero: a failed request is never treated as "unchanged".
import { readFile, appendFile } from 'node:fs/promises';
import { MCB_SOURCE } from '../src/scripts/mcbAdvanced.mjs';

const SNAPSHOT = 'public/evidence/model-capability/v2/advanced.json';
const LIVE_URL = 'https://daniele21.github.io/evidence/model-capability/v2/advanced.json';

/**
 * sync: the source bytes differ from the committed snapshot (download, validate, commit, deploy).
 * redeploy: the committed snapshot is current but the live site does not serve it (a deploy failed).
 * unchanged: nothing to do.
 */
export function decideMcbAction({ sourceBlob, committedBlob, liveBlob }) {
  if (!/^[a-f0-9]{40}$/.test(sourceBlob || '')) throw new Error('Source blob SHA unavailable');
  if (sourceBlob !== committedBlob) return 'sync';
  if (liveBlob !== committedBlob) return 'redeploy';
  return 'unchanged';
}

async function github(path, token, fetcher) {
  const response = await fetcher('https://api.github.com/' + path, {
    headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`GitHub API ${response.status} for ${path.split('?')[0]}`);
  return response.json();
}

export async function checkMcbSource({ token = process.env.GITHUB_TOKEN, fetcher = fetch, root = process.cwd() } = {}) {
  const { repository, branch, path } = MCB_SOURCE;
  const commit = (await github(`repos/${repository}/commits/${branch}`, token, fetcher)).sha;
  if (!/^[a-f0-9]{40}$/.test(commit || '')) throw new Error('Could not resolve experiments/' + branch);
  // Directory listing at the pinned commit gives the file blob SHA without downloading the 12 MB bundle.
  const dir = path.slice(0, path.lastIndexOf('/')), name = path.slice(path.lastIndexOf('/') + 1);
  const entry = (await github(`repos/${repository}/contents/${dir}?ref=${commit}`, token, fetcher)).find?.((item) => item.name === name && item.type === 'file');
  if (!entry) throw new Error('Published MCB file not found at ' + commit);

  const committed = await readFile(`${root}/${SNAPSHOT}`, 'utf8').then(JSON.parse).catch((error) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  // The live check tolerates a missing file (first publication) but not other failures.
  let liveBlob = null;
  const live = await fetcher(LIVE_URL + '?check=' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(30000) });
  if (live.ok) liveBlob = (await live.json()).source?.blob_sha ?? null;
  else if (live.status !== 404) throw new Error('Live snapshot check failed: HTTP ' + live.status);

  const status = decideMcbAction({ sourceBlob: entry.sha, committedBlob: committed?.source?.blob_sha ?? null, liveBlob });
  return { status, commit, blob: entry.sha, size: entry.size, committed_blob: committed?.source?.blob_sha ?? null, live_blob: liveBlob, checked_at: new Date().toISOString() };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const result = await checkMcbSource();
    console.log(JSON.stringify(result, null, 2));
    if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `status=${result.status}\ncommit=${result.commit}\nblob=${result.blob}\n`);
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, [
      '### MCB evidence check', '',
      `- Outcome: **${result.status}**`, `- Checked at: ${result.checked_at}`,
      `- Source: [${result.commit.slice(0, 7)}](https://github.com/${MCB_SOURCE.repository}/blob/${result.commit}/${MCB_SOURCE.path}) blob \`${result.blob}\``,
      `- Committed snapshot blob: \`${result.committed_blob ?? 'none'}\``, `- Live snapshot blob: \`${result.live_blob ?? 'none'}\``, '',
    ].join('\n'));
  } catch (error) {
    console.error('MCB check failed: ' + error.message);
    process.exitCode = 1;
  }
}
