import {normalizeEditorialText} from '../../scripts/editorial-policy.mjs';
/** Only explicitly integrated canonical research pages can receive editable narrative. */
/** Evidence images are editorial snapshots only. The site never downloads them from Notion. */
export const researchVisuals={
 'inference-efficiency':[
  {id:'overview',caption:'Evidence preview: overview - Matched generation speed comparison',parts:['overview']},
  {id:'performance-comparison',caption:'Evidence preview: performance-comparison - All twelve matched trials',parts:['performance-comparison']},
  {id:'method',caption:'Evidence preview: method - Memory, lookup and scheduling',parts:['method']},
  {id:'cache-explorer',caption:'Evidence preview: cache-explorer - Cache capacity and GPU profile',parts:['cache-explorer','gpu-profile']},
  {id:'reproducibility',caption:'Evidence preview: reproducibility - Reference profile and evidence boundary',parts:['decision','evidence-boundary']}
 ],
 'privacy-anonymization':[
  {id:'overview',caption:'Evidence preview: overview - Ambiguous PII measured run',parts:['privacy-proof']}
 ],
 'image-generation':[
  {id:'overview',caption:'Evidence preview: overview - Local AI upscaling video',parts:['image-generation-proof']},
  {id:'results',caption:'Evidence preview: results - Interactive before and after',parts:['image-generation-comparator']}
 ],
 'model-capability':[
  {id:'overview',caption:'Evidence preview: overview - Matched local quality and latency',parts:['model-capability-proof']}
 ],
 'decision-benchmarks':[
  {id:'overview',caption:'Evidence preview: overview - Matched intent classification',parts:['decision-benchmarks-proof']}
 ]
};
export const researchVisualEvidenceFiles={
 'inference-efficiency':'inference-efficiency/v1/native-evidence.json',
 'privacy-anonymization':'privacy-anonymization/v1/portfolio-summary.json',
 'image-generation':'image-generation/v1/manifest.json',
 'model-capability':'model-capability/v1/overview.json',
 'decision-benchmarks':'model-capability/v1/overview.json'
};
// Notion-only video: allow exactly the registered public evidence file, never arbitrary media.
export const researchEditorialVideos={'image-generation':{id:'overview',caption:'Evidence video: overview - Local AI upscaling demo',url:'https://daniele21.github.io/evidence/image-generation/v1/video.mp4'}};
// The narrative slot registry is independent of the verified screenshot registry.
const standardSections=['overview','results','implications','boundary'];
export const researchEditorialTargets={
 ...Object.fromEntries(Object.entries(researchVisuals).map(([target,items])=>[target,items.map(item=>item.id)])),
 'image-generation':[...standardSections],
 'model-capability':[...standardSections],
 'privacy-anonymization':[...standardSections],
 'decision-benchmarks':[...standardSections]
};
const blockText=xs=>(xs||[]).map(x=>x.plain_text??x.text?.content??'').join('').trim();

export const researchParagraphText=p=>typeof p==='string'?p:p.runs.map(r=>r.text).join('');
const validParagraph=p=>typeof p==='string'?p.trim().length>0:!!p&&['paragraph','quote'].includes(p.kind)&&Array.isArray(p.runs)&&p.runs.length>0&&p.runs.every(r=>r&&typeof r.text==='string'&&(!Object.hasOwn(r,'bold')||typeof r.bold==='boolean')&&(!Object.hasOwn(r,'italic')||typeof r.italic==='boolean'))&&researchParagraphText(p).trim().length>0;

export function validResearchSections(target,sections){
 const ids=researchEditorialTargets[target];
 return !!ids&&Array.isArray(sections)&&sections.length===ids.length&&sections.every((s,i)=>s.id===ids[i]&&typeof s.heading==='string'&&s.heading.trim().length>0&&Array.isArray(s.paragraphs)&&s.paragraphs.length>0&&s.paragraphs.every(validParagraph));
}
export function validResearchEdition(d){
 if(!d.canonicalResearch)return !d.researchSections;
 return d.contentType==='Research update'&&d.slug===d.canonicalResearch&&!d.externalUrl&&d.relatedResearch.includes(d.canonicalResearch)&&validResearchSections(d.canonicalResearch,d.researchSections);
}
/** Narrative paragraphs with optional bold/italic or quote, plus typed marker and registered preview.
 * The image is for Notion only: neither its URL, bytes nor caption enter the web edition.
 */
export function parseResearchDocument(blocks,target){
 if(!Object.hasOwn(researchEditorialTargets,target))throw Error('Unsupported canonical research target');
 const sections=[],slots=[];let current,previousMarker;
 for(const block of blocks){
  if(block.type==='image'){
   const visual=previousMarker&&researchVisuals[target]?.find(item=>item.id===previousMarker.id);
   if(block.has_children||!visual||previousMarker.previewId||normalizeEditorialText(blockText(block.image?.caption))!==visual.caption||!['file','external'].includes(block.image?.type))throw Error('Only one registered evidence preview image is allowed immediately after its matching marker');
   previousMarker.previewId=block.id||true;continue;
  }
  if(block.type==='video'){
   const allowed=previousMarker&&researchEditorialVideos[target];
   if(block.has_children||!allowed||allowed.id!==previousMarker.id||previousMarker.videoId||block.video?.type!=='external'||block.video.external?.url!==allowed.url||normalizeEditorialText(blockText(block.video.caption))!==allowed.caption)throw Error('Only one registered evidence video is allowed at its matching marker');
   previousMarker.videoId=block.id||true;continue;
  }
  previousMarker=undefined;
  if(block.has_children||!['heading_1','heading_2','paragraph','quote'].includes(block.type))throw Error('Research narrative supports headings, paragraphs, quotes and registered evidence previews only');
  const rt=block[block.type]?.rich_text||[];
  if(rt.some(x=>x.type!=='text'&&x.type!==undefined||x.href||x.text?.link||x.annotations?.strikethrough||x.annotations?.underline||x.annotations?.code||(x.annotations?.color&&x.annotations.color!=='default')))throw Error('Research narrative supports text with bold and italic only');
  const value=rt.map(x=>x.plain_text??x.text?.content??'').join('').trim();
  if(!value)continue;
  const emphasis=rt.some(x=>x.annotations?.bold||x.annotations?.italic);
  if(block.type==='heading_1'||block.type==='heading_2'){
   if(emphasis)throw Error('Research headings must be plain text');
   if(current)throw Error('Missing evidence block marker before next heading');
   current={heading:normalizeEditorialText(value).trim(),paragraphs:[]};continue;
  }
  if(!current)throw Error('Each research section starts with a heading');
  if(value.startsWith('Evidence caption:'))throw Error('Evidence captions are supported only in ordinary articles');
  if(value.startsWith('Evidence block:')){
   if(emphasis||block.type!=='paragraph')throw Error('Research evidence block markers must be plain paragraphs');
   const id=value.slice('Evidence block:'.length).trim();
   sections.push({id,...current});previousMarker={id,markerId:block.id,previewId:null};slots.push(previousMarker);current=undefined;continue;
  }
  if(emphasis||block.type==='quote'){
   const runs=rt.map(x=>({text:normalizeEditorialText(x.plain_text??x.text?.content??''),...(x.annotations?.bold?{bold:true}:{}),...(x.annotations?.italic?{italic:true}:{})})).filter(x=>x.text);
   if(runs.length){runs[0].text=runs[0].text.trimStart();runs[runs.length-1].text=runs[runs.length-1].text.trimEnd()}
   current.paragraphs.push({kind:block.type==='quote'?'quote':'paragraph',runs:runs.filter(x=>x.text)});
  }else current.paragraphs.push(normalizeEditorialText(value).trim());
 }
 if(current||!validResearchSections(target,sections))throw Error('Evidence blocks must match the allowlisted order exactly once, with narrative for each');
 return {sections,slots};
}
export function parseResearchBlocks(blocks,target){return parseResearchDocument(blocks,target).sections}

