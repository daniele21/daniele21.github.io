# Website editorial rules

- Italian is the original editorial language for website articles and research updates. Write title, description, summary, alt text and body in Italian, set Language to it, and keep the slug and evidence marker identifiers stable. English translations are optional future editions; do not generate or publish them automatically.
- Editorial copy must support scanning: selective bold for the main idea and measured findings, italic for meaningful qualifications, short paragraphs, lists for actual criteria, and occasional standalone quote blocks. Keep evidence markers and registered captions plain; never emphasize a metric in a way that removes its scope or uncertainty.

- Never use the em dash (Unicode U+2014) anywhere in visible copy, article text, titles, metadata, accessibility labels, captions, SVG text, or generated content.
- Prefer natural punctuation: a comma, colon, period, or a rewritten sentence. Use a short hyphen only where appropriate. Use N/A for unavailable measurements, never zero.
- Do not use HTML entities or escaped forms to bypass this rule.
- Keep technical evidence and code accurate. If imported code or a URL includes forbidden punctuation, ask the editor to revise it rather than silently changing its semantics.
- Run `npm run verify` for every content or code change. The build scans source and public assets, and fails if the output contains forbidden punctuation.

## Project pages

Read design/studio-projects-it.md and design/project-page-contract.md before changing project pages or their templates. Preserve the homepage spacing and motion profiles, deep links, technical evidence and reduced-motion behavior. Check the five documented viewport widths.

## Copertine editoriali e Open Graph

- Per ogni nuovo articolo, edizione di ricerca o Segnale, prepara la copertina insieme al contenuto. Segui il [Brand Kit 09](https://docs.google.com/document/d/1ikrWli2bL6aJzniPYbNVsPDrdT5ZY7qaTUu3T8-gMUs/edit) e il [playbook 07](https://docs.google.com/document/d/1k_IeqLHS6slHkc8xjgshI5LfUqZbN7fm1OzWL9ESj64/edit). Usa come riferimento `ai-locale.jpg` per le tesi e `modello-ai-piu-grande.jpg` per le prove. Componi logo, testi e dati con gli asset del sito. Verifica valori, unità e campione contro le evidenze approvate.
- Esporta un JPEG 1200 × 630 in `public/images/editorial/<slug>.jpg`. Registra lo slug e il testo alternativo italiano in `src/lib/editorial-covers.ts`. Mantieni l'immagine coerente con i dati se l'edizione cambia. Per sostituire un file già condiviso puoi usare un nome versionato aggiornando il percorso nel resolver e conservando lo slug della pagina.
- La registrazione è esplicita. Il solo caricamento del JPEG non basta. `src/lib/insights.ts` applica la mappa alle edizioni pubblicate prima della risoluzione delle cover. `src/pages/segnali/[slug].astro` consulta la stessa mappa direttamente. Non sovrascrivere i testi sincronizzati da Notion. Conserva le immagini di riserva per i contenuti precedenti e la card istituzionale della homepage.
- Controlla in HTML statico che la cover visibile, `og:image` e `twitter:image` puntino allo stesso file. Verifica URL social assoluti con la base corretta, dimensioni, MIME e alt. Un fallback valido può superare i test anche se manca la registrazione. Controlla esplicitamente il percorso atteso di ogni nuova pagina.
- Esegui `npm run verify` e verifica a 390 e 1440 px pagina e schede pertinenti. Dopo la pubblicazione autorizzata controlla che pagina e JPEG pubblici rispondano HTTP 200. Segui il playbook per LinkedIn. Distingui sempre la verifica HTML dalla verifica effettiva nella piattaforma.
