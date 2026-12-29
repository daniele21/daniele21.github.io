import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import {verifyImageComparison} from './verify-image-comparison.mjs';
import { mkdir } from 'node:fs/promises';
const root=process.env.REVIEW_URL||'http://127.0.0.1:4321';
const dir='visual-review-insights';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true});
try {
  for(const width of [320,390,430,768,1440]){
    for(const theme of ['light','dark']){
      const page=await browser.newPage({viewport:{width,height:width<768?844:1000},colorScheme:theme,deviceScaleFactor:1});
      await page.goto(root+'/updates-preview/?theme='+theme);
      await page.locator('[data-preview-filters]').waitFor({state:'visible'});
      await page.evaluate(()=>document.fonts.ready);
      assert.equal(await page.locator('[data-preview-entry]:visible').count(),9);
      // Every archive entry uses the same right-aligned, fully loaded 16:9 slot.
      const cards=await page.locator('[data-preview-entry]:visible').evaluateAll(async entries=>{
        const result=[];
        for(const entry of entries){
          const link=entry.querySelector('.preview-entry-link'),media=link.querySelector('[data-update-cover]'),copy=link.querySelector('.preview-entry-copy');
          if(!media||media.querySelectorAll('img').length!==1)throw Error('Missing unique cover '+link.dataset.updateLink);
          const img=media.querySelector('img');img.loading='eager';await img.decode();
          const r=media.getBoundingClientRect(),c=copy.getBoundingClientRect(),l=link.getBoundingClientRect();
          result.push({slug:link.dataset.updateLink,w:r.width,h:r.height,right:r.right,aligned:r.left>=c.right&&Math.abs(r.right-l.right)<=1,loaded:img.naturalWidth>0,video:!!media.querySelector('.preview-video-duration')});
        }
        return result;
      });
      assert.equal(cards.length,9);
      assert.ok(cards.every(c=>c.loaded&&c.aligned&&Math.abs(c.w/c.h-16/9)<.02),'Every cover loads, uses 16:9 and is on the right');
      assert.ok(cards.every(c=>Math.abs(c.w-cards[0].w)<=1&&Math.abs(c.h-cards[0].h)<=1&&Math.abs(c.right-cards[0].right)<=1),'All covers share the same width, height and right edge');
      assert.deepEqual(cards.filter(c=>c.video).map(c=>c.slug),['image-generation'],'Only the video article has the duration overlay');
      assert.equal(await page.getByRole('heading',{name:'Owning more of the AI stack',exact:true}).count(),1);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Archive must not overflow');
      assert.ok(await page.locator('[data-preview-entry]').first().evaluate(el=>el.getBoundingClientRect().top<innerHeight*0.65),'First article should be visible early');
      await page.screenshot({path:dir+'/archive-'+width+'-'+theme+'.png',fullPage:true});
      await page.screenshot({path:dir+'/archive-top-'+width+'-'+theme+'.png'});
      await page.locator('#insight-search').fill('Beyond model size');
      assert.equal(await page.locator('[data-preview-entry]:visible').count(),1);
      await page.locator('#insight-search').fill('Short note');
      assert.equal(await page.locator('[data-preview-entry]:visible').count(),1);
      assert.equal(await page.locator('[data-preview-entry]:visible').getAttribute('data-content-type'),'Short note');
      await page.locator('#insight-search').fill('');
      if(width<=640){await page.locator('.preview-filter-mobile summary').click();await page.locator('#insight-category').selectOption('Engineering')}
      else await page.getByRole('button',{name:'Engineering',exact:true}).click();
      assert.equal(await page.locator('[data-preview-entry]:visible').count(),1);
      await page.goto(root+'/updates/?theme='+theme);
      assert.equal(await page.locator('.archive h1').count(),1);
      // Before any approved update the public archive falls back to the design fixtures; afterwards it lists approved updates only.
      const publicLinks=await page.locator('a.tile[data-preview-entry]').evaluateAll(as=>as.map(a=>a.getAttribute('href')||''));
      if(await page.locator('.archive[data-demo]').count())assert.equal(publicLinks.length,9,'Fixture fallback shows every design fixture');
      else assert.ok(publicLinks.length>0&&publicLinks.every(h=>!h.includes('/updates-preview/')),'Approved archive never links design fixtures');
      await page.goto(root+'/updates-preview/owning-the-ai-stack/?theme='+theme);
      await page.locator('[data-reader-controls]').waitFor({state:'visible'});
      await page.evaluate(()=>document.fonts.ready);
      assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Reader must not overflow');
      // The article cover sits under the byline; the summary (or the prose, without a summary) still starts in the first viewport.
      assert.equal(await page.locator('.preview-article-cover img').count(),1,'Article shows its cover');
      assert.ok(await page.locator('.preview-article-cover img').evaluate(img=>img.complete&&img.naturalWidth>0&&img.getBoundingClientRect().right<=innerWidth),'Cover loads and fits the viewport');
      assert.ok(await page.locator('.preview-summary, .editorial-markdown > p').first().evaluate(el=>el.getBoundingClientRect().top<innerHeight),'Summary or prose must start in first viewport');
      const related=page.getByRole('region',{name:'Continue reading'});
      const relatedCard=related.locator('[data-preview-entry]');
      assert.equal(await relatedCard.count(),1,'Related articles use the shared article card');
      const relatedLink=relatedCard.getByRole('link');
      assert.equal(await relatedLink.getAttribute('href'),'/updates-preview/from-models-to-systems/');
      assert.equal(await relatedCard.getByRole('heading',{name:'From models to systems',exact:true}).count(),1);
      assert.match(await relatedCard.locator('.preview-meta').innerText(),/Engineering.*min read/);
      assert.equal(await relatedCard.locator('.preview-description').innerText(),'Why the architecture around a model matters as much as the model itself.');
      const relatedCover=relatedCard.locator('img.editorial-real-cover');
      await relatedCover.scrollIntoViewIfNeeded();
      assert.ok(await relatedCover.evaluate(async img=>{await img.decode();return img.naturalWidth>0}),'Related cover must load');
      assert.ok(await relatedCard.evaluate(el=>el.scrollWidth<=el.clientWidth),'Related card must not overflow');
      await related.screenshot({path:dir+'/continue-reading-'+width+'-'+theme+'.png'});
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.screenshot({path:dir+'/article-'+width+'-'+theme+'.png',fullPage:true});
      await page.screenshot({path:dir+'/article-top-'+width+'-'+theme+'.png'});
      await page.getByLabel('Reading text size').click();
      await page.getByRole('button',{name:'Increase text size'}).click();
      assert.equal(await page.locator('[data-reader]').getAttribute('data-reading-size'),'1');
      await page.reload();
      assert.equal(await page.locator('[data-reader]').getAttribute('data-reading-size'),'1');
      await page.getByLabel('Reading text size').click();
      await page.getByRole('button',{name:'Reset text size'}).click();
      await relatedLink.click();
      await page.waitForURL('**/updates-preview/from-models-to-systems/');
      assert.equal(await page.getByRole('heading',{name:'From models to systems',level:1,exact:true}).count(),1);
      await page.goto(root+'/updates-preview/small-decisions/?theme='+theme);
      assert.equal(await page.locator('[data-reader]').getAttribute('data-content-type'),'Short note');
      assert.equal(await page.locator('[data-reading-progress]').isVisible(),false);
      assert.equal(await page.locator('.preview-toc').count(),0);
      assert.equal(await page.locator('.preview-related-reading').count(),0);
      await page.goto(root+'/harnex/?theme='+theme);
      await page.locator('.technical > summary').click();
      assert.ok(await page.getByRole('region',{name:'Related updates'}).locator('[data-update-origin="entity"]').count()>=1);
      // Homepage Studio uses a curated grid and an optional latest publication link.
      await page.goto(root+'/?theme='+theme);
      assert.equal(await page.locator('h1:visible').count(),1);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Personal homepage must not overflow');
      const homeUpdate=page.locator('#insights .article-card:visible');
      assert.equal(await homeUpdate.count(),3,'Homepage shows the selected articles');
      const homeCover=homeUpdate.first().locator('img');
      await homeCover.scrollIntoViewIfNeeded();
      assert.ok(await homeCover.evaluate(async img=>{await img.decode();return img.naturalWidth>0}),'Homepage update cover loads');
      const homeLink=await homeUpdate.first().getAttribute('href');
      assert.match(homeLink,/^\/(updates|research)\/[a-z0-9-]+\/$/,'Homepage update links to its article');
      await page.locator('#insights').screenshot({path:dir+'/home-section-'+width+'-'+theme+'.png'});
      await page.goto(root+'/research/inference-efficiency/?theme='+theme);
      assert.equal(await page.locator('[data-editorial-article][data-reader]').count(),1);
      assert.equal(await page.locator('.preview-article-header h1').count(),1);
      assert.equal(await page.locator('[data-product-subheader]').count(),0);
      assert.equal(await page.locator('.project-hero').count(),0);
      assert.ok(await page.locator('.preview-article-header').evaluate(el=>el.getBoundingClientRect().width<=721),'Shared reading width');
      assert.equal(await page.locator('[data-update-relation="research"][href$="/research/inference-efficiency/"]').count(),0,'No self-related link');
      await page.locator('[data-reader-controls]').waitFor({state:'visible'});
      assert.equal(await page.locator('[data-evidence-block]').count(),5);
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
      assert.equal(await page.locator('.point').count(),12);
      assert.ok(await page.locator('.trial-chart').evaluate(chart=>Array.from(chart.querySelectorAll('.tick span')).every(label=>label.getBoundingClientRect().height<=parseFloat(getComputedStyle(label).lineHeight)+1)),'Chart tick labels stay on one line');
      await page.locator('[data-cache-button="4"]').click();
      assert.equal(await page.locator('[data-cache-button="4"]').getAttribute('aria-pressed'),'true');
      assert.match(await page.locator('[data-cache-readout="4"]').innerText(),/Same read count as 8 GiB/);

      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Research article must not overflow');
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await page.screenshot({path:dir+'/research-article-'+width+'-'+theme+'.png',fullPage:true});
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await page.screenshot({path:dir+'/research-article-top-'+width+'-'+theme+'.png'});
      // The four new canonical research editions keep the same reader and
      // interactive evidence while allowing the workbench more horizontal room.
      if([320,768,1440].includes(width)){
        for(const [slug,selector] of [
          ['image-generation','[data-image-evidence]'],
          ['model-capability','[data-mcb-takeaway]'],
          ['privacy-anonymization','[data-rg-summary]'],
          ['decision-benchmarks','[data-jev-summary]']
        ]){
          await page.goto(root+'/updates-preview/?theme='+theme);
          const link=page.locator('[data-update-link="'+slug+'"]');
          assert.equal(await link.getAttribute('href'),'/research/'+slug+'/');
          if(slug==='image-generation'){
            const cover=link.locator('img.editorial-real-cover');
            assert.equal(await cover.count(),1,'Video article must have a real cover before navigation');
            await cover.scrollIntoViewIfNeeded();
            assert.ok(await cover.evaluate(async img=>{await img.decode();return img.naturalWidth>0&&img.getBoundingClientRect().width>=80}),'Video cover must load and be visible');
            assert.equal(await link.getAttribute('data-update-media'),'video');
          }
          await link.click();await page.waitForURL('**/research/'+slug+'/');
          await page.locator('[data-reader-controls]').waitFor({state:'visible'});
          assert.equal(await page.locator('[data-editorial-article][data-reader]').count(),1);
          assert.equal(await page.locator('.preview-article-header h1').count(),1);
          assert.equal(await page.locator('[data-evidence-block]').count(),4);
          assert.ok(await page.locator(selector).count()>=1,'Original evidence workbench present: '+slug);
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Research article must not overflow: '+slug+' '+width);
          const proof=page.locator(slug==='privacy-anonymization'?'[data-privacy-proof]':'[data-research-proof="'+slug+'"]');
          assert.equal(await page.locator('[data-editorial-version="2"]').count(),1);
          assert.equal(await proof.count(),1);
          // The evidence-derived cover or the interactive proof itself must open the article within the first viewport.
          assert.ok(await page.locator('.preview-article-cover, [data-research-proof], [data-privacy-proof]').first().evaluate(el=>el.getBoundingClientRect().top<innerHeight),'Early evidence is in first viewport: '+slug);
          assert.equal(await page.locator('.preview-article-cover img').count(),1,'Research edition shows its cover: '+slug);
          assert.ok(await page.locator('.editorial-author-portrait').evaluate(async img=>{await img.decode();return img.naturalWidth>0}),'Authentic portrait must load');
          if(slug==='image-generation'){assert.equal(await page.locator('#full-benchmark[data-evidence-interactive=results]').count(),1);assert.equal(await page.locator('#full-benchmark').evaluate(el=>el.tagName),'SECTION');}
          else assert.equal(await page.locator('#full-benchmark').getAttribute('open'),null,'Technical workbench is initially collapsed');
          assert.equal(await page.locator('.preview-summary').count(),0,'No duplicate summary');
          if(slug==='privacy-anonymization')assert.match(await page.locator('[data-privacy-leakage]').innerText(),/^32[.,]9%$/,'Locale-formatted leakage rate (Italian edition uses a decimal comma)');
          if(slug==='image-generation'){
            const video=proof.locator('video[data-ig-inline-video]');
            assert.equal(await page.locator('video[data-ig-inline-video]').count(),1);
            assert.ok(await video.isVisible());
            assert.ok(await video.evaluate(v=>v.controls&&v.muted&&v.playsInline&&!v.closest('details')));
            assert.match(await video.getAttribute('poster'),/poster\.webp$/);
            assert.match(await video.locator('source').getAttribute('src'),/video\.mp4$/);
            assert.ok(await video.evaluate(async v=>{const img=new Image();img.src=v.poster;await img.decode();return img.naturalWidth>0}));
            assert.ok(await video.evaluate(v=>v.getBoundingClientRect().top<innerHeight),'Video should start in the first viewport');
            assert.equal(await page.locator('[data-ig-base="control"]').count(),0);
            assert.equal(await page.locator('[data-ig-watch]').count(),0);
          }
          if(slug==='model-capability')assert.equal(await proof.locator('[data-lead-model]').count(),3);
          if(slug==='decision-benchmarks')assert.equal(await proof.locator('[data-lead-decision]').count(),3);
          await page.screenshot({path:dir+'/research-'+slug+'-'+width+'-'+theme+'-top.png'});
          if(slug==='image-generation'){await proof.locator('.lead-explore').click();assert.ok(await page.locator('#full-benchmark').isVisible());}else await page.locator('#full-benchmark > summary').click();
          if(slug==='privacy-anonymization'){
            await page.locator('[data-rg-dataset="ambiguous"][aria-pressed="true"]').waitFor({state:'visible'});
            assert.equal(await page.locator('[data-rg-dataset-name]').innerText(),'Ambiguous PII');
          }else if(slug==='image-generation'){
            await page.locator('[data-image-evidence]').waitFor({state:'visible'});
            await verifyImageComparison(page);
          }else if(slug==='model-capability'){
            await page.locator('[data-frontier] [data-point]').first().waitFor({state:'visible'});
          }else{
            await page.locator('[data-jev-mcb-rows] [role="listitem"]').first().waitFor({state:'visible'});
            await page.locator('[data-jev-local-details] > summary').click();
            assert.ok(await page.locator('[data-jev-rows] [role="listitem"]').count()>0);
          }
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Expanded workbench must not overflow: '+slug);
          await page.locator('#results').evaluate(el=>el.scrollIntoView({block:'start'}));
          await page.screenshot({path:dir+'/research-'+slug+'-'+width+'-'+theme+'-evidence.png'});
        }
      }
      await page.close();
    }
  }
  const copyContext=await browser.newContext({permissions:['clipboard-read','clipboard-write']});
  const copyPage=await copyContext.newPage();
  await copyPage.goto(root+'/updates-preview/small-decisions/');
  await copyPage.getByRole('button',{name:'Copy link'}).click();
  assert.equal(await copyPage.evaluate(()=>navigator.clipboard.readText()),root+'/updates-preview/small-decisions/');
  await copyContext.close();
  const staticPage=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
  await staticPage.goto(root+'/updates-preview/owning-the-ai-stack/');
  assert.equal(await staticPage.getByRole('heading',{name:'Owning more of the AI stack'}).count(),1);
  assert.equal(await staticPage.locator('.preview-toc-mobile summary').count(),1);
  assert.equal(await staticPage.getByRole('region',{name:'Continue reading'}).getByRole('link').count(),1);
  await staticPage.close();
  console.log('Updates visual review and interaction checks passed');
}finally{await browser.close()}



