import assert from 'node:assert/strict';
import {readFile,writeFile,rm,access} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import sharp from 'sharp';
const fixtures=[
 {slug:'ci-approved-article',title:'CI editorial fixture',type:'Article',category:'Local AI',projects:['harnex'],research:['model-capability'],cover:true,body:'## Verifica\n\nA temporary test article.\n\n![Harnex diagram](/images/harness/harnex-architecture.png)\n\n[Project](/harnex/)'},
 {slug:'ci-research-update',title:'CI research update',type:'Research update',category:'Research',projects:[],research:['model-capability'],body:'A temporary research update.'},
 {slug:'ci-project-update',title:'CI project update',type:'Project update',category:'Engineering',projects:['harnex'],research:[],body:'A temporary project update.'},
 {slug:'ci-short-note',title:'CI short note',type:'Short note',category:'Strategy',projects:[],research:[],body:'A temporary short note.'}
];
const paths=[];
try{
 for(const f of fixtures){
  const filename='src/content/insights/'+f.slug+'.md';
  const meta={title:f.title,slug:f.slug,description:'Build-only integration test',category:f.category,contentType:f.type,language:'it',publishedAt:'2020-01-01',draft:false,demo:false,tags:f.cover?['privacy']:[],...(f.cover?{cover:'/images/harness/harnex-hero.png',coverAlt:'Harnex'}:{}),relatedProjects:f.projects,relatedResearch:f.research};
  await writeFile(filename,'---\n'+Object.entries(meta).map(([k,v])=>k+': '+JSON.stringify(v)).join('\n')+'\n---\n\n'+f.body+'\n',{flag:'wx'});
  paths.push(filename);
 }
 for(const base of ['','/dev/']){
  const prefix=base.replace(/\/$/,'');
  const r=spawnSync('npm',['run','build'],{stdio:'inherit',env:{...process.env,ASTRO_BASE:base,INSIGHTS_PREVIEW:'0'}});
  assert.equal(r.status,0,'Production-like build');
  const archive=await readFile('dist/updates/index.html','utf8');
  const legacy=await readFile('dist/insights/index.html','utf8');
  assert.ok(legacy.includes(prefix+'/updates/'),'Legacy archive redirect');
  for(const f of fixtures){
   const html=await readFile('dist/updates/'+f.slug+'/index.html','utf8');
   assert.match(html,/<html lang="it"/);assert.match(html,/property="og:type" content="article"/);assert.match(html,/BlogPosting/);
   assert.ok(html.includes('https://daniele21.github.io/updates/'+f.slug+'/'));
   assert.ok(html.includes('data-content-type="'+f.type+'"'));assert.ok(html.includes('data-copy-update-link'));
   assert.ok(archive.includes(f.title));
   const redirect=await readFile('dist/insights/'+f.slug+'/index.html','utf8');
   assert.ok(redirect.includes(prefix+'/updates/'+f.slug+'/'),'Legacy article redirect');
   const og=await sharp('dist/og/updates/'+f.slug+'.png').metadata();assert.equal(og.width,1200);assert.equal(og.height,630);
   await access('dist/og/insights/'+f.slug+'.png');
   assert.match(html,/BreadcrumbList/);assert.match(html,/article:published_time/);
   if(f.cover&&base)assert.ok(html.includes('src="/dev/images/harness/harnex-architecture.png"'),'Static staging media URL');
   if(f.type==='Short note'){assert.ok(!html.includes('class="preview-toc"'));assert.ok(!html.includes(' min read'));assert.ok(!html.includes('id="continue-reading-heading"'))}
  }
  const home=await readFile('dist/index.html','utf8');const project=await readFile('dist/harnex/index.html','utf8');const research=await readFile('dist/research/model-capability/index.html','utf8');const rss=await readFile('dist/rss.xml','utf8');
  for(const html of [home,project,research,rss])assert.ok(html.includes(fixtures[0].title),'Published article linked');
  assert.ok(project.includes(fixtures[2].title));assert.ok(research.includes(fixtures[1].title));
  for(const f of fixtures){assert.ok(rss.includes(f.title));assert.ok(rss.includes('<category>'+f.type+'</category>'))}
  assert.ok(!home.includes('The future of AI is personal.'));
  assert.ok(!rss.includes('the-future-of-ai-is-personal'));
  for(const route of ['insights-preview','updates-preview'])await assert.rejects(access('dist/'+route+'/the-future-of-ai-is-personal/index.html'));
  const llms=await readFile('dist/llms.txt','utf8');if(!base)assert.ok(llms.includes(fixtures[0].title));else assert.ok(!llms.includes(fixtures[0].title));
  const sitemap=await readFile('dist/sitemap-0.xml','utf8').catch(()=> '');
  if(!base){assert.ok(sitemap.includes('/updates/ci-approved-article/'));assert.ok(!sitemap.includes('/updates-preview/'));assert.ok(!sitemap.includes('/insights/'))}else assert.ok(!sitemap.includes('/dev/'));
 }
}finally{await Promise.all(paths.map(f=>rm(f,{force:true})))}
