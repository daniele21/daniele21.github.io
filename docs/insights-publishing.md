# Updates publishing
The Website Articles database lives under Social, with a Core asset relation to Contenuti. It is separate from the social Pubblicazioni database. A website page body contains ONLY public copy; internal notes stay on the core asset. The first website edition is a draft and must not be exported for publication until reviewed.

## One-time setup
Create a Notion internal integration with read content capability, share only Website Articles with it, and obtain its data source UUID (database settings/API). Set NOTION_TOKEN and NOTION_WEBSITE_DATA_SOURCE_ID locally as environment variables (never commit tokens or put them in Markdown). Do not use the core database ID. The ChatGPT connector is not the CLI token.

## Editorial workflow
Fill Title, Slug (stable lowercase hyphenated), Description, Content type (Article, Research update, Project update, Short note; empty legacy values default to Article), Category (Local AI, Research, Engineering, Strategy), Language (en/it), Published date (actual date, date only; leave blank before release), Tags (comma-separated), optional Summary, Featured, Cover path (existing local /images/… or /evidence/… file), Cover alt, Social card path (optional, local 1200×630 PNG override), Related projects and Related research (comma-separated IDs in src/lib/insights-model.mjs). Project updates require at least one related project; research updates require at least one related research ID. Short notes can be a single paragraph and require no cover or headings. Write only the reviewed update in the page body. Use headings, paragraphs, lists, quotes, code, header tables, and uploaded images with captions. Unsupported blocks fail the export; do not silently drop them. Set Status to Approved for website only after editorial and evidence review.

```bash
npm run updates:sync -- --page <page-uuid> --dry-run
npm run updates:sync -- --page <page-uuid>
npm run verify
```
For a changed existing article, use --replace with --dry-run first, then --replace to write. The command refuses unapproved or wrong-source pages, validates metadata, imports uploaded PNG/JPEG/WebP/GIF assets into content-addressed paths, emits Markdown, and never commits or deploys. Review the diff, test staged base paths, then open a PR. If Published date is blank, supply `--release-date YYYY-MM-DD` explicitly after approval (not the Planned date). Update the Notion Published date, Published URL and Status manually only after the actual production deployment. To edit a published article, explicitly approve its web edition again. To withdraw, remove its Markdown from the published collection (or set draft: true), verify route/RSS removal and deploy; the Notion status alone does not remove a live page.

No real draft text should be committed to this public repository. Demo fixtures are explicitly marked demo/draft and only render with INSIGHTS_PREVIEW=1 or Astro dev. Normal builds omit their detail routes, RSS entries and homepage cards. Public Updates preserves old field-note summaries; no fake full articles. Ordinary canonical published URL: https://daniele21.github.io/updates/<slug>/. Integrated research editions keep their existing /research/<id>/ canonical path. Old /insights/ links redirect. The existing npm command and content collection names are intentionally stable.

## Incremental refresh of all local article previews

With the existing `NOTION_TOKEN` and `NOTION_WEBSITE_DATA_SOURCE_ID` exported, there is no need to specify a page ID:

```bash
npm run updates:sync-all -- --dry-run  # inspect changes without writing
npm run updates:sync-all
npm run dev
```

Open http://localhost:4321/updates-preview/ for ordinary articles, or the canonical research route for a research edition. After editing any article in Notion, rerun `npm run updates:sync-all` and reload the local page if necessary. The command queries all pages in Website Articles (including pagination), reads the eligible articles, and compares their generated Markdown with the current local files. It writes new or changed files only, leaving identical files untouched even if the Notion edit timestamp changed. Registered research preview images do not affect the generated narrative.

The report lists created, updated, unchanged, skipped and failed articles. Missing or renamed slugs leave old local previews in place and list them as retained; remove them manually after review. Duplicate slugs, invalid metadata and unsupported content fail for the affected article without overwriting its preview; the batch continues and exits nonzero if any articles failed. Private uploaded images remain unsupported for ordinary local previews.

This command operates **only** on git-ignored local previews, including when a page has already been published. It never writes to Notion, updates tracked articles, changes publication state or deploys anything. The explicit approval and individual release workflow above remains separate.

## Validation
npm test includes metadata, approval, draft/future/demo exclusion and exporter unit tests. Visual CI sets INSIGHTS_PREVIEW=1. The live Notion API requires a separately configured integration token and access to the data source; unit tests do not prove live credentials or export. Existing /dev/ base path needs verification. No extra CMS service is used at runtime.

## Pilot: Inference Efficiency

The draft lives in Website Articles ([Notion page](https://app.notion.com/p/439b6061c38a8190b4cef0add6c7e1e3)). Set Canonical research to `inference-efficiency` (optional text field; the slug must match). The site owns the five evidence components, benchmark numbers, plots, controls, methodology and provenance. Notion owns the narrative. Use a heading followed by plain paragraphs and then a paragraph with the exact marker, once each, in order:

- Evidence block: overview
- Evidence block: performance-comparison
- Evidence block: method
- Evidence block: cache-explorer
- Evidence block: reproducibility

No arbitrary HTML/components, nested blocks or rich formatting in this first research pilot. An optional registered image immediately after each marker is the only supported image in this specialized flow. Its exact caption identifies the corresponding preview; it is deliberately not exported. Unsupported content fails closed. Only allowlisted research routes can use this contract.

### Try a draft locally
With the Notion integration variables already set (no credentials in Git):

```bash
npm ci
npm run updates:sync -- --page 439b6061-c38a-8190-b4ce-f0add6c7e1e3 --preview --dry-run
npm run updates:sync -- --page 439b6061-c38a-8190-b4ce-f0add6c7e1e3 --preview
npm run dev
```

Open http://localhost:4321/research/inference-efficiency/. Edit a paragraph in Notion, then use `--preview --replace --dry-run` and `--preview --replace` to re-export; reload. The file is in ignored `src/content/insights/local-preview/` and only Astro dev selects it; even a PR build with INSIGHTS_PREVIEW=1 does not select local preview. Private uploaded media cannot be exported in preview. Remove the ignored preview file when done. Do not expose the dev server publicly. The tracked demo is independent, contains public-source evidence wording only, and is for design-review builds. A normal build without an approved editorial edition retains the public research evidence and fallback narrative in the same shared ArticleShell used by Updates. The five section anchors, interactive evidence, source links and publication gates remain unchanged; the old project hero and product subheader are not part of the article. After approval, normal export and release date rules apply; the canonical research page is the only full article, and the archive/home/project cards and RSS point to it.

## Visual editorial workflow
The evidence registry in `src/lib/research-editorial.mjs` defines each allowed marker, its readable image caption and the real research component(s) captured via `data-evidence-snapshot`. The current pilot produces five PNGs, including both cache and GPU charts in one preview, and both reference decision and evidence boundary in another. Cache preview selects 8 GiB; the blog keeps all capacity controls.

The PR preview workflow captures screenshots **from the static build**, not private Notion drafts; files and a SHA-256 manifest are generated under `dist/editorial-previews/inference-efficiency/`. The manifest identifies the source commit and hashes the actual public benchmark file. These are review assets, not a second dataset and not new blog illustrations. They are only deployed in the isolated PR preview. Notion receives actual uploaded copies, not fragile links to a PR deployment.

Maintain the visual Notion edition with the local commands below. Playwright is a temporary review dependency (same version as CI). Build without a private draft selected:

```bash
npm ci
npm run build
npm install --no-save --package-lock=false playwright@1.55.0
npx playwright install chromium
npm run updates:capture-evidence
npm run updates:sync-evidence -- --page 439b6061-c38a-8190-b4ce-f0add6c7e1e3
npm run updates:sync-evidence -- --page 439b6061-c38a-8190-b4ce-f0add6c7e1e3 --apply
```

Set `NOTION_TOKEN` and `NOTION_WEBSITE_DATA_SOURCE_ID` as in the main workflow. The integration needs read, insert and update capabilities for Website Articles. The sync has a dry-run by default, validates the manifest and target, writes only generated images into Draft/Review pages, inserts after existing markers or updates the single matching image in place; it does not edit the text, approve, publish, commit or deploy. Do not edit the generated captions or move the images away from their markers. If a partial write occurs, inspect the page and rerun. The ordinary article importer still imports approved uploaded images as web assets; canonical research previews are ignored by that importer and never fetched. New non-preview images inside canonical research need a separate explicit media contract.
