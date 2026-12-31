import {editorialCover} from './editorial-covers';
import { getCollection, type CollectionEntry } from 'astro:content';
import { isPublished,isScheduled,rankRelated,readMinutes,entryReadMinutes,projectLinks,projectSummaries,researchLinks,canonicalUpdatePath } from './insights-model.mjs';
export type Insight=CollectionEntry<'insights'>;
export {rankRelated,readMinutes,entryReadMinutes,projectLinks,projectSummaries,researchLinks};
export const scheduledEntry=(p:Insight)=>import.meta.env.DEV&&isScheduled(p.data);
export const previewEnabled=import.meta.env.DEV||process.env.INSIGHTS_PREVIEW==='1';
export const base=import.meta.env.BASE_URL.replace(/\/$/,'');
export const articleHref=(p:Insight)=>p.data.externalUrl||base+(p.data.demo&&!p.data.canonicalResearch?'/updates-preview/'+p.data.slug+'/':canonicalUpdatePath(p.data));
export const archiveHref=(demo=false)=>base+(demo?'/updates-preview/':'/updates/');
export const formatDate=(d:Date,lang='en')=>d.toLocaleDateString(lang==='it'?'it-IT':'en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
export async function entries(demo=false){
 const all=await getCollection('insights');
 const selected=new Map<string,Insight>();
 for(const p of all){
  if(p.data.localPreview&&!import.meta.env.DEV)continue;
  // In `astro dev` approved updates with a future date are listed too (labelled Scheduled); builds never include them.
  if(demo?!(previewEnabled&&p.data.demo):!(isPublished(p.data)||(import.meta.env.DEV&&isScheduled(p.data))))continue;
  const previous=selected.get(p.data.slug);
  if(previous){
   if(import.meta.env.DEV&&demo&&previous.data.localPreview!==p.data.localPreview){if(p.data.localPreview)selected.set(p.data.slug,p);continue}
   throw Error('Duplicate update slug '+p.data.slug);
  }
  const art=demo?undefined:editorialCover(p.data.slug);
  selected.set(p.data.slug,art?{...p,data:{...p.data,...art}}:p);
 }
 return [...selected.values()].sort((a,b)=>(b.data.localPreview?1:0)-(a.data.localPreview?1:0)||(b.data.publishedAt?.getTime()||0)-(a.data.publishedAt?.getTime()||0)||a.data.slug.localeCompare(b.data.slug));
}
export async function homepageUpdates(){
 const published=await entries();
 const demo=published.length===0&&previewEnabled;
 return {demo,posts:(demo?await entries(true):published).slice(0,3)};
}
export async function researchEdition(id:string){
 const published=(await entries()).find(p=>p.data.canonicalResearch===id);
 const drafts=previewEnabled?(await entries(true)).filter(p=>p.data.canonicalResearch===id):[];
 return drafts.find(p=>p.data.localPreview)||published||drafts[0];
}
export function forEntity(all:Insight[],kind:'project'|'research',id:string){return all.filter(p=>kind==='project'?p.data.relatedProjects.includes(id):p.data.canonicalResearch!==id&&p.data.relatedResearch.includes(id))}
