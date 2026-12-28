---
title: "Quanto conviene far ragionare un modello AI?"
slug: "quanto-conviene-il-reasoning"
description: "Ho provato a dare più tempo a quattro modelli locali. La sorpresa è stata scoprire quanto cambia la risposta a seconda del lavoro che affido a ciascuno."
category: "Local AI"
contentType: "Article"
language: "it"
publishedAt: "2026-12-28"
draft: false
demo: false
featured: false
tags: ["local-ai","model-evaluation","latency"]
summary: "Prima di aumentare il ragionamento, scegli un errore che vuoi evitare. Poi controlla se la nuova impostazione lo corregge e quali altri errori introduce."
cover: "/images/updates/covers/quanto-conviene-il-reasoning.png"
coverAlt: "Qwen 4, da Low a XHigh. La latenza mediana aumenta di 14,1 secondi e le risposte corrette diminuiscono di 16 su 300."
relatedProjects: []
relatedResearch: ["model-capability"]
---

Ho dato a Qwen 4 più tempo per ragionare. Ho aspettato 14 secondi in più per risposta e, alla fine di 300 prove, mi sono ritrovato con 16 risposte corrette in meno.

Ho guardato dove si concentrava il calo. Otto di quelle risposte mancavano in matematica e sette nei dati strutturati. Proprio i due compiti per cui avrei scommesso sul ragionamento più lungo.

Quando un’app mi offre un selettore con scritto Low, High o Extra High, mi faccio una domanda. **Quale errore sto cercando di evitare con quei secondi in più?**

## Cosa succede mentre aspetto

Immagina di dover scegliere quali ordini spedire oggi. Il furgone ha un limite di peso, alcuni clienti hanno una scadenza e una consegna va fatta per forza. Una prima soluzione può rispettare tutti i vincoli e lasciare mezzo furgone vuoto. Potrebbe valere la pena provare un’altra combinazione.

È il genere di problema per cui darei spazio al reasoning. Prima di produrre la risposta, il modello può generare passaggi intermedi, verificare un risultato e rivedere la strategia. Su alcuni modelli posso fissare un budget in token, cioè un limite a quanto testo intermedio possono generare. Su altri scelgo un livello. Il livello High di un modello non corrisponde a un numero universale di token.

Ho provato entrambe le modalità sul mio Mac mini M6 con 32 GiB. La parte interessante è emersa quando ho fatto ripetere a ciascuno gli stessi esercizi, cambiando l’impostazione di ragionamento.

## Se mi fossi fermato alla seconda prova

Prendiamo Qwen 3.8 27B e i 60 problemi di matematica della raccolta Advanced v1. Con un budget di 64 token il modello ne ha risolti 12. Ho raddoppiato il budget a 128. Ne ha risolti 7.

A quel punto avrei potuto concludere che dargli più spazio era controproducente. Poi ho provato 256 token e le risposte corrette sono salite a 31. A 512 sono diventate 42.

![Qwen 3.8 risolve 12, 7, 31 e 42 problemi su 60 con budget di 64, 128, 256 e 512 token.](/images/updates/reasoning/qwen38.svg)

**La scelta di quali due impostazioni confrontare avrebbe cambiato la mia conclusione.** E se avessi guardato solo la matematica, avrei avuto un ottimo motivo per lasciare sempre il modello a 512.

C’è però un altro lavoro che potrei affidare allo stesso modello. Leggere il messaggio di un cliente e capire se sta segnalando un pagamento rifiutato, un addebito doppio o un rimborso in ritardo. Su questa prova Qwen 3.8 ha riconosciuto tutti e 60 gli intenti già a 64 token. A 512 il risultato è identico.

Sul complesso delle cinque prove il tempo mediano per risposta è passato da 11,9 a 36,5 secondi. È la mediana dell’intera raccolta. Per stimare quanto aspetterebbe un cliente misurerei separatamente lo smistamento dei messaggi.

## Ogni modello ha il suo punto debole

Ho ripetuto il passaggio da 64 a 256 token con altri due modelli. Sugli stessi problemi di matematica Loyal è passato da 5 a 29 risposte corrette. Gemma 4 è rimasto a 17.

Eppure, se dovessi usare Gemma in un assistente clienti, prenderei molto sul serio quel cambio di impostazione. Gli ho presentato 30 richieste che il servizio poteva gestire e altre 30 che gli somigliavano, ma richiedevano un intervento diverso. A 64 token ha preso la decisione giusta 31 volte. A 256, 55.

![In matematica Loyal sale da 5 a 29 e Gemma resta a 17. Nel riconoscimento delle richieste fuori ambito Gemma sale da 31 a 55 e Loyal resta a 56.](/images/updates/reasoning/gemma-loyal.svg)

Prima di metterlo in servizio vorrei sapere quali errori sono rimasti. Rifiutare una richiesta valida fa perdere tempo a un cliente. Accettarne una che il sistema non sa gestire può portarlo a promettere qualcosa che l’azienda non può fare. Quei cinque errori residui potrebbero pesare molto più di quanto suggerisca la media.

## Perché Qwen 4 ha fatto peggio?

Torniamo alle 16 risposte perse all’inizio. Con Qwen 4 35B A3B ho provato tre livelli sulle stesse 300 domande. A Low ho ottenuto 270 risposte corrette, a High 260, a XHigh 254. Nel frattempo la latenza mediana è salita da 26,7 a 38,7 e poi a 40,8 secondi.

![Con Qwen 4 Low, High e XHigh la mediana sale da 26,7 a 38,7 e 40,8 secondi. Le risposte corrette calano da 270 a 260 e 254.](/images/updates/reasoning/qwen4.svg)

C’è un dettaglio che cambia la lettura del risultato. Le esecuzioni registrate come fallite sono passate da 2 a 11. Dal punteggio da solo non posso concludere che il modello abbia ragionato troppo e si sia confuso. Per capirlo devo riaprire i singoli casi e distinguere una risposta sbagliata da un’esecuzione che non ha prodotto un risultato utilizzabile.

Per chi deve scegliere un’impostazione oggi, però, c’è già una decisione possibile. **Su questo insieme di richieste partirei da Low.** È il livello che mi ha restituito più risposte corrette nel minor tempo mediano tra quelli provati.

## La regola che userei nel mio prodotto

Se stessi costruendo un assistente per le consegne, gli farei riconoscere con un budget basso le richieste di cambio indirizzo. Per riorganizzare un giro con limiti di carico e scadenze proverei anche un budget alto. Poi farei controllare peso e orari dal software prima di confermare il percorso.

Per scegliere le impostazioni prenderei una settimana di richieste reali, separando quelle frequenti da quelle in cui un errore costa caro. Per ogni gruppo proverei almeno tre livelli e terrei traccia di due numeri che la media nasconde. Quanti errori correggo passando al livello successivo? Quante risposte prima giuste diventano sbagliate?

È il conto che vorrei vedere accanto al selettore del reasoning. Mi direbbe per quali richieste vale la pena far aspettare qualcuno.

## Come ho fatto le prove

Ho usato Advanced v1 del [Model Capability Benchmark](/research/model-capability/), con 60 casi per ciascuna di cinque capacità. Le prove riguardano matematica, dati strutturati, riconoscimento degli intenti, richieste fuori ambito e risposte fondate sui documenti. Gli esercizi seguono schemi ricorrenti. I risultati descrivono queste configurazioni locali e richiedono una verifica sui dati del prodotto.

[Consulta i risultati e le configurazioni del 25 dicembre 2026](https://github.com/daniele21/experiments/blob/41622f7d0ded740927ee61feed5ef979a2f5013d/experiments/model-capability-benchmark/results/published/dashboard-data.json)
