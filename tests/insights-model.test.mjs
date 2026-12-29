import test from 'node:test';import assert from 'node:assert/strict';import {isPublished,rankRelated,readMinutes,xml,contentTypes,hasRequiredRelations,canonicalUpdatePath} from '../src/lib/insights-model.mjs';
test('only approved dated non-demo content is public',()=>{const now=new Date('2026-12-15');const d={draft:false,publishedAt:'2026-12-14'};assert.equal(isPublished(d,now),true);for(const x of [{...d,draft:true},{...d,demo:true},{...d,localPreview:true},{...d,publishedAt:'2026-12-16'},{draft:false}])assert.equal(isPublished(x,now),false)});
test('related entries require overlap',()=>{const a={data:{slug:'a',category:'Local AI',tags:['privacy'],relatedProjects:['harnex'],relatedResearch:[]}};const b={data:{...a.data,slug:'b'}};const c={data:{slug:'c',category:'Research',tags:[],relatedProjects:[],relatedResearch:[]}};assert.deepEqual(rankRelated([a,b,c],a),[b])});
test('reading time and XML encoding',()=>{assert.equal(readMinutes('one two'),1);assert.equal(xml('<A & B>'),'&lt;A &amp; B&gt;')});

test('all content formats are supported and entity updates require the corresponding relationship',()=>{assert.equal(contentTypes.length,4);for(const contentType of contentTypes){const d={contentType,relatedProjects:['harnex'],relatedResearch:['model-capability']};assert.ok(hasRequiredRelations(d))}assert.equal(hasRequiredRelations({contentType:'Project update',relatedProjects:[],relatedResearch:['model-capability']}),false);assert.equal(hasRequiredRelations({contentType:'Research update',relatedProjects:['harnex'],relatedResearch:[]}),false)});
test('same-category alone does not recommend an unrelated entry; direct entity beats broad tag',()=>{const make=(slug,category,tags,relatedProjects)=>({data:{slug,category,tags,relatedProjects,relatedResearch:[]}});const a=make('a','Engineering',['runtime'],['harnex']);const b=make('b','Engineering',[],[]);const tag=make('c','Engineering',['runtime'],[]);const project=make('d','Local AI',[],['harnex']);assert.deepEqual(rankRelated([a,b,tag,project],a),[project,tag])});

test('canonical research link replaces generic update detail',()=>{assert.equal(canonicalUpdatePath({slug:'inference-efficiency',canonicalResearch:'inference-efficiency'}),'/research/inference-efficiency/');assert.equal(canonicalUpdatePath({slug:'note'}),'/updates/note/')});

import {entryReadMinutes} from '../src/lib/insights-model.mjs';
test('reading time uses researchSections for canonical research and the body otherwise',()=>{
 const words=n=>Array(n).fill('word').join(' ');
 assert.equal(entryReadMinutes({body:words(500)}),3);
 assert.equal(entryReadMinutes({body:'',data:{researchSections:[{id:'overview',heading:'H',paragraphs:[words(440)]}]}}),3);
 assert.equal(entryReadMinutes({body:words(2000),data:{researchSections:[{id:'overview',heading:'H',paragraphs:['short']}]}}),1);
});

import {isScheduled,publicationToday} from '../src/lib/insights-model.mjs';
test('publication day starts at midnight Europe/Rome, in winter and summer time',()=>{
 const winter={draft:false,publishedAt:new Date('2026-12-24')};
 assert.equal(publicationToday(new Date('2026-12-23T23:16:00Z')),'2026-12-24');
 assert.equal(isPublished(winter,new Date('2026-12-23T22:59:59Z')),false,'23:59 in Rome on the 23rd');
 assert.equal(isPublished(winter,new Date('2026-12-23T23:00:00Z')),true,'00:00 in Rome on the 24th');
 const summer={draft:false,publishedAt:'2026-07-01'};
 assert.equal(isPublished(summer,new Date('2026-06-30T21:59:59Z')),false,'23:59 CEST');
 assert.equal(isPublished(summer,new Date('2026-06-30T22:00:00Z')),true,'00:00 CEST');
});
test('approved future-dated updates are scheduled, never drafts or demos',()=>{
 const now=new Date('2026-12-20T12:00:00Z'),d={draft:false,publishedAt:'2026-12-24'};
 assert.equal(isScheduled(d,now),true);assert.equal(isPublished(d,now),false);
 assert.equal(isScheduled({...d,publishedAt:'2026-12-19'},now),false);
 for(const x of [{...d,draft:true},{...d,demo:true},{...d,localPreview:true},{draft:false}])assert.equal(isScheduled(x,now),false);
});

test('formatted research paragraphs contribute their actual words to reading time',()=>{
 const text=Array(440).fill('Parola').join(' ');
 assert.equal(entryReadMinutes({body:'',data:{researchSections:[{id:'overview',heading:'H',paragraphs:[{kind:'paragraph',runs:[{text,bold:true}]}]}]}}),3);
});
test('related: rare shared tags outweigh common ones, entities still beat tags, recency breaks ties',()=>{
 const make=(slug,tags,relatedProjects=[],publishedAt='2026-12-01')=>({data:{slug,category:'Local AI',tags,relatedProjects,relatedResearch:[],publishedAt}});
 const a=make('a',['local-ai','routing']);const common=make('common',['local-ai']);const rare=make('rare',['routing']);const filler=[make('f1',['local-ai']),make('f2',['local-ai'])];
 assert.deepEqual(rankRelated([a,common,rare,...filler],a).map(x=>x.data.slug)[0],'rare');
 const older=make('older',['routing'],[],'2026-11-01'),newer=make('newer',['routing'],[],'2026-12-10');
 assert.deepEqual(rankRelated([a,older,newer],a).map(x=>x.data.slug),['newer','older']);
 assert.deepEqual(rankRelated([make('x',['Local AI']),make('y',['local-ai'])],make('x',['Local AI'])).map(x=>x.data.slug),['y']);
});
test('related: at most two picks per shared project unless nothing else qualifies',()=>{
 const make=(slug,tags,relatedProjects,publishedAt)=>({data:{slug,category:'Local AI',tags,relatedProjects,relatedResearch:[],publishedAt}});
 const a=make('a',['privacy'],['harnex'],'2026-12-01');
 const h=[1,2,3].map(i=>make('h'+i,[],['harnex'],'2026-12-0'+(i+1)));const other=make('other',['privacy'],[],'2026-11-01');
 assert.deepEqual(rankRelated([a,...h,other],a).map(x=>x.data.slug),['h3','h2','other']);
 assert.deepEqual(rankRelated([a,...h],a).map(x=>x.data.slug),['h3','h2','h1']);
});
