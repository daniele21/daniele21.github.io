# Updates publishing
The Website Articles database lives under Social, with a Core asset relation to Contenuti. It is separate from the social Pubblicazioni database. A website page body contains ONLY public copy; internal notes stay on the core asset. The first website edition is a draft and must not be exported until reviewed.

## One-time setup
Create a Notion internal integration with read content capability, share only Website Articles with it, and obtain its data source UUID (database settings/API). Set NOTION_TOKEN and NOTION_WEBSITE_DATA_SOURCE_ID locally as environment variables (never commit tokens or put them in Markdown). Do not use the core database ID. The ChatGPT connector is not the CLI token.

## Editorial workflow
Fill Title, Slug (stable lowercase hyphenated), Description, Content type (Article, Research update, Project update, Short note; empty legacy values default to Article), Category (Local AI, Research, Engineering, Strategy), Language (en/it), Published date (date only), Tags (comma-separated), optional Summary, Featured, Cover path (existing local /images/… or /evidence/… file), Cover alt, Social card path (optional, local 1200×630 PNG override), Related projects and Related research (comma-separated IDs in src/lib/insights-model.mjs). Project updates require at least one related project; research updates require at least one related research ID. Short notes can be a single paragraph and require no cover or headings. Write only the reviewed update in the page body. Use headings, paragraphs, lists, quotes, code, header tables, and uploaded images with captions. Unsupported blocks fail the export; do not silently drop them. Set Status to Approved for website only after editorial and evidence review.

```bash
npm run updates:sync -- --page <page-uuid> --dry-run
npm run updates:sync -- --page <page-uuid>
npm run verify
```
For a changed existing article, use --replace with --dry-run first, then --replace to write. The command refuses unapproved or wrong-source pages, validates metadata, imports uploaded PNG/JPEG/WebP/GIF assets into content-addressed paths, emits Markdown, and never commits or deploys. Review the diff, test staged base paths, then open a PR. Update the Notion Published URL and Status manually only after the actual production deployment. To edit a published article, explicitly approve its web edition again. To withdraw, remove its Markdown from the published collection (or set draft: true), verify route/RSS removal and deploy; the Notion status alone does not remove a live page.

No real draft text should be committed to this public repository. Demo fixtures are explicitly marked demo/draft and only render with INSIGHTS_PREVIEW=1 or Astro dev. Normal builds omit their detail routes, RSS entries and homepage cards. Public Updates preserves old field-note summaries; no fake full articles. Canonical published URL: https://daniele21.github.io/updates/<slug>/. Old /insights/ links redirect. The existing npm command and content collection names are intentionally stable.

## Validation
npm test includes metadata, approval, draft/future/demo exclusion and exporter unit tests. Visual CI sets INSIGHTS_PREVIEW=1. The live Notion API requires a separately configured integration token and access to the data source; unit tests do not prove live credentials or export. Existing /dev/ base path needs verification. No extra CMS service is used at runtime.
