import {readFile} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {parseArgs} from 'node:util';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {researchVisuals,parseResearchDocument} from '../src/lib/research-editorial.mjs';
import {metadata} from './sync-insight.mjs';

const VERSION='2025-09-03';
const hash=b=>createHash('sha256').update(b).digest('hex');
const uuid=s=>typeof s==='string'&&/^([a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(s);
const signature=Buffer.from([137,80,78,71,13,10,26,10]);
export async function readPreviewManifest(path,target){
 const manifest=JSON.parse(await readFile(path,'utf8'));
 if(!Object.hasOwn(researchVisuals,target)||manifest.version!==1||manifest.target!==target||!/^([a-f0-9]{40}|[a-f0-9]{64})$/.test(manifest.sourceCommit||'')||!/^[a-f0-9]{64}$/.test(manifest.datasetSha256||'')||!Array.isArray(manifest.images)||manifest.images.length!==researchVisuals[target].length)throw Error('Wrong or incomplete evidence manifest');
 const files=[];
 for(const [i,visual] of researchVisuals[target].entries()){
  const entry=manifest.images[i];
  if(entry.id!==visual.id||entry.caption!==visual.caption||entry.file!==visual.id+'.png')throw Error('Invalid preview entry: '+visual.id);
  const bytes=await readFile(join(dirname(path),entry.file));
  if(bytes.length<24||bytes.length>5*1024*1024||!bytes.subarray(0,8).equals(signature)||bytes.subarray(12,16).toString()!=='IHDR'||hash(bytes)!==entry.sha256||entry.width!==bytes.readUInt32BE(16)||entry.height!==bytes.readUInt32BE(20)||entry.width<250||entry.height<80)throw Error('Preview integrity check failed: '+entry.id);
  files.push({...entry,bytes});
 }
 return {target,sourceCommit:manifest.sourceCommit,datasetSha256:manifest.datasetSha256,files};
}
export function previewPlan(blocks,target){
 const parsed=parseResearchDocument(blocks,target);
 for(const slot of parsed.slots)if(!uuid(slot.markerId)||(slot.previewId!==null&&!uuid(slot.previewId)))throw Error('Missing Notion block identity');
 return parsed;
}
export function selectPreviewFiles(manifest,section){
 if(section===undefined)return manifest.files;
 const selected=manifest.files.filter(file=>file.id===section);
 if(selected.length!==1)throw Error('Unknown registered evidence section: '+section);
 return selected;
}
export function imageBlock(visual,uploadId){
 if(!uuid(uploadId))throw Error('Invalid file upload ID');
 return {type:'image',image:{type:'file_upload',file_upload:{id:uploadId},caption:[{type:'text',text:{content:visual.caption}}]}};
}
// The block-update schema accepts file_upload and caption but not the image type discriminator.
export function imageUpdate(visual,uploadId){
 const {file_upload,caption}=imageBlock(visual,uploadId).image;
 return {image:{file_upload,caption}};
}
async function run(){
 const {values}=parseArgs({options:{page:{type:'string'},manifest:{type:'string',default:'dist/editorial-previews/inference-efficiency/manifest.json'},section:{type:'string'},apply:{type:'boolean',default:false}},strict:true});
 const token=process.env.NOTION_TOKEN,source=process.env.NOTION_WEBSITE_DATA_SOURCE_ID;
 if(!token||!source||!uuid(values.page))throw Error('Set NOTION_TOKEN and NOTION_WEBSITE_DATA_SOURCE_ID; pass --page <Notion UUID>');
 let last=0;
 const api=async(path,{method='GET',json,form}={})=>{
  const headers={Authorization:'Bearer '+token,'Notion-Version':VERSION,...(json?{'Content-Type':'application/json'}:{})};
  for(let tries=0;tries<3;tries++){
   await delay(Math.max(0,380-(Date.now()-last)));last=Date.now();
   const r=await fetch('https://api.notion.com/v1/'+path,{method,headers,body:json?JSON.stringify(json):form,redirect:'error',signal:AbortSignal.timeout(60000)});
   if(r.status===429&&tries<2){await delay(Math.max(1000,Math.min(60000,1000*Number(r.headers.get('retry-after')||1))));continue}
   if(!r.ok){
    const details=await r.json().catch(()=>null);
    const message=typeof details?.message==='string'?details.message.replaceAll(token,'[redacted]').slice(0,800):'';
    throw Error('Notion API '+r.status+' during '+method+' '+path.split('/')[0]+(details?.code?' ('+details.code+')':'')+(message?': '+message:'')+(details?.request_id?' [request_id: '+details.request_id+']':''));
   }
   return r.json();
  }
 };
 const getPage=async()=>{
  const page=await api('pages/'+values.page),meta=metadata(page,source,{preview:true});
  if(!['Draft','Review'].includes(page.properties.Status?.select?.name)||!meta.canonicalResearch)throw Error('Preview images may only be synced into a Draft or Review canonical research edition');
  return meta;
 };
 const getBlocks=async()=>{let cursor,all=[];do{const r=await api('blocks/'+values.page+'/children?page_size=100'+(cursor?'&start_cursor='+encodeURIComponent(cursor):''));all.push(...r.results);cursor=r.has_more?r.next_cursor:null;if(all.length>1000)throw Error('Too many page blocks')}while(cursor);return all};
 const meta=await getPage(),target=meta.canonicalResearch;
 const manifest=await readPreviewManifest(resolve(values.manifest),target);
 const files=selectPreviewFiles(manifest,values.section);
 const initial=previewPlan(await getBlocks(),target);
 console.log(JSON.stringify({target,sourceCommit:manifest.sourceCommit,datasetSha256:manifest.datasetSha256,apply:values.apply,operations:initial.slots.filter(slot=>files.some(file=>file.id===slot.id)).map(slot=>({id:slot.id,action:slot.previewId?'replace generated image':'insert generated image'}))},null,2));
 if(!values.apply)return;
 const narrative=JSON.stringify(initial.sections);
 for(const visual of files){
  const created=await api('file_uploads',{method:'POST',json:{mode:'single_part',filename:visual.file,content_type:'image/png'}});
  if(!uuid(created.id))throw Error('Invalid upload response');
  const form=new FormData();form.append('file',new Blob([visual.bytes],{type:'image/png'}),visual.file);
  const uploaded=await api('file_uploads/'+created.id+'/send',{method:'POST',form});
  if(uploaded.status!=='uploaded')throw Error('Notion image upload not complete');
  if((await getPage()).canonicalResearch!==target)throw Error('Canonical target changed during sync');
  const fresh=previewPlan(await getBlocks(),target);
  if(JSON.stringify(fresh.sections)!==narrative)throw Error('Narrative changed during sync; inspect and retry');
  const slot=fresh.slots.find(s=>s.id===visual.id),original=initial.slots.find(s=>s.id===visual.id);
  if(slot.markerId!==original.markerId||slot.previewId!==original.previewId)throw Error('Preview slot changed during sync; inspect and retry');
  const image=imageBlock(visual,created.id);
  if(slot.previewId)await api('blocks/'+slot.previewId,{method:'PATCH',json:imageUpdate(visual,created.id)});
  else await api('blocks/'+values.page+'/children',{method:'PATCH',json:{after:slot.markerId,children:[{object:'block',...image}]}});
  console.log('Synced: '+visual.id);
 }
 const final=previewPlan(await getBlocks(),target);
 if(JSON.stringify(final.sections)!==narrative||files.some(file=>!final.slots.find(s=>s.id===file.id)?.previewId))throw Error('Notion final verification failed');
 console.log('All previews synced. Narrative and publication state unchanged.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)run().catch(e=>{console.error(e.message);process.exitCode=1});
