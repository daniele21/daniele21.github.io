# Pagine progetto | Standard Studio

Revisione del 27 dicembre 2026 sul branch dev, commit 21db1e5. Per la parte pubblica italiana questa guida completa il contratto tecnico. Il riferimento visivo è la homepage. Il capitolo tecnico conserva il proprio modello di navigazione e le ancore esistenti.

## Scegliere il template

| Template | Domanda iniziale | Visual dominante | Prova | Azione principale |
|---|---|---|---|---|
| Infrastructure | Come si integra? | Un flusso reale dalla richiesta alla risposta | Traccia, API o compatibilità verificata | Esplora il flusso |
| Product | Quale attività posso completare? | Una schermata reale con un compito riconoscibile | Esito osservabile, limiti e fallback | Guarda la demo |
| Experimental | Che differenza fa questa scelta? | Una variabile o un meccanismo isolato | Confronto riproducibile con baseline | Vedi i risultati |

Scegli il template in base alla domanda del visitatore. Conserva gli identificatori tecnici esistenti per test, link e analytics. Korgis Native può avere una narrazione Experimental e mantenere il contratto tecnico infrastructure. Korgis Server resta il riferimento per il servizio di inferenza.

## Percorso di lettura

1. **Prima schermata.** Nome e maturità accanto al marchio. Un H1 italiano su due battute con accento blu. Problema concreto, intervento in prima persona e una CTA primaria. Eventuale link secondario testuale.
2. **Meccanismo.** Un solo visual principale per domanda. Etichetta le illustrazioni concettuali. Su mobile, dopo il controllo, mantieni leggibile il contenuto che cambia.
3. **Prova.** Mostra campione, metrica, unità, configurazione e limite vicino al risultato. Fornisci valori testuali accessibili. Collega lo studio canonico. Tieni separati test con campioni diversi.
4. **Decisione.** Spiega che cosa faresti, quale risultato ti ha sorpreso e quale prova potrebbe cambiare la conclusione. Se manca la misura, dichiara che cosa resta da verificare.
5. **Approfondimento.** Metti la documentazione inglese in una sezione espandibile con lang=en. Conserva diagrammi, capitoli, link e URL storici. Apri automaticamente il capitolo raggiunto con hash. Un solo main, un solo H1, massimo cinque destinazioni primarie.
6. **Connessioni.** Collega un progetto vicino e una ricerca pertinente. Mostra le evidenze del registro solo dopo i controlli previsti da docs/signals.md. Verifica le approvazioni per ogni nuovo contenuto pubblico.

## Layout e movimento

Riusa public/brand/home.css e src/styles/home-menu.css. Mantieni il logo DM, il menu nativo, Plus Jakarta Sans per i titoli, Inter per il testo, navy #081333, blu #145bff e fondo #f6f7fa. Usa gli stessi contenitori .shell e .section della home, senza duplicare il padding sui figli. Misura il bordo della colonna testuale, distinto dal margine del logo fisso.

| Larghezza | Padding orizzontale per lato | Bordo testo nel campione |
|---|---|---|
| Fino a 365 px | 16 px | 16 px a 320 |
| 366 a 650 px | 20 px | 20 px a 390 |
| 651 a 950 px | 28 px | 28 px a 768 |
| Oltre 950 px | 48 px | 48 px a 1024, 153 px a 1440 |

Larghezza massima del contenitore 1230 px, padding compreso. Corpo leggibile da 16 px, annotazioni e numeri da 14 px. Conserva le proporzioni del marchio. I grafici mantengono scala e unità condivise anche a 320 px.

Il riferimento per il motion è src/scripts/brand-motion.js. Per la pagina di progetto adatta la scena iniziale al prodotto. Rendi visibili titolo e azione senza richiedere lo scroll. Su desktop da 1000 × 670 px usa la transizione del visual verso scala 0,81, con sine.inOut. Su schermi piccoli limita la variazione a circa 0,93. Per gli ingressi laterali usa sine.out, 85 × 16 px e scrub 0,15 su desktop, 22 × 7 px e scrub 0,12 su mobile. Lenis con lerp 0,078 e syncTouch disabilitato. Salti interni da 1,25 s, compensazione di 70 px. Non applicare due motori di scroll alla stessa pagina.

Con prefers-reduced-motion disattiva smoothing, parallax e ingressi. I dati e i controlli devono rimanere utilizzabili. Usa elementi nativi, focus visibile, stato aria-pressed e riepiloghi espandibili. Non affidare un confronto al solo colore.

## Criteri di accettazione

- Verificare 320, 390, 768, 1024 e 1440 px, menu, tastiera, contenuti estesi, link profondi e assenza di overflow orizzontale.
- Controllare le animazioni con e senza movimento ridotto. Verificare che dopo un salto la destinazione sia leggibile e non coperta dal menu.
- Verificare immagini, dati, provenienza e testi alternativi. Evitare valori inventati, percentuali prive di denominatore e promesse di produzione per prototipi.
- Eseguire npm run verify. Sotto /dev/ verificare prefissi, link e redirect. L'approvazione del mockup e il deploy sono decisioni separate.
