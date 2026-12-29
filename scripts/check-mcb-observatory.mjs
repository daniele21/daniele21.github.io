/**
 * Browser check for /research/model-capability/live/ on phones and desktop:
 * no overflow, readable controls, wait question, family filters, nearest-point taps, card stepping,
 * keyboard navigation, and the article page link. Run against a served build.
 */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.VISUAL_REVIEW_BASE_URL || 'http://127.0.0.1:4321';
const dir = 'visual-review-research';
await mkdir(dir, { recursive: true });
const browser = await chromium.launch();
try {
  for (const [width, height, touch, theme] of [[320, 700, true, 'light'], [390, 844, true, 'dark'], [768, 1024, true, 'light'], [1440, 1000, false, 'light']]) {
    const label = `${width}px ${theme}`;
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch && width < 768, colorScheme: theme });
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
    page.on('response', (r) => r.status() >= 400 && problems.push(r.status() + ' ' + r.url()));
    await page.goto(`${base}/research/model-capability/live/?theme=${theme}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);

    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(await overflow() <= 0, `${label}: overflow`);
    assert.equal(await page.locator('h1:visible').count(), 1);
    // The chart is redrawn at the real width, not scaled down from the build-time drawing.
    const [svgWidth, hostWidth] = await page.locator('[data-mcb-chart] svg').evaluate((s) => [+s.getAttribute('width'), Math.round(s.parentElement.clientWidth)]);
    assert.ok(Math.abs(svgWidth - Math.max(300, hostWidth)) <= 1, `${label}: chart drawn at its width`);
    const small = await page.evaluate(() => [...document.querySelectorAll('.mcb button, .mcb summary')].filter((e) => e.getClientRects().length).filter((e) => e.getBoundingClientRect().height < 40).map((e) => e.textContent.trim()));
    assert.deepEqual(small, [], `${label}: controls under 40px`);

    // Wait question.
    await page.locator('[data-mcb-presets] button[data-s="5"]').click();
    assert.match(await page.locator('[data-mcb-answer]').innerText(), /^Entro 5 s:/);
    assert.equal(await page.locator('[data-mcb-presets] button[data-s="5"]').getAttribute('aria-pressed'), 'true');
    // Families.
    const total = await page.locator('.mcb-pt').count();
    const fam = page.locator('[data-f]').nth(1);
    await fam.click();
    assert.ok(await page.locator('.mcb-pt').count() < total, `${label}: family filter hides points`);
    await fam.click();
    assert.equal(await page.locator('.mcb-pt').count(), total);
    // A tap or click near (not on) a dot selects it.
    await page.locator('[data-mcb-chart]').scrollIntoViewIfNeeded();
    const target = page.locator('.mcb-pt:not(.is-sel)').first();
    const id = await target.getAttribute('data-id');
    const box = await target.locator('.mcb-dot').boundingBox();
    const x = box.x + box.width / 2 + 10, y = box.y + box.height / 2 + 8;
    if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
    assert.equal(await page.locator('.mcb-pt.is-sel').getAttribute('data-id'), id, `${label}: nearest-point selection`);
    // Card stepping.
    const before = await page.locator('[data-mcb-card] h3').innerText();
    const next = page.locator('[data-mcb-card] [data-step="1"]');
    const prev = page.locator('[data-mcb-card] [data-step="-1"]');
    await ((await next.isDisabled()) ? prev : next).click();
    assert.notEqual(await page.locator('[data-mcb-card] [data-step]').count(), 0);
    assert.ok((await page.locator('.mcb-pt.is-sel').getAttribute('data-id')) !== id || (await page.locator('[data-mcb-card] h3').innerText()) !== before, `${label}: stepping changes the selection`);
    // Phones show capability bars, wider screens the matrix.
    assert.equal(await page.locator('.mcb-bars').isVisible(), width < 720);
    assert.equal(await page.locator('.mcb-heat').isVisible(), width >= 720);
    if (!touch) {
      // Keyboard: Home jumps to the fastest configuration, End to the slowest.
      const fastest = await page.evaluate(() => JSON.parse(document.querySelector('[data-mcb-view]').textContent).models.sort((a, b) => a.p50 - b.p50)[0].id);
      await page.locator('.mcb-pt.is-sel').focus();
      await page.keyboard.press('Home');
      assert.equal(await page.locator('.mcb-pt.is-sel').getAttribute('data-id'), fastest, `${label}: Home selects the fastest`);
      assert.equal(await page.locator('[data-mcb-tip]').isVisible(), true, `${label}: tooltip on keyboard focus`);
    }
    assert.ok(await overflow() <= 0, `${label}: overflow after interaction`);
    assert.deepEqual(problems, [], `${label}: errors or failed requests`);
    if (width === 390 || width === 1440) await page.screenshot({ path: `${dir}/mcb-live-${width}-${theme}.png`, fullPage: true });
    await context.close();
    console.log('MCB observatory OK ' + label);
  }
  // The pinned article links the live view.
  const page = await browser.newPage();
  await page.goto(`${base}/research/model-capability/`, { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('[data-mcb-live-link]').getAttribute('href'), '/research/model-capability/live/');
  // Entry points: homepage lab card (desktop and phone), research library banner and navigation.
  const live = '/research/model-capability/live/';
  for (const [width, entry] of [[1440, 'home'], [390, 'home-phone']]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 768, hasTouch: width < 768 });
    const p = await ctx.newPage();
    await p.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
    const link = p.locator(`[data-mcb-live-entry="${entry}"]`);
    assert.equal(await link.getAttribute('href'), live);
    await link.scrollIntoViewIfNeeded();
    assert.ok(await link.isVisible(), `homepage ${width}px: live link visible`);
    assert.ok((await link.boundingBox()).height >= 44, `homepage ${width}px: live link tap size`);
    assert.match(await link.innerText(), /^Esplora/);
    // The card states the date of the live data it shows; the chart (desktop) or the bars (phone) open the observatory too.
    const card = link.locator('xpath=ancestor::article[1]');
    assert.match(await card.locator('.hp-tag-live').innerText(), /^Aggiornato al \d{1,2} \w{3} \d{4}/);
    // The headline follows the chart (desktop: point under the pointer) or the bars (phone: tap).
    const kpi = card.locator('[data-hl-kpi]');
    const before = await kpi.innerText();
    if (width < 768) await card.locator('[data-hl-bars] button[aria-pressed="false"]').first().tap();
    else { const dot = await card.locator('.hl-pt:not(.is-sel) .hl-dot').first().boundingBox(); await p.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2); }
    await p.waitForTimeout(600);
    assert.notEqual(await kpi.innerText(), before, `homepage ${width}px: headline follows the selection`);
    await p.goto(`${base}/research/`, { waitUntil: 'domcontentloaded' });
    assert.ok(await p.locator('[data-mcb-live-entry="research"]').isVisible(), `research ${width}px: banner visible`);
    assert.equal(await p.locator('[data-mcb-live-entry="research"]').getAttribute('href'), live);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, true, `research ${width}px: overflow`);
    if (width >= 768) assert.equal(await p.locator('[data-mcb-live-entry="nav"]').getAttribute('href'), live);
    await ctx.close();
  }
  console.log('MCB observatory checks passed');
} finally {
  await browser.close();
}
