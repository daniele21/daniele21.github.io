import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { selectLatestLocalCohort } from '../src/scripts/mcbPortfolio.mjs';
const expectedMcb = selectLatestLocalCohort(JSON.parse(await fs.readFile(new URL('../public/evidence/model-capability/v1/overview.json', import.meta.url), 'utf8')));

const base = process.env.VISUAL_REVIEW_BASE_URL || 'http://127.0.0.1:4321';
const output = path.resolve(process.env.HOME_VISUAL_REVIEW_OUTPUT || 'visual-review-home', 'mobile-v2');
await fs.mkdir(output, {recursive:true});
const browser = await chromium.launch();
const report = [];
try {
  for (const width of [320,390,430,640,768,1440]) {
    const phone = width <= 640;
    for (const theme of ['light','dark']) {
      const context = await browser.newContext({
        viewport:{width,height:phone ? 844 : 1024}, isMobile:phone, hasTouch:phone,
        deviceScaleFactor:1, colorScheme:theme, reducedMotion:'reduce',
      });
      const page = await context.newPage();
      const pageErrors=[];
      page.on('pageerror', error => pageErrors.push(error.message));
      try {
        await page.goto(base + '/?theme=' + theme, {waitUntil:'networkidle'});
        await page.evaluate(() => document.fonts?.ready);
        await page.waitForFunction(phone => phone
          ? document.documentElement.dataset.methodPathReady === 'mobile-static'
          : ['true','fallback'].includes(document.documentElement.dataset.methodPathReady),phone);
        const snapshot=await page.evaluate(() => {
          const visible=el => Boolean(el && el.getBoundingClientRect().width && el.getBoundingClientRect().height && getComputedStyle(el).visibility !== 'hidden');
          const rect=el => { const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}; };
          const q=s=>document.querySelector(s);
          const links=[...document.querySelectorAll('[data-mobile-project-list] li a')];
          const method=[...document.querySelectorAll('[data-mobile-method] details')];
          const hero=q('.hero-section'), lab=q('#latest');
          const visual=q('.lab-visual'), copy=q('.lab-feature-copy');
          return {
            viewport:innerWidth,theme:document.documentElement.dataset.theme,
            overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth,
            stageOrder:[...document.querySelectorAll('[data-method-journey] > .method-stage')].map(el=>el.id),
            hero:rect(hero),lab:rect(lab),header:rect(q('.site-header')),
            mobileHero:visible(q('.hero-mobile-actions')),desktopHero:visible(q('.hero-actions')),
            mobileMethod:visible(q('[data-mobile-method]')),desktopMethod:visible(q('[data-decision-cards]')),
            railVisible:visible(q('.stage-rail')),pathVisible:visible(q('.journey-path-layer')),
            links:links.map(el=>({name:el.querySelector('strong').textContent.trim(),href:el.getAttribute('href'),visible:visible(el),...rect(el)})),
            methodSteps:[...document.querySelectorAll('.mobile-method-steps a')].map(el=>el.getAttribute('href')),
            modeDetails:method.map(el=>({label:el.querySelector('summary strong').textContent.trim(),open:el.open,visible:visible(el),factors:el.querySelectorAll('dt').length})),
            nativeProof:rect(q('.lab-native-feature')),preview:rect(visual),copy:rect(copy),play:rect(q('[data-lab-toggle]')),
            projectSurfaces:['#infrastructure','#applications'].map(s=>getComputedStyle(q(s)).backgroundColor),
            sectionHeights:Object.fromEntries(['#latest','#infrastructure','#applications','#strategy','#evidence','#about'].map(s=>[s,rect(q(s)).height])),
            fullHeight:document.documentElement.scrollHeight,
            legacyProjectShowcases:[...document.querySelectorAll('.desktop-project-showcase')].map(visible),
          };
        });
        assert.equal(snapshot.viewport,width);
        assert.equal(snapshot.theme,theme);
        assert.ok(snapshot.overflow<=1,'Horizontal overflow: '+JSON.stringify(snapshot));
        assert.equal(snapshot.links.length,8);
        assert.deepEqual(snapshot.stageOrder,phone?['evidence','infrastructure','applications','strategy']:['strategy','infrastructure','applications','evidence']);
        assert.deepEqual(snapshot.legacyProjectShowcases,phone?[false,false]:[true,true]);
        assert.equal(snapshot.mobileHero,phone);
        assert.equal(snapshot.desktopHero,!phone);
        assert.equal(snapshot.mobileMethod,phone);
        assert.equal(snapshot.desktopMethod,!phone);
        if(phone){
          assert.ok(!snapshot.railVisible&&!snapshot.pathVisible,'No desktop path gutter on phones');
          assert.ok(snapshot.header.height<=62,'Compact header');
          assert.ok(snapshot.lab.top-snapshot.hero.top<330,'Research is too far below the fold');
          assert.ok(Math.min(snapshot.nativeProof.bottom,844)-Math.max(snapshot.nativeProof.top,0)>=180, 'Featured inference research must appear in the first screen: '+JSON.stringify(snapshot.nativeProof));
          assert.ok(snapshot.play.height>=44&&snapshot.play.width>=44&&snapshot.play.top>=snapshot.preview.top&&snapshot.play.bottom<=snapshot.preview.bottom+1&&snapshot.play.left>=snapshot.preview.left-1&&snapshot.play.right<=snapshot.preview.right+1,'Play control must be inside the media');
          assert.equal(snapshot.projectSurfaces[0],snapshot.projectSurfaces[1],'One continuous project catalog surface');
          assert.ok(snapshot.copy.height<250,'Keep research caption compact');
          assert.ok(snapshot.preview.right<=snapshot.copy.left+1,'Portrait media and copy must align side by side');
          assert.ok(Math.abs(snapshot.preview.height-snapshot.preview.width*1.25)<=2,'Native portrait media ratio');
          assert.deepEqual(snapshot.links.map(x=>x.name),['Korgis','Korgis Native','Harnex','Decisio','Local ASR','RedactGuard','Aura Finance','ClosedRoom']);
          assert.ok(snapshot.links.every(x=>x.visible&&x.height>=44&&x.left>=15&&x.right<=width-15&&x.href.startsWith('/')));
          assert.deepEqual(snapshot.methodSteps,['#strategy','#infrastructure','#applications','#evidence']);
          assert.deepEqual(snapshot.modeDetails.map(x=>x.label),['Local AI','Hybrid','Cloud']);
          assert.ok(snapshot.modeDetails.every(x=>!x.open&&x.visible&&x.factors===5));
          const toggle=page.locator('[data-menu-toggle]');
          await toggle.tap();
          assert.equal(await toggle.getAttribute('aria-expanded'),'true');
          assert.ok(await page.locator('#site-navigation').isVisible());
          await page.keyboard.press('Escape');
          assert.equal(await toggle.getAttribute('aria-expanded'),'false');
          await page.locator('.hero-mobile-actions > a').tap();
          assert.equal(new URL(page.url()).hash,'#latest');
          await page.locator('#latest .lab-link').tap();
          assert.equal(new URL(page.url()).hash,'#evidence');
          assert.ok(await page.locator('#evidence').isVisible());
          const mode=page.locator('[data-mobile-method] details').first();
          await mode.locator('summary').tap();
          assert.ok(await mode.evaluate(el=>el.open));
          await mode.locator('summary').tap();
          assert.ok(!(await mode.evaluate(el=>el.open)));
          await page.goto(base + '/?theme=' + theme + '&experiment=image-generation#evidence',{waitUntil:'networkidle'});
          await page.locator('[data-image-evidence]').waitFor({state:'visible'});
          assert.equal(await page.locator('[data-experiment-tab][aria-selected="true"]').getAttribute('data-track-id'),'image-generation');
          await page.goto(base + '/?theme=' + theme,{waitUntil:'networkidle'});
        }
        // Full-page screenshot alone doesn't trigger native lazy loading.
        // Decode the real visible mobile logos before capturing the review.
        if(phone){
          const logoStatus=await page.locator('[data-mobile-project-list] img').evaluateAll(async images=>{
            return Promise.all(images.map(async img=>{
              img.loading='eager';
              try{await img.decode()}catch{}
              return {src:img.getAttribute('src'),width:img.naturalWidth};
            }));
          });
          assert.equal(logoStatus.length,7);
          assert.ok(logoStatus.every(img=>img.width>0),'Broken catalog logo: '+JSON.stringify(logoStatus));
          snapshot.logoStatus=logoStatus;
          const workbench=page.locator('[data-research-workbench]');
          assert.ok(!(await workbench.evaluate(el=>el.open)),'Research explorer closed by default');
          assert.equal(await page.locator('[data-research-card]').count(),5);
          assert.equal(await page.locator('[data-research-card] .research-action:visible').count(),5);
          assert.equal(await page.locator('[data-research-card] .research-bars:visible').count(),0,'Homepage uses compact research navigation on phones');
          assert.equal(await page.locator('.mobile-product-preview:visible').count(),3);
          const productDetails=page.locator('.mobile-research-details');
          assert.ok(!(await productDetails.evaluate(el=>el.open)));
          await productDetails.locator('summary').tap();
          assert.equal(await productDetails.locator('.mobile-research-question:visible').count(),3);
          await productDetails.locator('summary').tap();
          assert.ok(!(await productDetails.evaluate(el=>el.open)));
          assert.ok(snapshot.sectionHeights['#applications']<400,'Compact product list: '+JSON.stringify(snapshot.sectionHeights));
          assert.ok(snapshot.sectionHeights['#evidence']<1100,'Compact research index: '+JSON.stringify(snapshot.sectionHeights));
          await workbench.locator('> summary').tap();
          await page.locator('[data-evidence-result]').waitFor({state:'visible'});
          const metricLabels=await page.locator('.mcb-story .highlight > strong').evaluateAll(els=>els.map(el=>el.innerText.trim()));
          assert.ok(expectedMcb,'A reviewed matched cohort must be present');
          assert.deepEqual(metricLabels,expectedMcb.members.map(row=>row.overall_quality_score.toFixed(1)),'Scores must come from the published matched cohort');
          const bars=await page.locator('.mcb-story .mcb-score-fill').evaluateAll(els=>els.map(el=>({
            width:el.getBoundingClientRect().width, track:el.parentElement.getBoundingClientRect().width,
          })));
          assert.equal(bars.length,expectedMcb.members.length);
          for(let i=0;i<bars.length;i++){
            assert.ok(bars[i].track>0&&Math.abs(bars[i].width/bars[i].track*100-Number(metricLabels[i]))<0.2,'Score bar must encode the exact published quality: '+JSON.stringify(bars));
          }
          if(width===390&&theme==='light'){
            const url=new URL(await page.locator('[data-experiment-tab][data-track-id="model-capability"]').getAttribute('data-result-url'),page.url()).href;
            await page.route(url,route=>route.abort());
            await page.reload({waitUntil:'networkidle'});
            await workbench.locator('> summary').tap();
            await page.locator('[data-evidence-error]').waitFor({state:'visible'});
            assert.ok(await page.locator('[data-evidence-error-source]').getAttribute('href'));
            await page.unroute(url);
            await page.locator('[data-evidence-retry]').tap();
            await page.locator('[data-evidence-result]').waitFor({state:'visible'});
          }
        }
        if(await page.locator('[data-research-workbench]').evaluate(el=>el.open)) await page.locator('[data-research-workbench] > summary').click();
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.screenshot({path:path.join(output,width+'-'+theme+'-home.png'),fullPage:true});
        await page.locator('#latest').screenshot({path:path.join(output,width+'-'+theme+'-research.png')});
        if(phone){
          for(const id of ['evidence','infrastructure','applications','strategy']){
            await page.locator('#'+id).screenshot({path:path.join(output,width+'-'+theme+'-'+id+'.png')});
          }
        }
        assert.deepEqual(pageErrors,[]);
        report.push({width,theme,snapshot,result:'passed'});
      } catch(error) {
        report.push({width,theme,result:'failed',error:String(error),pageErrors});
      } finally { await context.close(); }
    }
  }
} finally {
  await fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2));
  await browser.close();
}
const failed=report.filter(x=>x.result!=='passed');
console.log(JSON.stringify({passed:report.length-failed.length,failed},null,2));
assert.equal(failed.length,0,'Mobile homepage V2 regression');
