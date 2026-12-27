# Segnali in dev

La modalità REST opzionale legge Website Articles ed Evidence Log tramite la stessa integrazione Notion in sola lettura. Condividi entrambe le origini con l'integrazione. Nelle impostazioni Actions del repository configura il secret NOTION_TOKEN e le variabili NOTION_WEBSITE_DATA_SOURCE_ID e NOTION_EVIDENCE_DATA_SOURCE_ID con gli UUID delle origini, non delle viste.

Se usi la modalità REST, esegui il workflow di deploy sul branch dev dopo ogni modifica, comprese le revoche. Si aggiorna anche a ogni push su dev. Una modifica su Notion da sola non avvia il deploy. Senza configurazione REST la build usa lo snapshot del repository, aggiornato dalla sincronizzazione giornaliera tramite connettori. Se la chiamata API fallisce il deploy si interrompe e resta online l'ultima build. Controlla il log prima di considerare effettiva una revoca.

Per la verifica locale della modalità REST esporta le stesse tre variabili e lancia npm run signals:sync e npm run verify. Non salvare i payload completi. Il file src/data/signals.json contiene esclusivamente la proiezione pubblica. Il deploy di dev lo rigenera in memoria di lavoro senza commit.

## Pubblicazione

- L'articolo italiano deve essere già esportato e visibile sul sito con lo stesso slug. Status deve essere Approved for website o Published.
- Attiva Signal, imposta Signal editorial status su Approvato o Pubblicato e una tesi attiva. Controlla titolo breve, categoria, tesi e implicazione. Non vengono lette le note interne.
- In Evidence Log collega l'articolo. Decisione Accolta autorizza il risultato e il limite per il sito solo insieme all'approvazione del segnale. Servono Chiave, Data fonte o Registrata il e Verifica Documentata oppure Dati controllati. I riferimenti social restano esclusi. Rivedi il testo di Risultato e Limite prima di approvarlo.
- Signal featured e Signal order scelgono fino a tre schede. La home usa il risultato più recente con impatto Rafforza. Lo storico include anche limiti e controprove accettate. Le posizioni libere mantengono le domande editoriali senza misure. Le ricerche già pubblicate conservano i grafici originali.

## Sincronizzazione operativa tramite connettori

La modalità attiva su dev usa i connettori Notion e GitHub già autorizzati, con una sincronizzazione giornaliera separata dalla revisione editoriale settimanale. Non richiede token Notion nel repository. La modalità REST descritta sopra resta opzionale.
- Origine articoli: collection://437b6061-c38a-81de-86d7-000bf804ca6d.
- Origine evidenze: collection://443b6061-c38a-8197-8d1d-000b9d293e60.
- Leggere tutte le righe attive con tutte le proprietà e completare la paginazione. Il file privato di ciascuna risposta deve contenere results e has_more=false. Se la lettura è incompleta o lo schema è incompatibile, interrompere e avvisare.
- Eseguire `node scripts/sync-signals-connector.mjs ARTICOLI.json EVIDENZE.json` in un ambiente temporaneo sullo stesso codice di dev. Entrambe le modalità condividono la funzione project. Non committare i dati grezzi. Confrontare il JSON pubblico con src/data/signals.json e avviare npm run verify prima di qualsiasi modifica.
- Solo in presenza di variazioni, committare il file pubblico su dev con controllo della revisione di partenza. Attendere il workflow di deploy e verificare la pagina pubblicata e le eventuali revoche. Non scrivere su master o gh-pages. Se non cambia nulla, nessun deploy.
- La revisione editoriale propone nuove evidenze con Decisione Da valutare. La sincronizzazione non cambia mai uno stato di approvazione. Anche la revoca elimina la riga dallo snapshot successivo.
