import { readdir, readFile, stat } from 'node:fs/promises';
import { extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { forbiddenPattern } from './editorial-policy.mjs';

const textExtensions = new Set([
  '.astro', '.html', '.htm', '.md', '.mdx', '.txt', '.xml', '.rss', '.atom',
  '.json', '.jsonl', '.jsonld', '.webmanifest', '.csv', '.tsv', '.yaml', '.yml',
  '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.css', '.scss', '.svg', '.map',
]);

export async function inspectEditorialCopy(roots) {
  const findings = [];
  let files = 0;
  async function walk(path) {
    const info = await stat(path);
    if (info.isDirectory()) {
      for (const entry of await readdir(path, { withFileTypes: true })) {
        if (!entry.isSymbolicLink() && entry.name !== 'node_modules') await walk(join(path, entry.name));
      }
    } else if (info.isFile() && textExtensions.has(extname(path).toLowerCase())) {
      files++;
      const content = await readFile(path, 'utf8');
      for (const [index, line] of content.split('\n').entries()) {
        const matches = [...line.matchAll(forbiddenPattern())];
        if (matches.length) findings.push({ path, line: index + 1, count: matches.length });
      }
    }
  }
  for (const root of roots) await walk(resolve(root));
  return { files, findings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const roots = process.argv.slice(2);
    if (!roots.length) throw Error('Specify source or build directories to scan');
    const { files, findings } = await inspectEditorialCopy(roots);
    for (const item of findings) console.error(relative(process.cwd(), item.path) + ':' + item.line + ' (' + item.count + ' forbidden occurrence(s))');
    if (findings.length || !files) {
      console.error('Editorial check failed: U+2014 or equivalent is forbidden; scanned ' + files + ' text files.');
      process.exitCode = 1;
    } else console.log('Editorial check passed: ' + files + ' text files, zero forbidden occurrences.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
