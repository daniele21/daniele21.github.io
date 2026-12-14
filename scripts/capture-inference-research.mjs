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
  assert.match(await page.locator('[data-korgis-family] [aria-current="page"]').innerText(),/Inference engine research/);
  await page.locator('[data-korgis-family] a:not([aria-current])').click();
  await page.waitForURL('**/korgis/');
  for(const route of ['korgis/native','research/inference-efficiency']){
   await page.goto(base+'/'+route+'/?theme=light',{waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('main').count(),1);
   assert.equal(await page.locator('h1').count(),1);
   assert.equal(await page.locator('main details[open]').count(),0);
   if(route.startsWith('research')){
    if(width<=640){
     await page.locator('[data-product-subheader][data-section-ready]').waitFor();
     assert.equal(await page.locator('.inference-research-navigation').isVisible(),false);
     assert.equal(await page.locator('.subheader-nav').isVisible(),false);
     const dimensions=await page.evaluate(()=>({header:document.querySelector('[data-product-subheader]').getBoundingClientRect().height,title:document.querySelector('h1').getBoundingClientRect().top}));
     assert.ok(dimensions.header<=49&&dimensions.title<=260,'Article content must start in first third of phone viewport: '+JSON.stringify(dimensions));
     const toggle=page.locator('[data-section-menu]');
     await toggle.click();
     assert.equal(await toggle.getAttribute('aria-expanded'),'true');
     assert.ok(await page.locator('.subheader-nav a[href="#evidence"]').isVisible());
     await page.keyboard.press('Escape');
     assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    }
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
  if(width<=640){
    const proof=page.locator('[data-phone-inference]');
    assert.match(await proof.innerText(),/\+17\.6%/);
    assert.match(await proof.innerText(),/M5 Max reference/);
    assert.match(await proof.innerText(),/Both on M6/);
    assert.ok(await proof.evaluate(el=>el.getBoundingClientRect().height<480));
    await page.locator('#m-lab').screenshot({path:dir+'/lab-'+width+'.png',animations:'disabled'});
  }else{
  assert.match(await page.locator('.lab-native-heading h3').innerText(),/Qwen4.*DwarfStar/);
  assert.equal(await page.locator('#latest .inference-lab-graphic').count(),1);
  const alignment=await page.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const left=rect('#latest .lab-native-feature .inference-proof');
    const top=rect('#latest .lab-other-research .lab-feature');
    const bottom=rect('#latest .lab-other-research .lab-note');
    const media=rect('#latest .lab-visual');
    const hasPoster=!!document.querySelector('#latest .lab-visual img');
    const lab=rect('#latest');const graphic=rect('#latest .inference-lab-graphic');const copy=rect('#latest .lab-feature-copy');const metric=rect('#latest .proof-value');const gain=rect('#latest .proof-gain');
    return {top:Math.abs(left.top-top.top),bottom:Math.abs(left.bottom-bottom.bottom),right:Math.abs(top.right-bottom.right),overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,gridHeight:left.height,mediaWidth:media.width,mediaHeight:media.height,mediaRatioError:Math.abs(media.height-media.width*1.25),mediaShare:media.width/top.width,hasPoster,labHeight:lab.height,graphicHeight:graphic.height,imageCardHeight:top.height,sideBySide:media.right<=copy.left+1,metricsSideBySide:metric.right<=gain.left+1};
  });
  assert.ok(alignment.overflow<=1,'homepage overflow '+width);
  if(width>820)assert.ok(alignment.top<=2&&alignment.bottom<=2&&alignment.right<=2,'Lab grid misalignment '+JSON.stringify(alignment));
  if(alignment.hasPoster){
    assert.ok(alignment.mediaRatioError<=2,'native portrait media ratio '+JSON.stringify(alignment));
    if(width>820)assert.ok(alignment.mediaShare>=.46,'portrait media should use nearly half of card '+JSON.stringify(alignment));
  }
  if(width<=540){
    assert.ok(alignment.graphicHeight<=100,'mobile graphic too tall '+JSON.stringify(alignment));
    assert.ok(alignment.gridHeight<=440,'mobile inference card too tall '+JSON.stringify(alignment));
    assert.ok(alignment.metricsSideBySide,'mobile metrics must be adjacent '+JSON.stringify(alignment));
    assert.ok(alignment.sideBySide,'mobile image card must use two columns '+JSON.stringify(alignment));
    const imageCard=page.locator('#latest .lab-feature');
    assert.match(await imageCard.locator('h3').innerText(),/From 1K to 4K\. Fully local\./);
    if(alignment.hasPoster){
      assert.equal(await imageCard.locator('.lab-upscale-badge').innerText(),'4× UPSCALE');
      assert.equal(await imageCard.locator('.lab-upscale-badge').isVisible(),true);
      assert.match(await imageCard.locator('.lab-action').innerText(),/See visual proof/);
      const badgeBelowFrame=await imageCard.evaluate(el=>el.querySelector('.lab-upscale-badge').getBoundingClientRect().top>=el.querySelector('.lab-visual').getBoundingClientRect().bottom-1);
      assert.ok(badgeBelowFrame,'upscale label must not obscure the real video');
    }
    if(alignment.hasPoster)assert.ok(alignment.mediaShare>=.47&&alignment.mediaShare<=.49,'mobile media share '+JSON.stringify(alignment));
    assert.ok(alignment.labHeight<=1000,'mobile Lab section too tall '+JSON.stringify(alignment));
  }
  if(width===1440)assert.ok(alignment.gridHeight<=510,'desktop lab cards too tall '+JSON.stringify(alignment));
  console.log('Lab geometry '+width+'px '+JSON.stringify(alignment));
  await page.locator('#latest').screenshot({path:dir+'/lab-'+width+'.png',animations:'disabled'});
  }
  assert.match(await page.locator('[data-inference-evidence] .proof-value').innerText(),/20\.09/);
  assert.equal(await page.locator('[data-standard-evidence]').isVisible(),false);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('Inference research browser smoke PASS '+width);
 }
}finally{await browser.close();}
