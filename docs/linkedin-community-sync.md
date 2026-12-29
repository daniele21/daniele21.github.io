# Aggiornare le metriche LinkedIn del sito

Homepage e pagina Chi sono leggono lo stesso file pubblico, `public/evidence/community/linkedin.json`.
Il valore dei follower è arrotondato per difetto alle centinaia sopra i mille. Il conteggio dei post è esatto per la finestra osservata e le impression sono arrotondate per difetto alle migliaia a partire da 10.000. Post e impression condividono la stessa finestra di 90 giorni; la data dei follower è indipendente. Le date rimangono in vista anche quando la rilevazione non è recente.

## Rilevazione iniziale

- Follower: 9.805, verificati sul profilo LinkedIn il 26 dicembre 2026.
- Post: 75 ID univoci nel Content Lab, foglio LI - Post unici (27 settembre - 25 dicembre 2026; il 25 dicembre è una giornata di rilevazione parziale).
- Impression: 230.365, somma delle impression registrate per i medesimi 75 ID nel foglio LI - Post unici (colonna Impression, snapshot del 25 dicembre). Tutti i 75 valori sono presenti e numerici. Il totale può includere visualizzazioni ripetute e non misura la reach unica.
- Sono inclusi i repost presenti nell'inventario dei post.

Il Content Lab resta privato. Il sito contiene solo i conteggi e le date, nessun ID dei post, dato demografico, nominativo, credenziale o link al foglio privato.

## Contratto di pubblicazione

La routine di raccolta, dopo aver aggiornato il Content Lab, produce uno snapshot con lo schema del JSON esistente.

- Follower: usare un totale effettivamente osservato sul profilo, nelle analytics o tramite l'API Member Follower Statistics. Non usare il numero di nuovi follower come totale.
- Post: contare gli ID univoci per data di pubblicazione nelle 90 date di calendario consecutive, inclusive, in UTC come l'export analitico esistente. Avanzare la finestra solo dopo una raccolta che ne copre integralmente l'inventario fino alla data dichiarata. Se la rilevazione del giorno è parziale, preferire una finestra che termina il giorno precedente.
- Impression: sommare una sola osservazione per ciascun ID dei post pubblicati nella stessa finestra (campo Impression nel foglio LI - Post unici). Usare una rilevazione coerente e completa per l'intera coorte. Non usare il totale aggregato di impression dell'account, che può avere un perimetro diverso.
- Se le impression mancano per almeno un post o non sono aggiornate per l'intera coorte, conservare insieme i valori e la finestra di post e impression precedenti. Se i follower non sono disponibili, conservarne il valore e la data precedenti. Non interpolare, non dedurre la completezza dall'ultimo post e non ricalcolare una finestra corrente su un inventario obsoleto.

Lo script di importazione valida tutti e tre i conteggi, le date e la coincidenza delle finestre post e impression, rifiuta snapshot più vecchi e scrive il file solo se cambia:

```bash
npm run community:sync -- /path/to/validated-snapshot.json
npm run verify
```

Dopo le verifiche, committare soltanto il JSON sul branch di destinazione. Il deploy esistente ricostruirà entrambe le pagine.

## Come automatizzare

A valle della raccolta periodica dal profilo LinkedIn e del refresh del Content Lab:

1. Una routine settimanale legge gli ID, le date e le impression in LI - Post unici e l'ultimo totale follower osservato (LI - Periodi aggregati o una rilevazione diretta più recente).
2. Se la copertura della finestra è verificata, calcola il conteggio e la somma delle impression per gli stessi ID, quindi costruisce il JSON con le relative date.
3. Esegue la validazione sopra e pubblica il solo snapshot nel repository, preferibilmente con PR dati-only quando il file cambia.
4. La CI verifica la build. Il workflow esistente distribuisce il sito al merge su dev o master.

Per automatizzare anche la raccolta a monte tramite API LinkedIn, serve un'app autorizzata alla lettura dei dati del membro; Member Follower Statistics richiede r_member_profileAnalytics. Il conteggio esatto dei post richiede un inventario completo (non le sole impression aggregate). L'accesso alla lettura dei post del membro è soggetto alle autorizzazioni della piattaforma. Se il connettore o l'API non possono leggere i dati, è possibile alimentare il Content Lab con gli export ufficiali delle analytics.

Nessuna automazione remota di acquisizione o credenziale è configurata da questa modifica. Il contratto rende indipendente il sito dalla modalità con cui viene acquisito il dato.
