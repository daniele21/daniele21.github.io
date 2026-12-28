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
    title: ["Quanto può fare un Mac", "con l’AI?"],
    intro:
      "Ho costruito Korgis per usare diversi modelli sul mio computer senza riscrivere ogni volta le applicazioni che li utilizzano.",
    choice: [
      "Cambiare modello,",
      "tenere l’app.",
      "L’app invia la richiesta a Korgis. Korgis si occupa di avviare il modello e di comunicare con il motore che lo esegue. Posso così confrontare più alternative mantenendo lo stesso punto di accesso.",
    ],
    demo: ["Dal modello", "alla risposta."],
    steps: [
      [
        "Modelli",
        "Scegli il modello e verifica come viene eseguito.",
        "local-llm-server/models-config.png",
      ],
      [
        "Chat",
        "Invia una richiesta e leggi la risposta in Chat Studio.",
        "local-llm-server/chat-studio.png",
      ],
      [
        "Log",
        "Controlla i messaggi del server quando qualcosa va storto.",
        "local-llm-server/server-logs.png",
      ],
    ],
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
    title: ["Cosa c’è nel file", "che stai per inviare?"],
    intro:
      "Prima di condividere un documento, RedactGuard cerca i dati personali sul computer e mi lascia decidere quali oscurare.",
    choice: [
      "Una verifica",
      "prima dell’invio.",
      "Un documento può contenere nomi, indirizzi e riferimenti che il destinatario non ha bisogno di vedere. Controllo le segnalazioni e preparo una copia da condividere.",
    ],
    demo: ["Dal documento", "alla copia."],
    steps: [
      [
        "Importa",
        "Apri il documento sul computer.",
        "redact-guard/redactguard-upload.jpg",
      ],
      [
        "Controlla",
        "Rivedi le informazioni individuate nel testo.",
        "redact-guard/redactguard-review.jpg",
      ],
      [
        "Esporta",
        "Verifica la copia prima di inviarla.",
        "redact-guard/redactguard-export.jpg",
      ],
    ],
    proof: [
      "Cosa può sfuggire",
      "al filtro?",
      "Un nome può essere anche una parola comune. Ho provato il sistema su casi ambigui per misurare quali dati restano visibili.",
    ],
    related: ["Leggi i risultati del test", "/research/privacy-anonymization/"],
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
    title: ["Perché rileggere le stesse regole", "a ogni richiesta?"],
    intro:
      "Quando un modello valuta molti casi seguendo le stesse istruzioni, una parte del lavoro si ripete. Con Decisio studio quanto di quel lavoro si può riutilizzare.",
    choice: [
      "Regole fisse,",
      "casi diversi.",
      "Immagina di classificare richieste di assistenza. Le categorie e i criteri restano gli stessi. Ogni volta cambia soltanto il messaggio da leggere.",
    ],
    demo: ["Cosa si può", "riutilizzare?"],
    steps: [
      ["Regole", "Preparo una volta la parte comune delle istruzioni."],
      [
        "Caso",
        "Aggiungo il messaggio da classificare e riuso lo stato compatibile.",
      ],
      [
        "Verifica",
        "Confronto la decisione con quella ottenuta elaborando di nuovo tutto il testo.",
      ],
    ],
    proof: [
      "Prima la decisione,",
      "poi la velocità.",
      "Confronto la categoria assegnata con e senza riuso delle istruzioni. Se la decisione cambia, verifico quali errori sono comparsi prima di valutare il tempo risparmiato.",
    ],
    related: ["Confronta le capacità dei modelli", "/research/model-capability/"],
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
