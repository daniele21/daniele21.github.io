# Review the editorial prototype

This is a non-production design preview; all four updates are sample content, not approved publications.

```sh
git switch feat/editorial-insights-v1
npm ci
npm run dev
```

Open http://localhost:4321/updates-preview/ for the archive, or http://localhost:4321/updates-preview/the-future-of-ai-is-personal/ for the reader. The homepage contains a preview section in both desktop and mobile layouts. Use the existing site theme toggle.

To capture screenshots locally: build with INSIGHTS_PREVIEW=1 npm run build, install Playwright (npm install --no-save --package-lock=false playwright@1.55.0; npx playwright install chromium), serve dist with python3 -m http.server 4321 --directory dist, then run node scripts/capture-insights-preview.mjs. CI publishes the insights-visual-review artifact. Fixtures remain draft/demo and are excluded by default. Review before merging; publish only approved Markdown content.
