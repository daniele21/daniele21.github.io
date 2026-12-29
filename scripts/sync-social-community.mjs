import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { checkedCommunityUpdate } from '../src/lib/social-community.mjs';

const input = process.argv[2];
if (!input || process.argv.length !== 3) {
  console.error('Usage: npm run community:sync -- /path/to/validated-snapshot.json');
  process.exit(1);
}
const target = new URL('../public/evidence/community/linkedin.json', import.meta.url);
const existing = readFileSync(target, 'utf8');
const candidate = checkedCommunityUpdate(JSON.parse(existing), JSON.parse(readFileSync(input, 'utf8')));
const output = JSON.stringify(candidate, null, 2) + '\n';
if (existing === output) {
  console.log('Community snapshot unchanged.');
} else {
  const tmp = new URL(target.href + '.tmp');
  writeFileSync(tmp, output);
  renameSync(tmp, target);
  console.log('Community snapshot updated. Run npm run verify before publishing.');
}
