import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const base = process.env.VISUAL_REVIEW_BASE_URL || "http://127.0.0.1:4321";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
const routes = [
  "templates/experimental",
  "templates/app",
  "templates/infrastructure",
  "harnex",
  "closedroom",
  "aura-finance",
  "redact-guard",
  "redact-guard-android",
  "decisio",
  "local-asr-server",
  "korgis",
  "korgis/native",
  "research",
  "research/inference-efficiency",
  "research/model-capability",
  "research/decision-benchmarks",
  "research/image-generation",
  "research/privacy-anonymization",
  "research/model-capability/live",
  "updates",
  "about",
];
const failures = [];
await mkdir("visual-review-studio", { recursive: true });
try {
  for (const width of [390, 1440, 320, 768, 1024]) {
    const page = await browser.newPage({
      viewport: { width, height: 844 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(4000);
    page.on("pageerror", (e) => failures.push([page.url(), String(e)]));
    await page.goto(base + "/updates/");
    const lead = await page
      .locator(".archive a.btn")
      .evaluateAll((els) => els[0]?.getAttribute("href"));
    const article = lead?.startsWith(
      new URL(base).pathname.replace(/\/$/, "") + "/updates/",
    )
      ? lead
          .slice(new URL(base).pathname.replace(/\/$/, "").length + 1)
          .replace(/\/$/, "")
      : null;
    for (const path of [...routes, ...(article ? [article] : [])]) {
      try {
        const response = await page.goto(base + "/" + path + "/");
        assert.equal(response.status(), 200);
        await page.evaluate(() => document.fonts.ready);
        const check = async () =>
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            "overflow",
          );
        await check();
        assert.equal(await page.locator("h1").count(), 1);
        assert.equal(await page.locator(".studio-header").count(), 1);
        assert.equal(await page.locator(".menu-toggle").isVisible(), true);
        assert.equal(await page.locator("main").count(), 1);
        if (width === 390 || width === 1440)
          await page.screenshot({
            path:
              "visual-review-studio/" +
              width +
              "-" +
              path.replaceAll("/", "-") +
              ".jpg",
          });
        if (
          path.startsWith("research") ||
          path.startsWith("updates") ||
          path === "about"
        )
          continue;
        const project = page.locator("[data-studio-project]");
        assert.equal(await project.count(), 1);
        assert.ok(
          await project
            .locator("h1")
            .evaluate(
              (h) =>
                h.getBoundingClientRect().top < 340 &&
                getComputedStyle(h).fontFamily.includes("Plus Jakarta Sans"),
            ),
        );
        assert.equal(
          await project
            .locator("h1 em")
            .evaluate((e) => getComputedStyle(e).color),
          "rgb(20, 91, 255)",
        );
        if (await page.locator("#shot").count()) {
          for (const button of await page.locator("#demoTabs button").all()) {
            await button.click();
            await page.locator("#shot").evaluate((img) => img.decode());
            assert.equal(
              await page.locator("#shot").getAttribute("alt"),
              await button.getAttribute("data-caption"),
            );
            await check();
          }
          await page.locator(".demo").click();
          assert.ok(await page.locator("#zoom").isVisible());
          await page.keyboard.press("Escape");
        } else if (await page.locator("[data-native]").count()) {
          const words = await page.locator(".words").boundingBox();
          const art = await page.locator(".kn-art").boundingBox();
          assert.ok(
            width > 850
              ? art.x >= words.x + words.width - 1
              : art.y >= words.y + words.height - 1,
            "Native hero arrangement",
          );
          await page.locator(".choice").last().click();
          assert.equal(
            await page.locator(".plate").getAttribute("data-i"),
            "2",
          );
          await page.locator(".kn-mode button").last().click();
          assert.match(await page.locator(".stat").innerText(), /17,6/);
        } else assert.ok((await page.locator("#demo .chapter").count()) >= 2);
        if (path.startsWith("templates/"))
          assert.match(
            await page.locator("meta[name=robots]").getAttribute("content"),
            /noindex/,
          );
        else {
          const anchor = await page
            .locator('[data-sublink][href^="#"]:not([href="#top"])')
            .first()
            .getAttribute("href");
          await page.evaluate((hash) => (location.hash = hash), anchor);
          await page.waitForSelector("details.technical[open]");
          await check();
        }
      } catch (e) {
        failures.push([width, path, e.message.slice(0, 160)]);
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(failures);
assert.equal(failures.length, 0);
