import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const baseUrl = process.env.VISUAL_REVIEW_BASE_URL || 'http://127.0.0.1:4321';
const outputDir = path.resolve(process.env.VISUAL_REVIEW_OUTPUT || 'visual-review');

const routes = [
  'harnex',
  'korgis',
  'local-asr-server',
  'decisio',
  'closedroom',
  'aura-finance',
  'redact-guard',
  'redact-guard-android',
  'korgis/native',
];

const legacy = ['decide', 'build', 'test', 'measure', 'decide-again'];
const product = ['workflow','product','architecture','evidence'];
const routeSections = {
  harnex: ['architecture','runtime','evidence','status'],
  korgis: ['architecture','runtime-boundary','evidence','status'],
  'local-asr-server': legacy, decisio: legacy,
  closedroom: product, 'aura-finance': product, 'redact-guard': product, 'redact-guard-android': product,
  'korgis/native': ['architecture','runtime','evidence','status'],
};
const allViewports = [
  { name: 'desktop-1440', width: 1440, height: 1100 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'mobile-320', width: 320, height: 700 },
  { name: 'mobile-430-dark', width: 430, height: 932, theme: 'dark' },
];
// VISUAL_VIEWPORTS (comma-separated names) runs a subset, so CI can split the viewports across parallel jobs.
const onlyViewports = process.env.VISUAL_VIEWPORTS?.split(',').map((name) => name.trim()).filter(Boolean);
const viewports = onlyViewports ? allViewports.filter((viewport) => onlyViewports.includes(viewport.name)) : allViewports;
if (onlyViewports && viewports.length !== onlyViewports.length) throw new Error('Unknown VISUAL_VIEWPORTS entry: ' + onlyViewports.join(','));

const warmRenderedPage = async (page) => {
  const metrics = await page.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    viewport: window.innerHeight,
  }));
  const step = Math.max(360, Math.floor(metrics.viewport * 0.8));
  for (let y = 0; y < metrics.height; y += step) {
    await page.evaluate((scrollY) => window.scrollTo({ top: scrollY, behavior: 'auto' }), y);
    await page.waitForTimeout(22);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'auto' }));
  await page.waitForTimeout(160);
};

await fs.rm(outputDir, { recursive: true, force: true });
await fs.mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
const report = [];

try {
  for (const viewport of viewports) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      reducedMotion: 'no-preference',
    });

    for (const route of routes) {
      const phaseIds = routeSections[route];
      const page = await context.newPage();
      const consoleErrors = [];
      const pageErrors = [];

      page.on('console', (message) => {
        if (message.type() === 'error') consoleErrors.push(message.text());
      });
      page.on('pageerror', (error) => pageErrors.push(error.message));

      const url = `${baseUrl}/${route}/?theme=${viewport.theme || 'light'}`;
      const response = await page.goto(url, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts?.ready);
      await page.locator('.technical > summary').click();
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await warmRenderedPage(page);

      const compactMenu = viewport.width <= 640 ? page.locator('[data-section-menu]') : null;
      if (compactMenu) await compactMenu.click();
      const diagnostics = await page.evaluate((expectedPhaseIds) => {
        const root = document.documentElement;
        const body = document.body;
        const missingPhases = expectedPhaseIds.filter((id) => !document.getElementById(id) || !document.querySelector('[data-sublink][href="#'+id+'"]'));
        const actualSections = [...document.querySelectorAll('[data-sublink][href^="#"]')].map(a=>a.getAttribute('href').slice(1)).filter(id=>id!=='top');
        const unexpectedSections = actualSections.filter(id=>!expectedPhaseIds.includes(id));
        const links = Array.from(document.querySelectorAll('[data-product-subheader] [data-sublink]'));
        const smallTargets = links
          .map((node) => {
            const rect = node.getBoundingClientRect();
            return {
              label: node.textContent?.trim() || '',
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            };
          })
          .filter((item) => item.width < 44 || item.height < 44);

        const selectorFor = (element) => {
          const tag = element.tagName.toLowerCase();
          if (element.id) return `${tag}#${element.id}`;
          const classes = Array.from(element.classList).slice(0, 3);
          return classes.length ? `${tag}.${classes.join('.')}` : tag;
        };

        const overflowingElements = Array.from(body.querySelectorAll('*'))
          .map((element) => {
            const rect = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            if (
              rect.width <= 1 ||
              rect.height <= 1 ||
              style.display === 'none' ||
              style.visibility === 'hidden'
            ) return null;

            const overflowRight = Math.max(0, Math.ceil(rect.right - window.innerWidth));
            const overflowLeft = Math.max(0, Math.ceil(-rect.left));
            if (overflowRight <= 1 && overflowLeft <= 1) return null;

            return {
              selector: selectorFor(element),
              text: (element.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120),
              left: Math.round(rect.left),
              right: Math.round(rect.right),
              width: Math.round(rect.width),
              overflowRight,
              overflowLeft,
            };
          })
          .filter(Boolean)
          .sort((a, b) => Math.max(b.overflowRight, b.overflowLeft) - Math.max(a.overflowRight, a.overflowLeft))
          .slice(0, 24);

        const smallText = Array.from(body.querySelectorAll('*'))
          .map((element) => {
            const hasDirectText = Array.from(element.childNodes).some(
              (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
            );
            if (!hasDirectText) return null;

            const rect = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            if (
              rect.width <= 1 ||
              rect.height <= 1 ||
              style.display === 'none' ||
              style.visibility === 'hidden'
            ) return null;

            const fontSize = Number.parseFloat(style.fontSize);
            if (!Number.isFinite(fontSize) || fontSize >= 14) return null;

            return {
              selector: selectorFor(element),
              text: (element.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 100),
              fontSize: Math.round(fontSize * 100) / 100,
            };
          })
          .filter(Boolean)
          .slice(0, 40);

        return {
          innerWidth: window.innerWidth,
          scrollWidth: Math.max(root.scrollWidth, body.scrollWidth),
          horizontalOverflowPx: Math.max(0, Math.max(root.scrollWidth, body.scrollWidth) - window.innerWidth),
          h1Count: document.querySelectorAll('h1').length,
          mainCount: document.querySelectorAll('main').length,
          missingPhases,
          unexpectedSections,
          heroTop: document.querySelector('[data-studio-project] h1')?.getBoundingClientRect().top ?? null,
          subheaderHeight: document.querySelector('[data-product-subheader]')?.getBoundingClientRect().height ?? null,
          editorialChapters: [...document.querySelectorAll('[data-project-page] .project-section')].map(el=>({id:el.id, padding:parseFloat(getComputedStyle(el).paddingTop)})),
          duplicateIds: [...document.querySelectorAll('[data-project-page] [id]')].map(el=>el.id).filter((id,i,all)=>all.indexOf(id)!==i),
          subheaderLinkCount: links.length,
          smallTargets,
          overflowingElements,
          smallText,
        };
      }, phaseIds);

      if (compactMenu) await compactMenu.click();
      const screenshotPath = path.join(outputDir, `${route.replaceAll('/', '-')}__${viewport.name}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true });

      // The production UI intentionally uses global smooth scrolling. For this
      // state assertion we temporarily force instant scrolling so the test
      // measures the final section/scroll-spy relationship rather than a
      // transient animation frame.
      await page.evaluate(() => {
        document.documentElement.dataset.visualReviewScrollBehavior = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = 'auto';
      });

      const phaseNavigation = [];
      for (const phaseId of phaseIds) {
        await page.evaluate((id) => {
          document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'auto' });
        }, phaseId);

        await page.waitForFunction(
          (id) => document
            .querySelector('[data-product-subheader] [aria-current="location"]')
            ?.getAttribute('href') === `#${id}`,
          phaseId,
          { timeout: 1500 },
        ).catch(() => null);

        if (compactMenu) await compactMenu.click();
        await page.waitForFunction(id=>{
          const nav=document.querySelector('[data-product-subheader] .subheader-nav');
          const link=document.querySelector('[data-product-subheader] [href="#'+id+'"]');
          if(!nav||!link)return false;
          const n=nav.getBoundingClientRect(), l=link.getBoundingClientRect();
          return l.left>=n.left-1&&l.right<=n.right+1;
        },phaseId,{timeout:1500}).catch(()=>null);
        await page.waitForTimeout(80);
        phaseNavigation.push(await page.evaluate((id) => {
          const nav = document.querySelector('[data-product-subheader] .subheader-nav');
          const active = document.querySelector(`[data-product-subheader] [href="#${id}"]`);
          const navRect = nav?.getBoundingClientRect();
          const activeRect = active?.getBoundingClientRect();
          const activeVisible = Boolean(navRect && activeRect &&
            activeRect.left >= navRect.left - 1 &&
            activeRect.right <= navRect.right + 1);
          return {
            phaseId: id,
            activeHref: document
              .querySelector('[data-product-subheader] [aria-current="location"]')
              ?.getAttribute('href') || null,
            activeVisible,
          };
        }, phaseId));
        if (compactMenu) await compactMenu.click();
      }

      await page.evaluate(() => {
        const previous = document.documentElement.dataset.visualReviewScrollBehavior || '';
        document.documentElement.style.scrollBehavior = previous;
        delete document.documentElement.dataset.visualReviewScrollBehavior;
      });

      report.push({
        route,
        viewport,
        status: response?.status() ?? null,
        ...diagnostics,
        phaseNavigation,
        consoleErrors,
        pageErrors,
        screenshot: path.basename(screenshotPath),
      });

      await page.close();
    }

    await context.close();
  }
} finally {
  await browser.close();
}

await fs.writeFile(path.join(outputDir, 'report.json'), JSON.stringify(report, null, 2));

const failures = report.filter((item) =>
  item.status !== 200 ||
  item.horizontalOverflowPx > 0 ||
  item.h1Count !== 1 ||
  item.mainCount !== 1 ||
  item.missingPhases.length > 0 ||
  item.unexpectedSections.length > 0 ||
  (item.viewport.width <= 640 && (item.editorialChapters.some(chapter => chapter.padding < 48) || item.subheaderHeight > 49 || item.heroTop > 340)) ||
  item.smallTargets.length > 0 ||
  item.smallText.length > 0 ||
  item.phaseNavigation.some((state) => state.activeHref !== `#${state.phaseId}` || !state.activeVisible) ||
  item.consoleErrors.length > 0 ||
  item.pageErrors.length > 0
);

console.log(JSON.stringify({ captures: report.length, failures }, null, 2));
if (failures.length) process.exitCode = 1;
