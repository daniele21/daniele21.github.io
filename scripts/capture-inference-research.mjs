import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const base=process.env.VISUAL_REVIEW_BASE_URL||'http://127.0.0.1:4321';
const dir='visual-review-inference';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 for(const width of [1440,768,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  for(const route of ['korgis/native','research/inference-efficiency']){
   await page.goto(base+'/'+route+'/?theme=light',{waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('main').count(),1);
   assert.equal(await page.locator('h1').count(),1);
   assert.equal(await page.locator('main details[open]').count(),0);
   if(route.startsWith('research')){
    assert.match(await page.locator('.proof-value').innerText(),/20\.09/);
    assert.equal(await page.locator('.point').count(),12);
    await page.locator('[data-cache-button="4"]').click();
    assert.equal(await page.locator('[data-cache-button="4"]').getAttribute('aria-pressed'),'true');
    assert.match(await page.locator('[data-cache-readout="4"]').innerText(),/Same read count as 8 GiB/);
    await page.locator('[data-cache-button="0"]').click();
    const detail=page.locator('.research-detail').first();
    await detail.locator(':scope > summary').click();
    assert.equal(await detail.getAttribute('open'),'');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'expanded overflow at '+width);
    await detail.locator(':scope > summary').click();
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'overflow '+route+' '+width);
   await page.screenshot({path:dir+'/'+route.replace('/','-')+'-'+width+'.png',fullPage:true,animations:'disabled'});
   if(width===390||width===1440){
    await page.goto(base+'/'+route+'/?theme=dark',{waitUntil:'domcontentloaded'});
    await page.screenshot({path:dir+'/'+route.replace('/','-')+'-'+width+'-dark.png',fullPage:true,animations:'disabled'});
   }
  }
  await page.goto(base+'/?experiment=inference-efficiency#evidence',{waitUntil:'domcontentloaded'});
  await page.locator('[data-inference-evidence]').waitFor({state:'visible'});
  assert.match(await page.locator('[data-inference-evidence] .proof-value').innerText(),/20\.09/);
  assert.equal(await page.locator('[data-standard-evidence]').isVisible(),false);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('Inference research browser smoke PASS '+width);
 }
}finally{await browser.close();}
