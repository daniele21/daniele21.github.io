# Website editorial rules

- Italian is the original editorial language for website articles and research updates. Write title, description, summary, alt text and body in Italian, set Language to it, and keep the slug and evidence marker identifiers stable. English translations are optional future editions; do not generate or publish them automatically.
- Editorial copy must support scanning: selective bold for the main idea and measured findings, italic for meaningful qualifications, short paragraphs, lists for actual criteria, and occasional standalone quote blocks. Keep evidence markers and registered captions plain; never emphasize a metric in a way that removes its scope or uncertainty.

- Never use the em dash (Unicode U+2014) anywhere in visible copy, article text, titles, metadata, accessibility labels, captions, SVG text, or generated content.
- Prefer natural punctuation: a comma, colon, period, or a rewritten sentence. Use a short hyphen only where appropriate. Use N/A for unavailable measurements, never zero.
- Do not use HTML entities or escaped forms to bypass this rule.
- Keep technical evidence and code accurate. If imported code or a URL includes forbidden punctuation, ask the editor to revise it rather than silently changing its semantics.
- Run `npm run verify` for every content or code change. The build scans source and public assets, and fails if the output contains forbidden punctuation.

## Studio

- Read docs/studio.md before adding a project or changing a template. Use src/content/studioProjects.ts for project stories and ProjectLayout for optional technical chapters.
- Keep article and research pages on StudioLayout with ArticleShell. Preserve source evidence, old links, accessible titles and mobile controls. Run scripts/check-studio.mjs against the built site after layout changes.
