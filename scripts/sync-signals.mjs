import {writeFile,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createNotionApi,listWebsitePages} from './sync-insight.mjs';

const id=value=>value.replaceAll('-','').toLowerCase();
const text=prop=>prop?.rich_text?.map(t=>t.plain_text).join('').trim() || '';
const choice=prop=>prop?.select?.name;
const live=p=>!p.archived && !p.in_trash;
const day=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||'') && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0,10)===value ? value : '';
const approved=new Set(['Dati controllati','Documentata']);

// Explicit projection. Never serialize Notion pages, proposals, source URLs or private notes.
export function project(articles,log) {
  const groups=new Map();
  for(const row of log.filter(live)){
    const p=row.properties;
    if(choice(p.Decisione)!=='Accolta'||!approved.has(choice(p.Verifica))||
       !['Misura','Caso visivo','Progetto','Fonte esterna'].includes(choice(p.Tipo))) continue;
    const date=day(p['Data fonte']?.date?.start)||day(p['Registrata il']?.date?.start);
    const result=text(p.Risultato),limit=text(p.Limite),key=text(p.Chiave);
    if(!date||!result||!limit||!key) continue;
    for(const relation of p.Articoli?.relation||[]){
      const slugKey=id(relation.id);
      if(!groups.has(slugKey))groups.set(slugKey,new Map());
      const group=groups.get(slugKey);
      if(group.has(key))throw Error('Duplicate accepted evidence key');
      const impact=choice(p.Impatto);
      group.set(key,{date,result,limit,supports:impact==='Rafforza',registered:!day(p['Data fonte']?.date?.start)});
    }
  }
  const output=[];
  for(const article of articles.filter(live)){
    const p=article.properties;
    if(!['Approved for website','Published'].includes(choice(p.Status))||
       p.Signal?.checkbox!==true||!['Approvato','Pubblicato'].includes(choice(p['Signal editorial status']))||
       !['In osservazione','Rafforzata','Rivista'].includes(choice(p['Signal status'])))continue;
    const slug=text(p.Slug);
    const history=Array.from(groups.get(id(article.id))?.values()||[])
      .sort((a,b)=>b.date.localeCompare(a.date)||a.result.localeCompare(b.result,'it'));
    const headline=text(p['Signal headline']),category=choice(p['Signal category']);
    const thesis=text(p['Signal thesis']),action=text(p['Signal implication']);
    if(!history.length||!headline||!category||!thesis||!action||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))continue;
    if(output.some(x=>x.slug===slug))throw Error('Duplicate signal slug');
    output.push({slug,headline,category,thesis,action,history,
      featured:p['Signal featured']?.checkbox===true,order:p['Signal order']?.number??999});
  }
  return output.sort((a,b)=>a.order-b.order||a.slug.localeCompare(b.slug));
}

export async function sync(api,articles,log){
  const [pages,rows]=await Promise.all([articles,log].map(source=>listWebsitePages(api,source)));
  // A Notion integration may see only a subset of related pages. Never join by title.
  return project(pages,rows);
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const env=process.env;
  if(!env.NOTION_TOKEN)throw Error('Missing NOTION_TOKEN');
  const data=await sync(createNotionApi(env.NOTION_TOKEN),env.NOTION_WEBSITE_DATA_SOURCE_ID,env.NOTION_EVIDENCE_DATA_SOURCE_ID);
  const target='src/data/signals.json';
  await writeFile(target+'.tmp',JSON.stringify(data,null,2)+'\n');
  await rename(target+'.tmp',target);
  console.log(data.length+' approved signals');
}
