import assert from 'node:assert/strict';
import {verifyImageComparison} from './verify-image-comparison.mjs';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const base=process.env.VISUAL_REVIEW_BASE_URL||'http://127.0.0.1:4321';
const dir='visual-review-research';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
try{
 for(const width of [1440,768,390,320]) for(const theme of ['light','dark']){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  const routes=['model-capability','image-generation','privacy-anonymization','decision-benchmarks'];
  const check=async()=>{
   assert.equal(await page.locator('h1').count(),1);
   assert.equal(await page.locator('main').count(),1);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Research page overflow '+page.url());
  };
  await page.goto(base+'/research/?theme='+theme,{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('[data-research-card]').count(),5);
  const surfaces=await page.locator('main [data-evidence-surface]').evaluateAll(els=>els.map(el=>getComputedStyle(el).backgroundColor));
  assert.equal(surfaces.length,3);
  assert.equal(new Set(surfaces).size,3,'Research overview, featured and secondary surfaces must be visually distinct');
  await check();
  await page.screenshot({path:dir+'/library-'+width+'-'+theme+'.png',fullPage:true});
  // External evidence can fail; dedicated pages must preserve clear error states and original source links.
  await page.route('https://raw.githubusercontent.com/**',r=>r.abort());
  for(const slug of routes){
   await page.goto(base+'/research/'+slug+'/?theme='+theme,{waitUntil:'domcontentloaded'});
   await check();
   if(slug==='model-capability'){
    assert.equal(await page.locator('[data-comparison],[data-experiment-explorer]').count(),0);
    const gains=page.locator('[data-research-proof="model-capability"]');
    assert.deepEqual(await gains.locator('b').allTextContents(),['+43','+22','+21','+8','+6']);
    assert.ok(await gains.evaluate(el=>el.scrollWidth<=el.clientWidth));
    assert.ok(await page.locator('[data-mcb-live-link]').isVisible());
    await page.screenshot({path:dir+'/'+slug+'-'+width+'-'+theme+'.png',fullPage:true});
    await page.goto(base+'/research/model-capability/live/?theme='+theme);
    const compare=page.locator('[data-comparison]');
    await compare.locator('[data-filter]').selectOption('all');
    for(const suite of ['advanced','core']){
     await compare.locator('[data-suite="'+suite+'"]').click();
     assert.equal(await compare.locator('.record:visible').count(),14);
     await compare.locator('[data-task]').selectOption('2');
     await compare.locator('[data-sort]').selectOption('2');
     assert.ok(await compare.evaluate(el=>el.scrollWidth<=el.clientWidth));
    }
    await check();
    continue;
   }
   assert.equal(await page.locator('[data-experiment-tab]').count(),1);
   assert.equal(await page.locator('.experiment-selector-wrap').isVisible(),false);
   assert.equal(await page.locator('.experiment-mobile-chooser').isVisible(),false);
   assert.equal(await page.locator('[data-experiment-explorer]').getAttribute('data-standalone'),'true');
   if(slug==='image-generation')assert.equal(await page.locator('#full-benchmark').evaluate(el=>el.tagName),'SECTION');
   else assert.equal(await page.locator('#full-benchmark').evaluate(el=>el.open),false);
   assert.equal(await page.locator(slug==='privacy-anonymization'?'[data-privacy-proof]':'[data-research-proof="'+slug+'"]').count(),1);
   const evidence=page.locator('.editorial-evidence');
   assert.equal(await evidence.count(),1);
   const appearance=await evidence.evaluate(el=>{
    const css=getComputedStyle(el),r=el.getBoundingClientRect();
    return {background:css.backgroundColor,borders:[css.borderTopWidth,css.borderRightWidth,css.borderBottomWidth,css.borderLeftWidth],padding:[css.paddingLeft,css.paddingRight],width:r.width,withinViewport:r.left>=0&&r.right<=innerWidth+1,overflow:el.scrollWidth>el.clientWidth+1};
   });
   assert.equal(appearance.background,'rgba(0, 0, 0, 0)','Editorial evidence uses the page background');
   assert.ok(appearance.borders.every(v=>v==='0px')&&appearance.padding.every(v=>v==='0px'),'No outer frame or horizontal padding');
   assert.ok(appearance.withinViewport&&!appearance.overflow,'Lead evidence stays within its column');
   if(slug!=='privacy-anonymization'&&slug!=='image-generation')await page.locator('#full-benchmark > summary').click();
   if(slug==='image-generation'){
    const hero=page.locator('[data-research-proof="image-generation"]');
    const video=hero.locator('[data-ig-inline-video]');
    assert.equal(await video.count(),1);
    assert.ok(await video.isVisible());
    assert.ok(await video.evaluate(v=>v.muted&&v.loop&&v.controls&&v.paused));
    const demo=await hero.evaluate(el=>{
      const r=el.getBoundingClientRect(),v=el.querySelector('video').getBoundingClientRect(),h=el.querySelector('.lead-video-heading').getBoundingClientRect(),a=el.querySelector('.lead-explore').getBoundingClientRect();
      return {offset:Math.abs(r.left+r.width/2-v.left-v.width/2),width:v.width,ratio:v.width/v.height,ordered:h.bottom<=v.top&&v.bottom<=a.top};
    });
    assert.ok(demo.offset<=2,'Hero video must be horizontally centered');
    assert.ok(demo.ordered,'Video must precede interactive CTA');
    assert.ok(Math.abs(demo.ratio-.8)<.03,'Preserve full portrait frame');
    if(width>=1440)assert.ok(demo.width>=500,'Desktop video must be prominent');
    if(width<=480)assert.ok(Math.abs(demo.width-appearance.width)<=1,'Mobile video uses the whole column');
    await hero.locator('.lead-explore').click();
    await verifyImageComparison(page);
   }else if(slug==='privacy-anonymization'){
    assert.equal(await page.locator('#full-benchmark').evaluate(el=>el.open),false);
    assert.match(await page.locator('[data-privacy-leakage]').innerText(),/^32[.,]9%$/);
    await page.locator('#full-benchmark > summary').click();
    await page.locator('[data-rg-dataset="ambiguous"][aria-pressed="true"]').waitFor({state:'visible'});
    assert.equal(await page.locator('[data-rg-dataset-name]').innerText(),'Ambiguous PII');
    assert.match(await page.locator('[data-result-source]').getAttribute('href'),/blob\/[0-9a-f]{40}\//);
    const pinned='**/evidence/privacy-anonymization/v1/portfolio-summary.json';
    await page.route(pinned,r=>r.abort());
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#full-benchmark > summary').click();
    await page.locator('[data-evidence-error]').waitFor({state:'visible'});
    assert.match(await page.locator('[data-evidence-error-source]').getAttribute('href'),/blob\/[0-9a-f]{40}\//);
    await page.unroute(pinned);
    await page.reload({waitUntil:'domcontentloaded'});
   }else{
    await page.locator('[data-jev-mcb-rows] [role="listitem"]').first().waitFor({state:'visible'});
    assert.match(await page.locator('[data-jev-mcb-meta]').innerText(),/154 samples\/model/);
    await page.locator('[data-jev-local-details] > summary').click();
    assert.ok(await page.locator('[data-jev-rows] [role="listitem"]').count()>0);
    const pinned='**/evidence/decision-benchmarks/v1/portfolio-summary.json';
    await page.route(pinned,r=>r.abort());
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#full-benchmark > summary').click();
    await page.locator('[data-evidence-error]').waitFor({state:'visible'});
    assert.match(await page.locator('[data-evidence-error-source]').getAttribute('href'),/blob\/[0-9a-f]{40}\//);
    await page.unroute(pinned);
    await page.reload({waitUntil:'domcontentloaded'});
   }
   await check();
   await page.screenshot({path:dir+'/'+slug+'-'+width+'-'+theme+'.png',fullPage:true});
  }
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close()}

