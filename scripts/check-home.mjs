/**
 * Homepage Studio browser check for the shared responsive layout.
 * Run against a served build (default http://127.0.0.1:4321). Screenshots go to visual-review-home/.
 */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.VISUAL_REVIEW_BASE_URL || 'http://127.0.0.1:4321';
const dir = 'visual-review-home';
await mkdir(dir, { recursive: true });

// Check phone, tablet and desktop widths.
const viewports = [
  { width: 320, height: 700 }, { width: 390, height: 844 }, { width: 768, height: 1024 },
  { width: 959, height: 900 }, { width: 960, height: 900 }, { width: 1440, height: 1000 },
];
const sections = ['top', 'prospettiva', 'segnali', 'laboratorio', 'progetti', 'insights', 'chi-sono'];

const browser = await chromium.launch();
try {
  for (const viewport of viewports) {
    for (const theme of viewport.width === 390 || viewport.width === 1440 ? ['light', 'dark'] : ['light']) {
      const phone = viewport.width < 960;
      const label = `${viewport.width}px ${theme}`;
      const context = await browser.newContext({ viewport, colorScheme: theme, hasTouch: phone, isMobile: phone && viewport.width < 768 });
      const page = await context.newPage();
      const problems = [];
      page.on('console', (m) => m.type() === 'error' && problems.push('console: ' + m.text()));
      page.on('pageerror', (e) => problems.push('page: ' + e.message));
      page.on('response', (r) => r.status() >= 400 && problems.push(r.status() + ' ' + r.url()));

      const response = await page.goto(`${base}/?theme=${theme}`, { waitUntil: 'networkidle' });
      assert.equal(response.status(), 200);
      await page.evaluate(() => document.fonts.ready);

      const layout = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - innerWidth,
        h1: [...document.querySelectorAll('h1')].filter((h) => h.getClientRects().length && getComputedStyle(h).visibility !== 'hidden').length,
        headerOverflow: (() => { const h = document.querySelector('.site-header'); return h.scrollWidth - h.clientWidth; })(),
        // Rendered text must stay about 12px or larger (11.5px tolerance for scaled SVG labels).
        tinyText: [...document.querySelectorAll('main :is(p,h2,h3,a)')].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && el.getClientRects().length)
          .map((el) => {
            const svg = el.closest('svg'), box = svg?.viewBox?.baseVal;
            const scale = svg && box?.width ? svg.getBoundingClientRect().width / box.width : 1;
            return { el, size: parseFloat(getComputedStyle(el).fontSize) * scale };
          })
          .filter(({ size }) => size < 11.5).map(({ el, size }) => `${el.tagName} ${size.toFixed(1)}px: ${el.textContent.trim().slice(0, 30)}`),
      }));
      assert.ok(layout.overflow <= 0, `${label}: horizontal overflow ${layout.overflow}px`);
      assert.equal(layout.h1, 1, `${label}: exactly one visible H1`);
      assert.ok(layout.headerOverflow <= 0, `${label}: header overflows`);
      assert.deepEqual(layout.tinyText, [], `${label}: text under 12px`);
      for (const id of sections) assert.equal(await page.locator(`#${id}`).count(), 1, `${label}: section #${id}`);

      // Every visible image in the homepage loads.
      const broken = await page.evaluate(async () => {
        const imgs = [...document.querySelectorAll('body img')].filter((img) => img.getClientRects().length);
        for (const img of imgs) { img.loading = 'eager'; try { await img.decode(); } catch {} }
        return imgs.filter((img) => !img.naturalWidth).map((img) => img.getAttribute('src'));
      });
      assert.deepEqual(broken, [], `${label}: images that do not load`);

      const menu=page.locator('.menu-toggle');
      assert.ok(await menu.isVisible());
      assert.ok((await menu.boundingBox()).height>=44);
      await menu.click();
      await page.locator('#site-menu[open]').waitFor();
      for(const section of ['segnali','laboratorio','prospettiva','progetti','articoli','chi-sono']){
        const link=page.locator('#site-menu a[href="#'+section+'"]');
        assert.ok(await link.isVisible(),section);
        assert.ok((await link.boundingBox()).height>=44);
      }
      await page.keyboard.press('Escape');
      await page.locator('#site-menu').waitFor({state:'hidden'});
      assert.equal(await menu.getAttribute('aria-expanded'),'false');
      for(const selector of ['.photo-stage img','img.bio-portrait','#insights .article-card img']){
        const photo=page.locator(selector).first();
        assert.ok(await photo.isVisible(),selector);
        assert.ok(await photo.getAttribute('alt'),selector);
      }
      assert.equal(await page.locator('.signal-tile').count(),3);
      assert.ok(await page.locator('.k-projects a').count()>=3);
      assert.ok(await page.locator('#contatti a[href*="linkedin"]').count()>=1);
      await page.locator('#contatti').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
      await page.waitForFunction(()=>document.querySelector('#contatti').getBoundingClientRect().top<innerHeight);
      assert.deepEqual(problems, [], `${label}: console errors or failed requests`);
      if (viewport.width === 390 || viewport.width === 1440) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({ path: `${dir}/home-${viewport.width}-${theme}.png`, fullPage: true });
      }
      await context.close();
      console.log('Homepage OK ' + label);
    }
  }

  // Reduced motion: the page stays usable and error free.
  const reduced = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', isMobile: true, hasTouch: true });
  const page = await reduced.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.locator('#chi-sono').evaluate((el) => el.scrollIntoView());
  assert.deepEqual(errors, [], 'reduced motion: page errors');
  await reduced.close();
  console.log('Homepage checks passed');
} finally {
  await browser.close();
}
