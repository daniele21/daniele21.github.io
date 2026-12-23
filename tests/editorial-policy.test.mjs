import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { hasForbiddenDash, normalizeEditorialText } from '../scripts/editorial-policy.mjs';
import { inspectEditorialCopy } from '../scripts/check-editorial-copy.mjs';
import { blocksToMarkdown, encodeMarkdown, metadata } from '../scripts/sync-insight.mjs';
import { parseResearchBlocks, researchEditorialTargets } from '../src/lib/research-editorial.mjs';

const dash = String.fromCodePoint(0x2014);
const forms = [dash, '&mdash;', '&#8212;', '&#08212', '&#x2014;', '&#X02014', '&amp;mdash;', String.raw`\u2014`, String.raw`\u{2014}`, String.raw`\2014`];
test('detects literal, HTML and escaped equivalents, not ordinary punctuation', () => {
  for (const form of forms) assert.ok(hasForbiddenDash(form), form);
  for (const form of ['-', '–', 'N/A', '&#82120;', '&#x20140;', '---']) assert.ok(!hasForbiddenDash(form), form);
  for (const form of forms.slice(0,7)) assert.equal(normalizeEditorialText('one '+form+' two'), 'one - two');
});

test('scans source and built text, including client code, metadata, feeds and SVG', async () => {
  const root = await mkdtemp(join(tmpdir(), 'editorial-copy-'));
  try {
    await writeFile(join(root,'index.html'), '<meta content="bad '+forms[1]+'">');
    await writeFile(join(root,'script.js'), 'const fallback="'+forms[7]+'"');
    await writeFile(join(root,'rss.xml'), '<title>'+forms[2]+'</title>');
    await writeFile(join(root,'logo.svg'), '<title>'+dash+'</title>');
    await writeFile(join(root,'good.json'), '{"value":"N/A"}');
    const result = await inspectEditorialCopy([root]);
    assert.equal(result.files,5);
    assert.equal(result.findings.length,4);
    await assert.rejects(inspectEditorialCopy([join(root,'missing')]));
  } finally { await rm(root,{recursive:true,force:true}); }
});

const rt = plain_text => [{type:'text',plain_text}];
const prop = s => ({rich_text:rt(s)});
const select = name => ({select:{name}});
const page = {parent:{type:'data_source_id',data_source_id:'abc'},properties:{
  Title:{title:rt('Title'+dash+'subtitle')}, Slug:prop('example'),
  Description:prop('Description &mdash; more'), Summary:prop('Summary'+dash+'more'),
  Tags:prop('AI'+dash+'local'), 'Cover path':prop('/images/example.png'), 'Cover alt':prop('Alt'+dash+'text'),
  Status:select('Approved for website'), Category:select('Local AI'), Language:select('en'),
  'Published date':{date:{start:'2026-12-15'}}
}};
const block = (type, value) => ({type,[type]:{rich_text:rt(value)}});
const ctx = {children:async()=>[],media:async()=>'/images/example.png'};

test('Notion normalizes public and preview metadata, rich prose and captions', async () => {
  for (const preview of [true,false]) {
    const meta=metadata(page,'abc',{preview});
    assert.equal(meta.title,'Title - subtitle');
    assert.equal(meta.coverAlt,'Alt - text');
    assert.equal(meta.summary,'Summary - more');
    const body=await blocksToMarkdown([block('paragraph','One'+dash+'two'),{type:'image',image:{caption:rt('Caption &#8212; text')}}],ctx);
    assert.equal(body,'One - two\n\n![Caption - text](/images/example.png)');
    assert.ok(!hasForbiddenDash(encodeMarkdown(meta,body)));
  }
});

test('Notion code and unsafe encoded content fail closed rather than changing semantics', async () => {
  await assert.rejects(blocksToMarkdown([block('code','value'+dash+'value')],ctx),/U\+2014/);
  const inline={type:'paragraph',paragraph:{rich_text:[{...rt('code'+dash)[0],annotations:{code:true}}]}};
  await assert.rejects(blocksToMarkdown([inline],ctx),/U\+2014/);
  assert.throws(()=>encodeMarkdown({},String.raw`literal \u2014`),/U\+2014/);
});

test('canonical research heading and paragraphs are normalized without changing marker IDs', () => {
  const target='inference-efficiency';
  const sections=parseResearchBlocks(researchEditorialTargets[target].flatMap(id=>[
    block('heading_2','Heading'+dash+'text'),
    block('paragraph','Narrative &mdash; evidence'),
    block('paragraph','Evidence block: '+id)
  ]),target);
  assert.equal(sections[0].heading,'Heading - text');
  assert.equal(sections[0].paragraphs[0],'Narrative - evidence');
  assert.deepEqual(sections.map(s=>s.id),researchEditorialTargets[target]);
});
