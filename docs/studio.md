# Pagine Studio

## Pubblicare un progetto

Apri `src/content/studioProjects.ts`. Aggiungi a `projects` una voce con uno slug libero, minuscolo e separato da trattini. Crea la rotta in src/pages e passa la chiave del progetto a ProjectLayout. Per i criteri di scelta leggi [le linee guida](../design/studio-projects-it.md). L’inserimento tra i progetti in evidenza della homepage è una scelta editoriale separata.

Usa ClosedRoom come esempio per un’app e Harnex per un’infrastruttura. Le anteprime su `/templates/app/` e `/templates/infrastructure/` mostrano ClosedRoom e Korgis e hanno il flag noindex. Per Experimental usa /templates/experimental/ con Korgis Native.

| Campo | Scelta editoriale |
| --- | --- |
| name, kind | Nome e tipo, app, infrastructure oppure experimental |
| title, intro | Una domanda concreta in due parti e una risposta breve. Il secondo frammento è blu |
| choice | Due frammenti di titolo e un paragrafo sul problema o sulla scelta tecnica |
| demo, steps | Titolo in due parti. Ogni passaggio contiene etichetta, didascalia e, se presente, percorso relativo a public/images |
| cover | Indice dell’immagine principale a partire da zero. Il valore predefinito è zero |
| proof | Due frammenti di titolo e un paragrafo che spiega risultato, portata e limiti |
| related | Testo del collegamento e percorso interno con slash iniziale e finale |
| repo | Percorso del repository sotto github.com/daniele21 |

Usa immagini in tutti i passaggi oppure omettile in tutti. Nel secondo caso la pagina genera uno schema navigabile. Con immagini verticali verifica che il testo chiave sia chiaro anche prima dello zoom. Scrivi didascalie che descrivano l’azione e funzionino da testo alternativo.

Per aggiungere capitoli tecnici crea un file dedicato con lo stesso slug, importa ProjectLayout e passa lo slug nella proprietà project. Inserisci i capitoli nello slot predefinito. Il generatore esclude le rotte già definite. Mantieni i vecchi ID e usa titoli di livello due. Per pagine annidate come Korgis Native serve la rotta dedicata. I capitoli tecnici esistenti sono in inglese. Decisio e Local ASR mantengono le cinque fasi solo in questi capitoli.

## Articoli e ricerche

Segui [il flusso Notion](insights-publishing.md). Il template condiviso gestisce la copertina, il tempo di lettura e i comandi di lettura. Scrivi un titolo comprensibile anche fuori contesto. Controlla l’enfasi sulle ultime due parole. Il sottotitolo chiarisce perché leggere. La sintesi anticipa cosa cambia per chi deve decidere.

Per ogni misura specifica il dispositivo, il campione, il termine di confronto e il limite principale. Usa i blocchi di evidenza registrati e lascia i dati nel repository. Concludi con una decisione o un controllo pratico e un solo approfondimento prioritario. Evita promesse di accuratezza o riservatezza che il test non misura.

## Verifiche

Esegui `npm run verify`. Con Playwright e Chromium installati, servi dist su localhost alla porta 4321 ed esegui `node scripts/check-studio.mjs`. Per un sito montato in sottocartella imposta VISUAL_REVIEW_BASE_URL completo, senza slash finale. Le schermate sono in visual-review-studio. I controlli misurano geometria, colori, font e interazioni. Per il confronto visivo delle schermate serve anche la revisione umana.

Controlla i link diretti ai capitoli tecnici con `node scripts/capture-project-pages.mjs` e i grafici con `node scripts/capture-research-library.mjs`.
