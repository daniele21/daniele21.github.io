export const perspectives = [
 {
 before: [
  [
    "Cosa è cambiato sul computer che usi già",
    "Fino a poco tempo fa, davanti a un progetto del genere avrei cominciato dal prezzo per richiesta di un servizio esterno. Oggi la prima domanda che farei al responsabile IT è diversa. **Quali macchine restano accese dopo la chiusura degli uffici?** Potremmo avere già a disposizione una finestra di otto ore per fare una prova.",
    "Ci sono due ragioni per tentare. Su un Mac con memoria unificata, processore e GPU possono accedere allo stesso insieme di memoria. E sono disponibili famiglie di modelli con pesi scaricabili in diverse dimensioni. Google, per esempio, documenta versioni di Gemma 3 da 1, 4, 12 e 27 miliardi di parametri. Posso iniziare dalla versione che entra sulla macchina disponibile e vedere quali rapporti fatica a interpretare.",
    "Google · Scheda tecnica di Gemma 3",
    "https://ai.google.dev/gemma/docs/core/model_card_3"
  ],
  [
    "La decisione che prenderei prima di comprare",
    "Chiederei a chi prepara la lista di mostrarmi **l’ultimo richiamo dimenticato**. Il tecnico aveva scritto “ripassare dopo la consegna” invece di “richiamare”? La scadenza era in un allegato? Se il sistema riceve soltanto il testo principale, anche una macchina molto più potente continuerà a ignorare quell’allegato. È un problema che risolverei prima di confrontare i preventivi."
  ]
],
 after: [
  [
    "Il costo che si nasconde nelle correzioni",
    "Facciamo un conto ipotetico. Su 200 rapporti, un sistema ne lascia 20 da verificare. Un altro ne lascia 5. Con due minuti per controllo, ballano trenta minuti di lavoro al giorno. Su venti giornate sono **dieci ore**.\nQuanto valgono per chi apre l’ufficio alle otto e deve assegnare i primi interventi?",
    "Questo calcolo presuppone che i casi da rivedere siano riconoscibili.\nPer scoprire un richiamo perso in silenzio controllerei anche un campione delle pratiche che il sistema dà per chiuse. Terrei separati i costi della revisione e le conseguenze di un intervento mancato.",
    "Per fare i conti sul serio, dividerei la spesa mensile per il numero di pratiche corrette entro la scadenza. Includerei energia, manutenzione, tempo del personale e quota di eventuali acquisti. Per un servizio esterno aggiungerei consumo, integrazione e gestione dei dati. Sul Mac ho misurato memoria e tempi. Il risparmio economico resta da verificare."
  ],
  [
    "Cosa terrei vicino e cosa sposterei",
    "Inizierei estraendo dal rapporto sul dispositivo tre campi, per esempio numero della pratica, azione richiesta e scadenza. Per incrociare gli interventi di più filiali userei il gestionale condiviso. Se un rapporto ambiguo richiedesse una seconda lettura, invierei a un servizio autorizzato solo il passaggio necessario, quando le condizioni lo consentono. Altrimenti lo affiderei alla persona di turno.",
    "Un esempio di questa divisione esiste già nei prodotti consumer. Apple descrive come Apple Intelligence possa affidare alcune richieste complesse a modelli più grandi tramite Private Cloud Compute. È una scelta di progettazione interessante anche per chi gestisce un’azienda. Bisogna decidere in anticipo **quali richieste possono uscire dal dispositivo** e quali devono fermarsi.",
    "Apple Security Research · Private Cloud Compute",
    "https://security.apple.com/blog/private-cloud-compute/"
  ],
  [
    "Cosa tengo d’occhio",
    "Mi aspetto che il primo cambiamento si veda nelle operazioni ripetitive integrate nei software che usiamo già. Un segnale concreto sarebbe poter completare la lista anche senza connessione e sincronizzarla al mattino.\nIl secondo sarebbe riuscire a farlo durante il picco di fine mese, senza comprare macchine dedicate per ogni sede. Sono le due prove che chiederei nella prossima demo."
  ]
],
 chart: "Quanto lavoro rimane al team?",
 chartCaption: "Esempio ipotetico su 200 rapporti. Ogni sfera vale una pratica da controllare per due minuti.",
 rows: [
  [
    "20 verifiche",
    "40 minuti"
  ],
  [
    "5 verifiche",
    "10 minuti"
  ]
],
 slug:'ai-locale', category:'Strategia', source:'inference-efficiency',
 headline:'Il futuro dell’AI sarà sempre più locale?',
 action:'Partirei dal lavoro che ripeti ogni giorno. Quanto riusciresti a fare sul computer che hai già?',
 intro:'Penso che sempre più aziende terranno vicino ai propri dati **le operazioni frequenti e prevedibili**. Per capire se conviene, partirei da una sola attività.',
 example:'Immagina di ricevere duecento rapporti di intervento a fine giornata. Domani mattina vuoi sapere quali clienti richiamare. Hai tutta la notte per preparare la lista. Se invece un tecnico sta aspettando istruzioni davanti a un impianto fermo, anche mezzo minuto pesa.',
 labels:['Sul dispositivo','Sul server interno','Nel cloud'],
 caption:'La stessa richiesta può seguire percorsi diversi. La scelta dipende da dove sono i dati, da chi può accedervi e da quanto tempo hai.',
 finding:'Il margine che ho trovato sul mio Mac',
 evidence:'Sul Mac mini M6 da 32 GiB ho eseguito Qwen 4 da un file di 61,7 GiB. Il motore recupera dal disco le parti del modello che servono di volta in volta. La configurazione Static2 ha **ridotto il picco di memoria del processo del 52–62%** rispetto a llama.cpp.\nPer generare 512 token di codice ho aspettato circa **49 secondi invece di 22**.',
 meaning:'Per la lista del mattino accetterei un’elaborazione più lenta se lasciasse il computer libero per il resto del lavoro. La prova sul codice mostra il compromesso. Per sapere quanti rapporti riesco a elaborare in una notte devo ancora provarli.',
 decision:'Prima di chiedere un preventivo',
 steps:['**Prendi i rapporti** di una giornata già conclusa e la lista validata dal team.','**Esegui la prova** sul computer abituale, con le applicazioni che usi aperte.','**Conta le pratiche corrette** entro la scadenza, i richiami persi e i minuti di revisione.'],
 limit:'Cambierei scelta se **le correzioni assorbissero il tempo risparmiato** o se la coda crescesse ogni giorno. A quel punto confronterei un server condiviso e un servizio cloud autorizzato sullo stesso carico.',
 links:['inference-efficiency','the-future-of-ai-is-personal']
 },
 {
 before: [
  [
    "Quanto è diventato bravo un modello piccolo?",
    "Per anni, se un modello sbagliava un compito difficile, provare la versione più grande era una scorciatoia ragionevole. Oggi guarderei anche quando è stata addestrata quella più piccola. La soglia di prestazioni che ieri richiedeva una macchina importante può diventare accessibile alla generazione successiva.",
    "Lo Stanford AI Index 2025 lo mostra con MMLU, una prova di conoscenze su più materie. Nel 2022 il modello più piccolo sopra il 60% era PaLM, con **540 miliardi di parametri**.\nNel 2024 Phi-3-mini superava quella soglia con **3,8 miliardi**. Il dato riguarda una soglia precisa su quel test. Per capire una contestazione scritta in italiano serve un’altra verifica.",
    "Stanford HAI · AI Index 2025, Technical Performance",
    "https://hai.stanford.edu/ai-index/2025-ai-index-report/technical-performance"
  ],
  [
    "Che cosa può imparare il piccolo dal grande",
    "Una strada è la **distillazione**. Immagina di far preparare a un esperto molti esempi risolti e di usarli per allenare un collega su un lavoro circoscritto. DeepSeek ha pubblicato sei modelli basati su Qwen e Llama che hanno appreso da esempi generati con R1. Il modello più grande può quindi essere utile anche se alla fine della giornata nessun cliente gli invia direttamente una domanda.",
    "Per il nostro servizio clienti raccoglierei anche i casi in cui un operatore ha corretto la classificazione. Sono preziosi perché mostrano quali distinzioni contano in quella specifica azienda. Ne terrei una parte fuori dall’addestramento, così da poter verificare se il sistema sa affrontare messaggi mai visti.",
    "DeepSeek · Modelli distillati da R1",
    "https://github.com/deepseek-ai/DeepSeek-R1"
  ]
],
 after: [
  [
    "E se gli dessi più tempo per pensare?",
    "Ho provato anche a lasciare invariato il modello e a cambiare il livello di ragionamento. Su Advanced v1, una prova separata con 300 casi più articolati, Qwen 4 Low ha dato 270 risposte corrette. **Con XHigh sono scese a 254.** La mediana dei tempi è salita da 26,7 a 40,8 secondi.",
    "L’errore che eviterei è attivare il massimo livello per tutte le richieste importanti. Prima guarderei i casi risolti soltanto con più tempo e quelli che invece peggiorano.\nSe il problema è una fattura mancante, il passo utile è recuperarla. Un ragionamento più lungo sugli stessi dati lascia intatta la lacuna."
  ],
  [
    "Chi decide quando chiamare il modello più potente?",
    "Il gruppo di ricerca di RouteLLM ha studiato come scegliere tra due modelli usando preferenze umane raccolte su risposte precedenti. Questa scelta automatica viene chiamata routing. Per un responsabile di prodotto la domanda è **quanto spesso il sistema sbagli proprio quando sarebbe necessario chiedere aiuto**.",
    "Pensiamo alla frase “ho pagato ieri”. Sembra facile da classificare. Se però la pratica è già passata al recupero crediti, il costo di un errore cambia. Inserirei nel percorso una regola che legge lo stato della pratica e richiede una verifica umana prima di procedere. La lunghezza del messaggio da sola non rivela il rischio.",
    "RouteLLM · Studio sulla scelta del modello per richiesta",
    "https://arxiv.org/abs/2406.18665"
  ],
  [
    "Come capire se due modelli valgono la complessità",
    "Per una settimana farei girare la selezione automatica in parallelo al processo abituale, **senza farle eseguire azioni**. Misurerei quanti casi critici ha inviato al percorso più economico, quanto tempo costa passare da un modello all’altro e quante correzioni restano agli operatori.\nIl mio benchmark confronta le singole configurazioni. Il beneficio di combinarle va ancora dimostrato sul flusso completo."
  ]
],
 chart: "Quante risposte corrette ho ottenuto?",
 chartCaption: "Core v3. Ogni linea va dallo 0 al 100% di risposte corrette. La sfera chiara indica Qwen 3.5 9B, quella blu Qwen 4 35B.",
 rows: [
  [
    "Intenti",
    "70,1% → 73,4%"
  ],
  [
    "Matematica",
    "52,5% → 82,5%"
  ]
],
 slug:'dimensioni-modelli',category:'Tecnologia',source:'model-capability',
 headline:'Abbiamo ancora bisogno di modelli sempre più grandi?',
 action:'Prima di scegliere il modello, identifica l’errore che costa di più al tuo team.',
 intro:'Terrei **il modello più semplice che supera la prova più importante per il cliente**. Riservare più potenza ai casi difficili ha senso solo se sappiamo riconoscerli in tempo.',
 example:'Un cliente scrive che ha già pagato e continua a ricevere solleciti. Assegnare la mail all’amministrazione richiede di capire il motivo del messaggio. Stabilire se sospendere il sollecito richiede di verificare fatture, scadenze e pagamenti. Un solo ticket contiene **due decisioni con conseguenze diverse**.',
 labels:['Capire la richiesta','Verificare i conti','Autorizzare'],
 caption:'Le tre decisioni di una pratica. Per smistare può bastare un suggerimento. Per cambiare un saldo servono dati verificati e regole esplicite.',
 finding:'Dove ho trovato il vantaggio più grande',
 evidence:'Su Core v3 ho confrontato Qwen 3.5 9B con ragionamento disattivato e Qwen 4 35B con livello Low.\nNel riconoscimento delle richieste sono passato **da 108 a 113 risposte corrette su 154**. Nei problemi matematici **da 21 a 33 su 40**.',
 meaning:'Per quei cinque messaggi in più il tempo mediano è passato **da 1,18 a 12,92 secondi**. Li esaminerei uno per uno. Potrebbero valere l’attesa se evitassero di perdere un reclamo urgente.\nCambiano anche architettura, motore e ragionamento, quindi il vantaggio osservato riguarda le configurazioni complete.',
 decision:'La prova da fare con chi segue i clienti',
 steps:['**Scegli pratiche già risolte**, includendo i casi rari che possono provocare un danno.','Fai valutare le risposte **senza mostrare il nome del modello**. Segna quali errori avrebbero cambiato la decisione.','**Misura quanto tempo serve** per chiudere la pratica, incluse le verifiche di chi la gestisce.'],
 limit:'Userei il modello più grande anche sui casi semplici se distinguere i casi difficili fosse troppo inaffidabile e gli errori evitati giustificassero l’attesa. È una verifica da fare prima di introdurre un secondo modello.',
 links:['modello-ai-piu-grande','model-capability']
 },
 {
 before: [
  [
    "La copia che dimentichiamo di controllare",
    "Quando preparo un riepilogo di riunione penso subito al file audio. Mi viene meno spontaneo pensare al titolo dell’appuntamento, **all’elenco degli invitati** o alla frase che finirà nella notifica sul telefono di un collega. Eppure “Revisione offerta cliente Rossi” può già dire molto a chi vede lo schermo.",
    "Con ClosedRoom raccolgo le registrazioni per progetto e le elaboro in locale. Posso tornare al punto della conversazione da cui è nata una decisione. Questa possibilità mi è utile anche per controllare una sintesi prima di condividerla. Chi riceve l’elenco delle azioni potrebbe avere bisogno di sapere soltanto che deve aggiornare un preventivo entro venerdì."
  ],
  [
    "Tre domande che farei a un fornitore",
    "Dove viene elaborato il testo? **Quanto tempo ne resta una copia?** Può essere usato per addestrare un modello? Sono domande diverse.\nPer esempio, OpenAI dichiara che i dati inviati alle sue API sono **esclusi dall’addestramento salvo adesione esplicita**. La documentazione distingue però anche i registri per il monitoraggio degli abusi e le informazioni salvate da alcune funzioni per mantenere lo stato dell’applicazione.",
    "I registri possono contenere parti delle richieste e delle risposte.\nLa durata predefinita indicata è **fino a trenta giorni**, con eccezioni specificate dal fornitore.\nPer decidere controllerei la funzione realmente utilizzata, le impostazioni del progetto e le condizioni applicabili. Estendere quelle indicazioni a qualsiasi prodotto di chat sarebbe un errore.",
    "OpenAI · Controlli sui dati delle API",
    "https://developers.openai.com/api/docs/guides/your-data"
  ]
],
 after: [
  [
    "Cosa controllerei anche su un computer scollegato",
    "Un assistente può generare il testo sul portatile e usare un servizio esterno per cercare sul web. Ollama, per esempio, documenta una configurazione che disabilita le funzioni cloud. Chiederei di vedere quale modello è stato selezionato e quali strumenti può richiamare l’applicazione che gli sta davanti.",
    "Poi chiederei al team IT una prova con dati inventati e riconoscibili. Eseguirei la stessa operazione con e senza connessione. **Al ripristino della rete** controllerei se partono sincronizzazioni rimaste in attesa. Se vedo una connessione verso l’esterno, voglio capire che cosa contiene prima di concludere che sia stato inviato il documento.",
    "Ollama · Funzionamento locale e funzioni cloud",
    "https://docs.ollama.com/faq"
  ],
  [
    "Il registro che chiederei di vedere",
    "Supponiamo che l’invio di una sintesi fallisca. Per capire il problema può bastare un codice di errore con data e ora. Se invece il sistema salva la richiesta completa, **chi ha accesso alla diagnostica** potrebbe leggere anche il verbale. Chiederei una dimostrazione di cosa vedono l’assistenza interna e il fornitore quando aprono quella segnalazione.",
    "Farei poi una prova di uscita dal servizio. Esporterei un progetto di test, controllerei che sia leggibile senza il software originale e chiederei come vengono gestite le copie di sicurezza dopo la cancellazione. È un modo pratico per capire quanto dipendiamo dal fornitore prima di affidargli anni di riunioni."
  ],
  [
    "Che cosa mi aspetto dai prossimi strumenti",
    "Per me il segnale più utile sarà trovare, accanto al tasto di invio, **un’anteprima di ciò che lascia il dispositivo**, con la destinazione e il motivo. Se un servizio esterno offre controlli verificabili e il processo interno dissemina copie in cartelle condivise, prenderei seriamente in considerazione il primo. La scelta dipende dal percorso completo del documento."
  ]
],
 chart: "Chi deve vedere che cosa?",
 chartCaption: "Esempio di una riunione. Per ogni destinatario sceglierei il contenuto minimo utile prima dell’invio.",
 rows: [
  [
    "Gruppo di progetto",
    "Verbale verificato"
  ],
  [
    "Responsabile attività",
    "Azione e scadenza"
  ],
  [
    "Assistenza tecnica",
    "Codice di errore"
  ]
],
 slug:'controllo-dei-dati',category:'Privacy',source:'privacy-anonymization',
 headline:'Chi controlla davvero i dati che affidiamo all’AI?',
 action:'Segui un documento fino a destinazione. Quali dettagli restano leggibili dopo il filtro?',
 intro:'Per valutare quanto controllo ho sui dati chiedo al team di mostrarmi **il testo esatto che riceve il destinatario**. È lì che spesso cambia la conversazione.',
 example:'«La responsabile dell’unica farmacia del paese ha chiesto un rimborso». Ho inventato questa frase per una ragione. Non contiene un nome, un indirizzo o un telefono. Eppure, a chi conosce quel paese potrebbe bastare per capire di chi sto parlando.',
 labels:['Documento','Filtro locale','Testo condiviso'],
 caption:'Il punto da controllare è a destra del filtro. Il destinatario può combinare ciò che resta nel testo con informazioni che conosce già.',
 finding:'Che cosa resta dopo il filtro',
 evidence:'In una prova di RedactGuard sul dataset Ambiguous PII ho misurato un **tasso di esposizione residua di sistema del 32,9%**. È il risultato di quella specifica esecuzione.\nNon significa che una persona su tre sia stata identificata o che un documento su tre sia uscito dal computer.',
 meaning:'Elaborare il testo in locale mi permette di decidere cosa inviare al passaggio successivo. Se poi copio il risultato in un servizio esterno, devo verificare anche **la copia condivisa**. Nel caso della farmacia, per classificare la richiesta potrebbe bastare «richiesta di rimborso».',
 decision:'La verifica da fare prima di condividere',
 steps:['Definisci **quali informazioni servono** al destinatario per svolgere il compito.','**Usa casi sintetici** con ruoli rari, luoghi e date. Confronta originale e testo in uscita.','**Controlla anche allegati e registri**. Se resta un dettaglio identificativo superfluo, sospendi l’invio e rivedi il passaggio.'],
 limit:'Automatizzerei l’invio solo dopo aver verificato il flusso completo su esempi rappresentativi e concordato chi gestisce i casi dubbi. Una nuova destinazione o un nuovo tipo di documento richiedono un’altra prova.',
 links:['privacy-anonymization','the-future-of-ai-is-personal']
 }
];
