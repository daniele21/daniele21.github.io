/**
 * Segnali: tesi datate sul futuro dell'AI.
 *
 * Ogni segnale separa ciò che è stato misurato (`observed`, sempre con una
 * fonte) dalla lettura personale (`reading`), dall'implicazione pratica e da
 * cosa farebbe cambiare idea. Desktop e mobile leggono la stessa struttura:
 * `short*` sono le varianti compatte per il telefono.
 *
 * Per una nuova edizione: aggiornare `signalsEdition`, modificare o aggiungere
 * voci, mantenere `id` stabili. `conviction` è registrata ma non mostrata.
 */

export type SignalTerritory = 'technology' | 'business' | 'product' | 'society';

export interface Signal {
  id: string;
  territory: SignalTerritory;
  horizon: string;
  thesis: string;
  shortThesis?: string;
  why: string;
  observed: { text: string; shortText?: string; sourceHref: string };
  reading: string;
  shortReading?: string;
  business: string;
  shortBusiness?: string;
  changeMind: string;
  shortChangeMind?: string;
  /** Recorded for editorial review only; intentionally not rendered. */
  conviction: 'bassa' | 'media' | 'alta';
}

export const signalsEdition = {
  label: 'dicembre 2026',
  isoDate: '2026-12',
};

export const signals: Signal[] = [
  {
    id: 'system-advantage',
    territory: 'business',
    horizon: 'Orizzonte: 12-24 mesi',
    thesis: 'Il vantaggio si sta spostando dal modello al sistema.',
    why: 'I modelli si somigliano sempre di più. Quello che c’è intorno no.',
    observed: {
      text: 'Stesso modello, stesso Mac: cambiando solo il runtime cambia la velocità.',
      sourceHref: '#laboratorio',
    },
    reading: 'È un indizio, non una prova. Ma punta in quella direzione.',
    shortReading: 'Un indizio, non una prova. Ma punta lì.',
    business: 'Investi in dati, valutazione e architettura: cambiare modello costerà meno.',
    shortBusiness: 'Investi in dati e architettura: cambiare modello costerà meno.',
    changeMind: 'un nuovo modello rende inutile tutto il lavoro che c’è intorno.',
    shortChangeMind: 'un nuovo modello rende inutile il lavoro intorno.',
    conviction: 'media',
  },
  {
    id: 'medium-models',
    territory: 'technology',
    horizon: 'Tendenza già in corso',
    thesis: 'Il modello più capace non è necessariamente quello che conviene utilizzare.',
    why: 'Qualità, tempo di risposta, costi e hardware pesano quanto il punteggio.',
    observed: {
      text: 'Nei miei test, accanto alla configurazione con il punteggio più alto c’è un’alternativa più rapida con pochi punti di qualità in meno.',
      shortText: 'Accanto alla più capace c’è un’alternativa più rapida, con pochi punti in meno.',
      sourceHref: '#laboratorio',
    },
    reading: 'Conta la qualità che serve al compito, non la classifica.',
    shortReading: 'Conta la qualità che serve, non la classifica.',
    business: 'Decidi prima quanto deve essere bravo. Poi scegli il modello.',
    shortBusiness: 'Decidi quanto deve essere bravo. Poi scegli.',
    changeMind: 'le configurazioni più capaci diventano anche le più rapide.',
    shortChangeMind: 'le più capaci diventano anche le più rapide.',
    conviction: 'media',
  },
  {
    id: 'data-control',
    territory: 'society',
    horizon: 'Tendenza già in corso',
    thesis: 'Il controllo dei dati conterà sempre di più. Ma girare in locale non basta.',
    shortThesis: 'Il controllo dei dati conterà di più. Ma il locale non basta.',
    why: 'La privacy dipende da tutto il sistema, non da dove gira il modello.',
    observed: {
      text: 'Nel benchmark di RedactGuard, riconoscere i dati sensibili ed evitare che escano sono due misure diverse.',
      shortText: 'Riconoscere i dati sensibili ed evitare che escano sono due misure diverse.',
      sourceHref: '#laboratorio',
    },
    reading: 'Il locale aiuta, ma non è una garanzia.',
    business: 'Prima di scegliere il fornitore, guarda dove passano i dati.',
    shortBusiness: 'Guarda dove passano i dati, prima del fornitore.',
    changeMind: 'il cloud offre garanzie verificabili, a costi simili.',
    shortChangeMind: 'il cloud offre garanzie verificabili a costi simili.',
    conviction: 'alta',
  },
];
