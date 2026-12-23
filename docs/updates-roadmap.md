# Updates — implementation and measurement
## Editorial contract
- One chronological archive; a single optional featured entry, category filters and text search (including content type).
- Four formats: Article, Research update, Project update, Short note. One collection, one reader, one list component.
- Date where available, topic/type, time only where useful. Cover resolution (`src/lib/update-covers.mjs`): explicit frontmatter cover, then the canonical or related research thumbnail (measured evidence only), then the neutral editorial default so the list layout stays uniform.
- Related reading requires explicit connected entities or tags, no generic same-category fallback. Projects/research show at most three linked approved updates. Design fixtures display only in preview when no approved items exist.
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
