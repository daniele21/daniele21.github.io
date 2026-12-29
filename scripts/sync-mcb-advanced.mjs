// Sync the MCB Advanced v1 public evidence into the site, pinned to an exact experiments commit.
// Usage: node scripts/sync-mcb-advanced.mjs --commit <sha> [--blob <expected blob sha>] [--file <local copy>]
//
// Downloads the bundle at that commit only, verifies its Git blob SHA, validates the contract and writes
// public/evidence/model-capability/v2/advanced.json atomically. Exits 0 with "unchanged" when the same bytes
// are already published; fails (and leaves the current snapshot untouched) on any mismatch or invalid data.
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { MCB_SOURCE, compareWithPrior, gitBlobSha, projectAdvancedScope } from '../src/scripts/mcbAdvanced.mjs';

export const ADVANCED_SNAPSHOT = 'public/evidence/model-capability/v2/advanced.json';
const MAX_BYTES = 64 * 1024 * 1024;

export async function syncAdvanced({ commit, blob, file, root = process.cwd(), fetcher = fetch }) {
  if (!/^[a-f0-9]{40}$/.test(commit || '')) throw new Error('Provide the exact experiments commit SHA (--commit)');
  if (blob && !/^[a-f0-9]{40}$/.test(blob)) throw new Error('--blob must be a 40-character Git blob SHA');
  let bytes;
  if (file) bytes = await readFile(file);
  else {
    const raw = `https://raw.githubusercontent.com/${MCB_SOURCE.repository}/${commit}/${MCB_SOURCE.path}`;
    const response = await fetcher(raw, { redirect: 'follow', signal: AbortSignal.timeout(120000) });
    if (!response.ok) throw new Error('MCB bundle download failed: HTTP ' + response.status);
    bytes = Buffer.from(await response.arrayBuffer());
  }
  if (bytes.length > MAX_BYTES) throw new Error('MCB bundle larger than ' + MAX_BYTES + ' bytes');
  const blob_sha = await gitBlobSha(bytes);
  if (blob && blob_sha !== blob) throw new Error(`Downloaded bytes do not match the observed blob (${blob_sha} != ${blob})`);

  const snapshot = projectAdvancedScope(JSON.parse(bytes.toString('utf8')), { commit, blob_sha });
  const output = resolve(root, ADVANCED_SNAPSHOT);
  const prior = await readFile(output, 'utf8').then(JSON.parse).catch((error) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  const status = compareWithPrior(snapshot, prior);
  if (status !== 'unchanged') {
    await mkdir(dirname(output), { recursive: true });
    const tmp = output + '.tmp';
    await writeFile(tmp, JSON.stringify(snapshot, null, 2) + '\n');
    await rename(tmp, output);
  }
  return {
    status, output: ADVANCED_SNAPSHOT, commit, blob_sha,
    previous_blob_sha: prior?.source?.blob_sha ?? null,
    generated_at_utc: snapshot.source.generated_at_utc,
    configurations: snapshot.counts.configurations, excluded: snapshot.counts.excluded,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { values } = parseArgs({ options: { commit: { type: 'string' }, blob: { type: 'string' }, file: { type: 'string' } }, strict: true });
  syncAdvanced(values).then((result) => console.log(JSON.stringify(result, null, 2))).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
