import {readFile,mkdir,writeFile,rename,stat} from 'node:fs/promises';
import {resolve,dirname,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {parseArgs} from 'node:util';
import {pathToFileURL} from 'node:url';
import {categories,contentTypes,defaultContentType,hasRequiredRelations,projectLinks,researchLinks} from '../src/lib/insights-model.mjs';

import {researchEditorialTargets,parseResearchBlocks,researchMarkdown} from '../src/lib/research-editorial.mjs';

const VERSION='2025-09-03';
const id=s=>String(s||'').replace(/-/g,'').toLowerCase();
const text=xs=>(xs||[]).map(x=>x.plain_text??x.text?.content??'').join('');
const split=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
const escape=s=>String(s).replace(/[\\`*_{}\[\]<>#!|]/g,'\\$&');
const safeHref=s=>typeof s==='string'&&(/^https:\/\//.test(s)||/^\/(?!\/)/.test(s))&&!/[\s<>()[\]"]/g.test(s)&&!s.includes('..');
function rich(xs){return (xs||[]).map(x=>{
 if(x.type!=='text'&&x.type!==undefined)throw Error('Unsupported rich text type: '+x.type);
 const value=x.plain_text??x.text?.content??'';
 let v=escape(value);
 if(x.annotations?.code){if(value.includes('`')||value.includes('\n'))throw Error('Unsupported inline code delimiter');v='`'+value+'`'}
 else{if(x.annotations?.bold)v='**'+v+'**';if(x.annotations?.italic)v='*'+v+'*';if(x.annotations?.strikethrough)v='~~'+v+'~~'}
 const href=x.href||x.text?.link?.url;if(href){if(!safeHref(href))throw Error('Unsafe or unsupported link');v='['+v+']('+href+')'}return v;
 }).join('')}
export function metadata(page,source,{preview=false,releaseDate}={}){
 if(page.archived||page.in_trash||page.parent?.type!=='data_source_id'||id(page.parent.data_source_id)!==id(source))throw Error('Page is outside Website Articles or archived');
 const p=page.properties||{},get=k=>text(p[k]?.rich_text),sel=k=>p[k]?.select?.name;
 const status=sel('Status');
 if(preview){if(!['Draft','In review','Review','Approved for website','Published'].includes(status))throw Error('Page status is not eligible for local preview');if(releaseDate)throw Error('Release date is not used in local preview')}
 else if(status!=='Approved for website')throw Error('Only explicitly Approved for website pages can be exported');
 const title=text(p.Title?.title).trim(),slug=get('Slug').trim(),description=get('Description').trim(),category=sel('Category'),language=sel('Language'),actualDate=p['Published date']?.date?.start,publishedAt=actualDate||releaseDate;
 if(actualDate&&releaseDate&&actualDate!==releaseDate)throw Error('Release date conflicts with actual Published date');
 if(!title||!description||!(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).test(slug)||!categories.includes(category)||!['en','it'].includes(language)||(!preview&&!publishedAt)||(publishedAt&&(!/^\d{4}-\d{2}-\d{2}$/.test(publishedAt)||!Number.isFinite(Date.parse(publishedAt))||new Date(publishedAt).toISOString().slice(0,10)!==publishedAt)))throw Error('Invalid required website metadata');
 const contentType=sel('Content type')||defaultContentType;if(!contentTypes.includes(contentType))throw Error('Invalid Content type');
 const relatedProjects=split(get('Related projects')),relatedResearch=split(get('Related research'));
 if(relatedProjects.some(x=>!Object.hasOwn(projectLinks,x))||relatedResearch.some(x=>!Object.hasOwn(researchLinks,x)))throw Error('Unknown related entity ID');
 if(!hasRequiredRelations({contentType,relatedProjects,relatedResearch}))throw Error('Project/research updates require their corresponding related entity');
 const canonicalResearch=get('Canonical research').trim();
 if(canonicalResearch&&(!Object.hasOwn(researchEditorialTargets,canonicalResearch)||slug!==canonicalResearch||contentType!=='Research update'||!relatedResearch.includes(canonicalResearch)))throw Error('Invalid canonical research target');
 const cover=get('Cover path').trim(),coverAlt=get('Cover alt').trim();
 if(cover&&(!/^\/(images|evidence)\/[a-zA-Z0-9._/-]+$/.test(cover)||cover.includes('..')||!coverAlt))throw Error('Cover must be a local media path with alt text');
 const socialImage=get('Social card path').trim();if(socialImage&&(!/^\/images\/[a-zA-Z0-9._/-]+\.png$/.test(socialImage)||socialImage.includes('..')))throw Error('Social card path must be a local PNG');
 return {title,slug,description,category,contentType,language,publishedAt,...(socialImage?{socialImage}:{}),draft:preview,demo:preview,...(preview?{localPreview:true}:{}),...(canonicalResearch?{canonicalResearch}:{}),featured:p.Featured?.checkbox===true,tags:split(get('Tags')),summary:get('Summary').trim()||undefined,...(cover?{cover,coverAlt}:{}),relatedProjects,relatedResearch};
}
export function encodeMarkdown(meta,body){if(!body.trim())throw Error('Empty article body');return '---\n'+Object.entries(meta).filter(([,v])=>v!==undefined).map(([k,v])=>k+': '+JSON.stringify(v)).join('\n')+'\n---\n\n'+body.trim()+'\n'}
export async function blocksToMarkdown(blocks,{children,media},depth=0){
 if(depth>8)throw Error('Block nesting too deep');
 const out=[];
 for(const b of blocks){const type=b.type,v=b[type]||{},r=()=>rich(v.rich_text);
  let s;
  switch(type){
   case 'paragraph':s=r();break;
   case 'heading_1':case 'heading_2':s='## '+r();break;
   case 'heading_3':s='### '+r();break;
   case 'quote':s=r().split('\n').map(l=>'> '+l).join('\n');break;
   case 'bulleted_list_item':s='- '+r();break;
   case 'numbered_list_item':s='1. '+r();break;
   case 'divider':s='---';break;
   case 'code':{const raw=text(v.rich_text);const fence='`'.repeat(Math.max(3,1+Math.max(0,...(raw.match(/`+/g)||[]).map(s=>s.length))));const lang=/^[a-zA-Z0-9_+-]+$/.test(v.language||'')?v.language:'';s=fence+lang+'\n'+raw+'\n'+fence;break}
   case 'image':{const alt=text(v.caption).trim();if(!alt)throw Error('Every image requires a caption/alt');if(alt.startsWith('Evidence preview:'))throw Error('Evidence preview images require a canonical research edition and matching marker');s='!['+escape(alt)+']('+await media(v)+')';break}
   case 'table':{if(!b.has_children||!v.has_column_header)throw Error('Tables require a header row');const rows=await children(b.id);if(rows.some(row=>row.type!=='table_row'||row.has_children))throw Error('Unsupported table row');const cells=rows.map(row=>row.table_row.cells.map(c=>rich(c).replace(/\n/g,' ')));if(!cells.length||cells.some(row=>row.length!==v.table_width))throw Error('Invalid table');s=[cells[0],cells[0].map(()=> '---'),...cells.slice(1)].map(row=>'| '+row.join(' | ')+' |').join('\n');out.push(s);continue}
   default:throw Error('Unsupported Notion block: '+type+' (convert or review manually)');
  }
  if(b.has_children){if(!['bulleted_list_item','numbered_list_item'].includes(type))throw Error('Unsupported nested block: '+type);const nested=await blocksToMarkdown(await children(b.id),{children,media},depth+1);s+='\n'+nested.split('\n').map(l=>'    '+l).join('\n')}
  if(s.trim())out.push(s);
 }
 return out.join('\n\n');
}
async function run(){
 const {values}=parseArgs({options:{page:{type:'string'},'dry-run':{type:'boolean',default:false},replace:{type:'boolean',default:false},preview:{type:'boolean',default:false},'release-date':{type:'string'}},strict:true});
 const token=process.env.NOTION_TOKEN,source=process.env.NOTION_WEBSITE_DATA_SOURCE_ID;
 if(!token||!source||!values.page||!/^([a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(values.page))throw Error('Set NOTION_TOKEN and NOTION_WEBSITE_DATA_SOURCE_ID; pass --page <Notion UUID>');
 const api=async path=>{const r=await fetch('https://api.notion.com/v1/'+path,{headers:{Authorization:'Bearer '+token,'Notion-Version':VERSION},signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Notion API '+r.status);return r.json()};
 const page=await api('pages/'+values.page),meta=metadata(page,source,{preview:values.preview,releaseDate:values['release-date']});
 if(meta.cover){const info=await stat(resolve('public'+meta.cover));if(!info.isFile())throw Error('Missing cover')}
 async function children(block){let cursor,all=[];do{const r=await api('blocks/'+block+'/children?page_size=100'+(cursor?'&start_cursor='+encodeURIComponent(cursor):''));all.push(...r.results);cursor=r.has_more?r.next_cursor:null;if(all.length>1000)throw Error('Too many blocks')}while(cursor);return all}
 const assets=new Map();
 async function media(v){
  if(values.preview)throw Error('Local preview does not export private uploaded media; use existing public assets or plain text');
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
 const blocks=await children(page.id);
 let body;if(meta.canonicalResearch){meta.researchSections=parseResearchBlocks(blocks,meta.canonicalResearch);body=researchMarkdown(meta.researchSections)}else body=await blocksToMarkdown(blocks,{children,media});
 const output=encodeMarkdown(meta,body),target='src/content/insights/'+(values.preview?'local-preview/':'')+meta.slug+'.md';
 let old;try{old=await readFile(target,'utf8')}catch(e){if(e.code!=='ENOENT')throw e}
 if(old!==undefined&&old!==output&&!values.replace)throw Error('Existing article differs. Review with --dry-run --replace, then use --replace explicitly.');
 console.log(JSON.stringify({slug:meta.slug,target,assets:[...assets.keys()],changed:old!==output,dryRun:values['dry-run']},null,2));
 if(values['dry-run']){console.log(output);return}
 for(const [path,buf] of assets){await mkdir(dirname(path),{recursive:true});await writeFile(path,buf)}
 await mkdir(dirname(target),{recursive:true});const tmp=target+'.tmp';await writeFile(tmp,output,{flag:'w'});await rename(tmp,target);
 console.log(values.preview?'Local draft exported to ignored directory. Open the local dev server; no commit or deploy.':'Export complete. Review git diff and test. No commit or deploy performed.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)run().catch(e=>{console.error(e.message);process.exitCode=1});
