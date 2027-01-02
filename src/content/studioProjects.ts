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
    title: ["Più veloce di", "llama.cpp?"],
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
    title: ["Cosa abbiamo deciso", "in riunione?"],
    intro:
      "Quando un progetto dura mesi, ricordare dove è stata presa una decisione diventa difficile. Con ClosedRoom posso tornare alle conversazioni del progetto e rivederne i passaggi chiave.",
    choice: [
      "Riunioni diverse,",
      "un solo progetto.",
      "Raccolgo le registrazioni per progetto e le elaboro in locale. Posso partire dalla sintesi e tornare alla singola riunione per controllare un dettaglio.",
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
      "Prima di assegnare",
      "un’attività.",
      "Controlla chi ha preso l’impegno e la scadenza nella conversazione originale. Una proposta e una decisione possono suonare molto simili in una sintesi.",
    ],
    related: ["Come trascrivere in locale", "/local-asr-server/"],
  },
  "aura-finance": {
    name: "Aura Finance",
    kind: "app",
    repo: "personal-budget/tree/new-features",
    title: ["Quanto mi resta", "questo mese?"],
    intro:
      "Ho costruito Aura per vedere insieme le spese già sostenute e il budget che mi resta, tenendo i dati sul telefono.",
    choice: [
      "Dal singolo pagamento",
      "al quadro del mese.",
      "Una notifica racconta una spesa. Raggruppando i movimenti per categoria posso vedere dove sto superando il budget e correggere le voci classificate male.",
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
      "Cosa manca",
      "al totale?",
      "Un pagamento in contanti o una notifica persa cambiano il risultato. Prima di usare il saldo per pianificare una spesa, controllo i movimenti registrati.",
    ],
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
    title: ["Un documento da inviare", "dal telefono."],
    intro:
      "Se devo condividere un documento mentre sono fuori casa, voglio poter controllare i dati personali direttamente su Android.",
    choice: [
      "Il documento nell’app,",
      "il modello sul telefono.",
      "RedactGuard gestisce il file e la revisione. Per eseguire il modello sul dispositivo si appoggia a Harnex.",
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
      "Funziona sul",
      "mio telefono?",
      "Memoria disponibile e modello installato incidono sul risultato. Le misure ottenute su desktop non descrivono le prestazioni del telefono.",
    ],
    related: ["Esplora Harnex", "/harnex/"],
  },
  harnex: {
    name: "Harnex",
    kind: "infrastructure",
    repo: "harnex",
    title: ["E se due app usassero", "la stessa AI?"],
    intro:
      "Con Harnex posso far usare a più app Android un modello installato sul telefono, senza integrare un motore diverso in ogni app.",
    choice: [
      "Un solo punto",
      "per gestire i modelli.",
      "L’app invia una richiesta. Harnex gestisce il modello e restituisce il risultato. Per capire dove nasce un problema posso controllare lo stato del motore separatamente.",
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
      "Chi lo usa",
      "oggi?",
      "RedactGuard Android si appoggia a Harnex per analizzare i documenti. È un esempio concreto di integrazione. Prestazioni e compatibilità vanno verificate su ciascun dispositivo.",
    ],
    related: ["Vedi RedactGuard Android", "/redact-guard-android/"],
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
    title: ["Dove finisce la voce", "quando la trascrivi?"],
    intro:
      "Ho progettato un servizio per trasformare audio in testo su un computer che controllo. Così posso sperimentare con registrazioni private senza dipendere da un servizio di trascrizione esterno.",
    choice: [
      "Una funzione,",
      "più applicazioni.",
      "Una nota vocale e una riunione hanno durate diverse. Entrambe richiedono un passaggio comune prima della sintesi, la trascrizione.",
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
      "Cosa controllare",
      "prima di usarlo?",
      "In una riunione proverei voci sovrapposte, nomi propri e rumore di fondo. Per questo scenario mancano ancora misure pubbliche di accuratezza.",
    ],
    related: ["Vedi il caso di ClosedRoom", "/closedroom/"],
  },
} satisfies Record<string, ProjectStory>;
export type ProjectId = keyof typeof projects;
