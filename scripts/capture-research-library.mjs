import assert from 'node:assert/strict';
import {verifyImageComparison} from './verify-image-comparison.mjs';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { selectLatestLocalCohort,getMcbCategoryCoverage } from '../src/scripts/mcbPortfolio.mjs';
const base=process.env.VISUAL_REVIEW_BASE_URL||'http://127.0.0.1:4321';
const dir='visual-review-research';
await mkdir(dir,{recursive:true});
const overview=JSON.parse(await readFile(new URL('../public/evidence/model-capability/v1/overview.json',import.meta.url),'utf8'));
const expected=selectLatestLocalCohort(overview);
const plotted=overview.frontier.points.filter(p=>Number.isFinite(p.quality)&&Number.isFinite(p.latency_p50_ms)&&p.latency_p50_ms>0);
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
   if(slug==='model-capability'&&width<=480){
    assert.ok(await evidence.locator('.lead-mobile-label').first().isVisible(),'Mobile metrics retain explicit labels');
    assert.ok(await evidence.locator('[data-lead-model]').first().evaluate(el=>{
     const name=el.querySelector('.lead-model-name').getBoundingClientRect(),metric=el.querySelector('.lead-metric').getBoundingClientRect();
     return name.bottom<=metric.top+1;
    }),'On mobile, name precedes both metrics');
   }
   if(slug!=='privacy-anonymization'&&slug!=='image-generation')await page.locator('#full-benchmark > summary').click();
   if(slug==='model-capability'){
    await page.locator('[data-frontier] [data-point]').first().waitFor({state:'visible'});
    const colors=await page.locator('[data-frontier] .frontier-chart, [data-frontier] .frontier-inspector').evaluateAll(els=>els.map(el=>getComputedStyle(el).backgroundColor));
    assert.notEqual(colors[0],colors[1],'Chart and model inspector should have distinct surfaces');
    assert.equal(await page.locator('[data-frontier] [data-point]').count(),plotted.length);
    assert.equal(await page.locator('[data-frontier-model] option').count(),overview.models.length);
    assert.equal(await page.locator('[data-point] circle.dot').count(),plotted.length,'Inspector updates must preserve all plotted marks');
    assert.equal(await page.locator('[data-point][data-category-coverage="5"][data-frontier-status="context"]').count(),0,'All fully covered configurations in this snapshot must participate in a frontier');
    assert.equal(await page.locator('[data-point][data-category-coverage="5"]').count(),plotted.filter(p=>getMcbCategoryCoverage(overview,p.model_signature).complete).length);
    assert.ok(await page.locator('[data-point][data-frontier-status="best"]').count()>0);
    assert.ok(await page.locator('[data-point][data-frontier-status="context"]').count()>0);
    const missingOption=page.locator('[data-frontier-model] option').last();
    await page.locator('[data-frontier-model]').selectOption(await missingOption.getAttribute('value'));
    assert.equal(await page.locator('[data-frontier-inspector-status]').innerText(),'Metrics unavailable');
    assert.equal(await page.locator('[data-guide-trigger]').count(),6);
    const chip=page.locator('[data-guide-trigger]').first();
    await chip.click();
    assert.equal(await chip.getAttribute('aria-expanded'),'true');
    const panel=page.locator('[data-guide-panel]').first();
    assert.ok(await panel.isVisible());
    assert.match(await panel.innerText(),/154/);
    assert.match(await panel.innerText(),/77 labels/);
    const more=panel.locator('[data-guide-more]');
    assert.equal(await more.evaluate(el=>el.open),false);
    assert.equal(await panel.locator('.guide-example').isVisible(),false);
    await more.locator('summary').click();
    assert.ok(await panel.locator('.guide-example').isVisible());
    await more.locator('summary').click();
    await panel.locator('[data-guide-close]').click();
    assert.equal(await chip.getAttribute('aria-expanded'),'false');
    const group=page.locator('[data-frontier-group]');
    assert.ok(await group.locator('option').count()>1);
    await group.selectOption('matched');
    assert.equal(await page.locator('[data-frontier] [data-point]').count(),expected.members.length);
    await group.selectOption({index:0});
    const chart=page.locator('[data-frontier-svg]');
    const beforeZoom=await chart.locator('.axis').allTextContents();
    await page.locator('[data-frontier-zoom-in]').click();
    assert.equal(await chart.getAttribute('data-zoom'),'1.5');
    assert.notDeepEqual(await chart.locator('.axis').allTextContents(),beforeZoom);
    assert.equal(await chart.locator('[data-point]').count(),plotted.length);
    await page.locator('[data-frontier-reset]').click();
    assert.equal(await chart.getAttribute('data-zoom'),'1');
    const benchmark=page.locator('[data-frontier-benchmark]');
    for(const cap of overview.capabilities){
      await benchmark.selectOption(cap);
      const measured=overview.decision.capability_summaries.filter(c=>c.capability_id===cap&&Number.isFinite(c.normalized_quality_score)&&c.normalized_quality_score>=0&&c.normalized_quality_score<=100&&Number.isFinite(c.latency_p50_ms)&&c.latency_p50_ms>0);
      assert.equal(await group.inputValue(),'benchmark-'+cap);
      assert.equal(await chart.locator('[data-point]').count(),measured.length);
      assert.equal(await chart.getAttribute('data-zoom'),'1');
    }
    await benchmark.selectOption('overall');
    assert.equal(await chart.locator('[data-point]').count(),plotted.length);
    await page.locator('[data-evidence-result]').waitFor({state:'visible'});
    assert.deepEqual(await page.locator('[data-mcb-cohort-quality]').allTextContents(),expected.members.map(x=>x.overall_quality_score.toFixed(1)));
    assert.equal(await page.locator('[data-mcb-explore-details]').evaluate(el=>el.open),false);
    await page.locator('[data-mcb-explore-details] > summary').click();
    assert.ok(await page.locator('[data-mcb-model-cards] [data-mcb-card]').count()>0);
    await page.locator('[data-mcb-explore-details] > summary').click();
   }else if(slug==='image-generation'){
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

