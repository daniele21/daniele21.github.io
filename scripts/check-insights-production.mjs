import assert from 'node:assert/strict';
import {readFile,writeFile,rm,access} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import sharp from 'sharp';
const fixture='src/content/insights/ci-approved-article.md';
const title='CI editorial fixture';
const file='---\ntitle: "'+title+'"\nslug: "ci-approved-article"\ndescription: "Build-only integration test"\ncategory: "Local AI"\nlanguage: "it"\npublishedAt: "2020-01-01"\ndraft: false\ndemo: false\ntags: ["privacy"]\ncover: "/images/harness/harnex-hero.png"\ncoverAlt: "Harnex"\nrelatedProjects: ["harnex"]\nrelatedResearch: ["model-capability"]\n---\n\n## Verifica\n\nA temporary test article.\n\n![Harnex diagram](/images/harness/harnex-architecture.png)\n\n[Project](/harnex/)\n';
try{
 await writeFile(fixture,file,{flag:'wx'});
 for(const base of ['','/dev/']){
  const r=spawnSync('npm',['run','build'],{stdio:'inherit',env:{...process.env,ASTRO_BASE:base,INSIGHTS_PREVIEW:'0'}});
  assert.equal(r.status,0,'Production-like build');
  const html=await readFile('dist/insights/ci-approved-article/index.html','utf8');
  assert.match(html,/<html lang="it"/);assert.match(html,/property="og:type" content="article"/);assert.match(html,/BlogPosting/);
  assert.match(html,/https:\/\/daniele21\.github\.io\/insights\/ci-approved-article\//);
  if(base)assert.ok(html.includes('src="/dev/images/harness/harnex-architecture.png"'),'Static staging media URL');
  const home=await readFile('dist/index.html','utf8');const project=await readFile('dist/harnex/index.html','utf8');const research=await readFile('dist/research/model-capability/index.html','utf8');const rss=await readFile('dist/rss.xml','utf8');
  for(const s of [home,project,research,rss])assert.ok(s.includes(title),'Published article linked');
  assert.ok(!home.includes('The future of AI is personal.'));
  assert.ok(!rss.includes('the-future-of-ai-is-personal'));
  await assert.rejects(access('dist/insights-preview/the-future-of-ai-is-personal/index.html'));
  const og=await sharp('dist/og/insights/ci-approved-article.png').metadata();assert.equal(og.width,1200);assert.equal(og.height,630);assert.match(html,/BreadcrumbList/);assert.match(html,/article:published_time/);
  const llms=await readFile('dist/llms.txt','utf8');if(!base)assert.ok(llms.includes(title));else assert.ok(!llms.includes(title));
  const sitemap=await readFile('dist/sitemap-0.xml','utf8').catch(()=> '');
  if(!base){assert.ok(sitemap.includes('/insights/ci-approved-article/'));assert.ok(!sitemap.includes('/insights-preview/'))}else assert.ok(!sitemap.includes('/dev/'));
 }
}finally{await rm(fixture,{force:true})}
