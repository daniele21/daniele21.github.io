---
title: "Il futuro dell’AI è personale"
slug: "the-future-of-ai-is-personal"
description: "Perché la prossima evoluzione dell’AI potrebbe riguardare il controllo, non solo l’intelligenza."
category: "Local AI"
contentType: "Article"
language: "it"
publishedAt: "2026-12-24"
draft: false
demo: false
featured: true
tags: ["on-device","privacy","ownership"]
summary: "L’AI personale significa poter scegliere dove avviene l’inferenza, quali dati oltrepassano il perimetro di fiducia e quanto un’applicazione dipende da infrastrutture esterne. Harnex e ClosedRoom mostrano l’architettura, i compromessi e ciò che resta da verificare."
cover: "/images/harness/harnex-hero.png"
coverAlt: "Harnex, il runtime per l’AI locale su Android"
relatedProjects: ["harnex","closedroom"]
relatedResearch: []
---

Immagina di chiedere al tuo smartphone di aiutarti a svolgere un compito mentre è **completamente offline**. Nessuna connessione a un modello remoto, nessuna richiesta che lascia il dispositivo, nessuna dipendenza da un server per quella risposta.

Questa possibilità mi interessa più dell'ennesimo chatbot. Solleva una domanda: **chi può controllare l'intelligenza artificiale da cui dipendiamo sempre di più?**

## Avere più controllo sull'AI

Oggi molte applicazioni AI sono progettate attorno a un servizio remoto. È una scelta sensata per carichi di lavoro impegnativi, modelli di grandi dimensioni e team che non vogliono gestire un'infrastruttura propria. Significa però che connettività, disponibilità del servizio, costi e politiche del fornitore possono determinare ciò che l'applicazione è in grado di fare.

Eseguire un modello su un dispositivo che controlli cambia questo rapporto. **Puoi scegliere il modello, decidere quali dati fornirgli** e continuare a usare una funzionalità locale supportata *anche quando la connessione non è disponibile*.

Per controllo non intendo che tutti debbano addestrare un modello o possedere un data center. Intendo poter decidere concretamente *dove avviene l'inferenza, quali dati oltrepassano il perimetro di fiducia e cosa succede quando un servizio esterno non è disponibile*.

## Dal modello locale a un prodotto utile

È uno dei motivi per cui sto sviluppando [Harnex](/harnex/), un runtime per l'AI locale su Android.

**Eseguire un modello linguistico è solo una parte del problema tecnico.** Un'applicazione utile deve anche caricare e verificare i modelli, gestire la memoria, interrompere le richieste e offrire informazioni sufficienti per capire perché una risposta è lenta o fallisce.

Oggi Harnex integra queste funzionalità in un runtime Android incorporato nell'applicazione. L'obiettivo a lungo termine è rendere l'inferenza locale riutilizzabile tra applicazioni autorizzate tramite un gateway condiviso. L'architettura è ancora in sviluppo: una generazione riuscita non dimostra che il sistema sia pronto per la produzione su qualsiasi smartphone.

Un benchmark separato condotto su Mac mostra perché **qualità e tempi di risposta vanno valutati insieme**. Questi risultati confrontano configurazioni di modelli locali, *non le prestazioni di Harnex su Android*.

Evidence block: model-capability

Lo stesso principio guida [ClosedRoom](/closedroom/), dove sto esplorando come elaborare localmente, per impostazione predefinita, l'audio delle riunioni, le trascrizioni e il contesto dei progetti. Il valore non sta semplicemente nell'eseguire un modello su Mac, ma nel fatto che il flusso di lavoro possa **mantenere le informazioni sensibili delle riunioni entro un perimetro locale esplicito**. I servizi esterni restano una scelta consapevole.

## Local AI first non significa Local AI only

Esistono compromessi concreti. Un modello locale può ottenere risultati peggiori in un determinato compito, consumare troppa memoria o batteria, oppure rispondere più lentamente di un'alternativa remota. E **l'esecuzione locale non rende automaticamente sicura un'applicazione**: permessi, archiviazione, log e comportamento di rete vanno progettati e verificati.

Un benchmark separato di anonimizzazione mostra perché **la privacy va valutata a livello di sistema**: la capacità del rilevatore di individuare dati sensibili e la loro esposizione residua sono due risultati differenti. *Non è una valutazione della sicurezza di ClosedRoom.*

Evidence block: privacy-anonymization

> Per me, la domanda interessante non è se vinca l'AI locale o quella in cloud. È quali parti di un'applicazione abbiano realmente bisogno del cloud.

Lo valuterei caso per caso:

- Il modello locale svolge il compito con una **qualità accettabile**?
- Quali sono **latenza, memoria e consumo energetico** sul dispositivo effettivo?
- Quali informazioni devono rimanere entro il **perimetro di fiducia dell'utente**?
- Se l'esecuzione locale non basta, l'utente può capire e **controllare quando avviene l'elaborazione esterna**?

Le risposte possono portare a un'applicazione completamente locale, a un'architettura ibrida o a un servizio cloud. Il punto è **scegliere consapevolmente**, invece di considerare l'inferenza remota la soluzione predefinita per ogni cosa.

## Cosa voglio verificare adesso

Una dimostrazione offline su smartphone è un punto di partenza utile, non il traguardo della valutazione. Voglio provare una nuova richiesta con modalità aereo attiva e Wi-Fi disabilitato, verificare che l'inferenza avvenga davvero sul dispositivo ed escludere risposte già memorizzate. Voglio inoltre capire come il sistema si comporta fuori da questo test circoscritto: qualità, reattività, memoria e vincoli termici su hardware reale.

Finché questi controlli non saranno completati, **non considererò validata una specifica dimostrazione offline**.

La domanda più ampia è se l'inferenza locale possa diventare un componente affidabile del software di tutti i giorni. Se ci riuscirà, utenti e organizzazioni avranno un'opzione in più per progettare un'AI adatta alle proprie esigenze e ai propri confini.

È così che vedo l'AI personale: non necessariamente più potente di ogni modello cloud, ma **sempre più sotto il nostro controllo**.
