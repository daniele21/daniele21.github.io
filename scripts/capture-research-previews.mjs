import { chromium } from 'playwright';
import sharp from 'sharp';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,rename,stat,rm} from 'node:fs/promises';
import {resolve,relative,extname,join,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {researchVisuals,researchVisualEvidenceFiles} from '../src/lib/research-editorial.mjs';

const root=resolve('dist');
const prefix=(process.env.ASTRO_BASE||'/').replace(/\/$/,'');
if(prefix&&!/^\/[a-zA-Z0-9/_-]+$/.test(prefix))throw Error('Invalid ASTRO_BASE');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.mp4':'video/mp4','.jpg':'image/jpeg','.jpeg':'image/jpeg','.woff2':'font/woff2','.woff':'font/woff'};
const hash=b=>createHash('sha256').update(b).digest('hex');
const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  if(prefix&&!path.startsWith(prefix+'/')){res.writeHead(404).end();return}
  let local=resolve(root,'.'+path.slice(prefix.length));
  if(local!==root&&!local.startsWith(root+sep)){res.writeHead(403).end();return}
  if((await stat(local)).isDirectory())local=join(local,'index.html');
  const bytes=await readFile(local);
  res.writeHead(200,{'Content-Type':mime[extname(local)]||'application/octet-stream'}).end(bytes);
 }catch{res.writeHead(404).end()}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1080,height:1000},deviceScaleFactor:1.5,colorScheme:'light',reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 const sourceCommit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 for(const [target,visuals] of Object.entries(researchVisuals)){
  const response=await page.goto('http://127.0.0.1:'+server.address().port+prefix+'/research/'+target+'/?theme=light',{waitUntil:'domcontentloaded'});
  if(!response?.ok())throw Error('Missing built research route: '+target);
  await page.evaluate(()=>document.fonts.ready);
  await page.addStyleTag({content:'header[data-header], [data-product-subheader], [data-reading-progress] { visibility: hidden !important; }'});
  if(await page.getByText('Local draft · not published',{exact:true}).count())throw Error('Refusing to capture private draft');
  const datasetSha256=hash(await readFile(join(root,'evidence',researchVisualEvidenceFiles[target])));
  const output=join(root,'editorial-previews',target),tmp=output+'.tmp';
  await rm(tmp,{recursive:true,force:true});await mkdir(tmp,{recursive:true});
  const images=[];
  try{
   const maximum=target==='inference-efficiency' && await page.locator('[data-maximum]').count()===1;
   const selectors={'overview':'figure.qwen','performance-comparison':'[data-maximum]','method':'figure.experts','cache-explorer':'figure.hybrid','reproducibility':'[data-maximum-method]'};
   for(const visual of visuals){
    const parts=[];
    for(const part of maximum?[visual.id]:visual.parts){
     const locator=page.locator(maximum?selectors[part]:'[data-evidence-snapshot="'+part+'"]');
     if(await locator.count()!==1)throw Error('Expected exactly one visual: '+part);
     await locator.waitFor({state:'visible'});
     if(part==='image-generation-comparator'){
      await locator.locator('[data-ig-item]').first().click();
      await locator.locator('[data-ig-before][src]').waitFor({state:'visible'});
      await locator.locator('[data-ig-after][src]').waitFor({state:'visible'});
      await locator.locator('[data-ig-split]').fill('50');
     }
     await locator.locator('img').evaluateAll(async images=>{for(const image of images){await image.decode();if(!image.naturalWidth)throw Error('Evidence image failed to load')}});
     if(part==='image-generation-proof'){
      await locator.locator('video').evaluate(async v=>{const img=new Image();img.src=v.poster;await img.decode();if(!img.naturalWidth)throw Error('Video poster failed to load')});
     }
     if(maximum && part==='performance-comparison'){
      const round=locator.locator('[data-round]');
      const measure=locator.locator('[data-measure]');
      await round.selectOption({index:2});
      await locator.locator('[data-panel="0-2"]:visible').getByText('−0,47%',{exact:true}).waitFor();
      await round.selectOption({index:0});
      await measure.selectOption({index:1});
      await locator.locator('[data-panel="1-0"]:visible').getByText('13,44',{exact:false}).first().waitFor();
      await measure.selectOption({index:0});
     }
     if(!maximum && part==='cache-explorer'){
      const capacity=locator.locator('[data-cache-button="3"]');await capacity.click();
      if(await capacity.getAttribute('aria-pressed')!=='true')throw Error('Cache preview interaction failed');
     }
     const buffer=await locator.screenshot({animations:'disabled',caret:'hide'});
     const {width,height}=await sharp(buffer).metadata();
     if(!width||!height||width<250||height<80)throw Error('Visual too small: '+part);
     parts.push({input:buffer,width,height});
    }
    const pad=18,gap=24,width=Math.max(...parts.map(p=>p.width))+pad*2,height=parts.reduce((sum,p)=>sum+p.height,0)+gap*(parts.length-1)+pad*2;
    let top=pad;const inputs=parts.map(p=>{const placement={input:p.input,left:Math.floor((width-p.width)/2),top};top+=p.height+gap;return placement});
    const buffer=await sharp({create:{width,height,channels:3,background:'#ffffff'}}).composite(inputs).png({compressionLevel:9}).toBuffer();
    if(buffer.length>5*1024*1024)throw Error('Preview exceeds 5 MiB: '+visual.id);
    const file=visual.id+'.png';await writeFile(join(tmp,file),buffer);
    images.push({id:visual.id,caption:visual.caption,file,sha256:hash(buffer),width,height});
   }
   if(errors.length)throw Error('Page errors while capturing evidence: '+errors.join('; '));
   await writeFile(join(tmp,'manifest.json'),JSON.stringify({version:1,target,sourceCommit,datasetSha256,images},null,2)+'\n');
   await rm(output,{recursive:true,force:true});await rename(tmp,output);
   console.log('Captured '+images.length+' evidence previews: '+relative(process.cwd(),output));
  }finally{await rm(tmp,{recursive:true,force:true})}
 }
}finally{await browser?.close();await new Promise(ok=>server.close(ok))}

