/**
 * Homepage v6 browser check: dedicated desktop (>= 960px) and phone (< 960px) layouts.
 * Run against a served build (default http://127.0.0.1:4321). Screenshots go to visual-review-home/.
 */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.VISUAL_REVIEW_BASE_URL || 'http://127.0.0.1:4321';
const dir = 'visual-review-home';
await mkdir(dir, { recursive: true });

// 959/960 is the layout breakpoint: both sides of it are checked.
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
        desktopShown: [...document.querySelectorAll('.hp-d')].some((el) => el.getClientRects().length),
        phoneShown: [...document.querySelectorAll('.hp-m')].some((el) => el.getClientRects().length),
        navInline: getComputedStyle(document.querySelector('.menu-toggle')).display === 'none',
        headerOverflow: (() => { const h = document.querySelector('.site-header'); return h.scrollWidth - h.clientWidth; })(),
        // Rendered text must stay about 12px or larger (11.5px tolerance for scaled SVG labels).
        tinyText: [...document.querySelectorAll('.hp *')].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && el.getClientRects().length)
          .map((el) => {
            const svg = el.closest('svg'), box = svg?.viewBox?.baseVal;
            const scale = svg && box?.width ? svg.getBoundingClientRect().width / box.width : 1;
            return { el, size: parseFloat(getComputedStyle(el).fontSize) * scale };
          })
          .filter(({ size }) => size < 11.5).map(({ el, size }) => `${el.tagName} ${size.toFixed(1)}px: ${el.textContent.trim().slice(0, 30)}`),
      }));
      assert.ok(layout.overflow <= 0, `${label}: horizontal overflow ${layout.overflow}px`);
      assert.equal(layout.h1, 1, `${label}: exactly one visible H1`);
      assert.equal(layout.desktopShown, !phone, `${label}: desktop layout visibility`);
      assert.equal(layout.phoneShown, phone, `${label}: phone layout visibility`);
      assert.equal(layout.navInline, !phone, `${label}: inline navigation only from 960px`);
      assert.ok(layout.headerOverflow <= 0, `${label}: header overflows`);
      assert.deepEqual(layout.tinyText, [], `${label}: text under 12px`);
      for (const id of sections) assert.equal(await page.locator(`section#${id}`).count(), 1, `${label}: section #${id}`);

      // Every visible image in the homepage loads.
      const broken = await page.evaluate(async () => {
        const imgs = [...document.querySelectorAll('.hp img')].filter((img) => img.getClientRects().length);
        for (const img of imgs) { img.loading = 'eager'; try { await img.decode(); } catch {} }
        return imgs.filter((img) => !img.naturalWidth).map((img) => img.getAttribute('src'));
      });
      assert.deepEqual(broken, [], `${label}: images that do not load`);

      const visibleEditorialPhotos = page.locator('[data-editorial-photo]:visible');
      assert.equal(await visibleEditorialPhotos.count(), 3, `${label}: three editorial photos`);
      for (const photo of await visibleEditorialPhotos.all()) {
        assert.match(await photo.locator('figcaption').innerText(), /elaborato con AI/);
        assert.ok(await photo.locator('img').getAttribute('alt'), `${label}: photo alt text`);
        const box = await photo.boundingBox();
        assert.ok(box && box.x >= 0 && box.x + box.width <= viewport.width + 1, `${label}: photo fits`);
      }

      const aboutPortrait = page.locator('#chi-sono [data-editorial-photo="about"]:visible img');
      assert.match(await aboutPortrait.getAttribute('src'), /portrait-facing-right-ai\.webp$/);
      const portraitBox = await aboutPortrait.boundingBox();
      assert.ok(portraitBox && Math.abs(portraitBox.width / portraitBox.height - (phone ? 4 / 5 : 2 / 3)) < 0.02, `${label}: portrait aspect ratio`);
      if (phone) {
        const labPhoto = page.locator('#laboratorio .hp-m [data-editorial-photo="lab"]');
        const labResults = page.locator('#laboratorio .hp-m [data-mcb-live-entry="home-phone"]');
        const [photoBox, resultBox] = await Promise.all([labPhoto.boundingBox(), labResults.boundingBox()]);
        assert.ok(photoBox && resultBox && photoBox.y > resultBox.y + resultBox.height, `${label}: lab results precede the photo`);
        // Perspective tabs: click and keyboard both switch the visible panel.
        const tabs = page.locator('[data-hp-seg] [role="tab"]');
        await tabs.nth(1).click();
        assert.equal(await tabs.nth(1).getAttribute('aria-selected'), 'true', `${label}: tab click`);
        assert.equal(await page.locator('[role="tabpanel"]:not([hidden])').count(), 1);
        await tabs.nth(1).press('ArrowRight');
        assert.equal(await tabs.nth(2).getAttribute('aria-selected'), 'true', `${label}: tab arrow key`);
        // Sticky contact bar: hidden over the hero and the lab, shown once the lab is behind, hidden again at the contact card.
        const sticky = page.locator('[data-hp-sticky]');
        await page.evaluate(() => window.scrollTo(0, 0));
        // Wait for the scroll to settle: a tab click can leave the page just past the threshold.
        await page.waitForFunction(() => scrollY === 0 && !document.querySelector('[data-hp-sticky]').classList.contains('show'));
        assert.equal(await sticky.evaluate((el) => el.inert), true, `${label}: sticky bar inert at top`);
        await page.locator('#laboratorio [data-mcb-live-entry="home-phone"]').evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await page.waitForTimeout(150);
        assert.equal(await sticky.evaluate((el) => el.classList.contains('show')), false, `${label}: sticky bar stays away from the lab`);
        // The two smaller studies are compact links, visible without swiping.
        assert.equal(await page.locator('#laboratorio .hp-m-study').count(), 2, `${label}: both studies listed`);
        for (const study of await page.locator('#laboratorio .hp-m-study').all()) {
          const box = await study.boundingBox();
          assert.ok(box && box.height >= 44 && box.x >= 0 && box.x + box.width <= viewport.width, `${label}: study card fits and is tappable`);
        }
        await page.locator('#prospettiva').evaluate((el) => el.scrollIntoView());
        await page.waitForFunction(() => document.querySelector('[data-hp-sticky]').classList.contains('show'));
        await page.locator('#contatti-m').evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await page.waitForFunction(() => !document.querySelector('[data-hp-sticky]').classList.contains('show'));
        assert.equal(await sticky.evaluate((el) => el.inert), true, `${label}: hidden sticky bar is inert`);
      }

      // "Scrivimi" lands on the contact card of the visible layout: the header button where shown
      // (hidden below 620px, where the sticky bar takes over), otherwise a direct /#contatti link.
      await page.evaluate(() => window.scrollTo(0, 0));
      const cta = page.locator('.site-header a.header-cta-btn[href$="#contatti"]');
      if (await cta.isVisible()) await cta.click();
      else await page.goto(`${base}/?theme=${theme}#contatti`, { waitUntil: 'networkidle' });
      const target = phone ? '#contatti-m' : '#contatti';
      await page.waitForFunction((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }, target);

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
