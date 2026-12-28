---
title: "Serve davvero un modello AI più grande?"
slug: "modello-ai-piu-grande"
description: "Per smistare richieste ho guadagnato cinque risposte corrette su 154. Nei calcoli ne ho guadagnate dodici su 40. Quando vale la pena aspettare?"
category: "Local AI"
contentType: "Article"
language: "it"
publishedAt: "2026-12-28"
draft: false
demo: false
featured: false
tags: ["local-ai","model-evaluation","latency"]
summary: "Per smistare i messaggi partirei dal modello più piccolo. Per i calcoli cambierei scelta. La differenza si vede contando quanti errori evito e quanto faccio aspettare il cliente."
cover: "/images/updates/covers/modello-ai-piu-grande.png"
coverAlt: "Passando da Qwen 3.5 9B a Qwen 4 35B, cinque risposte corrette in più su 154 intenti e dodici in più su 40 problemi matematici."
relatedProjects: ["korgis-native"]
relatedResearch: ["model-capability"]
---

«Mi avete addebitato due volte l’abbonamento. Quanto mi dovete restituire?»

Se dovessi progettare l’assistenza clienti, qui avrei due lavori da affidare al sistema. Il primo è capire che si tratta di un doppio addebito e mandare la richiesta al reparto giusto. Il secondo è ricostruire l’importo dovuto, tenendo conto di eventuali sconti e rimborsi già emessi.

Sceglierei lo stesso modello per entrambi?

Sul mio Mac mini M6 ho confrontato due configurazioni della famiglia Qwen, una da 9 miliardi di parametri e una da 35. Ho preso due prove del mio benchmark che isolano le abilità necessarie per affrontare quel messaggio. Il caso del rimborso è un esempio per leggere i risultati.

## Quanto vale smistare bene cinque messaggi in più?

Nella prima prova il modello legge una richiesta e sceglie l’etichetta che ne descrive il motivo. Su 154 messaggi Qwen 3.5 9B ne ha classificati correttamente 108. Qwen 4 35B è arrivato a 113.

![Intenti. Il 9B classifica correttamente 108 messaggi su 154 in 1,18 secondi mediani. Il 35B arriva a 113 in 12,92 secondi.](/images/updates/size/intenti.svg)

Per un cliente in chat, la differenza tra un secondo e quasi tredici si sente. Se invece classifico i messaggi arrivati durante la notte, quei secondi potrebbero contare poco. Mi interessa di più sapere **quali richieste finiscono nel reparto sbagliato**.

Guarderei per primi i casi in cui i due modelli non concordano. Cinque è il vantaggio netto. Il 35B potrebbe aver corretto dieci errori e averne introdotti altri cinque. Se fra questi ci fosse una contestazione di pagamento finita in coda alle domande generiche, vorrei saperlo prima di cambiare sistema.

Con il 9B restano comunque 46 errori. Lo proverei come suggerimento per l’operatore prima di affidargli lo smistamento automatico.

## Quando il conto cambia

Sui 40 problemi matematici il modello più piccolo ne ha risolti 21. Quello più grande è arrivato a 33. **Gli errori scendono da 19 a 7.** Qui quattro secondi in più mi sembrano un compromesso molto più interessante.

![Matematica. Qwen 3.5 9B risolve 21 problemi su 40 in 0,50 secondi mediani. Qwen 4 35B ne risolve 33 in 4,56 secondi.](/images/updates/size/calcoli.svg)

Tornerei a quel doppio addebito. Proverei il 35B per ricostruire quali movimenti considerare e quali informazioni mancano. Per calcolare e autorizzare il rimborso userei le regole del gestionale. Sette errori su quaranta bastano a spiegare la prudenza, anche se gli esercizi del test sono diversi dalle pratiche di un cliente.

## La prova che farei prima di scegliere

Prenderei le ultime cento richieste già chiuse dal team. Per ciascuna annoterei il reparto corretto, le informazioni necessarie per risolverla e cosa sarebbe successo in caso di errore.

Farei lavorare entrambi i modelli sugli stessi esempi, senza mostrare loro la soluzione. Poi chiederei agli operatori di rivedere i disaccordi. Se il modello più grande aiutasse soprattutto nelle pratiche con più movimenti, lo proverei solo lì. Misurerei il tempo fino alla chiusura della pratica, comprese le correzioni umane.

È quel tempo che vorrei ridurre prima di pagare per un modello più grande.

## Come leggere i risultati

Ho usato Core v3 del [Model Capability Benchmark](/research/model-capability/), una raccolta di 468 casi divisi in cinque prove. Qui mostro riconoscimento degli intenti e matematica. I tempi sono le mediane delle singole prove sul Mac mini M6 da 32 GiB.

Qwen 3.5 9B aveva il ragionamento disattivato. Qwen 4 35B usava il livello Low su Korgis Native Static2 e attivava solo una parte dei parametri per ogni token. Cambiano anche architettura e motore di esecuzione. Il confronto riguarda le due configurazioni complete. Per capire quanto incida da solo il tempo dedicato a ragionare, ho [variato il reasoning sullo stesso modello](/updates/quanto-conviene-il-reasoning/).

[Consulta i risultati MCB del 25 dicembre 2026](https://github.com/daniele21/experiments/blob/41622f7d0ded740927ee61feed5ef979a2f5013d/experiments/model-capability-benchmark/results/published/dashboard-data.json)
