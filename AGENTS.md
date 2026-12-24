# Website editorial rules

- Never use the em dash (Unicode U+2014) anywhere in visible copy, article text, titles, metadata, accessibility labels, captions, SVG text, or generated content.
- Prefer natural punctuation: a comma, colon, period, or a rewritten sentence. Use a short hyphen only where appropriate. Use N/A for unavailable measurements, never zero.
- Do not use HTML entities or escaped forms to bypass this rule.
- Keep technical evidence and code accurate. If imported code or a URL includes forbidden punctuation, ask the editor to revise it rather than silently changing its semantics.
- Run `npm run verify` for every content or code change. The build scans source and public assets, and fails if the output contains forbidden punctuation.
