---
title: "Come fa un modello da 61,7 GiB a girare su un Mac da 32 GiB?"
slug: "cache-e-inferenza"
description: "Ho quadruplicato la cache di Qwen4. Il programma ha chiesto quasi l’80% di dati in meno e ha generato il testo un po’ più lentamente. Dove ho perso il tempo che pensavo di recuperare?"
category: "Engineering"
contentType: "Article"
language: "it"
publishedAt: "2026-12-28"
draft: false
demo: false
featured: false
tags: ["local-ai","inference","apple-silicon","latency"]
summary: "Tenere più dati in memoria aiuta solo se il loro recupero rallenta davvero la risposta. Per scoprirlo ho misurato cosa succede durante la generazione di ogni token."
cover: "/images/updates/covers/cache-e-inferenza.png"
coverAlt: "Passando da 2 a 8 GiB di cache, le letture logiche calano del 79,8% e la velocità di generazione del 2,05% nelle prove appaiate."
relatedProjects: ["korgis-native"]
relatedResearch: ["inference-efficiency"]
---

Il file di Qwen4 occupa quasi il doppio della memoria del mio Mac mini. Per farlo partire posso leggere solo le parti necessarie. Ma quanto tempo perdo a recuperare dal disco i pezzi che gli servono?

Per capirlo ho provato la modifica che mi sembrava più ovvia. Se un dato mi servirà ancora tra un istante, perché andare a cercarlo una seconda volta? Ho riservato più memoria ai dati già letti. Poi ho cronometrato la generazione.

## Gli otto esperti che servono adesso

Qwen4-35B-A3B è un modello Mixture of Experts. In ogni strato che usa questo meccanismo, una parte della rete seleziona otto gruppi di parametri, chiamati esperti, fra 256 disponibili. Al token successivo la selezione può cambiare. Un token è un frammento di testo, a volte una parola, a volte solo una sua parte.

Il motore può quindi recuperare i pesi degli esperti selezionati mentre esegue il modello. Questa lettura su richiesta dal disco è lo **streaming dei pesi**. A renderlo possibile nel mio esperimento è stato il lavoro di Salvatore Sanfilippo su [DwarfStar](https://github.com/antirez/ds4/tree/3386db4074203644fe089be721aa20a4c8069b7a), da cui sono partito per sviluppare [Korgis Native](/korgis/native/).

Otto su 256 non significa che basti un trentaduesimo della memoria. Ogni strato ha i suoi esperti. Servono anche i pesi condivisi, lo spazio per i calcoli e la memoria che conserva il contesto della conversazione.

## La cache ha fatto esattamente il suo lavoro

Ho riservato 2 GiB a una cache degli esperti. Quando il motore trova lì un esperto appena utilizzato, può riusarlo. Quando manca, deve recuperarlo ed eventualmente liberare uno spazio occupato da un altro esperto.

Generando 256 token ho contato 20.017 richieste di esperti assenti dalla cache. Portandola a 8 GiB, le richieste sono scese a 4.051. Il volume di dati richiesti in lettura è passato da 35,4 a 7,2 GB.

![Con 2, 4, 6 e 8 GiB di cache le letture logiche diminuiscono, mentre la velocità resta intorno a 20 token al secondo.](/images/updates/inference/cache.svg)

Qui è facile sbagliare interpretazione. Misuro i byte che il programma chiede al sistema operativo. Se macOS ha già quei dati nella propria cache, può servirli dalla memoria. **Il 79,8% in meno riguarda le letture logiche.** Non ho misurato una riduzione equivalente dei trasferimenti fisici dall’SSD.

## Dove si è perso il tempo?

Nelle prove appaiate, con 8 GiB la velocità mediana relativa è scesa del 2,05%. Il grafico mostra le mediane delle singole configurazioni. Per confrontarle ho calcolato il rapporto tra le velocità di ogni coppia di prove e poi la mediana dei rapporti.

Ho guardato quanto durava un passo di generazione. Con 2 GiB la GPU risultava impegnata per circa 39,8 millisecondi e il tempo esterno a quegli intervalli era di 9,0 millisecondi. Con 8 GiB il primo valore scendeva a 38,4, il secondo saliva a 11,5.

Il lavoro sulla GPU si era accorciato di circa 1,4 millisecondi. Fuori da quegli intervalli ne avevo persi circa 2,4. Ecco come posso leggere molti meno dati e finire un po’ più tardi.

Questa scomposizione mi dice dove guardare. Per separare il costo della gestione della cache dalle attese per i dati e dalla sincronizzazione tra CPU e GPU servono altre misure. Attribuire tutto il tempo rimanente al disco sarebbe un errore.

## E se cambiassi quali dati tenere pronti?

Ho cambiato domanda. Invece di aumentare ancora la cache, ho provato a lasciare direttamente accessibili alla GPU i pesi degli esperti dei primi otto strati. Ho chiamato questa configurazione Hybrid8. L’otto indica gli strati, mentre gli otto esperti di prima sono quelli scelti a ogni passaggio.

In una campagna separata, rispetto a Static2, questa scelta ha richiesto 3,38 GiB di pesi aggiuntivi ad accesso diretto. Su tre giri appaiati il guadagno mediano di velocità è stato del 18% per la prosa e del 51% per la chat. Nei confronti appaiati il testo prodotto è rimasto identico.

Qui era attiva anche la previsione di più token alla volta, o **MTP**. Il motore propone frammenti successivi e li verifica insieme. Il vantaggio dipende da quanti ne accetta e da quanto costa la verifica. Per attribuire un effetto alla disposizione dei pesi confronto Hybrid8 solo con Static2 nella stessa campagna.

## Cosa misurerei sul tuo computer

Partirei da una richiesta che ripeti spesso. Terrei fissi modello, contesto e impostazioni di generazione. Poi cambierei una sola cosa alla volta e misurerei il tempo prima che appaia il testo, il tempo per completarlo e la pressione sulla memoria durante il lavoro.

Se aumentare la cache riduce le letture ma lascia invariata l’attesa, preferisco restituire quella memoria alle applicazioni. Per chi vuole decidere se cambiare macchina, ho raccolto [il confronto con llama.cpp e la prova che farei prima di comprare](/research/inference-efficiency/).

Le misure sono disponibili nei [dati della campagna sulla cache](https://github.com/daniele21/experiments/blob/8e93e52e2f690d1022ef4671178d6d73598f3d75/experiments/local-inference-efficiency/web/src/native-evidence.json) e nelle [prove Hybrid Direct](https://github.com/daniele21/korgis-native/blob/d4cc390591265cf7095f0b20774a88b5e17a5078/docs/research/QWEN4-HYBRID-DIRECT.md).
