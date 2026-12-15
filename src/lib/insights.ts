import { getCollection, type CollectionEntry } from 'astro:content';
import { isPublished,rankRelated,readMinutes,projectLinks,researchLinks } from './insights-model.mjs';
export type Insight=CollectionEntry<'insights'>;
export {rankRelated,readMinutes,projectLinks,researchLinks};
export const previewEnabled=import.meta.env.DEV||process.env.INSIGHTS_PREVIEW==='1';
export const base=import.meta.env.BASE_URL.replace(/\/$/,'');
export const articleHref=(p:Insight)=>p.data.externalUrl||base+(p.data.demo?'/insights-preview/':'/insights/')+p.data.slug+'/';
export const archiveHref=(demo=false)=>base+(demo?'/insights-preview/':'/insights/');
export const formatDate=(d:Date,lang='en')=>d.toLocaleDateString(lang==='it'?'it-IT':'en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
export async function entries(demo=false){
 const all=await getCollection('insights');
 const slugs=new Set<string>();
 for(const p of all){const key=p.data.demo+':'+p.data.slug;if(slugs.has(key))throw Error('Duplicate insight slug '+key);slugs.add(key)}
 return all.filter(p=>demo?previewEnabled&&p.data.demo:isPublished(p.data)).sort((a,b)=>(b.data.publishedAt?.getTime()||0)-(a.data.publishedAt?.getTime()||0)||a.data.slug.localeCompare(b.data.slug));
}
export function forEntity(all:Insight[],kind:'project'|'research',id:string){return all.filter(p=>(kind==='project'?p.data.relatedProjects:p.data.relatedResearch).includes(id))}
