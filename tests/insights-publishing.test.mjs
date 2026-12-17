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
