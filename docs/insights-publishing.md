# Updates: Notion editorial workflow

Notion is the editorial source of truth for website copy. Astro renders the website from local Markdown and repository-owned evidence; the deployed site does not call Notion at runtime. The public section is called **Updates** (internal filenames and the `insights` content collection are intentionally retained).

## Articoli del sito e Segnali

Scrivi per chi deve decidere cosa provare, adottare o acquistare. Nei primi due periodi il lettore deve riconoscere una decisione e capire che cosa rischia di perdere o può ottenere. Prova a leggerli senza il resto della pagina e senza conoscere i nomi dei progetti.

1. **Apri con la scelta.** Usa una domanda concreta nel titolo. Il sottotitolo chiarisce perché conta oggi. Evita sigle e nomi di configurazioni in apertura.
2. **Dai una prospettiva.** Spiega quale cambiamento intravedi, per chi e con quali conseguenze. Distingui la previsione personale da ciò che hai già misurato.
3. **Mostra la prova.** Racconta un caso comprensibile, con termine di confronto, beneficio e costo visibili insieme. Spiega perché il risultato può cambiare una decisione. Attribuisci il lavoro da cui sei partito e identifica il tuo contributo.
4. **Approfondisci dopo il risultato.** Definisci ogni termine tecnico al primo uso. Accompagna i grafici con domanda, unità, legenda e interpretazione. Evidenzia in grassetto solo le parole o i numeri necessari alla lettura rapida.
5. **Chiudi con un’azione.** Indica cosa provare, cosa misurare e quando cambieresti scelta. Dichiara i limiti e separa le prove incomplete dai risultati confermati.

In homepage usa una domanda, un passo concreto e un riscontro approvato con il suo limite. Verifica su mobile che si capiscano senza aprire l’articolo. Mantieni gli identificativi delle evidenze e le approvazioni distinte per articolo, tesi e riscontro.

**Reading hierarchy:** use selective bold for the main idea, key findings and decisions (typically one short span in a paragraph, not every paragraph); italic for a meaningful qualification or contrast; lists for actual criteria/steps; short paragraphs and descriptive headings. Use a standalone quote for an especially memorable author insight, not decorative duplication. Never style evidence markers or technical captions. Preserve benchmark context and uncertainty.

**Italian first:** every new editorial edition is authored in Italian in Notion (including title, description, summary and alt text). Set `Language` to `it`. Keep existing stable slugs, technical IDs and evidence markers unchanged. English remains a supported future translation language, not an automatic second edition. Do not introduce duplicate URLs, a translation switch or automatic translations until an English edition is explicitly requested and reviewed.

The **Website Articles** database lives under Social, with a Core asset relation to Contenuti. It is separate from the social Pubblicazioni database. Write only website-ready copy in the article page body, even while drafting; internal notes stay on the core asset.

## Quick start: refresh all articles locally

Run from the root of the repository, using the existing checkout (no worktree needed). If the Notion environment variables are already exported, the everyday workflow is:

```bash
npm run updates:sync-all
```

Start the local site once in a separate terminal:

```bash
npm run dev
```

With the default Astro base and port, open:

- [Updates preview archive](http://localhost:4321/updates-preview/): local previews and tracked design-review fixtures, including the canonical research cards.
- `http://localhost:4321/updates-preview/<slug>/`: an ordinary article's preview.
- [Inference Efficiency](http://localhost:4321/research/inference-efficiency/): the first integrated research edition, in the same ArticleShell as published articles. The four additional routes are listed below.
- [Public Updates archive](http://localhost:4321/updates/): the currently approved, published website content, NOT the draft archive.

Edit any number of articles in Notion, rerun `npm run updates:sync-all`, then reload the relevant local page if necessary. A dev server can stay running; restart it if the content collection has not picked up a new or changed file. No rebuild or Git commit is necessary just to preview copy changes.

If you want to inspect which articles would change without touching any local files:

```bash
npm run updates:sync-all -- --dry-run
```

This is a manual pull, not a live Notion webhook or automatic background sync.

## 1. One-time setup

Use Node.js 22.12.0 or newer (see `package.json`). Install dependencies in a clean checkout containing this workflow:

```bash
git status --short
npm ci
```

Create a Notion internal integration with **read content** capability. Share only Website Articles with that integration, and obtain its **data source UUID**, not the parent database ID or the Contenuti database ID. The CLI uses the integration token, not the ChatGPT Notion connection.

In the terminal used to run sync, set the token without echoing it (macOS/zsh):

```zsh
read -rs 'NOTION_TOKEN?Notion token: '
```

Paste the integration secret when prompted (nothing is displayed) and press Enter. Then run:

```zsh
export NOTION_TOKEN
export NOTION_WEBSITE_DATA_SOURCE_ID='YOUR_WEBSITE_ARTICLES_DATA_SOURCE_UUID'
```

Replace the placeholder with your actual data-source UUID. For Bash, the hidden-input equivalent is `read -rs -p 'Notion token: ' NOTION_TOKEN; printf '\n'`. The environment variables last for that shell session; repeat when opening a new sync terminal, or use your own secure secret loader. Never echo the token, store it in a tracked file, commit credentials or paste them into an issue.

A simple non-secret check:

```bash
test -n "$NOTION_TOKEN" && echo "Token is set"
test -n "$NOTION_WEBSITE_DATA_SOURCE_ID" && echo "Data source is set"
npm run updates:sync-all -- --dry-run
```

No `NOTION_PAGE_ID` or individual page ID is required for bulk sync.

### Tags as a multi-select (one-time, in Notion)
The importer accepts both formats, so nothing breaks before or after this change; the multi-select prevents spelling variants at the source.
1. In Website Articles, open the **Tags** property and change its type from Text to **Multi-select**. Notion turns comma-separated values into options.
2. Open the property options and merge variants of the same topic (for example `local AI` into `local-ai`), so only vocabulary values remain.
3. Optionally add the remaining vocabulary values as options: `local-ai`, `on-device`, `privacy`, `ownership`, `anonymization`, `inference`, `performance`, `latency`, `quality`, `benchmark`, `model-evaluation`, `apple-silicon`, `image-generation`, `super-resolution`, `routing`, `decision-systems`, `architecture`, `runtime`, `engineering`, `reversibility`. The source of truth is `insightTags` in [the content model](../src/lib/insights-model.mjs).
4. Run `npm run updates:sync-all -- --dry-run`: an unknown tag on an approved page is reported as `Unknown tag: ...`.

**Adding a new topic:** add it to `insightTags` in a reviewed change first, then create the option in Notion. Prefer reusing an existing tag: a tag only one update uses never connects anything. Keep the list short (about 15 to 25 topics), use topics rather than model or product names, and give each update two to four tags.

## 2. How incremental sync works

`npm run updates:sync-all` is a convenience alias for `npm run updates:sync -- --all`. Both always run in **private local preview mode**, with replacement of changed local previews enabled. Neither accepts `--page` or `--release-date` together with `--all`.

1. Query Website Articles using the Notion data-source API, including all result pages. Read the eligible pages and their supported child blocks (including nested lists and tables).
2. Validate source, status, unique slug, required metadata, relationships, and supported article/evidence blocks.
3. Render deterministic Markdown with frontmatter and compare it byte-for-byte with `src/content/insights/local-preview/<slug>.md`.
4. Create only missing previews or atomically replace changed previews. Identical previews are not rewritten (including file modification time). The comparison is based on generated content, **not** Notion's last-edited timestamp.
5. Report each outcome. The importer retries rate-limited Notion requests, and does not silently truncate paginated results.

The first run creates a preview for every valid eligible article; subsequent runs can leave all files untouched. A body or relevant metadata change updates that article even when the page timestamp did not change. Editing an unrelated Notion property, or replacing a registered research snapshot with the same caption, does not by itself change the generated article.

**Incremental writes, full reads:** the current implementation checks all eligible pages on every run. It does not cache page timestamps or fetch only changed pages over the network. This intentionally catches nested-block edits and avoids relying on timestamp semantics. For a very large editorial database, API calls may take time.

### Read the command output

The JSON report includes `source`, `dryRun`, `counts`, `retained` and per-page `outcomes` (slug/page ID when available, action, target or failure reason). Example counts after editing one of four articles:

```json
{
  "counts": {
    "created": 0,
    "updated": 1,
    "unchanged": 3,
    "skipped": 0,
    "failed": 0
  },
  "retained": []
}
```

| Outcome | Meaning / effect |
| --- | --- |
| `created` | Valid article has no local preview; write it. |
| `updated` | Generated content differs; replace only that preview. |
| `unchanged` | Generated content is identical; do not rewrite it. |
| `skipped` | Page is not eligible for preview (including archived/trashed pages or unsupported statuses). Do not write it. |
| `failed` | Invalid metadata, duplicate slug, unsupported blocks, missing local media or API error while reading this page. Do not overwrite that page's previous preview. Other pages can still succeed. |
| `retained` | A separate list of local preview filenames whose slug is no longer present among eligible Notion pages. They are **not deleted** automatically. |

Eligible status names are exactly `Draft`, `In review`, `Review`, `Approved for website` and `Published`. An unpublished or published page is still exported as a **draft preview**, not as a new release. Slugs are file identity; keep them stable. A renamed slug creates a new file and reports the old one as retained. A previously exported page that is skipped, fails validation, or disappears may still have a stale local preview. Review the report rather than assuming every visible preview is current; remove only the specific stale ignored file if you intentionally no longer want it.

A nonzero exit status indicates at least one failure (or a batch-level error). The batch is not an all-or-nothing transaction: successfully synchronized previews can remain updated even if another page fails. Fix the issue in Notion and rerun. `--dry-run` performs the same read/validation/comparison without writing anything; a per-page report never includes the exported draft body in bulk mode.

### Privacy and file ownership

| Mode | Output | Writes to Notion? | Publishes? |
| --- | --- | --- | --- |
| `updates:sync-all` | Git-ignored `src/content/insights/local-preview/` | No | No |
| `updates:sync -- --page … --preview` | Same ignored directory, one page | No | No |
| `updates:sync -- --page …` | Tracked article Markdown; approved uploaded assets under `public/images/insights/` | No | No; review/commit/deployment are separate |
| `updates:capture-evidence` | Generated PNGs and manifest under `dist/editorial-previews/` | No | No |
| `updates:sync-evidence -- --page … --apply` | Actual image blocks inside the Notion research draft | Yes, registered images only | No |

Bulk previews have `draft: true`, `demo: true` and `localPreview: true`. The selection logic uses them only during Astro development, not as public entries in the normal build, RSS, archive or homepage. Even a PR design-review build with `INSIGHTS_PREVIEW=1` does not select private local previews. Tracked demo fixtures remain separate from real drafts. Do not force-add ignored previews, manually copy real drafts into tracked content, or expose the development server publicly. Treat private preview files and local caches as sensitive.

## 3. Article metadata and supported content

| Notion property | Contract |
| --- | --- |
| Title | Required article headline. |
| Slug | Required, unique, stable lowercase hyphenated URL identifier. |
| Description | Required editorial teaser. |
| Content type | Article, Research update, Project update, Short note; empty legacy value defaults to Article. |
| Category | Local AI, Research, Engineering, Strategy. |
| Language | `it` for the original article; `en` is reserved for explicitly reviewed future translations. |
| Status | See preview eligibility above; only Approved for website permits publication export. |
| Published date | Actual date, YYYY-MM-DD. Leave blank for drafts; no Planned date fallback. |
| Updated date | Optional date property, YYYY-MM-DD, not earlier than Published date. Exported as `updatedAt` (`dateModified`, `article:modified_time`). Set it when you revise a public article. |
| Tags | Multi-select (preferred) or legacy comma-separated text. Values are normalized (lowercase, spaces to hyphens) and must belong to the vocabulary `insightTags` in [the content model](../src/lib/insights-model.mjs): an unknown tag fails publication export and only warns in local preview. |
| Summary / Featured | Optional short summary and checkbox. |
| Cover path / Cover alt | Optional existing local path under /images/ or /evidence/; alt text required when a cover is set. The Notion page cover is also read: a cover linking to this repository's public media (raw GitHub file or site URL) resolves to the same local path and must match Cover path when both are set; a cover uploaded to Notion is imported on publication under `/images/insights/<slug>/` (ignored in local preview). Ordinary articles show the cover under the byline; canonical research keeps its evidence figure as the opening and uses the cover only in archive cards. |
| Social card path | Optional existing PNG under /images/ (recommended 1200×630). |
| Related projects / Related research | Comma-separated IDs from [the content model](../src/lib/insights-model.mjs). Project/Research updates require at least one corresponding relation. |
| Canonical research | Optional allowlisted canonical research ID; must match slug and Related research, with Content type Research update. |

Ordinary articles support paragraphs, headings, quotes, bulleted and numbered lists (including supported nested lists), code, dividers and tables with a header row. Short notes can be a single paragraph with no cover or headings. Unsupported blocks fail validation rather than being silently dropped. Images must have captions/alternative text. **Private Notion-uploaded body images are not imported for ordinary local previews**; omit those blocks when testing plain copy or use the existing repository-owned cover/media contract. Approved individual publication can import supported uploaded PNG/JPEG/WebP/GIF assets into content-addressed paths. Canonical research has a separate visual contract below.

### Evidence blocks inside articles

An ordinary article can embed a measured research figure: write a plain paragraph, on its own, containing exactly `Evidence block: <id>` where the figure should appear. Allowed ids live in `src/lib/article-evidence.mjs` (currently `model-capability`, `decision-benchmarks`, `privacy-anonymization`). The build replaces the marker with the same lead figure shown on the research page, plus a "From the research" link, so the data stays in one place. Each id can appear once per article; unknown ids, formatted markers or markers inside lists fail the import. For a qualification specific to this article, add one optional plain paragraph immediately after the marker: `Evidence caption: <text>` (one line, at most 400 characters). The exporter preserves it and the renderer inserts it as text inside the figure’s existing figcaption after its methodological caption and source, without a separate paragraph or duplicated chart. No links, formatting, orphan captions or multiple captions per figure. This is only for ordinary articles, not registered canonical research markers. Captions must not suggest the figure measures a different project. Extend the allowlist only with components that render standalone.

### Related reading (automatic)
There is no manual "related articles" field. "Continue reading" (at most three entries, shown before related projects) is computed at build time from explicit signals only:
- shared Related project or Related research: 5 points each;
- shared tag: 1 to 3 points, rarer tags weigh more (a tag used on every update says little);
- same Category only breaks ties, then the more recent update comes first;
- at most two picks share the same project, unless nothing else qualifies.

With no shared signal the section is not shown: there is no generic "latest updates" fallback. Every PR preview build prints a related-reading report (picks, scores, shared signals, orphans) in the job summary; it is informational and never blocks the build. Run it locally with `node scripts/report-related.mjs`. To connect a new update, reuse a few tags from the vocabulary rather than inventing new ones; extend `insightTags` in a reviewed change when a genuinely new topic appears.

## 4. Optional: refresh one page

For troubleshooting or an explicit single-page preview, use the page UUID from Notion. Example for the existing Inference Efficiency pilot:

```bash
npm run updates:sync -- --page 439b6061-c38a-8190-b4ce-f0add6c7e1e3 --preview --replace --dry-run
npm run updates:sync -- --page 439b6061-c38a-8190-b4ce-f0add6c7e1e3 --preview --replace
```

Always include `--preview` for local work. `--replace` allows overwriting a changed existing preview; identical files remain untouched. Single-page dry-run prints the generated Markdown as well as a summary, so keep its output private. In normal editing, prefer `updates:sync-all` instead.

## 5. Pilot: Inference Efficiency (canonical research)

The draft lives in Website Articles ([Notion page](https://app.notion.com/p/439b6061c38a8190b4cef0add6c7e1e3)). Set Canonical research to `inference-efficiency` (optional text field; the slug must match). The site owns the five evidence components, benchmark numbers, plots, controls, methodology and provenance. Notion owns the narrative. Use a heading followed by plain paragraphs and then a paragraph with the exact marker, once each, in order:

- Evidence block: overview
- Evidence block: performance-comparison
- Evidence block: method
- Evidence block: cache-explorer
- Evidence block: reproducibility

Research narrative supports plain headings, paragraphs with bold and italic emphasis, and occasional standalone quote blocks. Evidence markers must remain plain and in the registered order. No arbitrary HTML/components, nested blocks, links or other rich formatting in canonical sections. The exported file contains frontmatter only: the narrative lives once, in `researchSections` (reading time is computed from it). After this change, the first `updates:sync-all` reports existing research previews as `updated` because the duplicated Markdown body is dropped. An optional registered image immediately after each marker is the only supported image in this specialized flow. Its exact caption identifies the corresponding preview; it is deliberately not exported. Unsupported content fails closed. Only allowlisted research routes can use this contract.

Open [the local research article](http://localhost:4321/research/inference-efficiency/) after bulk sync. The private narrative takes priority over an approved or demo research edition only in Astro dev. A normal build without an approved editorial edition retains the public research evidence and fallback narrative in the same shared ArticleShell used by Updates. The five section anchors, interactive evidence, source links and publication gates remain unchanged; the old project hero and product subheader are not part of the article. The canonical research page is the only full article, and the archive/home/project cards and RSS point to it when published.

### Visual editorial workflow (website → Notion)

The narrative registry in `src/lib/research-editorial.mjs` defines each allowed marker. Its separate visual registry defines readable image captions and the real research component(s) captured via `data-evidence-snapshot` for inference efficiency. The inference-efficiency pilot produces five PNGs, including both cache and GPU charts in one preview, and both reference decision and evidence boundary in another. Cache preview selects 8 GiB; the blog keeps all capacity controls.

The PR preview workflow captures screenshots **from the static build**, not private Notion drafts; files and a SHA-256 manifest are generated under `dist/editorial-previews/inference-efficiency/`. The manifest identifies the source commit and hashes the actual public benchmark file. These are review assets, not a second dataset and not new blog illustrations. They are only deployed in the isolated PR preview. Notion receives actual uploaded copies, not fragile links to a PR deployment.

Maintain the visual Notion edition with the local commands below. Playwright is a temporary review dependency (same version as CI). Build first, without a private draft selected, using the same `ASTRO_BASE` for build and capture. With the default root base:

```bash
npm run build
npm install --no-save --package-lock=false playwright@1.55.0
npx playwright install chromium
npm run updates:capture-evidence
npm run updates:sync-evidence -- --page 439b6061-c38a-8190-b4ce-f0add6c7e1e3
npm run updates:sync-evidence -- --page 439b6061-c38a-8190-b4ce-f0add6c7e1e3 --apply
```

Set `NOTION_TOKEN` and `NOTION_WEBSITE_DATA_SOURCE_ID` as in the main workflow. The integration needs read, insert and update capabilities for Website Articles. The sync has a dry-run by default, validates the manifest and target, writes only generated images into pages with the exact Status Draft or Review, inserts after existing markers or updates the single matching image in place; it does not edit the text, approve, publish, commit or deploy. Do not edit the generated captions or move the images away from their markers. If a partial write occurs, inspect the page and rerun. The ordinary article importer still imports approved uploaded images as web assets; canonical research previews are ignored by that importer and never fetched. New non-preview images inside canonical research need a separate explicit media contract.

This is the reverse direction from article synchronization: the website owns the real interactive components and sends rendered still images into Notion for editorial context. Editing text in Notion does not require recapturing images. When code, chart design or evidence data changes, rebuild and recapture before applying the preview images. The import uses the marker and exact caption, not the image itself. The current evidence sync refreshes the registered slots when explicitly applied; it does not share the bulk article importer's content-diff optimization.

## 6. Publication (explicit approval, separate from preview)

No bulk publishing command exists. Only use this workflow when the article is ready for public release:

1. Complete editorial and evidence review in Notion and set Status to **Approved for website**. To revise an article that is already live, you can leave Status on **Published**: the exporter accepts it only together with `--replace` and only over the existing tracked Markdown file (a first export always needs Approved for website). Set **Updated date** for the revision.
2. Export that individual article without `--preview`. Use `--replace` for an existing tracked article; if Published date is blank, supply the intended actual release date explicitly with `--release-date YYYY-MM-DD` on both commands.
3. Check the tracked Markdown and generated assets, review the complete diff, and run the website gates.
4. Commit the reviewed public changes, open a PR, verify preview/base paths, and deploy through the normal website release process. The exporter never commits or deploys on its own.
5. Only after the production deployment, manually set the actual Published date, Published URL and Published Status in Notion.

```bash
npm run updates:sync -- --page YOUR_NOTION_PAGE_UUID --dry-run
npm run updates:sync -- --page YOUR_NOTION_PAGE_UUID
git status --short
git diff
npm run verify
```

For a previously exported public article, append `--replace` to both export commands. A future publication date is excluded by the publication gate until a build runs on/after that date; the deploy workflow rebuilds production daily (05:17 UTC), so a merged article with a future date goes live on that day without another push. The Published date is a calendar day in Europe/Rome: an article dated D is public in any build that runs from 00:00 Italian time on D. With `npm run dev`, approved articles with a future date are already listed and readable with a **Scheduled · not yet public** label (and noindex); builds, RSS, sitemap and `llms.txt` never include them before their date. To withdraw, remove its tracked Markdown from the published collection (or set `draft: true`), verify route/RSS removal and deploy; the Notion status alone does not remove a live page.

Public Updates preserves old field-note summaries; no fake full articles. Public ordinary articles use `/updates/<slug>/`, canonical research uses `/research/<id>/`, and the old `/insights/` links redirect.

## 7. Troubleshooting

| Symptom | What to check |
| --- | --- |
| Unknown script `updates:sync-all` | Pull the branch containing the editorial workflow and check `package.json`. |
| `npm ci` fails about the lockfile or missing package.json | Check `git status --short -- package.json package-lock.json`. Restore the tracked versions only if the local changes/deletion are unwanted; do not regenerate or force-update dependencies just to run sync. |
| Notion API 401 | Token missing/invalid. Re-enter it using the hidden-input prompt and export it. Do not echo it. |
| Notion API 404 | Check integration access to Website Articles and the data-source UUID (not the database ID). For individual sync, also verify the page UUID and its parent. |
| Notion API 429 | Requests are rate-limited; importer retries automatically. If it still fails, wait and rerun. |
| Invalid required metadata / unknown relation | Check the article's Notion properties against the contract above; fix the page and rerun. |
| Duplicate Notion slug | Give affected articles distinct, stable slugs; check `retained` after changing slugs. |
| Unsupported Notion block / private uploaded media | Use supported blocks, or the registered canonical-research image pattern. The prior valid preview is preserved. |
| No article changes in browser | Check the report for failed/skipped pages and the ignored Markdown for the intended slug. Use the preview route (not the public Updates archive), refresh, and restart Astro dev if needed. |
| Missing built research route during capture | Run `npm run build` first and make sure build and capture use the same `ASTRO_BASE`. Check that `dist/research/inference-efficiency/index.html` exists. |
| Notion API 400 during image PATCH | Use the current `scripts/sync-research-previews.mjs`; the image-update request omits the image type discriminator and uses `file_upload` plus caption. Check required block format and integration write permissions. |
| Interrupted visual sync | Inspect the registered slots and rerun the dry-run then apply. Existing valid registered images are replaced in place, not duplicated. |

The default base is `/`; if you intentionally run with a different `ASTRO_BASE` (for example `/dev/`), include that prefix in your local URLs. Use the port printed by Astro if 4321 is busy.

## 8. Validation and maintenance

Smoke-test the local Notion flow:

1. Run `npm run updates:sync-all -- --dry-run` and check for zero unexpected failures.
2. Run `npm run updates:sync-all` twice with no Notion edits. On the second run, valid eligible pages should be `unchanged` (zero created/updated).
3. Edit a paragraph in exactly one Notion article. Dry-run should report precisely that article as `updated`; apply the sync, then inspect the local preview. Other previews should remain unchanged.
4. Verify `git status --short` does not show changes caused by bulk sync to tracked articles or public media. Review any retained/skipped/failed entries.
5. After verification, edit the article in Notion again if you want to revert the test copy, and sync again.

Automated tests:

```bash
node --test tests/insights-publishing.test.mjs
npm run verify
```

The focused suite exercises status/source validation, deterministic Markdown, cursor pagination, rate-limit retries, unchanged-file preservation, dry-run, duplicate slugs, per-page failure isolation, retained previews and research image handling. These use mocked Notion responses; they do not prove that a particular live token and database are configured correctly. Visual CI sets `INSIGHTS_PREVIEW=1` for tracked design-review fixtures only.

Implementation references:

- [Importer and bulk preview synchronization](../scripts/sync-insight.mjs)
- [Content collection schema](../src/content.config.ts) and [content selection/publication gates](../src/lib/insights.ts)
- [Editorial content model](../src/lib/insights-model.mjs) and [research evidence contract](../src/lib/research-editorial.mjs)
- [Evidence capture](../scripts/capture-research-previews.mjs) and [Notion image synchronization](../scripts/sync-research-previews.mjs)
- [Publishing regression tests](../tests/insights-publishing.test.mjs)

## Four additional canonical research editions

The following pages share the article reader, archive link and approval workflow with inference efficiency. Their existing interactive evidence workbenches stay on the canonical research URL.

| Canonical research / Slug | Notion |
| --- | --- |
| `image-generation` | Website Articles |
| `model-capability` | Website Articles |
| `privacy-anonymization` | Website Articles |
| `decision-benchmarks` | Website Articles |

For these four targets, use a plain heading, one or more plain paragraphs and the exact marker, once per section, in this order:

- Evidence block: overview
- Evidence block: results
- Evidence block: implications
- Evidence block: boundary

The four articles share editorial v2: the authentic author portrait and a targeted evidence figure precede the narrative; the technical workbench is initially collapsed for model capability, privacy and decision benchmarks. Image Generation is an exception: the visual comparison itself renders directly as part of the results chapter, with methodology collapsed. The `overview` marker accepts exactly one registered screenshot from each actual page. For Image Generation, the `results` marker also accepts exactly one generated image of its interactive comparison. All four narrative sections remain mandatory and arbitrary images are rejected. Image Generation opens with the manifest-backed 25-second video and uses a real landscape cover cropped from its poster. The article’s interactive workbench shows original vs AI-enhanced at matched scale; the original benchmark control remains in the immutable artifact manifest and in the general benchmark explorer. The Notion overview marker also accepts exactly one registered external video at the public evidence URL; neither its URL nor caption imports into narrative. Other media remain rejected; Model Capability uses the selected 508-case cohort from the pinned MCB projection; Decision Benchmarks compares matched public MCB intent rows, and its separate routing explorer uses a pinned public aggregate. Privacy continues to use its immutable RedactGuard snapshot and Ambiguous PII default. No evidence is removed from the website.

To sync the Privacy proof into its Notion draft after rebuilding and capturing the evidence as above:

```bash
npm run updates:sync-evidence -- --page 439b6061-c38a-8178-b95d-c951a668fc49 --manifest dist/editorial-previews/privacy-anonymization/manifest.json
npm run updates:sync-evidence -- --page 439b6061-c38a-8178-b95d-c951a668fc49 --manifest dist/editorial-previews/privacy-anonymization/manifest.json --apply
```

Only registered evidence preview images are inserted/replaced; the narrative is unchanged.

### Image Generation: Notion is the editorial source

The canonical research properties `Canonical research = image-generation` and `Slug = image-generation` select the integrated research template. Text, title and cover metadata are edited in Notion. The `Evidence block: overview` marker identifies the video-backed opening; keep the registered video immediately after it. The `Evidence block: results` marker identifies the comparison chapter. Place the automatically generated screenshot immediately after that marker with the exact caption `Evidence preview: results — Interactive before and after`. That screenshot is for visual review inside Notion only; the site renders the real interactive component from the versioned manifest automatically after the results narrative (not from the screenshot or arbitrary HTML). The site uses the same component in its broader experiment explorer. The screenshot does not import as an image or a duplicated block on the public page.

After building and capturing the evidence, refresh only the Notion results snapshot (the video is already embedded in the overview):

```bash
npm run updates:sync-evidence -- --page 439b6061-c38a-8161-8642-d10ff16bbc37 --manifest dist/editorial-previews/image-generation/manifest.json --section results
npm run updates:sync-evidence -- --page 439b6061-c38a-8161-8642-d10ff16bbc37 --manifest dist/editorial-previews/image-generation/manifest.json --section results --apply
```

Keep the exact four section markers in the order above. Use `npm run updates:sync-all` to refresh private local previews after editing Notion; use the explicit approved release workflow only when ready to publish.

The PR design preview uses four independent public-source fixtures (not the Notion drafts). To review actual Notion text, run the private batch preview command locally with the configured integration. Drafts are excluded from public builds, archives, RSS and search; approved editions appear in Updates and link to their existing research URLs, not a second /updates/<slug>/ page. No content should be promoted to tracked Markdown without the usual explicit approval and publication date.



## One idea, several channel editions

Use the existing Social editorial workflow as the source of truth: one Idea and Core asset, with channel-specific editions linked to them. LinkedIn tests a strategic hook and prompts discussion; short video translates the same insight into an accessible narrative. A Website Article is the durable reference, not an automatic copy of every post: curate ideas that have lasting value, add context, evidence, limitations and related research or projects, and use the website's existing article template and publication review. Preserve the existing Draft → Review → published gating; nothing becomes public simply because a social post has been published. Link social posts to the relevant canonical article when it improves the reader's experience.

## Mandatory punctuation policy

Do not use the em dash (Unicode U+2014) in Notion website editions or repository copy. Prefer commas, colons, periods and natural rewrites. The Notion importer normalizes this punctuation (including HTML entity forms) in prose, titles, descriptions, summaries, tags, image captions and canonical research narratives using a spaced short hyphen as a fallback. Review the generated Markdown and improve the punctuation before approving a revised edition. Code examples and URLs are not silently rewritten: if they contain forbidden forms, export fails and requires editorial review. Existing registered evidence captions using the former separator remain readable by the importer; newly generated captions use the short hyphen.

The standard build runs a blocking copy check over `src` and `public` before compilation, and scans textual files in `dist` after compilation (including HTML, metadata, feeds, JSON, CSS, JS and SVG). This also covers both deployment environments and PR previews. Run `npm run verify` locally before opening a PR. For targeted checks use `npm run check:copy -- src public` or `npm run check:copy -- dist`. Binary media are outside the textual scanner; review embedded lettering when creating visual assets.

The Korgis Native brand import retains the original pinned upstream Git blob hashes. The site applies a punctuation-only override to the title in each of two SVGs and two lines of the copied brand README. The integrity test reverses those exact substitutions before checking the upstream hashes; all other changes still fail.
