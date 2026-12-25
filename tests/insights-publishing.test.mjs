import test from 'node:test';import assert from 'node:assert/strict';import {metadata,encodeMarkdown,blocksToMarkdown,syncAllPreviews,syncPage,listWebsitePages,createNotionApi} from '../scripts/sync-insight.mjs';
const rt=s=>[{type:'text',plain_text:s}];const prop=s=>({rich_text:rt(s)});const sel=s=>({select:{name:s}});
const p={parent:{type:'data_source_id',data_source_id:'abc'},properties:{Title:{title:rt('Example')},Slug:prop('example'),Description:prop('A description'),Status:sel('Approved for website'),Category:sel('Local AI'),Language:sel('en'),'Published date':{date:{start:'2026-12-15'}}}};
test('explicit approval and source boundary',()=>{assert.equal(metadata(p,'abc').draft,false);assert.throws(()=>metadata(p,'other'));assert.throws(()=>metadata({...p,properties:{...p.properties,Status:sel('Draft')}},'abc'));assert.throws(()=>metadata({...p,properties:{...p.properties,Slug:prop('../unsafe')}},'abc'))});
test('render plain blocks and fail closed',async()=>{const ctx={children:async()=>[],media:async()=>'/images/insights/a.png'};assert.equal(await blocksToMarkdown([{type:'heading_1',heading_1:{rich_text:rt('Title')}},{type:'paragraph',paragraph:{rich_text:rt('Hello')}}],ctx),'## Title\n\nHello');await assert.rejects(blocksToMarkdown([{type:'child_page'}],ctx));assert.throws(()=>encodeMarkdown(metadata(p,'abc'),' '));assert.match(encodeMarkdown(metadata(p,'abc'),'Hello'),/draft: false/)});

test('default is Article, all formats map from Notion, invalid type or missing entity fails closed',()=>{assert.equal(metadata(p,'abc').contentType,'Article');for(const type of ['Article','Research update','Project update','Short note']){const record={...p,properties:{...p.properties,'Content type':sel(type),'Related projects':prop('harnex'),'Related research':prop('model-capability')}};assert.equal(metadata(record,'abc').contentType,type);assert.match(encodeMarkdown(metadata(record,'abc'),'Short body'),/contentType:/)}assert.throws(()=>metadata({...p,properties:{...p.properties,'Content type':sel('Invalid')}},'abc'));assert.throws(()=>metadata({...p,properties:{...p.properties,'Content type':sel('Project update')}},'abc'));assert.throws(()=>metadata({...p,properties:{...p.properties,'Content type':sel('Research update')}},'abc'))});

import {parseResearchBlocks,validResearchEdition,researchEditorialTargets} from '../src/lib/research-editorial.mjs';
test('private draft preview never needs publication date; release date requires approval',()=>{
 const draft={...p,properties:{...p.properties,Status:sel('Draft'),'Published date':{date:null},'Planned date':{date:{start:'2026-12-30'}}}};
 const m=metadata(draft,'abc',{preview:true});assert.equal(m.draft,true);assert.equal(m.demo,true);assert.equal(m.localPreview,true);assert.equal(m.publishedAt,undefined);
 assert.throws(()=>metadata(draft,'abc',{releaseDate:'2026-12-16'}));
 const approved={...draft,properties:{...draft.properties,Status:sel('Approved for website')}};
 assert.throws(()=>metadata(approved,'abc'));assert.equal(metadata(approved,'abc',{releaseDate:'2026-12-16'}).publishedAt,'2026-12-16');
 assert.throws(()=>metadata(approved,'abc',{releaseDate:'2026-02-31'}));assert.throws(()=>metadata(p,'abc',{releaseDate:'2026-12-16'}));
});
test('canonical research is allowlisted and explicit',()=>{
 const record={...p,properties:{...p.properties,Slug:prop('inference-efficiency'),'Content type':sel('Research update'),'Related research':prop('inference-efficiency'),'Canonical research':prop('inference-efficiency')}};
 assert.equal(metadata(record,'abc').canonicalResearch,'inference-efficiency');
 assert.throws(()=>metadata({...record,properties:{...record.properties,'Canonical research':prop('model-capability')}},'abc'));
 assert.throws(()=>metadata({...record,properties:{...record.properties,Slug:prop('wrong-target')}},'abc'));
});
test('research markers are ordered, exhaustive and never executable',()=>{
 const block=(type,value)=>({type,[type]:{rich_text:rt(value)}});
 const target='inference-efficiency',ids=researchEditorialTargets[target];
 const blocks=ids.flatMap(id=>[block('heading_2','Heading '+id),block('paragraph','Narrative'),block('paragraph','Evidence block: '+id)]);
 const sections=parseResearchBlocks(blocks,target);assert.equal(sections.length,5);
 assert.ok(validResearchEdition({slug:target,canonicalResearch:target,contentType:'Research update',relatedResearch:[target],researchSections:sections}));
 assert.ok(!JSON.stringify(sections).includes('Evidence block:'));
 assert.throws(()=>parseResearchBlocks(blocks.slice(0,-1),target));assert.throws(()=>parseResearchBlocks([...blocks.slice(3),...blocks.slice(0,3)],target));assert.throws(()=>parseResearchBlocks([...blocks,...blocks.slice(0,3)],target));assert.throws(()=>parseResearchBlocks([...blocks,{type:'code'}],target));assert.throws(()=>parseResearchBlocks(blocks,'unknown'));
});

import {parseResearchDocument,researchVisuals} from '../src/lib/research-editorial.mjs';
import {previewPlan,imageBlock,imageUpdate,readPreviewManifest,selectPreviewFiles} from '../scripts/sync-research-previews.mjs';
import {mkdtemp,writeFile,readFile,rm,stat,utimes,mkdir,access} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createHash} from 'node:crypto';
const target='inference-efficiency',visuals=researchVisuals[target];
const blockId=i=>i.toString(16).padStart(32,'0');
const testBlock=(type,value,i)=>({id:blockId(i),type,[type]:{rich_text:rt(value)}});
const previewBlock=(v,i)=>({id:blockId(i),type:'image',image:{type:'file',caption:rt(v.caption),file:{url:'https://example.invalid/private-preview.png'}}});
const baseBlocks=visuals.flatMap((v,i)=>[testBlock('heading_2','Heading '+v.id,10*i+1),testBlock('paragraph','Narrative',10*i+2),testBlock('paragraph','Evidence block: '+v.id,10*i+3)]);
test('registered image snapshots are optional and never serialized into research articles',()=>{
 const full=visuals.flatMap((v,i)=>[...baseBlocks.slice(i*3,i*3+3),previewBlock(v,i*10+4)]);
 const parsed=parseResearchDocument(full,target);
 assert.deepEqual(parsed.sections,parseResearchBlocks(baseBlocks,target));
 assert.equal(parsed.slots.filter(s=>s.previewId).length,5);
 assert.equal(previewPlan(full,target).slots[0].previewId,blockId(4));
 assert.ok(!JSON.stringify(parsed.sections).includes('private-preview'));
 assert.ok(!JSON.stringify(parsed.sections).includes('Evidence preview:'));
 assert.throws(()=>parseResearchBlocks([...baseBlocks.slice(0,3),previewBlock(visuals[1],99),...baseBlocks.slice(3)],target));
 assert.throws(()=>parseResearchBlocks([...baseBlocks.slice(0,2),previewBlock(visuals[0],99),...baseBlocks.slice(2)],target));
 assert.throws(()=>parseResearchBlocks([...full.slice(0,4),previewBlock(visuals[0],99),...full.slice(4)],target));
 assert.throws(()=>parseResearchBlocks([...baseBlocks, {...previewBlock(visuals[4],99),has_children:true}],target));
 assert.deepEqual(imageBlock(visuals[0],blockId(99)).image.file_upload,{id:blockId(99)});
});
test('Notion image creation and update use distinct request schemas',()=>{
 const visual=visuals[0],id=blockId(99),caption=[{type:'text',text:{content:visual.caption}}];
 assert.deepEqual(imageBlock(visual,id),{type:'image',image:{type:'file_upload',file_upload:{id},caption}});
 assert.deepEqual(imageUpdate(visual,id),{image:{file_upload:{id},caption}});
 assert.throws(()=>imageUpdate(visual,'invalid'),/Invalid file upload ID/);
});
test('ordinary image importer reserves evidence preview captions for the typed research flow',async()=>{
 const ctx={children:async()=>[],media:async()=>{throw Error('unexpected download')}};
 await assert.rejects(blocksToMarkdown([previewBlock(visuals[0],1)],ctx),/require a canonical research edition/);
 const photo={type:'image',image:{caption:rt('A source photo')}};
 assert.equal(await blocksToMarkdown([photo],{...ctx,media:async()=>'/images/insights/example/photo.png'}),'![A source photo](/images/insights/example/photo.png)');
});
test('local preview manifest validates ordering, exact captions, hash and image integrity before any write',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'research-previews-'));
 try{
  // Build-only integrity fixture: the renderer itself supplies fully encoded PNGs in CI.
  const bytes=Buffer.alloc(24);Buffer.from([137,80,78,71,13,10,26,10]).copy(bytes);bytes.write('IHDR',12);bytes.writeUInt32BE(320,16);bytes.writeUInt32BE(100,20);
  const sha256=createHash('sha256').update(bytes).digest('hex');
  const manifest={version:1,target,sourceCommit:'a'.repeat(40),datasetSha256:'b'.repeat(64),images:visuals.map(v=>({id:v.id,caption:v.caption,file:v.id+'.png',sha256,width:320,height:100}))};
  for(const image of manifest.images)await writeFile(join(dir,image.file),bytes);
  const path=join(dir,'manifest.json');await writeFile(path,JSON.stringify(manifest));
  assert.equal((await readPreviewManifest(path,target)).files.length,5);
  await writeFile(join(dir,manifest.images[0].file),Buffer.from('corrupt'));
  await assert.rejects(readPreviewManifest(path,target),/integrity/);
  manifest.images[0].caption='arbitrary';
  await writeFile(path,JSON.stringify(manifest));await assert.rejects(readPreviewManifest(path,target),/Invalid preview entry/);
 }finally{await rm(dir,{recursive:true,force:true})}
});

const batchSource='437b6061-c38a-81de-86d7-000bf804ca6d';
const batchPage=(slug,i,status='Draft',extra={})=>({object:'page',id:blockId(100+i),last_edited_time:'2026-12-17T10:00:00.000Z',parent:{type:'data_source_id',data_source_id:batchSource},properties:{...p.properties,Slug:prop(slug),Title:{title:rt('Article '+slug)},Status:sel(status),'Published date':{date:status==='Published'?{start:'2026-12-15'}:null},...extra}});
const batchBlocks=body=>[{type:'paragraph',paragraph:{rich_text:rt(body)}}];
function batchApi(pages,bodies,requests=[]){
 return async(path,options)=>{
  requests.push({path,options});
  if(path==='data_sources/'+batchSource+'/query'){
   assert.equal(options.method,'POST');assert.equal(options.json.page_size,100);
   const second=options.json.start_cursor==='second';
   return second?{results:pages.slice(2),has_more:false,next_cursor:null}:{results:pages.slice(0,2),has_more:pages.length>2,next_cursor:pages.length>2?'second':null};
  }
  const match=path.match(/^blocks\/([a-f0-9]+)\/children\?page_size=100$/);
  if(!match||!bodies.has(match[1]))throw Error('Unexpected mocked API request: '+path);
  return {results:bodies.get(match[1]),has_more:false,next_cursor:null};
 };
}
test('batch preview paginates, creates only local previews, compares bytes and changes only edited articles',async()=>{
 const root=await mkdtemp(join(tmpdir(),'updates-batch-'));
 try{
  const a=batchPage('first',1),b=batchPage('second',2,'Published'),skip=batchPage('not-ready',3,'Archived');
  const pages=[a,b,skip],bodies=new Map([[a.id,batchBlocks('Original A')],[b.id,batchBlocks('Original B')]]);
  const requests=[],api=batchApi(pages,bodies,requests);
  const local=join(root,'src/content/insights/local-preview'),publicFile=join(root,'src/content/insights/second.md');
  await mkdir(join(root,'src/content/insights'),{recursive:true});await writeFile(publicFile,'Existing approved publication');
  const initial=await syncAllPreviews({api,source:batchSource,root,dryRun:true});
  assert.deepEqual(initial.counts,{created:2,updated:0,unchanged:0,skipped:1,failed:0});
  await assert.rejects(access(local),{code:'ENOENT'});
  assert.equal((await syncAllPreviews({api,source:batchSource,root})).counts.created,2);
  const aFile=join(local,'first.md'),bFile=join(local,'second.md');
  assert.match(await readFile(aFile,'utf8'),/localPreview: true/);
  assert.match(await readFile(bFile,'utf8'),/draft: true/);
  const fixed=new Date('2024-01-01T00:00:00.000Z');await utimes(aFile,fixed,fixed);await utimes(bFile,fixed,fixed);
  const aBefore=await stat(aFile),bBefore=await stat(bFile);
  bodies.set(a.id,batchBlocks('Changed body A without editing page timestamp'));
  const dry=await syncAllPreviews({api,source:batchSource,root,dryRun:true});
  assert.equal(dry.counts.updated,1);assert.equal(dry.counts.unchanged,1);
  assert.match(await readFile(aFile,'utf8'),/Original A/);
  const result=await syncAllPreviews({api,source:batchSource,root});
  assert.deepEqual(result.counts,{created:0,updated:1,unchanged:1,skipped:1,failed:0});
  assert.equal((await stat(bFile)).mtimeMs,bBefore.mtimeMs);assert.equal((await stat(bFile)).ino,bBefore.ino);
  assert.notEqual((await stat(aFile)).mtimeMs,aBefore.mtimeMs);
  assert.match(await readFile(aFile,'utf8'),/Changed body A/);
  assert.equal(await readFile(publicFile,'utf8'),'Existing approved publication');
  assert.equal((await syncAllPreviews({api,source:batchSource,root})).counts.unchanged,2);
  assert.ok(requests.some(r=>r.options?.json?.start_cursor==='second'));
  assert.ok(!requests.some(r=>r.path.includes('blocks/'+skip.id)));
 }finally{await rm(root,{recursive:true,force:true})}
});
test('batch isolates invalid pages, refuses duplicate slugs and retains missing local previews',async()=>{
 const root=await mkdtemp(join(tmpdir(),'updates-batch-errors-'));
 try{
  const a=batchPage('duplicate',1),b=batchPage('duplicate',2),bad=batchPage('broken',3,'Draft',{Description:prop('')}),unsupported=batchPage('unsupported',4),ok=batchPage('valid',5);
  const local=join(root,'src/content/insights/local-preview');await mkdir(local,{recursive:true});
  const old=join(local,'duplicate.md');await writeFile(old,'Existing duplicate');await writeFile(join(local,'old.md'),'Retained');
  const api=batchApi([a,b,bad,unsupported,ok],new Map([[unsupported.id,[{type:'image',image:{caption:rt('Private image'),type:'file',file:{url:'https://example.invalid/file'}}}]],[ok.id,batchBlocks('Valid content')]]));
  const result=await syncAllPreviews({api,source:batchSource,root});
  assert.deepEqual(result.counts,{created:1,updated:0,unchanged:0,skipped:0,failed:4});
  assert.deepEqual(result.retained,['old.md']);assert.equal(await readFile(old,'utf8'),'Existing duplicate');
  assert.match(await readFile(join(local,'valid.md'),'utf8'),/Valid content/);
  await assert.rejects(access(join(local,'unsupported.md')),{code:'ENOENT'});
  await assert.rejects(listWebsitePages(async()=>({results:[],has_more:true,next_cursor:'repeat'}),batchSource),/pagination cursor/);
 }finally{await rm(root,{recursive:true,force:true})}
});
test('registered evidence image replacements do not rewrite unchanged research narrative',async()=>{
 const root=await mkdtemp(join(tmpdir(),'updates-batch-research-'));
 try{
  const page=batchPage(target,1,'Draft',{'Content type':sel('Research update'),'Related research':prop(target),'Canonical research':prop(target)});
  const full=visuals.flatMap((v,i)=>[...baseBlocks.slice(i*3,i*3+3),previewBlock(v,i*10+4)]);
  const bodies=new Map([[page.id,full]]),api=batchApi([page],bodies);
  assert.equal((await syncAllPreviews({api,source:batchSource,root})).counts.created,1);
  const file=join(root,'src/content/insights/local-preview',target+'.md'),fixed=new Date('2024-01-01T00:00:00Z');await utimes(file,fixed,fixed);
  const old=await readFile(file,'utf8'),mtime=(await stat(file)).mtimeMs;
  for(const block of full.filter(b=>b.type==='image'))block.image.file.url='https://example.invalid/new-preview.png';
  assert.equal((await syncAllPreviews({api,source:batchSource,root})).counts.unchanged,1);
  assert.equal(await readFile(file,'utf8'),old);assert.equal((await stat(file)).mtimeMs,mtime);
 }finally{await rm(root,{recursive:true,force:true})}
});
test('Notion API client retries rate limits and uses the data-source query POST schema',async()=>{
 const requests=[],waits=[];
 const api=createNotionApi('mock-token',{sleep:async ms=>waits.push(ms),fetcher:async(url,options)=>{
  requests.push({url,options});
  return requests.length===1?new Response('',{status:429,headers:{'retry-after':'2'}}):new Response(JSON.stringify({results:[],has_more:false}),{status:200});
 }});
 assert.deepEqual(await listWebsitePages(api,batchSource),[]);
 assert.ok(waits.includes(2000));assert.equal(requests.length,2);
 assert.equal(requests[1].options.method,'POST');assert.deepEqual(JSON.parse(requests[1].options.body),{page_size:100});
 assert.equal(requests[1].options.headers['Notion-Version'],'2025-09-03');
});

test('all four additional canonical tracks have independent narrative slots and reject unsupported images',()=>{
 for(const slug of ['image-generation','model-capability','privacy-anonymization','decision-benchmarks']){
  const record={...p,properties:{...p.properties,Slug:prop(slug),'Content type':sel('Research update'),'Related research':prop(slug),'Canonical research':prop(slug)}};
  assert.equal(metadata(record,'abc').canonicalResearch,slug);
  assert.deepEqual(researchEditorialTargets[slug],['overview','results','implications','boundary']);
  const blocks=researchEditorialTargets[slug].flatMap((id,i)=>[testBlock('heading_2','Heading '+id,i*3+1),testBlock('paragraph','Public narrative',i*3+2),testBlock('paragraph','Evidence block: '+id,i*3+3)]);
  const sections=parseResearchBlocks(blocks,slug);
  assert.equal(sections.length,4);
  assert.ok(validResearchEdition({...metadata(record,'abc'),researchSections:sections}));
  assert.ok(!JSON.stringify(sections).includes('Evidence block:'));
  assert.throws(()=>parseResearchBlocks(blocks.slice(0,-1),slug),/allowlisted order/);
  assert.throws(()=>parseResearchBlocks([...blocks.slice(3),...blocks.slice(0,3)],slug),/allowlisted order/);
  assert.throws(()=>parseResearchBlocks([...blocks,...blocks.slice(0,3)],slug),/allowlisted order/);
  assert.throws(()=>parseResearchBlocks([...blocks.slice(0,3),previewBlock(visuals[0],99),...blocks.slice(3)],slug),/registered evidence preview/);
  assert.throws(()=>parseResearchBlocks(baseBlocks,slug),/allowlisted order/);
 }
});
test('batch preview imports all canonical research tracks without publishing them',async()=>{
 const root=await mkdtemp(join(tmpdir(),'updates-all-research-'));
 try{
  const slugs=['image-generation','model-capability','privacy-anonymization','decision-benchmarks'];
  const pages=slugs.map((slug,i)=>batchPage(slug,i+1,'Draft',{'Content type':sel('Research update'),'Related research':prop(slug),'Canonical research':prop(slug)}));
  const bodies=new Map(pages.map((page,i)=>[page.id,researchEditorialTargets[slugs[i]].flatMap((id,j)=>[testBlock('heading_2','Heading '+id,j*3+1),testBlock('paragraph','Narrative for '+slugs[i],j*3+2),testBlock('paragraph','Evidence block: '+id,j*3+3)])]));
  const result=await syncAllPreviews({api:batchApi(pages,bodies),source:batchSource,root});
  assert.equal(result.counts.created,4);assert.equal(result.counts.failed,0);
  for(const slug of slugs){
   const file=await readFile(join(root,'src/content/insights/local-preview',slug+'.md'),'utf8');
   assert.match(file,/localPreview: true/);assert.match(file,/researchSections:/);assert.ok(!file.includes('Evidence block:'));
   await assert.rejects(access(join(root,'src/content/insights',slug+'.md')),{code:'ENOENT'});
  }
 }finally{await rm(root,{recursive:true,force:true})}
});

test('all four v2 targets permit only their registered proof image and keep four narrative sections',()=>{
 for(const slug of ['image-generation','model-capability','privacy-anonymization','decision-benchmarks']){
 const visual=researchVisuals[slug][0];
 const blocks=researchEditorialTargets[slug].flatMap((id,i)=>[testBlock('heading_2','Heading '+id,i*3+1),testBlock('paragraph','Narrative',i*3+2),testBlock('paragraph','Evidence block: '+id,i*3+3)]);
 const withProof=[...blocks.slice(0,3),previewBlock(visual,99),...blocks.slice(3)];
 const result=previewPlan(withProof,slug);
 assert.equal(result.sections.length,4);assert.equal(result.slots.filter(s=>s.previewId).length,1);
 assert.deepEqual(result.sections,parseResearchBlocks(blocks,slug));
 assert.throws(()=>parseResearchBlocks([...blocks.slice(0,6),previewBlock(visual,99),...blocks.slice(6)],slug));
 }
});


test('image editorial draft may embed only its registered public video beside the overview marker',()=>{
 const target='image-generation';
 const blocks=researchEditorialTargets[target].flatMap((id,i)=>[testBlock('heading_2','Heading '+id,i*3+1),testBlock('paragraph','Narrative',i*3+2),testBlock('paragraph','Evidence block: '+id,i*3+3)]);
 const video={type:'video',id:'00000000-0000-0000-0000-000000000099',video:{type:'external',external:{url:'https://daniele21.github.io/evidence/image-generation/v1/video.mp4'},caption:[{plain_text:'Evidence video: overview — Local AI upscaling demo'}]}};
 const proof=previewBlock(researchVisuals[target][0],99);
 for(const media of [[video],[video,proof],[proof,video]])assert.deepEqual(parseResearchBlocks([...blocks.slice(0,3),...media,...blocks.slice(3)],target),parseResearchBlocks(blocks,target));
 for(const media of [[video,video],[{...video,video:{...video.video,external:{url:'https://example.com/other.mp4'}}}]])assert.throws(()=>parseResearchBlocks([...blocks.slice(0,3),...media,...blocks.slice(3)],target),/registered evidence video/);
 assert.throws(()=>parseResearchBlocks([...blocks.slice(0,6),video,...blocks.slice(6)],target),/registered evidence video/);
});

test('image editorial results accept exactly one generated comparator preview without importing it into web narrative',()=>{
 const target='image-generation';
 const blocks=researchEditorialTargets[target].flatMap((id,i)=>[testBlock('heading_2','Heading '+id,i*3+1),testBlock('paragraph','Narrative',i*3+2),testBlock('paragraph','Evidence block: '+id,i*3+3)]);
 const visuals=researchVisuals[target];
 assert.deepEqual(visuals.map(v=>v.id),['overview','results']);
 const result=previewBlock(visuals[1],100);
 const withResult=[...blocks.slice(0,6),result,...blocks.slice(6)];
 const parsed=previewPlan(withResult,target);
 assert.equal(parsed.slots.find(slot=>slot.id==='results').previewId,result.id);
 assert.deepEqual(parsed.sections,parseResearchBlocks(blocks,target));
 assert.throws(()=>parseResearchBlocks([...blocks.slice(0,3),result,...blocks.slice(3)],target),/registered evidence preview/);
 assert.throws(()=>parseResearchBlocks([...blocks.slice(0,6),result,result,...blocks.slice(6)],target),/registered evidence preview/);
 assert.throws(()=>parseResearchBlocks(withResult,'model-capability'),/registered evidence preview/);
});

test('preview sync can refresh only the registered results section',()=>{
 const manifest={files:researchVisuals['image-generation'].map(v=>({id:v.id,caption:v.caption}))};
 assert.deepEqual(selectPreviewFiles(manifest,'results'),[manifest.files[1]]);
 assert.deepEqual(selectPreviewFiles(manifest),manifest.files);
 assert.throws(()=>selectPreviewFiles(manifest,'not-registered'),/Unknown registered evidence section/);
});

test('canonical research editions store narrative only in researchSections; ordinary articles still require a body',()=>{
 const sections=[{id:'overview',heading:'H',paragraphs:['P']}];
 const research=encodeMarkdown({title:'T',researchSections:sections},'');
 assert.ok(research.endsWith('---\n'));assert.ok(research.includes('researchSections: '+JSON.stringify(sections)));
 assert.throws(()=>encodeMarkdown({title:'T'},'  '),/Empty article body/);
 assert.ok(encodeMarkdown({title:'T'},'Body').endsWith('---\n\nBody\n'));
});

test('optional Updated date becomes updatedAt and cannot precede the Published date',()=>{
 const withUpdate=d=>({...p,properties:{...p.properties,'Updated date':{date:{start:d}}}});
 assert.equal(metadata(withUpdate('2026-12-20'),'abc').updatedAt,'2026-12-20');
 assert.equal(metadata(p,'abc').updatedAt,undefined);
 assert.throws(()=>metadata(withUpdate('2026-12-01'),'abc'),/Updated date/);
 assert.throws(()=>metadata(withUpdate('2026-13-40'),'abc'),/Updated date/);
});

test('a Published page can be re-exported only as a revision of its existing tracked article',async()=>{
 const root=await mkdtemp(join(tmpdir(),'updates-revision-'));
 try{
  const published={...p,id:'11111111-1111-1111-1111-111111111111',properties:{...p.properties,Status:sel('Published'),'Updated date':{date:{start:'2026-12-20'}}}};
  const api=async()=>({results:[{type:'paragraph',paragraph:{rich_text:rt('Revised copy')}}],has_more:false});
  assert.throws(()=>metadata(published,'abc'),/Approved for website/);
  await assert.rejects(syncPage({page:published,api,source:'abc',replace:false,root}),/Approved for website/);
  await assert.rejects(syncPage({page:published,api,source:'abc',replace:true,root}),/existing tracked article/);
  await mkdir(join(root,'src/content/insights'),{recursive:true});
  await writeFile(join(root,'src/content/insights/example.md'),'old');
  const result=await syncPage({page:published,api,source:'abc',replace:true,root});
  assert.equal(result.action,'updated');
  const file=await readFile(join(root,'src/content/insights/example.md'),'utf8');
  assert.match(file,/updatedAt: "2026-12-20"/);assert.match(file,/draft: false/);assert.match(file,/Revised copy/);
 }finally{await rm(root,{recursive:true,force:true})}
});

test('consecutive list items stay one tight list and links to this site become root-relative',async()=>{
 const ctx={children:async()=>[],media:async()=>'/images/insights/a.png'};
 const li=s=>({type:'bulleted_list_item',bulleted_list_item:{rich_text:rt(s)}});
 const ol=s=>({type:'numbered_list_item',numbered_list_item:{rich_text:rt(s)}});
 const para=s=>({type:'paragraph',paragraph:{rich_text:rt(s)}});
 assert.equal(await blocksToMarkdown([para('Intro'),li('A'),li('B'),ol('One'),ol('Two'),para('End')],ctx),'Intro\n\n- A\n- B\n\n1. One\n1. Two\n\nEnd');
 const link=(text,url)=>({type:'paragraph',paragraph:{rich_text:[{type:'text',plain_text:text,text:{content:text,link:{url}}}]}});
 assert.equal(await blocksToMarkdown([link('Harnex','https://daniele21.github.io/harnex/#runtime')],ctx),'[Harnex](/harnex/#runtime)');
 assert.equal(await blocksToMarkdown([link('Docs','https://example.com/a')],ctx),'[Docs](https://example.com/a)');
 assert.equal(await blocksToMarkdown([link('Lookalike','https://daniele21.github.io.evil.com/')],ctx),'[Lookalike](https://daniele21.github.io.evil.com/)');
});
test('articles embed allowlisted evidence blocks once, as plain top-level markers',async()=>{
 const ctx={children:async()=>[],media:async()=>{throw Error('unexpected download')}};
 const para=(s,extra={})=>({type:'paragraph',paragraph:{rich_text:[{type:'text',plain_text:s,...extra}]}});
 assert.equal(await blocksToMarkdown([para('Before.'),para('Evidence block: model-capability'),para('After.')],ctx),'Before.\n\nEvidence block: model-capability\n\nAfter.');
 await assert.rejects(blocksToMarkdown([para('Evidence block: inference-efficiency')],ctx),/Unsupported article evidence block/);
 await assert.rejects(blocksToMarkdown([para('Evidence block: model-capability/overview')],ctx),/Unsupported article evidence block/);
 await assert.rejects(blocksToMarkdown([para('Evidence block: model-capability'),para('Evidence block: model-capability')],ctx),/more than once/);
 await assert.rejects(blocksToMarkdown([para('Evidence block: model-capability',{annotations:{bold:true}})],ctx),/plain top-level/);
});
test('rendered evidence markers split article HTML and never leak as text',async()=>{
 const {splitArticleHtml,stripEvidenceMarkers}=await import('../src/lib/article-evidence.mjs');
 assert.deepEqual(splitArticleHtml('<h2>A</h2>\n<p>Evidence block: model-capability</p>\n<p>B</p>'),[{html:'<h2>A</h2>\n'},{target:'model-capability'},{html:'\n<p>B</p>'}]);
 assert.throws(()=>splitArticleHtml('<p>Evidence block: inference-efficiency</p>'),/Unsupported/);
 assert.throws(()=>splitArticleHtml('<p>Evidence block: model-capability</p><p>Evidence block: model-capability</p>'),/more than once/);
 assert.throws(()=>splitArticleHtml('<p>Evidence block: <em>model-capability</em></p>'),/Malformed|Unsupported/);
 assert.equal(stripEvidenceMarkers('One\n\nEvidence block: model-capability\n\nTwo').replace(/\s+/g,' '),'One Two');
});

test('canonical research preserves semantic emphasis and quotes, and never styles evidence markers',()=>{
 const target='privacy-anonymization';
 const blocks=researchEditorialTargets[target].flatMap(id=>[
  {type:'heading_2',heading_2:{rich_text:rt('Heading '+id)}},
  {type:'paragraph',paragraph:{rich_text:[...rt('Intro '),{...rt('strong')[0],annotations:{bold:true}},...rt(' and '),{...rt('nuance')[0],annotations:{italic:true}}]}},
  {type:'quote',quote:{rich_text:rt('A key insight')}},
  {type:'paragraph',paragraph:{rich_text:rt('Evidence block: '+id)}}]);
 const sections=parseResearchBlocks(blocks,target);
 assert.deepEqual(sections[0].paragraphs,[{kind:'paragraph',runs:[{text:'Intro '},{text:'strong',bold:true},{text:' and '},{text:'nuance',italic:true}]},{kind:'quote',runs:[{text:'A key insight'}]}]);
 const formattedMarker=structuredClone(blocks);formattedMarker[3].paragraph.rich_text[0].annotations={bold:true};
 assert.throws(()=>parseResearchBlocks(formattedMarker,target),/markers must be plain/);
 const unsafe=structuredClone(blocks);unsafe[1].paragraph.rich_text[1].annotations={underline:true};
 assert.throws(()=>parseResearchBlocks(unsafe,target),/bold and italic only/);
 const formattedHeading=structuredClone(blocks);formattedHeading[0].heading_2.rich_text[0].annotations={italic:true};
 assert.throws(()=>parseResearchBlocks(formattedHeading,target),/headings must be plain/);
});
test('metadata copy uses typographic apostrophes',()=>{
 const page=structuredClone(p);page.properties.Title={title:rt("Il futuro dell'AI")};page.properties.Description=prop("Perché l'AI conta");
 const meta=metadata(page,'abc');assert.equal(meta.title,'Il futuro dell’AI');assert.equal(meta.description,'Perché l’AI conta');
});
test('tags: multi-select or comma text, normalized, unknown tags fail on publish and warn in preview',()=>{
 const withTags=Tags=>({...p,properties:{...p.properties,Tags}});
 assert.deepEqual(metadata(withTags({type:'multi_select',multi_select:[{name:'Local AI'},{name:'privacy'},{name:'local-ai'}]}),'abc').tags,['local-ai','privacy']);
 assert.deepEqual(metadata(withTags({type:'rich_text',...prop('On device, Apple_Silicon')}),'abc').tags,['on-device','apple-silicon']);
 assert.throws(()=>metadata(withTags({type:'multi_select',multi_select:[{name:'Qwen4'}]}),'abc'),/Unknown tag: qwen4/);
 const warn=console.warn;let warned='';console.warn=m=>{warned=m};
 try{const draft={...withTags({type:'multi_select',multi_select:[{name:'Qwen4'}]})};draft.properties={...draft.properties,Status:sel('Draft'),'Published date':{date:null}};assert.deepEqual(metadata(draft,'abc',{preview:true}).tags,['qwen4']);assert.match(warned,/Unknown tag: qwen4/)}finally{console.warn=warn}
});

test('optional evidence captions export only as one plain paragraph immediately after a figure',async()=>{
 const ctx={children:async()=>[],media:async()=>{throw Error('unexpected download')}};
 const para=(s,extra={})=>({type:'paragraph',paragraph:{rich_text:[{type:'text',plain_text:s,...extra}]}});
 const marker=para('Evidence block: model-capability'),caption=para('Evidence caption: Not Harnex & not a production claim.');
 assert.equal(await blocksToMarkdown([marker,caption,para('After.')],ctx),'Evidence block: model-capability\n\nEvidence caption: Not Harnex &amp; not a production claim.\n\nAfter.');
 await assert.rejects(blocksToMarkdown([caption],ctx),/immediately follow/);
 await assert.rejects(blocksToMarkdown([marker,caption,caption],ctx),/immediately follow/);
 await assert.rejects(blocksToMarkdown([marker,para('Between.'),caption],ctx),/immediately follow/);
 await assert.rejects(blocksToMarkdown([marker,para('Evidence caption: Styled',{annotations:{italic:true}})],ctx),/plain top-level/);
 await assert.rejects(blocksToMarkdown([marker,para('Evidence caption: Linked',{href:'https://example.com'})],ctx),/plain top-level/);
 await assert.rejects(blocksToMarkdown([marker,para('Evidence caption: ')],ctx),/Invalid article evidence caption/);
});
test('rendered caption is consumed once and returned as escaped-renderable text, without leaking markers',async()=>{
 const {splitArticleHtml,stripEvidenceMarkers}=await import('../src/lib/article-evidence.mjs');
 const marker='<p>Evidence block: model-capability</p>',note='<p>Evidence caption: Not Harnex &amp; &lt;script&gt; &#39;test&#39;.</p>';
 assert.deepEqual(splitArticleHtml(marker+'\n'+note+'\n<p>Next</p>'),[{target:'model-capability',captionNote:"Not Harnex & <script> 'test'."},{html:'\n<p>Next</p>'}]);
 assert.throws(()=>splitArticleHtml(note),/Malformed/);
 assert.throws(()=>splitArticleHtml(marker+note+note),/Malformed/);
 assert.throws(()=>splitArticleHtml(marker+'<p>Evidence caption: <em>formatted</em></p>'),/Malformed/);
 assert.throws(()=>splitArticleHtml(marker+'<p>Other paragraph</p>'+note),/Malformed/);
 assert.equal(stripEvidenceMarkers('Evidence block: model-capability\n\nEvidence caption: Limit.' ).trim(),'Limit.');
});

import {notionCover} from '../scripts/sync-insight.mjs';
test('Notion page cover maps to repository media, agrees with Cover path and fails closed',()=>{
 const raw=path=>({type:'external',external:{url:'https://raw.githubusercontent.com/daniele21/daniele21.github.io/ef4ed8b2c7edc764a79d2532aabd4ffebca2e23c/public'+path}});
 assert.deepEqual(notionCover(raw('/images/updates/model-capability.png')),{path:'/images/updates/model-capability.png'});
 assert.deepEqual(notionCover({type:'external',external:{url:'https://daniele21.github.io/evidence/image-generation/v1/video-cover.webp'}}),{path:'/evidence/image-generation/v1/video-cover.webp'});
 assert.deepEqual(notionCover({type:'file',file:{url:'https://prod-files-secure.s3.us-west-2.amazonaws.com/x.png'}}),{upload:'https://prod-files-secure.s3.us-west-2.amazonaws.com/x.png'});
 assert.equal(notionCover(null),undefined);
 assert.throws(()=>notionCover({type:'external',external:{url:'https://images.unsplash.com/photo.jpg'}}));
 assert.throws(()=>notionCover({type:'external',external:{url:'https://raw.githubusercontent.com/someone/else/main/public/images/a.png'}}));
 assert.throws(()=>notionCover(raw('/scripts/a.png')));
 const withCover=(cover,props={})=>({...p,cover,properties:{...p.properties,...props}});
 const m=metadata(withCover(raw('/images/updates/model-capability.png'),{'Cover alt':prop('Grafico')}),'abc');
 assert.equal(m.cover,'/images/updates/model-capability.png');assert.equal(m.coverAlt,'Grafico');
 assert.equal(metadata(withCover(raw('/images/a.png'),{'Cover path':prop('/images/a.png'),'Cover alt':prop('A')}),'abc').cover,'/images/a.png');
 assert.throws(()=>metadata(withCover(raw('/images/a.png'),{'Cover path':prop('/images/b.png'),'Cover alt':prop('A')}),'abc'),/different images/);
 assert.throws(()=>metadata(withCover(raw('/images/a.png')),'abc'),/alt text/);
 assert.throws(()=>metadata(withCover({type:'file',file:{url:'https://s3.amazonaws.com/x.png'}}),'abc'),/Cover alt/);
 assert.equal(metadata(withCover({type:'file',file:{url:'https://s3.amazonaws.com/x.png'}},{'Cover alt':prop('A')}),'abc').cover,undefined);
});
test('uploaded Notion page cover is imported on publication and ignored in local preview',async()=>{
 const root=await mkdtemp(join(tmpdir(),'cover-'));const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),Buffer.alloc(32,1)]);
 const page={...p,id:'00000000-0000-0000-0000-000000000001',object:'page',cover:{type:'file',file:{url:'https://prod-files-secure.s3.us-west-2.amazonaws.com/cover.png'}},properties:{...p.properties,'Cover alt':prop('Copertina')}};
 const api=async()=>({results:[{type:'paragraph',paragraph:{rich_text:rt('Corpo')}}],has_more:false});
 const real=globalThis.fetch;globalThis.fetch=async()=>new Response(png,{status:200});
 try{
  const out=await syncPage({page,api,source:'abc',root});
  assert.match(out.output,/cover: "\/images\/insights\/example\/[a-f0-9]{24}\.png"\ncoverAlt: "Copertina"\nrelatedProjects/);
  assert.equal(out.assets.length,1);assert.ok((await readFile(join(root,out.assets[0]))).equals(png));
  const draft={...page,properties:{...page.properties,'Published date':{date:null},Status:sel('Draft')}};
  const prev=await syncPage({page:draft,api,source:'abc',root,preview:true,dryRun:true});
  assert.doesNotMatch(prev.output,/cover:/);assert.equal(prev.assets.length,0);
 }finally{globalThis.fetch=real;await rm(root,{recursive:true,force:true})}
});
