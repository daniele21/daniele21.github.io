# Verifica iniziale delle pagine su dev

Riferimento 21db1e5, 27 dicembre 2026. Inventario dei 30 documenti HTML della build di dev. Ho controllato lingua, layout, H1, struttura delle rotte e componenti. La prova visiva e interattiva a cinque larghezze riguarda il mockup Korgis Native. Le altre priorità derivano dalla struttura delle pagine.

## Migrazione dei progetti

| Priorità | Rotta | Template | Primo intervento |
|---|---|---|---|
| P0 | /korgis/native/ | Experimental | Valutare il mockup. Conservare graph, livello hardware, test e stato della validazione nelle sezioni tecniche. |
| P0 | /harnex/ | Infrastructure | Mostrare come un'app Android esegue un modello. Distinguere build, installazione ed esecuzione verificata. |
| P0 | /redact-guard/ | Product | Mostrare un documento fittizio prima e dopo il filtro con limiti del rilevamento. |
| P1 | /closedroom/ | Product | Mostrare il passaggio da una riunione registrata alla trascrizione e alle note locali. |
| P1 | /decisio/ | Experimental | Presentare lo stesso compito di classificazione, le differenze osservate e i limiti statistici. |
| P1 | /redact-guard-android/ | Product | Mostrare il percorso su smartphone e distinguere le funzioni verificate da quelle desktop. |
| P1 | /local-asr-server/ | Infrastructure | Mostrare il percorso da audio a trascrizione, dove restano i dati e i vincoli. |
| P2 | /aura-finance/ | Product | Dimostrare un compito con una schermata e dati fittizi. |

Queste otto pagine risultano in inglese con il layout tecnico. /korgis/ è già in italiano con Studio e capitolo tecnico. Il mockup di Native è separato dalla rotta attuale.

## Altre 21 rotte

- Cinque pagine già coerenti come base editoriale. Home, /about/, /updates/, /research/ e /updates/the-future-of-ai-is-personal/. Per l'archivio e l'articolo verificare nuovamente le card dopo l'approvazione dei primi segnali.
- Cinque ricerche in italiano con involucro diverso da Studio. /research/model-capability/, /research/inference-efficiency/, /research/privacy-anonymization/, /research/decision-benchmarks/ e /research/image-generation/. Allineare intestazione, navigazione e spaziature mantenendo ArticleShell e grafici.
- /research/model-capability/live/ è un confronto interattivo. Conservare la densità della dashboard e controllare la navigazione di ritorno.
- /templates/app/ e /templates/infrastructure/ sono esempi tecnici inglesi. Aggiornare le anteprime e aggiungere Experimental in una futura fase di implementazione.
- /connect/, /privacy/ e /thank-you/ richiedono una verifica della lingua e del percorso di ritorno. Conservare la funzione di biglietto digitale, riesaminare separatamente il testo legale.
- /pausio/ è una superficie di registrazione dedicata. Mantenerla autonoma.
- /android-local-llm-harness/, /local-llm-server/, /insights/ e /updates-preview/ sono reindirizzamenti o percorsi di compatibilità. Verificare le destinazioni senza applicare il template.

## Interventi successivi alla verifica iniziale

Le otto rotte progetto ora usano Studio. Korgis Native integra la storia sperimentale e mantiene le specifiche tecniche. Korgis Server condivide il modello infrastruttura. Le tre anteprime sono disponibili sotto /templates/. Le cinque ricerche e il confronto live condividono la navigazione Studio. I controlli responsive coprono ora anche queste pagine.

Connect mantiene il biglietto digitale in inglese. Privacy mantiene il testo legale originale. Le pagine di servizio includono il ritorno alla home. Pausio e i percorsi di compatibilità restano separati.
