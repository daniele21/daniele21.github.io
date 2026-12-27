# Segnali in dev

La sincronizzazione legge Website Articles ed Evidence Log tramite la stessa integrazione Notion in sola lettura. Condividi entrambe le origini con l'integrazione. Nelle impostazioni Actions del repository configura il secret NOTION_TOKEN e le variabili NOTION_WEBSITE_DATA_SOURCE_ID e NOTION_EVIDENCE_DATA_SOURCE_ID con gli UUID delle origini, non delle viste.

Esegui il workflow di deploy sul branch dev dopo ogni modifica, comprese le revoche. Si aggiorna anche a ogni push su dev. Una modifica su Notion da sola non avvia il deploy. Senza configurazione la build usa il file di repository, inizialmente vuoto. Se la chiamata API fallisce il deploy si interrompe e resta online l'ultima build. Controlla il log prima di considerare effettiva una revoca.

Per la verifica locale esporta le stesse tre variabili e lancia npm run signals:sync e npm run verify. Non salvare i payload completi. Il file src/data/signals.json contiene esclusivamente la proiezione pubblica. Il deploy di dev lo rigenera in memoria di lavoro senza commit.

## Pubblicazione

- L'articolo italiano deve essere già esportato e visibile sul sito con lo stesso slug. Status deve essere Approved for website o Published.
- Attiva Signal, imposta Signal editorial status su Approvato o Pubblicato e una tesi attiva. Controlla titolo breve, categoria, tesi e implicazione. Non vengono lette le note interne.
- In Evidence Log collega l'articolo. Decisione Accolta autorizza il risultato e il limite per il sito solo insieme all'approvazione del segnale. Servono Chiave, Data fonte o Registrata il e Verifica Documentata oppure Dati controllati. I riferimenti social restano esclusi. Rivedi il testo di Risultato e Limite prima di approvarlo.
- Signal featured e Signal order scelgono fino a tre schede. La home usa il risultato più recente con impatto Rafforza. Lo storico include anche limiti e controprove accettate. Le posizioni libere mantengono le domande editoriali senza misure. Le ricerche già pubblicate conservano i grafici originali.
