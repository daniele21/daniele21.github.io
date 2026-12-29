import {readFile,mkdir,writeFile,rename,stat,readdir} from 'node:fs/promises';
import {resolve,dirname,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {parseArgs} from 'node:util';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {categories,contentTypes,defaultContentType,hasRequiredRelations,insightTags,normalizeTag,projectLinks,researchLinks} from '../src/lib/insights-model.mjs';

import {researchEditorialTargets,parseResearchBlocks} from '../src/lib/research-editorial.mjs';
import {articleEvidenceId,articleEvidenceCaption} from '../src/lib/article-evidence.mjs';
import {origin as siteOrigin} from '../src/lib/seo.mjs';

import {normalizeEditorialText,assertEditorialText} from './editorial-policy.mjs';

const VERSION='2025-09-03';
const previewStatuses=['Draft','In review','Review','Approved for website','Published'];
const uuid=s=>typeof s==='string'&&/^([a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(s);
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const id=s=>String(s||'').replace(/-/g,'').toLowerCase();
const isoDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const text=xs=>(xs||[]).map(x=>x.plain_text??x.text?.content??'').join('');
const split=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
const escape=s=>String(s).replace(/[\\`*_{}\[\]<>#!|]/g,'\\$&');
// Links to this site become root-relative so the build-time base prefix (/dev/, /pr-preview/N/) applies.
const siteHref=s=>typeof s==='string'&&s.startsWith(siteOrigin+'/')?s.slice(siteOrigin.length):s;
// Metadata copy uses the typographic apostrophe, like Notion body text (dell'AI → dell’AI).
const apostrophes=s=>s.replace(/(?<=\p{L})'(?=\p{L})/gu,'\u2019');
const safeHref=s=>typeof s==='string'&&(/^https:\/\//.test(s)||/^\/(?!\/)/.test(s))&&!/[\s<>()[\]"]/g.test(s)&&!s.includes('..');
function rich(xs){return (xs||[]).map(x=>{
 if(x.type!=='text'&&x.type!==undefined)throw Error('Unsupported rich text type: '+x.type);
 const value=x.plain_text??x.text?.content??'';
 let v=escape(normalizeEditorialText(value));
 if(x.annotations?.code){assertEditorialText(value,'Inline code');if(value.includes('`')||value.includes('\n'))throw Error('Unsupported inline code delimiter');v='`'+value+'`'}
 else{if(x.annotations?.bold)v='**'+v+'**';if(x.annotations?.italic)v='*'+v+'*';if(x.annotations?.strikethrough)v='~~'+v+'~~'}
 const href=siteHref(x.href||x.text?.link?.url);if(href){if(!safeHref(href))throw Error('Unsafe or unsupported link');v='['+v+']('+href+')'}return v;
 }).join('')}
const repoMedia=/^\/(images|evidence)\/[a-zA-Z0-9._/-]+$/;
// Notion page cover: {path} for this site's public media (raw GitHub file of this repository or a site URL),
// {upload} for a file hosted by Notion. Anything else fails closed.
export function notionCover(c){
 if(!c)return undefined;
 if(c.type==='file')return {upload:c.file?.url||''};
 if(c.type!=='external')throw Error('Unsupported Notion page cover type: '+c.type);
 let u;try{u=new URL(c.external?.url||'')}catch{throw Error('Invalid Notion page cover URL')}
 const raw=u.hostname==='raw.githubusercontent.com'&&u.pathname.match(/^\/daniele21\/daniele21\.github\.io\/[A-Za-z0-9._-]+\/public(\/.+)$/);
 const path=raw?raw[1]:u.origin===siteOrigin?u.pathname:undefined;
 if(u.protocol!=='https:'||!path||!repoMedia.test(path)||path.includes('..'))throw Error('Notion page cover must be uploaded to Notion or point to this site\u2019s /images or /evidence media');
 return {path};
}
// `revision`: re-export of an article that is already public (Status Published) over its existing tracked file.
export function metadata(page,source,{preview=false,releaseDate,revision=false}={}){
 if(page.archived||page.in_trash||page.parent?.type!=='data_source_id'||id(page.parent.data_source_id)!==id(source))throw Error('Page is outside Website Articles or archived');
 const p=page.properties||{},get=k=>text(p[k]?.rich_text),sel=k=>p[k]?.select?.name;
 const status=sel('Status');
 if(preview){if(!previewStatuses.includes(status))throw Error('Page status is not eligible for local preview');if(releaseDate)throw Error('Release date is not used in local preview')}
 else if(status!=='Approved for website'&&!(revision&&status==='Published'))throw Error('Only explicitly Approved for website pages (or revisions of Published pages with --replace) can be exported');
 const title=apostrophes(normalizeEditorialText(text(p.Title?.title)).trim()),slug=get('Slug').trim(),description=apostrophes(normalizeEditorialText(get('Description')).trim()),category=sel('Category'),language=sel('Language'),actualDate=p['Published date']?.date?.start,publishedAt=actualDate||releaseDate;
 if(actualDate&&releaseDate&&actualDate!==releaseDate)throw Error('Release date conflicts with actual Published date');
 if(!title||!description||!slugPattern.test(slug)||!categories.includes(category)||!['en','it'].includes(language)||(!preview&&!publishedAt)||(publishedAt&&!isoDate(publishedAt)))throw Error('Invalid required website metadata');
 // Optional Notion date property "Updated date": the date of the latest public revision (dateModified).
 const updatedAt=p['Updated date']?.date?.start||undefined;
 if(updatedAt&&(!isoDate(updatedAt)||!publishedAt||updatedAt<publishedAt))throw Error('Updated date must be YYYY-MM-DD and not earlier than the Published date');
 const contentType=sel('Content type')||defaultContentType;if(!contentTypes.includes(contentType))throw Error('Invalid Content type');
 // Tags: Notion multi-select (preferred) or legacy comma text; normalized and checked against the shared vocabulary.
 const rawTags=p.Tags?.type==='multi_select'?p.Tags.multi_select.map(o=>o.name):split(get('Tags'));
 const tags=[...new Set(rawTags.map(t=>normalizeTag(normalizeEditorialText(t))).filter(Boolean))];
 const unknownTags=tags.filter(t=>!insightTags.includes(t));
 if(unknownTags.length){const msg='Unknown tag: '+unknownTags.join(', ')+' (allowed: '+insightTags.join(', ')+')';if(!preview)throw Error(msg);console.warn('Warning: '+msg)}
 const relatedProjects=split(get('Related projects')),relatedResearch=split(get('Related research'));
 if(relatedProjects.some(x=>!Object.hasOwn(projectLinks,x))||relatedResearch.some(x=>!Object.hasOwn(researchLinks,x)))throw Error('Unknown related entity ID');
 if(!hasRequiredRelations({contentType,relatedProjects,relatedResearch}))throw Error('Project/research updates require their corresponding related entity');
 const canonicalResearch=get('Canonical research').trim();
 if(canonicalResearch&&(!Object.hasOwn(researchEditorialTargets,canonicalResearch)||slug!==canonicalResearch||contentType!=='Research update'||!relatedResearch.includes(canonicalResearch)))throw Error('Invalid canonical research target');
 // Cover: the "Cover path" property, or the Notion page cover when it points to this site's own public media.
 // An uploaded Notion page cover is imported by syncPage (publication only). Both sources must agree when both are set.
 const pageCover=notionCover(page.cover),coverPath=get('Cover path').trim();
 if(coverPath&&pageCover?.path&&pageCover.path!==coverPath)throw Error('Notion page cover and Cover path point to different images');
 const cover=coverPath||pageCover?.path||'',coverAlt=apostrophes(normalizeEditorialText(get('Cover alt')).trim());
 if(cover&&(!repoMedia.test(cover)||cover.includes('..')||!coverAlt))throw Error('Cover must be a local media path with alt text');
 if(!cover&&pageCover?.upload!==undefined&&!coverAlt)throw Error('A Notion page cover requires Cover alt');
 const socialImage=get('Social card path').trim();if(socialImage&&(!/^\/images\/[a-zA-Z0-9._/-]+\.png$/.test(socialImage)||socialImage.includes('..')))throw Error('Social card path must be a local PNG');
 return {title,slug,description,category,contentType,language,publishedAt,...(updatedAt?{updatedAt}:{}),...(socialImage?{socialImage}:{}),draft:preview,demo:preview,...(preview?{localPreview:true}:{}),...(canonicalResearch?{canonicalResearch}:{}),featured:p.Featured?.checkbox===true,tags,summary:apostrophes(normalizeEditorialText(get('Summary')).trim())||undefined,...(cover?{cover,coverAlt}:{}),relatedProjects,relatedResearch};
}
// Canonical research editions keep their narrative only in `researchSections` (no duplicated Markdown body).
export function encodeMarkdown(meta,body){
 if(!body.trim()&&!meta.researchSections)throw Error('Empty article body');
 const front='---\n'+Object.entries(meta).filter(([,v])=>v!==undefined).map(([k,v])=>k+': '+JSON.stringify(v)).join('\n')+'\n---\n';
 const output=body.trim()?front+'\n'+body.trim()+'\n':front;
 assertEditorialText(output,'Article export');
 return output;
}
export async function blocksToMarkdown(blocks,{children,media},depth=0){
 if(depth>8)throw Error('Block nesting too deep');
 const out=[],evidence=new Set();let canCaption=false;
 for(const b of blocks){const type=b.type,v=b[type]||{},r=()=>rich(v.rich_text);
  const followsEvidence=canCaption;canCaption=false;
  const raw=text(v.rich_text);
  if(type!=='paragraph'&&raw.trim().startsWith('Evidence caption:'))throw Error('Evidence captions must be plain top-level paragraphs');
  let s;
  switch(type){
   case 'paragraph':{
    // `Evidence block: <id>` embeds an allowlisted research figure; it must be plain, unique text.
    const id=articleEvidenceId(raw),note=articleEvidenceCaption(raw);
    if(!id&&!note){s=r();break}
    if(depth>0||b.has_children||(v.rich_text||[]).some(x=>x.type&&x.type!=='text'||x.href||x.text?.link||Object.entries(x.annotations||{}).some(([k,a])=>k==='color'?a!=='default':a)))throw Error('Evidence block markers and captions must be plain top-level paragraphs');
    if(note){
     if(!followsEvidence)throw Error('Evidence caption must immediately follow an evidence block, at most once');
     s='Evidence caption: '+escape(normalizeEditorialText(note).replace(/&/g,'&amp;'));break
    }
    if(evidence.has(id))throw Error('Article evidence block used more than once: '+id);
    evidence.add(id);canCaption=true;s='Evidence block: '+id;break}
   case 'heading_1':case 'heading_2':s='## '+r();break;
   case 'heading_3':s='### '+r();break;
   case 'quote':s=r().split('\n').map(l=>'> '+l).join('\n');break;
   case 'bulleted_list_item':s='- '+r();break;
   case 'numbered_list_item':s='1. '+r();break;
   case 'divider':s='---';break;
   case 'code':{const raw=text(v.rich_text);assertEditorialText(raw,'Code block');const fence='`'.repeat(Math.max(3,1+Math.max(0,...(raw.match(/`+/g)||[]).map(s=>s.length))));const lang=/^[a-zA-Z0-9_+-]+$/.test(v.language||'')?v.language:'';s=fence+lang+'\n'+raw+'\n'+fence;break}
   case 'image':{const alt=normalizeEditorialText(text(v.caption)).trim();if(!alt)throw Error('Every image requires a caption/alt');if(alt.startsWith('Evidence preview:'))throw Error('Evidence preview images require a canonical research edition and matching marker');s='!['+escape(alt)+']('+await media(v)+')';break}
   case 'table':{if(!b.has_children||!v.has_column_header)throw Error('Tables require a header row');const rows=await children(b.id);if(rows.some(row=>row.type!=='table_row'||row.has_children))throw Error('Unsupported table row');const cells=rows.map(row=>row.table_row.cells.map(c=>rich(c).replace(/\n/g,' ')));if(!cells.length||cells.some(row=>row.length!==v.table_width))throw Error('Invalid table');s=[cells[0],cells[0].map(()=> '---'),...cells.slice(1)].map(row=>'| '+row.join(' | ')+' |').join('\n');out.push({s,list:null});continue}
   default:throw Error('Unsupported Notion block: '+type+' (convert or review manually)');
  }
  if(b.has_children){if(!['bulleted_list_item','numbered_list_item'].includes(type))throw Error('Unsupported nested block: '+type);const nested=await blocksToMarkdown(await children(b.id),{children,media},depth+1);s+='\n'+nested.split('\n').map(l=>'    '+l).join('\n')}
  if(s.trim())out.push({s,list:['bulleted_list_item','numbered_list_item'].includes(type)?type:null});
 }
 return out.map((x,i)=>(i===0?'':x.list&&out[i-1].list===x.list?'\n':'\n\n')+x.s).join('');
}
export function createNotionApi(token,{fetcher=fetch,sleep=delay}={}){
 let last=0;
 return async(path,{method='GET',json}={})=>{
  for(let tries=0;tries<4;tries++){
   await sleep(Math.max(0,380-(Date.now()-last)));last=Date.now();
   const r=await fetcher('https://api.notion.com/v1/'+path,{method,headers:{Authorization:'Bearer '+token,'Notion-Version':VERSION,...(json?{'Content-Type':'application/json'}:{})},body:json?JSON.stringify(json):undefined,redirect:'error',signal:AbortSignal.timeout(30000)});
   if(r.status===429&&tries<3){const retry=Number(r.headers.get('retry-after')||1);await sleep(Math.max(1000,Math.min(60000,1000*(Number.isFinite(retry)?retry:1))));continue}
   if(!r.ok){
    const details=await r.json().catch(()=>null);
    const message=typeof details?.message==='string'?details.message.replaceAll(token,'[redacted]').slice(0,800):'';
    throw Error('Notion API '+r.status+' during '+method+' '+path.split('/')[0]+(details?.code?' ('+details.code+')':'')+(message?': '+message:''));
   }
   return r.json();
  }
 };
}
async function collectPages(fetchPage,limit){
 const all=[],seen=new Set();let cursor;
 do{
  const result=await fetchPage(cursor);
  if(!Array.isArray(result.results))throw Error('Invalid Notion list response');
  all.push(...result.results);
  if(all.length>limit)throw Error('Notion list exceeds '+limit+' items; no silent truncation');
  if(!result.has_more)break;
  cursor=result.next_cursor;
  if(typeof cursor!=='string'||!cursor||seen.has(cursor))throw Error('Invalid Notion pagination cursor');
  seen.add(cursor);
 }while(true);
 return all;
}
export async function listWebsitePages(api,source){
 if(!uuid(source))throw Error('Set NOTION_WEBSITE_DATA_SOURCE_ID to the Website Articles data-source UUID');
 return collectPages(cursor=>api('data_sources/'+source+'/query',{method:'POST',json:{page_size:100,...(cursor?{start_cursor:cursor}:{})}}),10000);
}
export async function syncPage({page,api,source,preview=false,releaseDate,replace=false,dryRun=false,root=process.cwd()}){
 const revision=!preview&&replace&&page.properties?.Status?.select?.name==='Published';
 let meta=metadata(page,source,{preview,releaseDate,revision});
 if(revision){try{await stat(resolve(root,'src/content/insights/'+meta.slug+'.md'))}catch{throw Error('A Published page can only be re-exported over its existing tracked article; set Approved for website for a first export')}}
 for(const path of [meta.cover,meta.socialImage].filter(Boolean)){
  const info=await stat(resolve(root,'public'+path));if(!info.isFile())throw Error('Missing local media: '+path);
 }
 const children=block=>collectPages(cursor=>api('blocks/'+block+'/children?page_size=100'+(cursor?'&start_cursor='+encodeURIComponent(cursor):'')),1000);
 const assets=new Map();
 async function media(v){
  if(preview)throw Error('Local preview does not export private uploaded media; use existing public assets or plain text');
  if(v.type==='external'){const url=v.external?.url;throw Error('External image not imported; upload it to Notion or use an approved local Markdown asset: '+String(url||'').split('?')[0])}
  if(v.type!=='file'||!v.file?.url)throw Error('Only uploaded Notion images supported');
  const url=new URL(v.file.url);
  if(url.protocol!=='https:'||!/(^|\.)(amazonaws\.com|notion-static\.com|notion\.so|notion\.site)$/.test(url.hostname))throw Error('Unrecognized Notion media host');
  const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(30000)});if(!res.ok)throw Error('Media download failed: '+res.status);
  const max=15*1024*1024;if(Number(res.headers.get('content-length'))>max)throw Error('Media too large');
  const stream=res.body?.getReader();if(!stream)throw Error('Missing media stream');let n=0,parts=[];try{for(;;){const {done,value}=await stream.read();if(done)break;n+=value.length;if(n>max)throw Error('Media too large');parts.push(Buffer.from(value))}}finally{await stream.cancel().catch(()=>{})}
  const buf=Buffer.concat(parts),sig=buf.subarray(0,12);let ext;
  if(sig.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))ext='png';
  else if(sig[0]===255&&sig[1]===216&&sig[2]===255)ext='jpg';
  else if(sig.toString('ascii',0,4)==='RIFF'&&sig.toString('ascii',8,12)==='WEBP')ext='webp';
  else if(/^GIF8[79]a$/.test(sig.toString('ascii',0,6)))ext='gif';
  else throw Error('Unsupported image type (PNG/JPEG/WebP/GIF only)');
  const hash=createHash('sha256').update(buf).digest('hex').slice(0,24),path='/images/insights/'+meta.slug+'/'+hash+'.'+ext;assets.set('public'+path,buf);return path;
 }
 // Uploaded Notion page cover without a Cover path: import it like a body image (publication only).
 const upload=meta.cover?undefined:notionCover(page.cover)?.upload;
 if(upload!==undefined){
  if(preview)console.warn('Warning: '+meta.slug+': uploaded Notion page cover is not used in local preview');
  else{const coverAlt=apostrophes(normalizeEditorialText(text(page.properties?.['Cover alt']?.rich_text)).trim()),{relatedProjects,relatedResearch,...head}=meta;meta={...head,cover:await media({type:'file',file:{url:upload}}),coverAlt,relatedProjects,relatedResearch}}
 }
 const blocks=await children(page.id);
 let body;if(meta.canonicalResearch){meta.researchSections=parseResearchBlocks(blocks,meta.canonicalResearch);body=''}else body=await blocksToMarkdown(blocks,{children,media});

 const output=encodeMarkdown(meta,body),target='src/content/insights/'+(preview?'local-preview/':'')+meta.slug+'.md',destination=resolve(root,target);
 let old;try{old=await readFile(destination,'utf8')}catch(e){if(e.code!=='ENOENT')throw e}
 const changed=old!==output;
 if(old!==undefined&&changed&&!replace)throw Error('Existing article differs. Review with --dry-run --replace, then use --replace explicitly.');
 const action=old===undefined?'created':changed?'updated':'unchanged';
 if(!dryRun){
  for(const [path,buf] of assets){
   const file=resolve(root,path);let previous;
   try{previous=await readFile(file)}catch(e){if(e.code!=='ENOENT')throw e}
   if(!previous?.equals(buf)){await mkdir(dirname(file),{recursive:true});await writeFile(file,buf)}
  }
  if(changed){
   await mkdir(dirname(destination),{recursive:true});
   const tmp=destination+'.tmp';await writeFile(tmp,output,{flag:'w'});await rename(tmp,destination);
  }
 }
 return {slug:meta.slug,target,assets:[...assets.keys()],changed,action,dryRun,output};
}
export async function syncAllPreviews({api,source,dryRun=false,root=process.cwd()}){
 const pages=await listWebsitePages(api,source);
 const slugs=new Map(),eligible=[],outcomes=[];
 for(const page of pages){
  if(page.object!=='page'||page.archived||page.in_trash||!previewStatuses.includes(page.properties?.Status?.select?.name)){
   outcomes.push({action:'skipped',reason:'Not an eligible Website Articles page',pageId:page.id});continue;
  }
  const slug=text(page.properties?.Slug?.rich_text).trim();
  eligible.push({page,slug});
  if(slugPattern.test(slug))slugs.set(slug,(slugs.get(slug)||0)+1);
 }
 for(const {page,slug} of eligible){
  try{
   if(page.parent?.type!=='data_source_id'||id(page.parent.data_source_id)!==id(source)||!uuid(page.id))throw Error('Page is outside Website Articles or has an invalid ID');
   if(slugs.get(slug)>1)throw Error('Duplicate Notion slug; no article with this slug was overwritten');
   const result=await syncPage({page,api,source,preview:true,replace:true,dryRun,root});
   const {output,...summary}=result;
   outcomes.push({...summary,pageId:page.id});
  }catch(e){outcomes.push({slug,pageId:page.id,action:'failed',reason:e.message})}
 }
 let files=[];try{files=await readdir(resolve(root,'src/content/insights/local-preview'))}catch(e){if(e.code!=='ENOENT')throw e}
 // Stable slugs are the file identity. Never delete locally retained previews automatically.
 const retained=files.filter(name=>name.endsWith('.md')&&!slugs.has(name.slice(0,-3))).sort();
 const counts={};
 for(const action of ['created','updated','unchanged','skipped','failed'])counts[action]=outcomes.filter(x=>x.action===action).length;
 return {source,dryRun,counts,retained,outcomes};
}
async function run(){
 const {values}=parseArgs({options:{page:{type:'string'},all:{type:'boolean',default:false},'dry-run':{type:'boolean',default:false},replace:{type:'boolean',default:false},preview:{type:'boolean',default:false},'release-date':{type:'string'}},strict:true});
 const token=process.env.NOTION_TOKEN,source=process.env.NOTION_WEBSITE_DATA_SOURCE_ID;
 if(!token||!uuid(source))throw Error('Set NOTION_TOKEN and NOTION_WEBSITE_DATA_SOURCE_ID');
 const api=createNotionApi(token);
 if(values.all){
  if(values.page||values['release-date'])throw Error('--all is local preview only and cannot be combined with --page or --release-date');
  const result=await syncAllPreviews({api,source,dryRun:values['dry-run']});
  console.log(JSON.stringify(result,null,2));
  console.log(values['dry-run']?'Dry-run only. No files written.':'Local previews updated only where content changed. No public files, Notion writes, commit or deploy.');
  if(result.counts.failed)process.exitCode=1;
  return;
 }
 if(!uuid(values.page))throw Error('Pass --page <Notion UUID> or --all for local previews');
 const page=await api('pages/'+values.page),result=await syncPage({page,api,source,preview:values.preview,releaseDate:values['release-date'],replace:values.replace,dryRun:values['dry-run']});
 const {output,...summary}=result;
 console.log(JSON.stringify(summary,null,2));
 if(values['dry-run']){console.log(output);return}
 console.log(values.preview?'Local draft exported to ignored directory. Open the local dev server; no commit or deploy.':'Export complete. Review git diff and test. No commit or deploy performed.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)run().catch(e=>{console.error(e.message);process.exitCode=1});
