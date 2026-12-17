/** Only explicitly integrated canonical research pages can receive editable narrative. */
export const researchEditorialTargets={
 'inference-efficiency':['overview','performance-comparison','method','cache-explorer','reproducibility']
};
export function validResearchSections(target,sections){
 const ids=researchEditorialTargets[target];
 return !!ids&&Array.isArray(sections)&&sections.length===ids.length&&sections.every((s,i)=>s.id===ids[i]&&typeof s.heading==='string'&&s.heading.trim().length>0&&Array.isArray(s.paragraphs)&&s.paragraphs.length>0&&s.paragraphs.every(p=>typeof p==='string'&&p.trim().length>0));
}
export function validResearchEdition(d){
 if(!d.canonicalResearch)return !d.researchSections;
 return d.contentType==='Research update'&&d.slug===d.canonicalResearch&&!d.externalUrl&&d.relatedResearch.includes(d.canonicalResearch)&&validResearchSections(d.canonicalResearch,d.researchSections);
}
/** Research narratives intentionally accept headings, plain paragraphs and allowlisted markers only.
 * No raw HTML/component code, no silent dropped rich text; specialized evidence stays in GitHub.
 */
export function parseResearchBlocks(blocks,target){
 if(!Object.hasOwn(researchEditorialTargets,target))throw Error('Unsupported canonical research target');
 const sections=[];let current;
 for(const block of blocks){
  if(block.has_children||!['heading_1','heading_2','paragraph'].includes(block.type))throw Error('Research narrative supports plain headings and paragraphs only');
  const rt=block[block.type]?.rich_text||[];
  if(rt.some(x=>x.type!=='text'&&x.type!==undefined||x.href||x.text?.link||x.annotations?.bold||x.annotations?.italic||x.annotations?.strikethrough||x.annotations?.underline||x.annotations?.code||(x.annotations?.color&&x.annotations.color!=='default')))throw Error('Research narrative supports plain text only');
  const value=rt.map(x=>x.plain_text??x.text?.content??'').join('').trim();
  if(!value)continue;
  if(block.type!=='paragraph'){
   if(current)throw Error('Missing evidence block marker before next heading');
   current={heading:value,paragraphs:[]};continue;
  }
  if(!current)throw Error('Each research section starts with a heading');
  if(value.startsWith('Evidence block:')){
   const id=value.slice('Evidence block:'.length).trim();
   sections.push({id,...current});current=undefined;continue;
  }
  current.paragraphs.push(value);
 }
 if(current||!validResearchSections(target,sections))throw Error('Evidence blocks must match the allowlisted order exactly once, with narrative for each');
 return sections;
}
export function researchMarkdown(sections){
 const esc=s=>s.replace(/[\\`*_{}\[\]<>#!|]/g,'\\$&');
 return sections.map(s=>'## '+esc(s.heading)+'\n\n'+s.paragraphs.map(esc).join('\n\n')).join('\n\n');
}
