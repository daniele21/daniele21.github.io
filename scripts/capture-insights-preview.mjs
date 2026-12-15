import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const root=process.env.REVIEW_URL||'http://127.0.0.1:4321';
const dir='visual-review-insights';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true});
try {
  for(const width of [320,390,430,768,1440]){
    for(const theme of ['light','dark']){
      const page=await browser.newPage({viewport:{width,height:width<768?844:1000},colorScheme:theme,deviceScaleFactor:1});
      await page.goto(root+'/insights-preview/?theme='+theme);
      await page.locator('[data-preview-filters]').waitFor({state:'visible'});
      await page.evaluate(()=>document.fonts.ready);
      assert.equal(await page.locator('[data-preview-entry]:visible').count(),3);
      assert.equal(await page.getByRole('heading',{name:'The future of AI is personal.',exact:true}).count(),1);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Archive must not overflow');
      assert.ok(await page.locator('[data-preview-entry]').first().evaluate(el=>el.getBoundingClientRect().top<innerHeight*0.65),'First article should be visible early');
      await page.screenshot({path:dir+'/archive-'+width+'-'+theme+'.png',fullPage:true});
      await page.screenshot({path:dir+'/archive-top-'+width+'-'+theme+'.png'});
      await page.locator('#insight-search').fill('benchmark');
      assert.equal(await page.locator('[data-preview-entry]:visible').count(),1);
      await page.locator('#insight-search').fill('');
      if(width<=640){await page.getByLabel('Filter by category',{exact:true}).click();await page.locator('#insight-category').selectOption('Engineering')};
      else await page.getByRole('button',{name:'Engineering',exact:true}).click();
      assert.equal(await page.locator('[data-preview-entry]:visible').count(),1);
      await page.goto(root+'/insights-preview/the-future-of-ai-is-personal/?theme='+theme);
      await page.locator('[data-reader-controls]').waitFor({state:'visible'});
      await page.evaluate(()=>document.fonts.ready);
      assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Reader must not overflow');
      assert.equal(await page.locator('.preview-article-header img').count(),0,'No decorative cover above prose');
      assert.ok(await page.locator('.editorial-markdown > p').first().evaluate(el=>el.getBoundingClientRect().top<innerHeight),'Prose must start in first viewport');
      await page.screenshot({path:dir+'/article-'+width+'-'+theme+'.png',fullPage:true});
      await page.screenshot({path:dir+'/article-top-'+width+'-'+theme+'.png'});
      await page.getByLabel('Reading text size').click();
      await page.getByRole('button',{name:'Increase text size'}).click();
      assert.equal(await page.locator('[data-reader]').getAttribute('data-reading-size'),'1');
      await page.reload();
      assert.equal(await page.locator('[data-reader]').getAttribute('data-reading-size'),'1');
      await page.getByLabel('Reading text size').click();
      await page.getByRole('button',{name:'Reset text size'}).click();
      await page.goto(root+'/?theme='+theme);
      const section=page.locator('.preview-home:visible');
      assert.equal(await section.count(),1);
      await section.screenshot({path:dir+'/home-section-'+width+'-'+theme+'.png'});
      await page.close();
    }
  }
  const staticPage=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
  await staticPage.goto(root+'/insights-preview/the-future-of-ai-is-personal/');
  assert.equal(await staticPage.getByRole('heading',{name:'The future of AI is personal.'}).count(),1);
  assert.equal(await staticPage.locator('.preview-toc-mobile summary').count(),1);
  await staticPage.close();
  console.log('Insights visual review and interaction checks passed');
}finally{await browser.close()}
