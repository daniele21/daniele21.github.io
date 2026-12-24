# Insights V1 — implementation plan (historical plan)

> Superseded for naming and editorial formats by [Updates roadmap](updates-roadmap.md). Canonical public route: `/updates/`; former `/insights/` links remain redirects.

Status: proposed / visual prototype first. Date: 2026-12-15.

## Goal
A minimal, reading-first editorial section for the personal site: discover on Home, explore in Insights, read in Article. Not a magazine or a separate product. Preserve the existing Decide → Build → Test → Measure → Decide Again narrative and code-first brand contract.

## Architecture
Notion (approved website edition, independent of social statuses) → explicit export/validation → versioned Markdown and local media in GitHub → Astro static build → GitHub Pages. No runtime CMS dependency, database, accounts, or additional UI framework.

## 0. Visual prototype (this branch)
Build isolated /insights-preview/ archive and /insights-preview/[slug]/ reader, using BaseLayout, existing light/dark tokens, Inter and Plus Jakarta Sans. Add a shared preview section to both homepage layouts on the feature branch only. Mock content clearly labelled, no claims of measured results. Preview routes noindex; do not merge/deploy mock fixtures to production. Review at 320, 390, 430, 768, 1440 px in both themes. Reuse shared image zoom where accessible. Get approval before replacing live /insights/.

## 1. Content foundation
- Astro content collection (src/content.config.ts; src/content/insights/*.md); no MDX initially.
- Required: title, stable slug, description, category, language, publication date for published entries. Optional: updatedAt, tags, cover + alt, summary, featured, relatedProjects, externalUrl, translation reference. Default draft true. Validate unique slugs, dates, assets, known project IDs, links and external URLs. Never publish future/draft entries, including via RSS, sitemap or static paths.
- Helpers for newest/featured, reading time (estimated), related articles (shared tags/category, manual override), base-aware URL generation. External articles show abstract + original link, not duplicated body.
- Categories: Local & Personal AI; AI Engineering; Research & Experiments; AI Strategy.
- Audit/migrate existing field notes and preserve links; no fabricated article bodies.

## 2. Interfaces
- Home: Latest Insights after LoopClosure before BuildingInPublic; phone-native equivalent before About, same component/data, up to 3 entries. Hide empty section. No carousel. Keep homepage UX contract.
- Archive: /insights/; chronological compact editorial list, optional featured article, simple local title/description/tag search and four filters; no search service or pagination initially.
- Reader: /insights/[slug]/; BaseLayout, metadata, optional summary and cover, prose, related articles (max 3) and projects (max 2), no extra toolbar or sticky bottom controls.
- Extend design/ux-contract.json with editorial requirements; reuse canonical tokens, no separate theme. Body 17–19px default, 1.75 leading, ~70ch measure, 20–24px mobile gutter, meaningful text >=14px, touch targets >=44px. Images have captions/alt and responsive intrinsic dimensions.

## 3. Reading quick wins
P0: existing global theme; estimated read time; slim progress bar calculated within article; ToC only for >=3 sections (sticky desktop, native details mobile); optional editorial TL;DR; local 3-step Aa; heading anchors; existing zoom modal (keyboard/touch/focus verification); native details for optional technical notes; related insights/projects. Static content and links work without JS. Respect reduced motion, browser zoom, and storage failure. P1: optional resume prompt using versioned local state, not forced scroll. No accounts, audio, bookmarks, comments, newsletter, offline mode, AI chat, advanced reader settings, or tracking.

## 4. CMS / publishing
Inspect existing Notion editorial database before changing schema. Website edition has own approval and publication state, core asset reference, metadata and public body only. npm run insights:sync -- --page <id> exports only approved web content; validate schema; download approved media (never use expiring URLs); sanitize content; fail closed on unsupported blocks; idempotent output; dry-run/diff; never auto-commit or publish. Secrets only in environment/Actions secrets. Notion unavailable must not break build. Manual PR review, then production merge. Document the command, error recovery, edits/unpublishing and media ownership in docs/insights-publishing.md.

## 5. SEO / distribution
Extend BaseLayout for language and og:type=article, per-article OG image/alt, canonical, BlogPosting JSON-LD, optional hreflang only for actual translations; RSS and sitemap exclude drafts, mock and preview routes. Preserve base path /dev/ and staging noindex. No added analytics.

## 6. QA and delivery
Add schema/content, publishing and contract tests to npm test, smoke routes to existing smoke suite, Playwright visual and behavior checks using existing CI. Validate 320–1440px both themes, keyboard, 200% zoom/reflow, no page overflow, no dead links, JS disabled, reduced motion, progress and font control, no draft exposure. Target WCAG 2.2 AA, incremental JS <=15 KB gzip, Lighthouse performance >=95 (test target), LCP <=2.5s, CLS <=0.1. Preserve all existing tests. No production release before visual approval and real article approval.
Branch feat/editorial-insights-v1 → dev staging → master production. Separate foundation, UI, reader, CMS, SEO/test commits. First article candidate: The future of AI is personal (draft, approval required).

Definition of done: approved Notion edition can be exported once, reviewed on staging, then published without frontend edits; appears in Home, archive, RSS and sitemap; accessible comfortable reading on mobile/desktop. Prototype is not V1 completion.
