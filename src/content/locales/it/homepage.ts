/**
 * Homepage copy (italiano). Desktop e mobile leggono lo stesso dizionario:
 * le chiavi `short*` sono le varianti compatte per il telefono.
 * Numeri e perimetri del laboratorio non stanno qui: arrivano dagli evidence JSON.
 */

import linkedinSnapshot from '../../../../public/evidence/community/linkedin.json';
import { communityLabels } from '../../../lib/social-community.mjs';

const community = communityLabels(linkedinSnapshot);

export const homepage = {
  meta: {
    title: 'Daniele Moltisanti, AI Strategist & Builder',
    description: 'Capire dove va l’AI e scegliere cosa ha senso fare oggi. Costruisco prodotti e confronto modelli per capire quando usare l’AI sui nostri dispositivi e quando conviene il cloud.',
    ogImageAlt: 'Daniele Moltisanti, AI Strategist & Builder',
  },
  hero: {
    name: 'Daniele Moltisanti',
    role: 'AI Strategist & Builder',
    titleLead: 'Capire dove va l’AI.',
    titleAccent: 'Scegliere cosa ha senso fare oggi.',
    lead: 'Ho lavorato sull’AI in consulenza, in startup e in grandi aziende.',
    leadStrong: 'Oggi metto alla prova le mie idee costruendo prodotti e misurando i risultati.',
    primary: { label: 'Esplora il laboratorio', href: '#laboratorio' },
    secondary: { label: 'Le mie idee sull’AI', href: '#segnali' },
    portraitAlt: 'Daniele Moltisanti',
    background: [
      ['Accenture', 'Consulenza'], ['Sky', 'Strategia AI'], ['Talentware', 'AI Engineering'],
      ['Politecnico di Milano', 'Formazione'], ['Nova', 'Nova 111 List'],
    ],
    portraitCaption: 'Progetti personali e ricerca indipendente.',
  },
  editorialPhotos: {
    caption: 'Ritratto editoriale elaborato con AI.',
    images: {
      lab: { src: 'images/portraits/portrait-local-ai-mac-mini.webp', alt: 'Daniele Moltisanti con un Mac mini in mano alla scrivania', width: 960, height: 640 },
      strategy: { src: 'images/portraits/portrait-ai-strategy-whiteboard.webp', alt: 'Daniele Moltisanti davanti a una lavagna con le opzioni locale, ibrida e cloud', width: 960, height: 640 },
      about: { src: 'images/portraits/portrait-facing-right-ai.webp', alt: 'Ritratto di Daniele Moltisanti con lo sguardo rivolto verso destra', width: 800, height: 1200 },
    },
  },
  perspective: {
    eyebrow: 'La mia prospettiva',
    statementFirst: 'Local AI First',
    statementOnly: 'Local AI Only',
    neqLabel: 'non significa',
    pull: 'L’AI dovrebbe darci più controllo, non meno.',
    principle: 'Prima di scegliere un servizio cloud, mi chiedo se posso ottenere lo stesso risultato mantenendo il controllo dei dati e dei sistemi. Poi scelgo tra locale, ibrido e cloud in base al problema.',
    readMore: { label: 'Approfondisci: Il futuro dell’AI è personale', slug: 'the-future-of-ai-is-personal' },
    gainLabel: 'Beneficio:',
    costLabel: 'Compromesso:',
    tablistLabel: 'Dove far girare l’AI',
    modes: [
      {
        id: 'locale',
        name: 'Locale',
        gain: 'maggiore controllo e possibilità di funzionare offline.',
        cost: 'hardware, manutenzione, capacità disponibili.',
      },
      {
        id: 'ibrido',
        name: 'Ibrido',
        gain: 'separare le attività in base alle esigenze.',
        cost: 'maggiore complessità architetturale.',
      },
      {
        id: 'cloud',
        name: 'Cloud',
        gain: 'accesso a modelli e capacità di calcolo senza gestire hardware.',
        cost: 'dipendenza dal fornitore, costi e garanzie sui dati da valutare.',
      },
    ],
  },
  signals: {
    eyebrow: 'Segnali',
    title: 'Dove penso che stia andando l’AI',
    intro: 'Tre tesi, i dati che le reggono e cosa mi farebbe cambiare idea.',
    editionPrefix: 'Aggiornati a',
    openLabel: 'Dettagli +',
    closeLabel: 'Chiudi −',
    observedLabel: 'Osservato',
    readingLabel: 'La mia lettura',
    businessLabel: 'Per un’azienda',
    changeMindLabel: 'Cambio idea se',
    sourceLabel: 'Fonte',
  },
  lab: {
    eyebrow: 'Dal laboratorio',
    // {hardware} comes from the MCB snapshot, so the scope follows the machine actually measured.
    title: 'Benchmark AI. Non in un data center, sulla mia scrivania.',
    shortTitle: 'Benchmark AI. Sulla mia scrivania.',
    intro: 'Misuro qualità e velocità dei modelli AI su un computer da scrivania, per capire cosa possiamo fare davvero senza infrastrutture specializzate.',
    shortIntro: 'Cosa possiamo fare davvero con un computer da scrivania?',
    allResearch: 'Tutti gli esperimenti',
    viewResults: 'Visualizza i risultati dell’esperimento',
    model: {
      tag: 'Benchmark dei modelli',
      latest: 'Ultimi risultati',
      question: 'Serve davvero il modello con il punteggio più alto?',
      shortQuestion: 'Serve davvero il modello migliore?',
      chartAxis: 'tempo di risposta mediano',
      live: 'Aggiornato al',
      hint: 'Passa su un punto per confrontarlo con il migliore.',
      barsLabel: 'Confronta con il migliore',
      open: 'Esplora le {n} configurazioni',
    },
    runtime: {
      tag: 'Efficienza',
      question: 'Si può velocizzare un modello senza cambiarlo?',
      shortQuestion: 'Velocizzare un modello senza cambiarlo',
    },
    privacy: {
      tag: 'Privacy',
      question: 'Come proteggere i dati prima di usare l’AI?',
      shortQuestion: 'Proteggere i dati prima di usare l’AI',
    },
  },
  projects: {
    eyebrow: 'Progetti',
    title: 'Cose che ho costruito per capire',
    explore: 'Esplora',
    items: [
      {
        name: 'Harnex',
        question: 'L’AI sul telefono, senza un server?',
        summary: 'Assistenti AI che funzionano sul telefono, senza mandare i dati a un server.',
        shortSummary: 'Assistenti AI che lavorano sul dispositivo.',
        href: 'harnex/',
        image: 'images/harness/harnex-hero.png',
        imageAlt: 'Architettura di Harnex',
      },
      {
        name: 'RedactGuard',
        question: 'AI su documenti riservati, senza farli uscire?',
        shortQuestion: 'Documenti riservati, senza farli uscire?',
        summary: 'Usare l’AI su documenti riservati, dopo aver tolto i dati sensibili. Con revisione umana.',
        shortSummary: 'Dati sensibili tolti prima di usare l’AI.',
        href: 'redact-guard/',
        image: 'images/redact-guard/redactguard-review.jpg',
        imageAlt: 'Revisione delle redazioni in RedactGuard',
      },
      {
        name: 'ClosedRoom',
        question: 'Riunioni analizzate, senza che l’audio esca?',
        shortQuestion: 'Riunioni analizzate, audio in casa?',
        summary: 'Trascrizioni e analisi delle riunioni, senza che l’audio lasci il dispositivo.',
        shortSummary: 'Riunioni analizzate sul dispositivo.',
        href: 'closedroom/',
        image: 'images/closedroom/home.jpg',
        imageAlt: 'Schermata principale di ClosedRoom',
      },
    ],
    infraLabel: 'Sotto il cofano:',
    infra: [
      { label: 'Korgis', href: 'korgis/' },
      { label: 'Korgis Native', href: 'korgis/native/' },
    ],
  },
  insights: {
    eyebrow: 'Articoli',
    title: 'Da leggere',
    intro: 'I ragionamenti lunghi stanno qui. Quelli brevi su LinkedIn.',
    all: 'Tutti gli articoli',
    read: 'Leggi',
    minutes: 'min',
    followEyebrow: 'Ogni settimana',
    followTitle: 'Su LinkedIn',
    followText: 'Le idee nascono lì. Quelle che reggono ai dati diventano articoli.',
    followCta: 'Seguimi',
    shortFollow: 'I pensieri brevi sono su LinkedIn',
  },
  about: {
    eyebrow: 'Chi sono',
    title: 'Chi c’è dietro',
    portraitAlt: 'Daniele Moltisanti',
    lead: 'Sono Daniele Moltisanti, ingegnere informatico. Ho guidato lo sviluppo di una piattaforma di AI conversazionale e, in Sky, team di Data Science e iniziative di strategia AI.',
    leadMore: 'Oggi sviluppo prodotti AI in Talentware. Nel mio laboratorio indipendente esploro cosa possiamo fare con l’AI sui nostri dispositivi.',
    track: [
      { value: community.followers, label: 'follower su LinkedIn', source: community.followersDate },
      { value: '80+', label: 'articoli per spiegare l’AI senza gergo', shortLabel: 'articoli su stAI tuned', source: 'stAI tuned e canali partner' },
      { value: '150+', label: 'progetti di machine learning revisionati come coach', shortLabel: 'progetti ML revisionati', source: 'ProfessionAI', shortSource: 'ProfessionAI' },
    ],
    contactTitle: 'Stai decidendo come usare l’AI?',
    contactText: 'Stai valutando un investimento, costruendo un prodotto o scegliendo quali tecnologie adottare? Confrontiamoci sul problema che vuoi risolvere.',
    invite: 'Invitami a un evento o a un podcast',
    linkedinCta: 'Scrivimi su LinkedIn',
    pathCta: { label: 'Scopri il mio percorso', href: 'about' },
  },
  sticky: { label: 'Scrivimi su LinkedIn' },
} as const;
