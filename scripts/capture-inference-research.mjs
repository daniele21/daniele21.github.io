import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const base=process.env.VISUAL_REVIEW_BASE_URL||'http://127.0.0.1:4321';
const dir='visual-review-inference';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 for(const width of [1440,768,430,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base+'/korgis/?theme=light',{waitUntil:'domcontentloaded'});
  await page.locator(".technical > summary").click();
  const family=page.locator('[data-korgis-family]');
  await family.waitFor({state:'visible'});
  assert.equal(await family.locator('a').count(),2);
  assert.match(await family.locator('[aria-current="page"]').innerText(),/Serving infrastructure/);
  assert.match(await family.innerText(),/Inference engine research/);
  assert.ok(await family.evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('.project-hero-visual').getBoundingClientRect().top),'comparison must precede hero visual');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'Korgis hero overflow '+width);
  await page.locator('.project-hero').screenshot({path:dir+'/korgis-hero-'+width+'.png',animations:'disabled'});
  await family.locator('a:not([aria-current])').click();
  await page.waitForURL('**/korgis/native/');
  await page.locator('.technical > summary').click();
  assert.match(await page.locator('[data-korgis-family] [aria-current="page"]').innerText(),/Inference engine research/);
  await page.locator('[data-korgis-family] a:not([aria-current])').click();
  await page.waitForURL('**/korgis/');
  for(const route of ['korgis/native','research/inference-efficiency']){
   await page.goto(base+'/'+route+'/?theme=light',{waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('main').count(),1);
   assert.equal(await page.locator('h1').count(),1);
   assert.equal(await page.locator('main details[open]').count(),0);
   if(route.startsWith('research')){
    assert.equal(await page.locator('[data-reader][data-content-type="Research update"]').count(),1);
    assert.equal(await page.locator('[data-product-subheader]').count(),0);
    if(width<=640){
     const toc=page.locator('.preview-toc-mobile');
     await toc.locator('summary').click();
     assert.equal(await toc.getAttribute('open'),'');
     // Second section (performance comparison); its heading text comes from the editorial edition and its language.
     await toc.locator('a').nth(1).click();
     assert.equal(await toc.getAttribute('open'),null);
     await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
     const titleTop=await page.locator('h1').evaluate(el=>el.getBoundingClientRect().top);
     assert.ok(titleTop<=260,'Article content must start in first third of phone viewport');
    }
      if(await page.locator('[data-signal-header="approved"]').count()){
        const chart=page.locator('[data-maximum]');
        assert.equal(await chart.count(),1);
        assert.equal(await chart.locator('[data-panel]:visible .task').count(),4);
        assert.match(await chart.innerText(),/7 confronti su 8/);
        await chart.locator('[data-round]').selectOption({index:2});
        assert.match(await chart.innerText(),/−0,47%/);
        await chart.locator('[data-round]').selectOption({index:0});
        await chart.locator('[data-measure]').selectOption({index:1});
        assert.match(await chart.innerText(),/13,44/);
        await chart.locator('[data-measure]').selectOption({index:2});
        assert.match(await chart.innerText(),/302/);
        await chart.locator('[data-measure]').selectOption({index:0});
        assert.equal(await page.locator('figure.qwen select').count(),2);
      }else{
    // Lead metric is the median paired decode gain (86b8e9a); the 20.09 tok/s mean stays in the comparison bars.
    assert.match(await page.locator('.proof-value').innerText(),/\+2[.,]32\s?%/);
    assert.match(await page.locator('.proof-bar').last().innerText(),/20[.,]09 tok\/s/);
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

   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'overflow '+route+' '+width);
   await page.screenshot({path:dir+'/'+route.replace('/','-')+'-'+width+'.png',fullPage:true,animations:'disabled'});
   if(width===390||width===1440){
    await page.goto(base+'/'+route+'/?theme=dark',{waitUntil:'domcontentloaded'});
    await page.screenshot({path:dir+'/'+route.replace('/','-')+'-'+width+'-dark.png',fullPage:true,animations:'disabled'});
   }
  }
  // The legacy homepage Lab (?experiment=...) is gone; homepage v6 lab figures are covered by the homepage checks.
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('Inference research browser smoke PASS '+width);
 }
}finally{await browser.close();}
