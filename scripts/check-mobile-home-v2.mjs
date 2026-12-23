import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
const base=process.env.VISUAL_REVIEW_BASE_URL||'http://127.0.0.1:4321';
const output=path.resolve(process.env.HOME_VISUAL_REVIEW_OUTPUT||'visual-review-home','mobile-v3');
await fs.mkdir(output,{recursive:true});
const browser=await chromium.launch();
const report=[];
try{
 for(const width of [320,360,390,430,640,768,1440])for(const theme of ['light','dark']){
  const phone=width<=640;
  const context=await browser.newContext({viewport:{width,height:844},isMobile:phone,hasTouch:phone,deviceScaleFactor:1,colorScheme:theme,reducedMotion:'reduce'});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  try{
   await page.goto(base+'/?theme='+theme,{waitUntil:'networkidle'});
   await page.waitForFunction(mode=>document.documentElement.dataset.homeMode===mode,phone?'mobile':'desktop');
   assert.equal(await page.locator('[data-phone-home]').isVisible(),phone);
   assert.equal(await page.locator('[data-desktop-home] .hero-section').isVisible(),!phone);
   assert.equal(await page.locator('h1:visible').count(),1);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   if(phone){
    const root=page.locator('[data-phone-home]');
    assert.equal(await root.locator('[data-phone-project]').count(),8);
    assert.equal(await root.locator('[data-phone-research-link]').count(),5);
    assert.ok((await root.locator('[data-phone-research-link] > span:nth-child(2)').allTextContents()).every(s=>s.trim().length>0));
    // Home, Updates, Projects, Research, About (Updates added in 2f605cd).
    assert.equal(await root.locator('[data-phone-nav] a').count(),5);
    // #m-lab shows published Updates once any exist; the measured Lab highlights are the fallback before that.
    const labFallback=await root.locator('.phone-lab').count()>0;
    if(labFallback)assert.match(await root.locator('[data-phone-inference]').innerText(),/M5 Max reference/);
    else{const updates=root.locator('#m-lab.preview-home');assert.equal(await updates.count(),1);assert.ok(await updates.locator('[data-update-link]').count()>=1,'Latest updates lists published updates')}
    const dimensions=await root.evaluate(el=>({hero:el.querySelector('.phone-hero').getBoundingClientRect().height,lab:el.querySelector('#m-lab')?.getBoundingClientRect().height,nav:[...el.querySelectorAll('.phone-nav a')].map(a=>a.getBoundingClientRect().height),rail:el.querySelector('.phone-app-rail').scrollWidth>el.querySelector('.phone-app-rail').clientWidth,fullHeight:document.documentElement.scrollHeight}));
    assert.ok(dimensions.hero<600, 'Hero must remain concise: '+JSON.stringify(dimensions));
    const chapters=await root.locator('.phone-wrap').evaluateAll(sections=>sections.map(el=>({id:el.id,top:parseFloat(getComputedStyle(el).paddingTop),bottom:parseFloat(getComputedStyle(el).paddingBottom),surface:getComputedStyle(el).backgroundColor})));
    assert.equal(chapters.length,labFallback?7:6,'Phone chapters (Latest updates is not a .phone-wrap chapter)');
    assert.ok(chapters.slice(1).every(s=>s.top>=48&&s.bottom>=48), 'Chapter spacing: '+JSON.stringify(chapters));
    const apps=chapters.find(s=>s.id==='m-projects'),infra=chapters.find(s=>s.id==='m-infrastructure');
    assert.notEqual(apps.surface,infra.surface,'Apps and infrastructure must be visually separate');
    assert.ok(await root.locator('#m-infrastructure').isVisible());
    assert.ok(dimensions.nav.every(h=>h>=44)&&dimensions.rail);
    await root.locator('[data-phone-nav] a[href="#m-projects"]').tap();
    assert.equal(new URL(page.url()).hash,'#m-projects');
    const rail=root.locator('.phone-app-rail');
    await rail.evaluate(el=>el.scrollLeft=el.scrollWidth);
    assert.ok(await rail.evaluate(el=>el.scrollLeft>0));
    const details=root.locator('.phone-detail');
    await details.locator('summary').tap();assert.ok(await details.evaluate(el=>el.open));
    await details.locator('summary').tap();assert.ok(!(await details.evaluate(el=>el.open)));
    const workbench=root.locator('[data-research-workbench]');
    assert.equal(await workbench.count(),1);
    assert.ok(!(await workbench.evaluate(el=>el.open)));
    assert.ok(await workbench.locator('.workbench-action-open').isVisible());
    assert.equal(await workbench.locator('.workbench-action-close').isVisible(),false);
    assert.ok(await workbench.locator('> summary').evaluate(el=>el.getBoundingClientRect().width>=innerWidth-52),'Feature must use the available phone column');
    await workbench.locator('> summary').tap();
    assert.ok(await workbench.locator('.workbench-action-close').isVisible());
    assert.ok(await workbench.locator('[data-experiment-mobile-select]').isVisible());
    assert.equal(await workbench.locator('.experiment-selector-wrap').isVisible(),false);
    await root.locator('[data-evidence-result]').waitFor({state:'visible'});
    await page.goto(base+'/?theme='+theme+'&experiment=image-generation#evidence',{waitUntil:'networkidle'});
    await root.locator('[data-image-evidence]').waitFor({state:'visible'});
    assert.equal(await page.locator('[data-experiment-tab][aria-selected="true"]').getAttribute('data-track-id'),'image-generation');
    await page.goto(base+'/?theme='+theme,{waitUntil:'networkidle'});
    await root.locator('img').evaluateAll(async images=>{for(const img of images){img.loading='eager';try{await img.decode()}catch{}}});
    // Images inside the collapsed workbench are deferred (data-thumb, no src until opened, since 7126c8d); only requested images must load.
    const broken=await root.locator('img').evaluateAll(images=>images.filter(img=>img.getAttribute('src')&&!img.naturalWidth).map(img=>img.src));
    assert.deepEqual(broken,[]);
    await page.screenshot({path:path.join(output,'phone-'+width+'-'+theme+'.png'),fullPage:true});
    report.push({width,theme,dimensions,status:'passed'});
   }else{assert.equal(await page.locator('[data-desktop-home] [data-research-workbench]').count(),1);}
   assert.deepEqual(errors,[]);
  }finally{await context.close()}
 }
}finally{await fs.writeFile(path.join(output,'phone-native-report.json'),JSON.stringify(report,null,2));await browser.close()}
