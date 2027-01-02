type Step = [label: string, caption: string, image?: string];
export interface ProjectStory {
  name: string;
  kind: "app" | "infrastructure" | "experimental";
  title: [string, string];
  intro: string;
  choice: [string, string, string];
  demo: [string, string];
  steps: [Step, ...Step[]];
  cover?: number;
  assessment?: {
    status: string;
    action: string;
    badge: string;
    options: [string,string][];
    examples: string[];
    portrait?: boolean;
    review?: {
      label: string;
      items: [string,string][];
      next: [string,string];
    };
    verdict: [string,string];
    criteria: [string,string][];
    technical: string;
  };
  proof?: [string, string, string];
  repo?: string;
  related?: [string, string];
}
export const projects = {
  korgis: {
    name: "Korgis",
    kind: "infrastructure",
    repo: "local-llm-server",
    cover: 1,
    title: [
      "Cambiare modello",
      "senza rifare l’app?"
    ],
    intro: "Ho costruito Korgis per confrontare modelli sul mio Mac mantenendo un unico punto di accesso per le applicazioni.",
    choice: [
      "Dove gestire",
      "il modello?",
      "Se domani volessi cambiare motore, quante applicazioni dovrei aggiornare? È la domanda da cui sono partito. La risposta dipende da chi può gestire il servizio nel tempo."
    ],
    demo: [
      "Dal modello",
      "alla risposta."
    ],
    steps: [
      [
        "Modelli",
        "Scelgo il modello e controllo la configurazione sul Mac.",
        "local-llm-server/models-config.png"
      ],
      [
        "Chat",
        "Invio una richiesta di prova e leggo la risposta del modello selezionato.",
        "local-llm-server/chat-studio.png"
      ],
      [
        "Log",
        "Controllo cosa è successo durante l’esecuzione per isolare eventuali errori.",
        "local-llm-server/server-logs.png"
      ]
    ],
    proof: [
      "Stesso Mac.",
      "Motore diverso.",
      "In sei coppie di prove ho confrontato la velocità media di generazione. Due esecuzioni lente di DwarfStar incidono sulla differenza. Per scegliere il motore misurerei anche il tempo fino alla prima risposta."
    ],
    related: [
      "Esamina il confronto",
      "/korgis/native/"
    ],
    assessment: {
      "status": "Infrastruttura · In sviluppo",
      "action": "Esplora il flusso",
      "badge": "Un servizio locale · Più modelli",
      "options": [
        [
          "API cloud",
          "Partirei da qui per una prova veloce, se i dati possono uscire dal dispositivo. Costi e disponibilità dipendono dal fornitore."
        ],
        [
          "Modello dentro l’app",
          "Per una sola app offline può essere la strada più semplice. Ogni app deve però gestire il proprio motore."
        ],
        [
          "Servizio locale condiviso",
          "È la strada di Korgis. Le app usano la stessa interfaccia. A me resta la gestione di memoria, modelli e aggiornamenti."
        ]
      ],
      "examples": [],
      "verdict": [
        "Quando sceglierei",
        "un servizio locale."
      ],
      "criteria": [
        [
          "Lo proverei",
          "Se più applicazioni usano gli stessi modelli e devo poterli sostituire senza cambiare ogni integrazione."
        ],
        [
          "Aspetterei",
          "Se una sola applicazione copre già il bisogno e nessuno può occuparsi del servizio."
        ],
        [
          "Prima di decidere",
          "Proverei le richieste più pesanti in parallelo e misurerei memoria, attesa e qualità delle risposte."
        ]
      ],
      "technical": "Korgis riceve le richieste delle applicazioni e gestisce il ciclo di vita dei modelli. Korgis Native è uno dei motori sperimentali studiati separatamente."
    },
  },
  "korgis/native": {
    name: "Korgis Native",
    kind: "experimental",
    repo: "korgis-native",
    title: ["Più velocità o", "meno memoria?"],
    intro:
      "Korgis Native nasce da DwarfStar di Salvatore Sanfilippo (antirez). Sul Mac mini M6 da 32 GB confronto velocità e memoria di Qwen4 con llama.cpp.",
    choice: [
      "Un confronto,",
      "una variabile.",
      "Se cambio insieme modello e motore, non so a cosa attribuire il risultato. Per questo confronto due esecuzioni dello stesso modello sullo stesso hardware.",
    ],
    demo: ["Come leggo", "la prova."],
    steps: [
      ["Modello", "Uso gli stessi pesi nelle due configurazioni."],
      [
        "Motore",
        "Confronto DwarfStar e Korgis Native a coppie, sullo stesso Mac.",
      ],
      [
        "Misura",
        "Misuro i token generati al secondo. Il tempo per leggere la richiesta iniziale resta fuori da questa misura.",
      ],
    ],
    related: ["Come funziona Korgis", "/korgis/"],
  },
  closedroom: {
    name: "ClosedRoom",
    kind: "app",
    repo: "closedroom",
    cover: 1,
    title: [
      "Cosa abbiamo",
      "deciso davvero?"
    ],
    intro: "Ho costruito ClosedRoom per ritrovare una decisione tra riunioni diverse. Posso partire dalla sintesi e tornare alla conversazione in cui è nato un impegno.",
    choice: [
      "Dove cerco",
      "la conferma?",
      "Una settimana dopo una riunione può essere difficile ricordare se una proposta è stata approvata. Il punto è riuscire a ricostruire il passaggio decisivo."
    ],
    demo: ["Dalla riunione", "alle azioni."],
    steps: [
      [
        "Registra",
        "Acquisisci la conversazione dopo aver informato i partecipanti.",
        "closedroom/recording.jpg",
      ],
      [
        "Rivedi",
        "Rileggi la sintesi della riunione.",
        "closedroom/meeting-analysis.jpg",
      ],
      [
        "Azioni",
        "Controlla le attività emerse dalla discussione.",
        "closedroom/deep-dive-actions.jpg",
      ],
    ],
    proof: [
      "Una proposta",
      "o un impegno?",
      "«Potrei consegnarlo venerdì» e «Lo consegno venerdì» possono diventare la stessa attività in una sintesi. Prima di assegnarla, riascolterei quel passaggio."
    ],
    related: ["Come trascrivere in locale", "/local-asr-server/"],
    assessment: {
      "status": "Applicazione",
      "action": "Segui una decisione",
      "badge": "Analisi della riunione",
      "options": [
        [
          "Verbale manuale",
          "Per poche decisioni concordate insieme, un verbale condiviso può bastare."
        ],
        [
          "Sintesi per riunione",
          "Ritrovo rapidamente i temi discussi. Se un impegno cambia, devo sapere in quale incontro cercarlo."
        ],
        [
          "Archivio per progetto",
          "ClosedRoom raggruppa le registrazioni e le elabora in locale. Posso rivedere la conversazione prima di assegnare un’attività."
        ]
      ],
      "examples": [],
      "review": {
        "label": "Esempio di revisione",
        "items": [
          [
            "Proposta",
            "«Potrei consegnarlo venerdì, se arriva la conferma.»"
          ],
          [
            "Errore da evitare",
            "Registrare venerdì come scadenza certa e perdere la condizione."
          ],
          [
            "Verifica",
            "Cerco la conferma e verifico chi ha preso l’impegno. Se manca, tengo aperta la domanda."
          ]
        ],
        "next": [
          "RedactGuard",
          "/redact-guard/"
        ]
      },
      "verdict": [
        "Quando conserverei",
        "la conversazione."
      ],
      "criteria": [
        [
          "Dove serve",
          "Nei progetti lunghi in cui decisioni e responsabilità cambiano tra un incontro e il successivo."
        ],
        [
          "Dove mi fermerei",
          "Se non posso registrare o non serve conservare l’audio, sceglierei un verbale concordato."
        ],
        [
          "Come lo valuterei",
          "Su un campione di riunioni conterei gli impegni attribuiti per errore e il tempo necessario per ritrovare la fonte."
        ]
      ],
      "technical": "Il percorso collega registrazione, analisi e attività del progetto. Elaborare in locale richiede comunque di decidere chi può accedere ai file e quando eliminarli."
    },
  },
  "aura-finance": {
    name: "Aura Finance",
    kind: "app",
    repo: "personal-budget/tree/new-features",
    title: [
      "Quanto resta",
      "del mio budget?"
    ],
    intro: "Ho costruito Aura per vedere sul telefono quanto ho già speso e quanto posso ancora spendere per categoria. La parte difficile è capire se il totale è completo.",
    choice: [
      "Come raccolgo",
      "le spese?",
      "Una notifica racconta un pagamento. Per ricostruire il mese devo considerare anche il contante, i movimenti mancanti e le categorie sbagliate."
    ],
    demo: ["Dalle spese", "al budget."],
    steps: [
      [
        "Saldo",
        "Guarda entrate e uscite del periodo.",
        "aura-finance/aura-home.png",
      ],
      [
        "Budget",
        "Verifica quanto resta in ogni categoria.",
        "aura-finance/aura-budgets.png",
      ],
      [
        "Confronto",
        "Confronta le spese tra periodi diversi.",
        "aura-finance/aura-reports-compare.png",
      ],
    ],
    proof: [
      "Quanto pesa",
      "una spesa mancante?",
      "Immagina un budget di 300 € per la spesa. Se manca un pagamento in contanti, il margine disponibile sembra più alto di quello reale."
    ],
    related: ["Come controllo i dati in RedactGuard", "/redact-guard/"],
    assessment: {
      "status": "Applicazione personale",
      "action": "Esplora il budget",
      "badge": "Vista mensile",
      "options": [
        [
          "Registro manuale",
          "Posso annotare anche i contanti. La qualità del totale dipende dalla mia costanza."
        ],
        [
          "App della banca",
          "È il primo riferimento per verificare i movimenti di quel conto. Le categorie possono essere diverse dalle mie."
        ],
        [
          "Riepilogo sul telefono",
          "Aura organizza le spese per categoria. Tengo i dati sul dispositivo e ricontrollo le voci dubbie."
        ]
      ],
      "examples": [],
      "review": {
        "label": "Esempio illustrativo · un mese",
        "items": [
          [
            "300 € − 220 € = 80 €",
            "Margine calcolato sui movimenti registrati."
          ],
          [
            "25 € in contanti",
            "Una spesa che manca nel riepilogo."
          ],
          [
            "80 € − 25 € = 55 €",
            "Margine dopo la correzione. Sono cifre di esempio."
          ]
        ],
        "next": [
          "ClosedRoom",
          "/closedroom/"
        ]
      },
      "verdict": [
        "Quando mi fiderei",
        "del riepilogo."
      ],
      "criteria": [
        [
          "Per orientarmi",
          "Guarderei quali categorie stanno crescendo rispetto al mese precedente."
        ],
        [
          "Prima di fare acquisti",
          "Ricontrollerei i pagamenti recenti e le voci fuori categoria."
        ],
        [
          "Il test che farei",
          "Per un mese confronterei il riepilogo con i movimenti effettivi e conterei le correzioni necessarie."
        ]
      ],
      "technical": "Aura Finance è un progetto personale di gestione del budget. Le schermate mostrano saldo, categorie e confronto tra periodi.",
      "portrait": true
    },
  },
  "redact-guard": {
    name: "RedactGuard Desktop",
    kind: "app",
    repo: "redact-guard",
    cover: 1,
    title: [
      "Quali dati restano",
      "nel documento?"
    ],
    intro: "Prima di inviare un file voglio vedere cosa sto condividendo. Con RedactGuard cerco i dati personali sul computer e scelgo quali oscurare nella copia.",
    choice: [
      "Chi decide",
      "cosa oscurare?",
      "Un nome può essere anche una parola comune. In un documento destinato a un fornitore, basta un riferimento lasciato in chiaro per rendere riconoscibile una persona."
    ],
    demo: [
      "Dal file originale",
      "alla copia."
    ],
    steps: [
      [
        "Importa",
        "Apro il documento sul computer e scelgo quali categorie di dati cercare.",
        "redact-guard/redactguard-upload.jpg"
      ],
      [
        "Controlla",
        "Rileggo i passaggi segnalati nel loro contesto e decido quali oscurare.",
        "redact-guard/redactguard-review.jpg"
      ],
      [
        "Esporta",
        "Preparo una copia e verifico che le informazioni da proteggere siano state rimosse.",
        "redact-guard/redactguard-export.jpg"
      ]
    ],
    proof: [
      "Cosa sfugge",
      "al filtro?",
      "Nel test sui casi ambigui una parte dei dati resta esposta. Per questo, prima di condividere un documento, verifico anche i passaggi che il sistema non ha segnalato."
    ],
    related: [
      "Leggi metodo e limiti",
      "/research/privacy-anonymization/"
    ],
    assessment: {
      "status": "Applicazione desktop · Sperimentale",
      "action": "Guarda i tre passaggi",
      "badge": "Revisione locale · Prima dell’invio",
      "options": [
        [
          "Lettura manuale",
          "Per un testo breve posso rileggere ogni riga. Su molti documenti aumenta il rischio di saltare un dettaglio."
        ],
        [
          "Filtro automatico",
          "Applica le stesse regole a ogni documento. Un termine ambiguo può sfuggire o essere oscurato per errore."
        ],
        [
          "Filtro e revisione",
          "In RedactGuard esamino le segnalazioni e controllo anche il resto del documento prima di esportarlo."
        ]
      ],
      "examples": [],
      "verdict": [
        "Quando terrei",
        "la revisione umana."
      ],
      "criteria": [
        [
          "Dove lo userei",
          "Come supporto per esaminare documenti che devono rimanere sul computer durante l’analisi."
        ],
        [
          "Dove mi fermerei",
          "Se un solo dato esposto può causare un danno, eviterei l’invio automatico. Controllerei anche allegati e metadati."
        ],
        [
          "Prima di estenderlo",
          "Costruirei una prova con documenti rappresentativi e misurerei separatamente omissioni e oscuramenti inutili."
        ]
      ],
      "technical": "RedactGuard Desktop gestisce il documento e la revisione. Korgis esegue il modello locale. Su Android il progetto usa Harnex."
    },
  },
  "redact-guard-android": {
    name: "RedactGuard Android",
    kind: "app",
    repo: "redactguard-android",
    cover: 1,
    title: [
      "Posso oscurare i dati",
      "dal telefono?"
    ],
    intro: "Quando devo inviare un documento fuori ufficio, voglio controllare i dati personali prima di condividerlo. Con RedactGuard provo a farlo direttamente su Android.",
    choice: [
      "Dove analizzare",
      "il file?",
      "Un telefono permette di lavorare sul posto, ma ha memoria limitata e uno schermo piccolo. Per me conta anche quanto è facile accorgersi di un errore."
    ],
    demo: ["Tre passaggi", "su Android."],
    steps: [
      [
        "Importa",
        "Scegli il documento da esaminare.",
        "redact-guard-android/redactguard-android-import.svg",
      ],
      [
        "Rivedi",
        "Controlla i dati segnalati e cerca eventuali omissioni.",
        "redact-guard-android/redactguard-android-review.svg",
      ],
      [
        "Esporta",
        "Salva e ricontrolla la copia.",
        "redact-guard-android/redactguard-android-export.svg",
      ],
    ],
    proof: [
      "Cosa verificherei",
      "su Android?",
      "Il test su desktop riguarda una configurazione diversa. Per valutare il telefono ripeterei la prova su documenti rappresentativi, con il modello effettivamente installato."
    ],
    related: ["Esplora Harnex", "/harnex/"],
    assessment: {
      "status": "Prototipo",
      "action": "Segui il documento",
      "badge": "Schema della revisione",
      "options": [
        [
          "Aspettare il computer",
          "Per documenti lunghi o impaginazioni complesse preferisco uno schermo più grande."
        ],
        [
          "Usare un servizio remoto",
          "Il telefono svolge meno calcoli. Devo prima valutare se posso trasferire il documento."
        ],
        [
          "Analisi sul telefono",
          "RedactGuard usa Harnex per eseguire il modello locale. La revisione e la scelta di cosa oscurare restano nell’app."
        ]
      ],
      "examples": [],
      "review": {
        "label": "Controlli prima dell’invio",
        "items": [
          [
            "Documento originale",
            "Controllo che tutte le pagine e i campi rilevanti siano stati letti."
          ],
          [
            "Segnalazioni",
            "Cerco anche dati che il modello potrebbe aver ignorato."
          ],
          [
            "Copia esportata",
            "Riapro la copia e verifico che il testo da rimuovere non sia recuperabile."
          ]
        ],
        "next": [
          "RedactGuard Desktop",
          "/redact-guard/"
        ]
      },
      "verdict": [
        "Quando userei",
        "il telefono."
      ],
      "criteria": [
        [
          "Sul posto",
          "Per una prima revisione di un documento breve, se posso controllare ogni passaggio."
        ],
        [
          "Quando aspetterei",
          "Se non riesco a leggere bene una tabella o una scansione, rimando l’invio."
        ],
        [
          "Prima di estendere l’uso",
          "Misurerei omissioni, tempo di revisione e memoria sul dispositivo meno potente previsto."
        ]
      ],
      "technical": "Le tre illustrazioni descrivono il flusso del prototipo. RedactGuard gestisce il documento e Harnex fornisce il motore locale."
    },
  },
  harnex: {
    name: "Harnex",
    kind: "infrastructure",
    repo: "harnex",
    title: [
      "Un modello AI",
      "per più app?"
    ],
    intro: "Ho costruito Harnex per usare lo stesso modello da più app Android. La scelta è dove gestire il motore e chi si occupa di aggiornarlo.",
    choice: [
      "Dove vive",
      "il motore?",
      "Se due app devono leggere un testo, posso integrare il modello due volte oppure affidarne la gestione a un servizio sul telefono."
    ],
    demo: ["Dentro", "Harnex."],
    steps: [
      [
        "Modelli",
        "Controlla quali modelli sono disponibili sul telefono.",
        "harness/harness-models.png",
      ],
      [
        "Impostazioni",
        "Configura il servizio locale.",
        "harness/harness-settings.png",
      ],
      [
        "Diagnostica",
        "Verifica lo stato del servizio.",
        "harness/harness-diagnostics.png",
      ],
    ],
    proof: [
      "Cosa succede",
      "se il servizio si ferma?",
      "RedactGuard Android usa Harnex per analizzare i documenti. È un caso di integrazione concreto. Prima di aggiungere una seconda app verificherei come si comportano insieme."
    ],
    related: ["Vedi RedactGuard Android", "/redact-guard-android/"],
    assessment: {
      "status": "Infrastruttura Android",
      "action": "Esplora il servizio",
      "badge": "Modelli sul dispositivo",
      "options": [
        [
          "Motore in ogni app",
          "Ogni app funziona in autonomia. Un aggiornamento del motore richiede una nuova verifica per ciascuna app."
        ],
        [
          "Servizio remoto",
          "Il telefono sostiene meno lavoro. Devo però poter inviare i dati al servizio e contare sulla connessione."
        ],
        [
          "Servizio sul dispositivo",
          "Harnex centralizza la gestione dei modelli. Le app devono sapere come reagire se il servizio non è pronto."
        ]
      ],
      "examples": [],
      "review": {
        "label": "Prova su un telefono reale",
        "items": [
          [
            "Avvio a freddo",
            "Cronometrerei la prima risposta dopo il riavvio del servizio."
          ],
          [
            "Due richieste insieme",
            "Misurerei attesa e memoria con entrambe le app attive."
          ],
          [
            "Modello assente",
            "Controllerei che ogni app spieghi come riprendere il lavoro."
          ]
        ],
        "next": [
          "Korgis",
          "/korgis/"
        ]
      },
      "verdict": [
        "Quando condividerei",
        "il modello."
      ],
      "criteria": [
        [
          "Un buon motivo",
          "Due app sullo stesso telefono usano spesso lo stesso modello e devono funzionare senza rete."
        ],
        [
          "Quando eviterei il servizio",
          "Per una sola funzione semplice, integrare il motore direttamente può ridurre le dipendenze."
        ],
        [
          "Il mio criterio",
          "Confronterei spazio occupato e attesa sul telefono meno potente che intendo supportare."
        ]
      ],
      "technical": "Harnex gestisce il modello e la diagnostica su Android. La singola app resta responsabile del flusso di lavoro e degli errori mostrati alla persona.",
      "portrait": true
    },
  },
  decisio: {
    name: "Decisio",
    kind: "experimental",
    repo: "decisio",
    title: [
      "Quanto costa",
      "ripetere le regole?"
    ],
    intro: "Per smistare cento richieste devo applicare cento volte gli stessi criteri. Con Decisio studio quanta elaborazione posso riutilizzare senza cambiare la decisione.",
    choice: [
      "Quale parte",
      "rimane uguale?",
      "Pensa a una coda di assistenza. A ogni messaggio cambiano le parole del cliente. Le categorie e le regole per assegnarle possono restare identiche."
    ],
    demo: [
      "Una coda.",
      "Tre richieste."
    ],
    steps: [
      [
        "Caso 1",
        "Mi avete addebitato due volte la stessa fattura."
      ],
      [
        "Caso 2",
        "Non ricevo il codice per entrare nel mio account."
      ],
      [
        "Caso 3",
        "Vorrei modificare il piano dal prossimo mese."
      ]
    ],
    proof: [
      "Quante volte leggo",
      "le stesse istruzioni?",
      "Sposta il cursore. Il calcolo ipotizza una preparazione iniziale e il riuso perfetto della parte comune. Ogni messaggio richiede comunque una nuova valutazione."
    ],
    related: [
      "Approfondisci la valutazione dei modelli",
      "/research/model-capability/"
    ],
    assessment: {
      "status": "Esperimento · Inferenza locale",
      "action": "Simula il riuso",
      "badge": "",
      "options": [
        [
          "Regole esplicite",
          "Se un codice identifica già il reparto, userei una regola deterministica. Eviterei del tutto il modello."
        ],
        [
          "Istruzioni complete",
          "Rielaboro ogni volta regole e messaggio. È il riferimento con cui confrontare le altre soluzioni."
        ],
        [
          "Stato riutilizzabile",
          "Con Decisio preparo la parte comune una volta e la riuso solo finché modello e istruzioni rimangono compatibili."
        ]
      ],
      "examples": [
        "Fatturazione",
        "Accesso",
        "Abbonamento"
      ],
      "verdict": [
        "Prima la qualità.",
        "Poi il tempo."
      ],
      "criteria": [
        [
          "Proverei il riuso",
          "Quando molte richieste consecutive condividono istruzioni lunghe e stabili."
        ],
        [
          "Ripartirei da zero",
          "Quando cambiano le regole o il modello. Uno stato precedente può portare a una decisione sbagliata."
        ],
        [
          "La prova decisiva",
          "Sugli stessi casi confronterei categorie assegnate, errori e latenza con e senza riuso. Prima di adottarlo vorrei sapere quali errori introduce."
        ]
      ],
      "technical": "Il prototipo usa llama.cpp e modelli GGUF. Riutilizza lo stato del prefisso compatibile e verifica i vincoli sull’azione restituita. I tre casi sono esempi costruiti per spiegare il meccanismo."
    },
  },
  "local-asr-server": {
    name: "Local ASR Server",
    kind: "infrastructure",
    title: [
      "Dove finisce la voce",
      "quando la trascrivi?"
    ],
    intro: "Ho progettato un servizio per trascrivere l’audio su una macchina che controllo. Così posso scegliere dove elaborare la voce e quali applicazioni ricevono il testo.",
    choice: [
      "Chi elabora",
      "la registrazione?",
      "Una nota vocale e una riunione richiedono entrambe una trascrizione. Cambiano la durata, il numero di persone e le conseguenze di una parola sbagliata."
    ],
    demo: ["Dalla voce", "al testo."],
    steps: [
      [
        "Audio",
        "L’app raccoglie la registrazione e la passa al servizio configurato.",
      ],
      ["Trascrizione", "Il motore elabora la voce sulla macchina scelta."],
      ["Testo", "L’app può usare il testo per la ricerca o la sintesi."],
    ],
    proof: [
      "Quanto costa",
      "una parola sbagliata?",
      "La frase «non inviare il contratto» cambia significato se manca una sola parola. Per questo misurerei anche gli errori che cambiano una decisione."
    ],
    related: ["Vedi il caso di ClosedRoom", "/closedroom/"],
    assessment: {
      "status": "Infrastruttura",
      "action": "Esplora il percorso",
      "badge": "",
      "options": [
        [
          "Sul dispositivo",
          "Per una nota breve proverei prima il motore disponibile sul telefono."
        ],
        [
          "Servizio esterno",
          "Può semplificare la gestione. Verificherei dove vengono inviati e conservati audio e testo."
        ],
        [
          "Server locale",
          "Più app possono usare lo stesso motore. Devo gestire accessi, disponibilità e cancellazione dei file."
        ]
      ],
      "examples": [],
      "review": {
        "label": "Protocollo di prova proposto",
        "items": [
          [
            "Campione",
            "Includerei nomi propri, negazioni, rumore e voci sovrapposte."
          ],
          [
            "Confronto",
            "Userei una trascrizione verificata da una persona come riferimento."
          ],
          [
            "Limite attuale",
            "Per questo scenario non ho ancora pubblicato misure di accuratezza."
          ]
        ],
        "next": [
          "Harnex",
          "/harnex/"
        ]
      },
      "verdict": [
        "Quando sceglierei",
        "un server locale."
      ],
      "criteria": [
        [
          "Lo proverei",
          "Se più applicazioni devono trascrivere audio senza inviarlo a un fornitore esterno."
        ],
        [
          "Quando lo eviterei",
          "Per una singola app che funziona già bene sul dispositivo, un server aggiunge manutenzione."
        ],
        [
          "Prima di adottarlo",
          "Misurerei il tempo per ottenere un testo corretto, compresa la revisione umana."
        ]
      ],
      "technical": "Il servizio converte la voce in testo. Spetta all’applicazione che lo usa decidere come cercare, sintetizzare o conservare la trascrizione."
    },
  },
} satisfies Record<string, ProjectStory>;
export type ProjectId = keyof typeof projects;
