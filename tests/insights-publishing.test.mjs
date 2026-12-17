import test from 'node:test';import assert from 'node:assert/strict';import {metadata,encodeMarkdown,blocksToMarkdown} from '../scripts/sync-insight.mjs';
const rt=s=>[{type:'text',plain_text:s}];const prop=s=>({rich_text:rt(s)});const sel=s=>({select:{name:s}});
const p={parent:{type:'data_source_id',data_source_id:'abc'},properties:{Title:{title:rt('Example')},Slug:prop('example'),Description:prop('A description'),Status:sel('Approved for website'),Category:sel('Local AI'),Language:sel('en'),'Published date':{date:{start:'2026-12-15'}}}};
test('explicit approval and source boundary',()=>{assert.equal(metadata(p,'abc').draft,false);assert.throws(()=>metadata(p,'other'));assert.throws(()=>metadata({...p,properties:{...p.properties,Status:sel('Draft')}},'abc'));assert.throws(()=>metadata({...p,properties:{...p.properties,Slug:prop('../unsafe')}},'abc'))});
test('render plain blocks and fail closed',async()=>{const ctx={children:async()=>[],media:async()=>'/images/insights/a.png'};assert.equal(await blocksToMarkdown([{type:'heading_1',heading_1:{rich_text:rt('Title')}},{type:'paragraph',paragraph:{rich_text:rt('Hello')}}],ctx),'## Title\n\nHello');await assert.rejects(blocksToMarkdown([{type:'child_page'}],ctx));assert.throws(()=>encodeMarkdown(metadata(p,'abc'),' '));assert.match(encodeMarkdown(metadata(p,'abc'),'Hello'),/draft: false/)});

test('default is Article, all formats map from Notion, invalid type or missing entity fails closed',()=>{assert.equal(metadata(p,'abc').contentType,'Article');for(const type of ['Article','Research update','Project update','Short note']){const record={...p,properties:{...p.properties,'Content type':sel(type),'Related projects':prop('harnex'),'Related research':prop('model-capability')}};assert.equal(metadata(record,'abc').contentType,type);assert.match(encodeMarkdown(metadata(record,'abc'),'Short body'),/contentType:/)}assert.throws(()=>metadata({...p,properties:{...p.properties,'Content type':sel('Invalid')}},'abc'));assert.throws(()=>metadata({...p,properties:{...p.properties,'Content type':sel('Project update')}},'abc'));assert.throws(()=>metadata({...p,properties:{...p.properties,'Content type':sel('Research update')}},'abc'))});

import {parseResearchBlocks,validResearchEdition,researchEditorialTargets,researchMarkdown} from '../src/lib/research-editorial.mjs';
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
 assert.ok(!researchMarkdown(sections).includes('Evidence block:'));
 assert.throws(()=>parseResearchBlocks(blocks.slice(0,-1),target));assert.throws(()=>parseResearchBlocks([...blocks.slice(3),...blocks.slice(0,3)],target));assert.throws(()=>parseResearchBlocks([...blocks,...blocks.slice(0,3)],target));assert.throws(()=>parseResearchBlocks([...blocks,{type:'code'}],target));assert.throws(()=>parseResearchBlocks(blocks,'unknown'));
});

import {parseResearchDocument,researchVisuals} from '../src/lib/research-editorial.mjs';
import {previewPlan,imageBlock,imageUpdate,readPreviewManifest} from '../scripts/sync-research-previews.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createHash} from 'node:crypto';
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
 assert.ok(!researchMarkdown(parsed.sections).includes('private-preview'));
 assert.ok(!researchMarkdown(parsed.sections).includes('Evidence preview:'));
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
