import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
const nativeVideo = JSON.parse(execFileSync('ffprobe', ['-v','error','-select_streams','v:0','-show_entries','stream=width,height,codec_name','-of','json',path.resolve('public/evidence/image-generation/v1/video.mp4')], {encoding:'utf8'})).streams[0];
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
        await page.goto(base + '/?theme=' + theme + '&experiment=image-generation#evidence', { waitUntil: 'networkidle' });
        // Check the actual media content, not just the outer card bounds.
        // The entire 4:5 frame must fill its side-by-side media slot without letterboxing.
        if (width <= 540) {
          const preview = page.locator('.lab-visual');
          await preview.scrollIntoViewIfNeeded();
          await page.waitForFunction(() => {
            const poster = document.querySelector('.lab-visual img');
            return poster?.complete && poster.naturalWidth > 0;
          });
          const toggle = page.locator('[data-lab-toggle]');
          await toggle.tap();
          await page.waitForFunction(() => {
            const video = document.querySelector('[data-lab-video]');
            return video?.videoWidth > 0 && video.videoHeight > 0 || !!video?.error;
          });
          const playback = await page.locator('[data-lab-video]').evaluate(v=>({error:v.error?.message,code:v.error?.code,src:v.currentSrc,ready:v.readyState,width:v.videoWidth}));
          assert.ok(!playback.error && playback.width>0,'preview playback failed: '+JSON.stringify(playback));
          const media = await page.evaluate(() => {
            const visual = document.querySelector('.lab-visual');
            const card = document.querySelector('.lab-feature');
            const video = visual.querySelector('video');
            const poster = visual.querySelector('img');
            const rect = visual.getBoundingClientRect();
            const style = getComputedStyle(card);
            const innerWidth = card.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
            const fittedWidth = (w, h) => Math.min(rect.width, rect.height * w / h);
            return {
              width: rect.width, height: rect.height, innerWidth,
              videoWidth: video.videoWidth, videoHeight: video.videoHeight,
              videoFit: getComputedStyle(video).objectFit,
              posterFill: fittedWidth(poster.naturalWidth, poster.naturalHeight) / rect.width,
              videoFill: fittedWidth(video.videoWidth, video.videoHeight) / rect.width,
            };
          });
          assert.ok(media.width/media.innerWidth >= .47 && media.width/media.innerWidth <= .49, 'preview must occupy its 48% column: ' + JSON.stringify(media));
          assert.ok(Math.abs(media.height - media.width * media.videoHeight / media.videoWidth) <= 2, 'incorrect native aspect ratio: ' + JSON.stringify(media));
          assert.equal(media.videoFit, 'contain');
          assert.equal(media.videoWidth, nativeVideo.width);
          assert.equal(media.videoHeight, nativeVideo.height);
          assert.ok(media.posterFill >= .98 && media.videoFill >= .98, 'portrait media letterboxing: ' + JSON.stringify(media));
          await preview.screenshot({path: path.join(output, 'lab-portrait-' + width + '-' + theme + '.png')});
          report.push({width, theme, portraitMedia: media});
        }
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
            panel: box('.ig-panel'), controls: box('.ig-controls'), compare: box('.ig-compare'), photo: box('.ig-photo'),
            labCopy: box('.lab-feature-copy'), labVisual: box('.lab-visual'), targets };
        });
        assert.equal(layout.viewport, width, 'viewport meta / device width');
        assert.equal(layout.theme, theme);
        assert.ok(layout.overflow <= 1, JSON.stringify(layout));
        for (const name of ['panel', 'compare', 'photo', 'controls', 'labCopy', 'labVisual']) {
          assert.ok(layout[name].left >= -1 && layout[name].right <= width + 1, name + ' clipped: ' + JSON.stringify(layout[name]));
        }
        if (touch) assert.ok(layout.targets.every(t => t.h >= 43.5 && t.w >= 43.5 && t.left >= -1 && t.right <= width + 1), JSON.stringify(layout.targets));
        if (width <= 900) {
          assert.ok(layout.controls.bottom <= layout.compare.top + 1, 'controls must precede comparison');
          assert.ok(layout.photo.width >= width * 0.65, 'comparison too narrow');
        } else {
          assert.ok(layout.compare.right <= layout.controls.left + 1, 'desktop two-column workbench');
        }
        if (width <= 540) assert.ok(layout.labVisual.right <= layout.labCopy.left + 1, 'mobile Lab media and story must sit side by side');

        const sample = panel.locator('[data-ig-item="1"]');
        const act = async el => touch ? el.tap() : el.click();
        await act(sample);
        assert.equal(await sample.getAttribute('aria-pressed'), 'true');
        await act(panel.locator('[data-ig-level="1"]'));
        assert.equal(await panel.locator('[data-ig-zoom]').textContent(), '1×');
        await act(panel.locator('[data-ig-base="control"]'));
        assert.equal(await panel.locator('[data-ig-base="control"]').getAttribute('aria-pressed'), 'true');
        assert.match(await panel.locator('[data-ig-size]').textContent(), /4096/);
        const photo = panel.locator('[data-ig-photo]');
        await photo.scrollIntoViewIfNeeded();
        const rect = await photo.boundingBox();
        if (touch) await page.touchscreen.tap(rect.x + rect.width * .75, rect.y + rect.height * .5);
        else await page.mouse.click(rect.x + rect.width * .75, rect.y + rect.height * .5);
        assert.ok(Math.abs(Number(await panel.locator('[data-ig-split]').inputValue()) - 75) < 3, 'comparison pointer input');
        await panel.locator('.ig-compare').screenshot({ path: path.join(output, 'image-gen-' + width + '-' + theme + '.png') });
        await act(panel.locator('[data-ig-watch]'));
        await panel.locator('[data-ig-dialog]').waitFor({ state: 'visible' });
        await act(panel.locator('[data-ig-close]'));
        await panel.locator('[data-ig-dialog]').waitFor({ state: 'hidden' });
        await page.locator('#latest').screenshot({ path: path.join(output, 'lab-' + width + '-' + theme + '.png') });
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
