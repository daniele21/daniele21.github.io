import assert from 'node:assert/strict';
import {readFile,writeFile,rm,access,mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import sharp from 'sharp';
const fixtures=[
 {slug:'ci-approved-article',title:'CI editorial fixture',type:'Article',category:'Local AI',projects:['harnex'],research:['model-capability'],cover:true,body:'## Verifica\n\nA temporary test article.\n\nEvidence block: model-capability\n\nEvidence caption: Test qualification for the model comparison.\n\nEvidence block: privacy-anonymization\n\nEvidence caption: Test qualification for the privacy result.\n\n![Harnex diagram](/images/harness/harnex-architecture.png)\n\n[Project](/harnex/)'},
 {slug:'ci-research-update',title:'CI research update',type:'Research update',category:'Research',projects:[],research:['model-capability'],body:'A temporary research update.'},
 {slug:'ci-project-update',title:'CI project update',type:'Project update',category:'Engineering',projects:['harnex'],research:[],body:'A temporary project update.'},
 {slug:'ci-short-note',title:'CI short note',type:'Short note',category:'Strategy',projects:[],research:[],body:'A temporary short note.'}
];
const additionalTracks=[
 ['image-generation','data-image-evidence'],
 ['model-capability','data-mcb-takeaway'],
 ['privacy-anonymization','data-rg-summary'],
 ['decision-benchmarks','data-jev-summary']
];
const paths=[];
// Published canonical research editions share slugs with the CI fixtures below: set them aside during the check, always restore.
const setAside=new Map();
for(const slug of ['inference-efficiency',...additionalTracks.map(([slug])=>slug)]){
 const file='src/content/insights/'+slug+'.md';
 try{setAside.set(file,await readFile(file));await rm(file)}catch(e){if(e.code!=='ENOENT')throw e}
}
try{
 for(const f of fixtures){
  const filename='src/content/insights/'+f.slug+'.md';
  const meta={title:f.title,slug:f.slug,description:'Build-only integration test',category:f.category,contentType:f.type,language:'it',publishedAt:'2020-01-01',draft:false,demo:false,tags:f.cover?['privacy']:[],...(f.cover?{cover:'/images/harness/harnex-hero.png',coverAlt:'Harnex'}:{}),relatedProjects:f.projects,relatedResearch:f.research};
  await writeFile(filename,'---\n'+Object.entries(meta).map(([k,v])=>k+': '+JSON.stringify(v)).join('\n')+'\n---\n\n'+f.body+'\n',{flag:'wx'});
  paths.push(filename);
 }
 const canonicalFile='src/content/insights/ci-canonical-research.md';
 const researchSections=[{"id":"overview","heading":"Overview","paragraphs":["DwarfStar versus Korgis Native tuned for M6. Same Qwen4 checkpoint, same Mac mini M6."]},{"id":"performance-comparison","heading":"A much narrower observed speed range.","paragraphs":["All twelve benchmark trials are retained, including the slow reference runs."]},{"id":"method","heading":"Three targeted changes. No new weights.","paragraphs":["One combined research configuration; local mechanism metrics do not add up to the measured end-to-end gain."]},{"id":"cache-explorer","heading":"Not every optimization makes inference faster.","paragraphs":["More cache. Less I/O. Not more speed."]},{"id":"reproducibility","heading":"Keep the 1 → 2 GiB reference profile.","paragraphs":["Four Utility workers, ordered bitmap, chunk 128, original mixed GGUF and original kernels. No further quantization."]}];researchSections[0].paragraphs=[{kind:'paragraph',runs:[{text:'CI editorial narrative override. '},{text:'Strong finding',bold:true},{text:' '},{text:'Qualified finding',italic:true}]},{kind:'quote',runs:[{text:'Key insight from the research.'}]}];
 const canonicalMeta={title:'CI canonical research edition',slug:'inference-efficiency',description:'Build-only canonical research integration',category:'Research',contentType:'Research update',language:'en',publishedAt:'2020-01-01',draft:false,demo:false,relatedProjects:['korgis'],relatedResearch:['inference-efficiency'],canonicalResearch:'inference-efficiency',researchSections};
 await writeFile(canonicalFile,'---\n'+Object.entries(canonicalMeta).map(([k,v])=>k+': '+JSON.stringify(v)).join('\n')+'\n---\n\nCI editorial narrative override.\n',{flag:'wx'});
 paths.push(canonicalFile);
 for(const [slug] of additionalTracks){
  const filename='src/content/insights/ci-canonical-'+slug+'.md';
  const researchSections=['overview','results','implications','boundary'].map(id=>({id,heading:'CI '+id,paragraphs:['CI public narrative for '+slug]}));
  const meta={...canonicalMeta,slug,title:'CI canonical '+slug,canonicalResearch:slug,relatedProjects:[],relatedResearch:[slug],researchSections};
  await writeFile(filename,'---\n'+Object.entries(meta).map(([k,v])=>k+': '+JSON.stringify(v)).join('\n')+'\n---\n\nCI research fixture.\n',{flag:'wx'});
  paths.push(filename);
 }
 const localFile='src/content/insights/local-preview/ci-private-research.md';
 await mkdir('src/content/insights/local-preview',{recursive:true});
 const privateMeta={...canonicalMeta,title:'CI private draft must never leak',draft:true,demo:true,localPreview:true};
 await writeFile(localFile,'---\n'+Object.entries(privateMeta).map(([k,v])=>k+': '+JSON.stringify(v)).join('\n')+'\n---\n\nPrivate test fixture.\n',{flag:'wx'});
 paths.push(localFile);
 // Use a dedicated demo fixture instead of a real article slug that may be published.
 const demoFile='src/content/insights/ci-demo-isolation.md';
 const demoMeta={title:'CI demo must never leak',slug:'ci-demo-isolation',description:'Build-only demo isolation test',category:'Local AI',contentType:'Article',language:'en',publishedAt:'2020-01-01',draft:true,demo:true,relatedProjects:[],relatedResearch:[]};
 await writeFile(demoFile,'---\n'+Object.entries(demoMeta).map(([k,v])=>k+': '+JSON.stringify(v)).join('\n')+'\n---\n\nCI demo fixture.\n',{flag:'wx'});
 paths.push(demoFile);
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
   const og=await sharp('dist/og/updates/'+f.slug+'.png').metadata();assert.equal(og.width,1200);assert.equal(og.height,630);
   assert.match(html,/BreadcrumbList/);assert.match(html,/article:published_time/);
   if(f.cover&&base)assert.ok(html.includes('src="/dev/images/harness/harnex-architecture.png"'),'Static staging media URL');
   if(f.slug==='ci-approved-article'){assert.ok(html.includes('data-article-evidence="model-capability"'),'Article evidence block rendered');assert.ok(html.includes('Qualità e tempi di risposta raccontano storie diverse'),'Italian evidence labels');assert.ok(html.includes('Tutti gli articoli')&&html.includes('min di lettura'),'Italian article reader');assert.ok(html.includes('Dalla ricerca:'),'Italian evidence source');assert.ok(html.includes('data-article-evidence="privacy-anonymization"')&&html.includes('Tasso di esposizione residua del sistema')&&html.includes('32,9%'),'Italian privacy evidence');assert.ok(html.includes('href="'+prefix+'/research/model-capability/"'),'Evidence links its research page');assert.ok(html.indexOf('data-article-evidence')<html.indexOf('harnex-architecture.png'),'Evidence stays at its marker')}
   assert.ok(!html.includes('Evidence block:')&&!html.includes('Evidence caption:'),'Evidence markers never leak as text');
   if(f.slug==='ci-approved-article'){
    const captions=[...html.matchAll(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/g)].map(m=>m[1]);
    for(const note of ['Test qualification for the model comparison.','Test qualification for the privacy result.']){
     assert.equal(captions.filter(c=>c.includes('data-evidence-caption-note')&&c.includes(note)).length,1,'One native figcaption contains each qualification');
     assert.equal(html.split(note).length-1,1,'Caption is not duplicated as article prose');
    }
   }
   if(f.type==='Short note'){assert.ok(!html.includes('class="preview-toc"'));assert.ok(!html.includes(' min read'));assert.ok(!html.includes('id="continue-reading-heading"'))}
  }
  const home=await readFile('dist/index.html','utf8');const project=await readFile('dist/harnex/index.html','utf8');const research=await readFile('dist/research/model-capability/index.html','utf8');const rss=await readFile('dist/rss.xml','utf8');
  for(const html of [project,research,rss])assert.ok(html.includes(fixtures[0].title),'Published article linked');
  // Homepage v6 features only the most recent update (the first RSS item), not every published one.
  const latest=rss.match(/<item>\s*<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/)?.[1];
  assert.ok(latest&&home.includes(latest),'Homepage links the latest update: '+latest);
  assert.ok(project.includes(fixtures[2].title));assert.ok(research.includes(fixtures[1].title));
  for(const f of fixtures){assert.ok(rss.includes(f.title));assert.ok(rss.includes('<category>'+f.type+'</category>'))}
  for(const html of [home,archive,rss])assert.ok(!html.includes('CI demo must never leak'));
  assert.ok(!rss.includes('ci-demo-isolation'));
  for(const route of ['insights','updates','insights-preview','updates-preview'])await assert.rejects(access('dist/'+route+'/ci-demo-isolation/index.html'));
  const llms=await readFile('dist/llms.txt','utf8');if(!base)assert.ok(llms.includes(fixtures[0].title));else assert.ok(!llms.includes(fixtures[0].title));
  const canonical=await readFile('dist/research/inference-efficiency/index.html','utf8');
  for(const html of [canonical,archive,home,rss])assert.ok(!html.includes('CI private draft must never leak'));
  assert.match(canonical,/CI canonical research edition/);assert.match(canonical,/CI editorial narrative override/);assert.match(canonical,/<strong[^>]*>Strong finding<\/strong>/);assert.match(canonical,/<em[^>]*>Qualified finding<\/em>/);assert.match(canonical,/<blockquote[^>]*>Key insight from the research.<\/blockquote>/);assert.match(canonical,/BlogPosting/);assert.match(canonical,/data-cache-explorer/);assert.match(canonical,/native-evidence.json/);
  assert.equal((canonical.match(/data-evidence-block=/g)||[]).length,5);
  assert.ok(canonical.includes('data-reader')&&canonical.includes('data-copy-update-link')&&canonical.includes('class="preview-article-header"'));
  assert.ok(!canonical.includes('data-product-subheader'),'Canonical research uses the shared article reader');
  assert.ok(archive.includes(prefix+'/research/inference-efficiency/'));
  assert.ok(rss.includes('<link>https://daniele21.github.io/research/inference-efficiency/</link>'));
  await assert.rejects(access('dist/updates/inference-efficiency/index.html'));await assert.rejects(access('dist/updates-preview/inference-efficiency/index.html'));
  await access('dist/og/updates/inference-efficiency.png');
  for(const [slug,evidenceMarker] of additionalTracks){
   const html=await readFile('dist/research/'+slug+'/index.html','utf8');
   assert.ok(html.includes('CI canonical '+slug));assert.ok(html.includes('CI public narrative for '+slug));
   assert.ok(html.includes('BlogPosting')&&html.includes('data-reader')&&html.includes(evidenceMarker),'Research retains interactive evidence and shared article reader: '+slug);
   assert.equal((html.match(/data-evidence-block=/g)||[]).length,4);
   assert.match(html,/data-editorial-version="2"/);
   assert.ok(html.includes(prefix+'/images/profile-photo.jpg'));
   assert.ok(html.includes('id="full-benchmark"'));
   if(slug!=='privacy-anonymization')assert.ok(html.includes('data-research-proof="'+slug+'"'));
   if(slug==='decision-benchmarks')assert.ok(html.includes(prefix+'/evidence/decision-benchmarks/v1/portfolio-summary.json'));
   if(slug==='privacy-anonymization'){
    assert.match(html,/data-editorial-version="2"/);
    assert.ok(html.includes('32.9%')&&html.includes('data-privacy-proof'));
    assert.ok(html.includes(prefix+'/evidence/privacy-anonymization/v1/portfolio-summary.json'));
    assert.ok(html.includes(prefix+'/images/profile-photo.jpg'));
   }
   assert.ok(html.includes('https://daniele21.github.io/research/'+slug+'/'));
   assert.ok(archive.includes(prefix+'/research/'+slug+'/'));
   assert.ok(rss.includes('<link>https://daniele21.github.io/research/'+slug+'/</link>'));
   await assert.rejects(access('dist/updates/'+slug+'/index.html'));
   await assert.rejects(access('dist/updates-preview/'+slug+'/index.html'));
   await access('dist/og/updates/'+slug+'.png');
  }
  const sitemap=await readFile('dist/sitemap-0.xml','utf8').catch(()=> '');
  if(!base){assert.ok(sitemap.includes('/updates/ci-approved-article/'));assert.ok(!sitemap.includes('/updates-preview/'));assert.ok(!sitemap.includes('/insights/'));assert.ok(sitemap.includes('/research/inference-efficiency/'));assert.ok(!sitemap.includes('/updates/inference-efficiency/'))}else assert.ok(!sitemap.includes('/dev/'));
 }
}finally{await Promise.all(paths.map(f=>rm(f,{force:true})));for(const [file,buf] of setAside)await writeFile(file,buf)}
