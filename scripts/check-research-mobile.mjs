import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
// Native video size from the MP4 track header (tkhd: width and height as 16.16 fixed point in its last 8 bytes),
// read in Node so CI needs no ffmpeg install. The visual track is the one with a non-zero size.
function mp4VideoSize(file){
  const buf=readFileSync(file);
  for(let at=buf.indexOf('tkhd');at!==-1;at=buf.indexOf('tkhd',at+4)){
    const end=at-4+buf.readUInt32BE(at-4);
    const width=buf.readUInt32BE(end-8)/65536,height=buf.readUInt32BE(end-4)/65536;
    if(width>0&&height>0)return {width,height};
  }
}
const nativeVideo = mp4VideoSize(path.resolve('public/evidence/image-generation/v1/video.mp4'));
assert.ok(nativeVideo?.width > 0 && nativeVideo?.height > 0, 'Published video must have valid native dimensions');

const base = process.env.VISUAL_REVIEW_BASE_URL || 'http://127.0.0.1:4321';
const output = path.resolve(process.env.HOME_VISUAL_REVIEW_OUTPUT || 'visual-review-home');
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch(process.env.RESEARCH_BROWSER_CHANNEL ? { channel: process.env.RESEARCH_BROWSER_CHANNEL } : {});
const report = [];
try {
  for (const width of [320, 390, 430, 768, 1440]) {
    for (const theme of ['light', 'dark']) {
      const touch = width <= 768;
      const context = await browser.newContext({
        viewport: { width, height: width <= 430 ? 844 : 1024 },
        isMobile: touch, hasTouch: touch, deviceScaleFactor: 1,
        reducedMotion: 'reduce', colorScheme: theme,
      });
      const page = await context.newPage();
      try {
        // The interactive comparison lives on the research page (the legacy homepage Lab is gone).
        await page.goto(base + '/research/image-generation/?theme=' + theme, { waitUntil: 'networkidle' });
        // Check the actual media content, not just the outer card bounds.
        // The entire 4:5 frame must fill its side-by-side media slot without letterboxing.
        // The homepage Lab highlights (video + story) render only until the first Update is published; then #latest / #m-lab list Updates.
        // The published video plays at its native size, fully visible (H.264: needs the Chrome channel).
        const video = page.locator('video[data-ig-inline-video]');
        await video.evaluate(v => { v.muted = true; return v.play(); });
        await page.waitForFunction(() => document.querySelector('video[data-ig-inline-video]')?.videoWidth > 0);
        const media = await video.evaluate(v => ({ width: v.videoWidth, height: v.videoHeight, fit: getComputedStyle(v).objectFit }));
        assert.equal(media.width, nativeVideo.width); assert.equal(media.height, nativeVideo.height);
        assert.notEqual(media.fit, 'cover', 'published video must not be cropped');
        await video.evaluate(v => v.pause());
        const panel = page.locator('[data-image-evidence]');
        // Published-first contract: this check must exercise real artifacts, not placeholders.
        await panel.waitFor({ state: 'visible' });
        await page.waitForFunction(() => [...document.querySelectorAll('[data-ig-before],[data-ig-after],[data-ig-full]')].every(img => img.complete && img.naturalWidth > 0));
        const layout = await page.evaluate(() => {
          const box = selector => {
            const r = document.querySelector(selector).getBoundingClientRect();
            return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
          };
          const targets = [...document.querySelectorAll('[data-ig-item],[data-ig-level],[data-ig-base],[data-ig-watch],[data-ig-split]')].map(el => {
            const r = el.getBoundingClientRect();
            return { text: el.textContent.trim(), w: r.width, h: r.height, left: r.left, right: r.right };
          });
          return { viewport: innerWidth, theme: document.documentElement.dataset.theme, overflow: document.documentElement.scrollWidth - innerWidth,
            panel: box('.ig-panel'), controls: box('.ig-controls'), compare: box('.ig-compare'), photo: box('.ig-photo'), targets };
        });
        assert.equal(layout.viewport, width, 'viewport meta / device width');
        assert.equal(layout.theme, theme);
        assert.ok(layout.overflow <= 1, JSON.stringify(layout));
        for (const name of ['panel', 'compare', 'photo', 'controls']) {
          assert.ok(layout[name].left >= -1 && layout[name].right <= width + 1, name + ' clipped: ' + JSON.stringify(layout[name]));
        }
        if (touch) assert.ok(layout.targets.every(t => t.h >= 43.5 && t.w >= 43.5 && t.left >= -1 && t.right <= width + 1), JSON.stringify(layout.targets));
        // Column layout of the article workbench is asserted by verifyImageComparison (Updates suite).

        const sample = panel.locator('[data-ig-item="1"]');
        const act = async el => touch ? el.tap() : el.click();
        await act(sample);
        assert.equal(await sample.getAttribute('aria-pressed'), 'true');
        await act(panel.locator('[data-ig-level="1"]'));
        assert.equal(await panel.locator('[data-ig-zoom]').textContent(), '1×');
        // The article workbench compares original vs AI only: no benchmark control, no watch dialog.
        assert.equal(await panel.locator('[data-ig-base="control"], [data-ig-watch]').count(), 0);
        assert.match(await panel.locator('[data-ig-size]').textContent(), /1024 × 1024/, 'base is the 1K original');
        const photo = panel.locator('[data-ig-photo]');
        await photo.scrollIntoViewIfNeeded();
        const rect = await photo.boundingBox();
        if (touch) await page.touchscreen.tap(rect.x + rect.width * .75, rect.y + rect.height * .5);
        else await page.mouse.click(rect.x + rect.width * .75, rect.y + rect.height * .5);
        assert.ok(Math.abs(Number(await panel.locator('[data-ig-split]').inputValue()) - 75) < 3, 'comparison pointer input');
        await panel.locator('.ig-compare').screenshot({ path: path.join(output, 'image-gen-' + width + '-' + theme + '.png') });
        report.push({width, theme, layout, interactions: 'passed'});
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await fs.writeFile(path.join(output, 'research-mobile-check.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
