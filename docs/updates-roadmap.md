# Updates: implementation and measurement
## Editorial contract
- One chronological archive; a single optional featured entry, category filters and text search (including content type).
- Four formats: Article, Research update, Project update, Short note. One collection, one reader, one list component.
- Date where available, topic/type, time only where useful. Cover resolution (`src/lib/update-covers.mjs`): explicit frontmatter cover, then the canonical or related research thumbnail (measured evidence only), then the neutral editorial default so the list layout stays uniform.
- Related reading requires explicit connected entities or tags, no generic same-category fallback (scoring and tag vocabulary: "Related reading" in insights-publishing.md). Projects/research show at most three linked approved updates. Design fixtures display only in preview when no approved items exist.
- Existing field notes, principles and external links remain accessible without crowding the list.
- Sharing: copy page URL. Static pages and PNG cards, RSS, sitemap, linked metadata, and llms.txt. No newsletter, accounts or comments.

## Measurement (next step)
The site has no measurement backend configured by this change. Do not silently add an external tracker, cookie, personal identifier, or define fabricated metrics. Use the existing static link attributes as an optional future adapter boundary after selecting a privacy-preserving aggregate collector:
- update_open: source surface (home/archive/related/entity), update slug
- update_relation_open: project or research destination and current update slug
- share_copy_success: update slug (optional)
Aggregate counts by page and source; no persistent visitor ID, URL query string, or clipboard contents. Exclude preview builds. Desired metrics: archive-to-update click rate, update-to-project/research click rate, search/filter usefulness, and performance. Review a retention/data collection policy before enabling any endpoint. In the meantime, CI checks click paths and static performance constraints; these are not real audience measurements.

- Homepage: a single “Latest from the Lab” immediately after the hero, driven by published Updates; measured highlights remain the fallback before any approved entries. The Measure workbench remains separate. Integrated research updates use their existing canonical research page and typed evidence blocks, rather than duplicated editorial detail URLs. First pilot: Inference Efficiency.
- Visual authoring: typed evidence previews generated from built interactive research components, attached beside their markers in Notion, never duplicated in the blog; ordinary article media uses the approved image importer.

## Article page layout
Decisions for the article reader (`src/layouts/ArticleShell.astro`, `src/styles/insights-preview.css`, `src/components/insights/ArticleRelations.astro`, `ArticleFollow.astro`). Use existing theme tokens only, so light and dark stay consistent.

**Reading first.** No decorative cover above the prose, and the first paragraph must start in the first viewport (asserted by `scripts/capture-insights-preview.mjs`). The cover appears only on archive cards and social previews. Any visual inside an article goes in the body (evidence blocks or captioned images).

**Header rhythm.** Spacing groups by proximity: tight inside a group, open between groups.

| Gap | Desktop | Mobile (≤640px) |
|---|---|---|
| title → deck | 16px | 16px |
| deck → byline | 28px | 20px |
| byline → "In breve" | 24px | 20px |
| "In breve" → prose | 40px | 28px |

**Colour follows function.** Each role has one level; do not reuse one grey for everything.

| Element | Role | Token |
|---|---|---|
| Category above the title | orientation | `--accent-blue-dark`, semibold |
| Title, headings, bold | primary | `--ink-display` |
| Deck (subtitle), body | content | `--ink` |
| Date, reading time, TOC label, post-article labels | skippable detail | `--ink-subtle` |
| "In breve" | summary, distinct from the article | tinted aside: `--surface-blue-subtle`, 3px `--accent-blue` left rule, uppercase accent label, `--text-body-sm` |
| TOC links | navigation | `--ink-muted`, active item in accent |

**Table of contents.** Starts at the prose, not at the header. From 1181px the reading grid widens (max 1240px) with a 48 to 64px gap so the TOC stays in the background; between 1051 and 1180px it keeps the narrower 24px layout; at 1050px and below it becomes the collapsible "In questo articolo".

**Ending, in this order.** Each variable section appears only when it has content; the fixed follow step always closes the page.
1. Separator after the last paragraph (marks the end of the article).
2. Evidence & methodology (research links), when present.
3. Continue reading: related updates, computed automatically (see "Related reading" in [insights-publishing.md](insights-publishing.md)).
4. Related projects as cards (two columns on wide screens, stacked on mobile), with the one-line `projectSummaries`.
5. Follow the work: first-person sentence, LinkedIn button and RSS link only, no box. No archive link (already in the back link and footer), no newsletter, no tracking.

Post-article sections use small uppercase labels, never chapter-sized H2 styling, so they do not read as part of the article.

**No author box.** The site has a single author whose name and role are in the header and byline; a bio card at the end would repeat it. Revisit only if guest authors appear.
