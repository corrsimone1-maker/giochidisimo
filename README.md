# Giochi di Simo

Tutti i segnapunti e gli strumenti per le serate di giochi, in un'unica app.

**Apri:** https://corrsimone1-maker.github.io/giochidisimo/
(sull'iPhone: Safari → Condividi → «Aggiungi alla schermata Home»)

| Categoria | Gioco | Pagina |
|---|---|---|
| Carte | Dichiarare, Pegno, Tresette | `giochi/segnapunti/` (una pagina, il gioco si sceglie con `#dichiarare`, `#pegno`, `#tresette`) |
| Carte | Conta Monete (tre monete a testa per 31 e Saltacavallo: tocco = ne perdi una, tieni premuto = la riprendi) | `giochi/contamonete/` |
| Contapunti | Schermo diviso in 2, 3 o 4 colori, un tocco = un punto, blocco anti-tocco, tempo di gioco; sempre in orizzontale | `giochi/contapunti/` (la carta della home lo apre direttamente) |
| Giochi | Impostore in tre varianti: Parole (parola segreta, pacchetti scelti dalle Impostazioni), Numeri (una domanda a cui si risponde con un numero scritto di nascosto; poi si scoprono domanda e numeri) e Luoghi (tutti sanno dove siete e ognuno fa una domanda a chi ha a destra); l’impostore sa di esserlo, con o senza indizio, oppure — con Numeri e Luoghi — non lo sa e ha una domanda o un luogo simile ma diverso | `giochi/impostore/` (parole in `parole.js`, domande in `numeri.js`, luoghi in `luoghi.js`, controllo in `prove/impostore.test.js`, prova nel browser in `prove/impostore.pagina.test.js`) |
| Giochi | Lupus (30 ruoli tra cui scegliere, distribuzione segreta; narra una persona con la scaletta della notte, oppure il telefono al centro con la voce) | `giochi/lupus/` (ruoli in `ruoli.js`, narratore automatico in `motore.js`) |
| Giochi | Perudo (i propri dadi sotto il bicchiere: si guarda tenendo premuto, si mescola tenendo premuto, −1 dado, calza) | `giochi/perudo/` |
| Giochi | Hex ad Aste (Hex in cui ogni pedina si conquista con un’asta di carte vere: l’app gestisce solo la scacchiera; si sceglie a mano chi ha vinto l’asta, Pareggio e gettone di priorità, annulla tenendo premuto, 5×5–11×11, mazzo francese o italiano, regolamento con schemi) | `giochi/hex/` |
| Giochi | Quoridor (muovi la pedina o metti un paletto per allungare la strada all’avversario, salti e diagonali compresi; 1 giocatore contro il computer a tre livelli, oppure 2 giocatori sullo stesso telefono; ingranaggio con modo, livello, colori e Ricomincia; paletti con anteprima, Ruota e Conferma, annulla tenendo premuto, regolamento con schemi) | `giochi/quoridor/` (regole e computer in `motore.js`) |
| Giochi | Claude Machine (deduzione alla Turing Machine: un codice segreto di tre cifre e 4–6 verificatori che controllano in segreto una regola ciascuno; livelli Medio, Difficile e Insano con carte «malate» e carte doppie; collaborativa o versus, con un telefono che gira o ognuno col suo in una stanza che si chiude e si cancella) | `giochi/machine/` (logica in `motore.js`, prove in `prove/machine.test.js` e `prove/machine.stanze.test.js`) |
| Giochi | ALIBI (gioco investigativo: ogni caso è simulato e verificato rifacendo il ragionamento dei giocatori — pianta con porte, mosse di tutti un quarto d’ora alla volta, un solo colpevole con una ragione semplice per ogni innocente, niente scorciatoie; «uno di noi» con il colpevole al tavolo che può mentire come vuole, oppure cooperativo con sospettati che non mentono ma si rifiutano di rispondere, anche da soli; un telefono che gira o ognuno col suo con un link che ricostruisce lo stesso caso; quattro luoghi, tre livelli, taccuino, soluzione ragionata) | `giochi/alibi/` (logica in `motore.js`, prove in `prove/alibi.test.js` e `prove/alibi.pagina.test.js`) |
| Giochi | MENTAL (la sfida del giorno, uguale per tutti, che cambia a mezzanotte italiana; quasi ogni giorno un tipo diverso: rompicapi a griglia (Corone, Stelle, Binario, Sudoku, Prato fiorito senza fortuna, Grattacieli, Futoshiki, Nonogramma), Gabbie, Somme, Flotta, Tende, Luci, Ponti, Sinceri e bugiardi, Chi è chi, criptaritmi, lucchetto e codice a colori, in fila, moneta falsa, calcolatrice rotta, travasi, ed enigmi scritti a mano (problemi, probabilità, indovinelli, sciarade, anagrammi, cifrari…) su tre livelli; ogni sfida preparata in anticipo e controllata da un programma; niente cronometro, consegne sbagliate contate, calendario per recuperare i giorni passati, allenamento, «Le mie sfide» da copiare o condividere, niente classifica) | `giochi/mental/` (sfide in `sfide/AAAA-MM.js`, motori in `motori/`, viste in `viste.js` e `viste-griglie.js`, enigmi in `strumenti/mental-enigmi.js`, nuove sfide con `node strumenti/mental.js --scorta 60`, prove in `prove/mental.test.js` e `prove/mental.pagina.test.js`); sulla home la carta Giochi e il rettangolo di MENTAL hanno un bordino leggero finché la sfida di oggi non è stata aperta |
| Giochi | Traccia (da soli: una linea dal cerchio all’uscita, alla The Witness; tredici aree tutte aperte, ognuna con la sua regola da scoprire — Frecce, Numeri, Lati, Specchi, Contorni, Occhi — e sette superfici coi lati incollati — Cilindro, Möbius, Sfera, Toro, Klein, RP², Bitoro — dove la linea esce da un lato e rientra dall’altro; 83 tavole controllate per forza bruta, ognuna con una sola soluzione tranne tredici con la ★ che ne hanno due da trovare entrambe; Contorni e Occhi crescono fino a tavole da ragionare a lungo; con tutte le stelle si apre il Segreto; regola nascosta da leggere tenendo premuto; la linea resta in sospeso se si solleva il dito; a tavola risolta, il tasto «3D» mostra la superficie da fuori: cilindro, nastro di Möbius, sfera, ciambella, bottiglia di Klein e superficie di Boy con le loro autointersezioni, bitoro come palla con due manici, e per Klein e RP² anche ruotate in R⁴) | `giochi/traccia/` (superfici e regole in `motore.js`, tavole in `tavole.js`, vista 3D in `vista3d.js`, ricerca di tavole nuove in `strumenti/traccia.js`, prove in `prove/traccia.test.js` e `prove/traccia.pagina.test.js`; sulla home il rettangolo prende un bordo oro (con il suggerimento per la dark matter) quando tutte le tavole normali sono risolte e diventa «dark matter» animata (WebGL in `darkmatter.js`), con cornice dorata e la scritta «Completato al 100%» al posto della descrizione, quando ci sono anche tutte le stelle e il Segreto: si ricalcola da `progressi.js`, quindi sparisce se si aggiungono livelli; prove in `prove/traccia.progressi.test.js`) |
| Giochi | GRAVITÀ (da soli: ruoti il mondo e la gravità porta te, i blocchi e le monete; ogni rotazione costa, si vince fermi sull'uscita con tutte le monete; 26 livelli nel piano e 13 in 3D, scelti col solver; chi li finisce tutti ha il diamante sulla home, e la dark matter se li finisce tutti col minimo di rotazioni; tenendo premuto «Indizio» si vede la prossima mossa) | `giochi/gravita/` (regole in `motore.js`, livelli in `livelli.js`, solver in `strumenti/gravita.js`, generatore in `strumenti/gravita-genera.js`, prove in `prove/gravita.test.js` e `prove/gravita.pagina.test.js`, progressi in `progressi.js`); 3D in `giochi/gravita3d/` (`strumenti/gravita3d.js`, `prove/gravita3d*.test.js`) |
| Altro | Poker (fiches sul telefono, multigiocatore) | `giochi/poker/` |
| Altro | 7 Wonders (punti finali di tutti, scienza con jolly, storico) | `giochi/7wonders/` |
| Altro | Wavelength (una scala tra due estremi, una ruota col bersaglio nascosto che si gira col tasto o col dito, lancetta, due squadre o cooperativa) | `giochi/wavelength/` |
| Altro | Chi inizia (un dito a testa: chi inizia, squadre, ordine di gioco) | `giochi/chiinizia/` |
| Altro | In fronte (scritta bianca su nero, in grassetto, grande quanto tutto lo schermo in orizzontale, da mettere in fronte a chi deve indovinare: una parola, o più parole che passano col doppio tocco con «Fine» dopo l’ultima, anche mescolate; anteprima mentre si scrive, tieni premuto per tornare, «Capovolgi» per tenere il telefono dall’altro lato) | `giochi/infronte/` (font Archivo variabile in `font/`, prove in `prove/infronte.pagina.test.js`) |
| Expansions | Secret Hitler: Dossier (espansione per il gioco fisico: ruoli dal telefono, un indizio logico vero a testa, rapporti al Presidente, poteri liberali a scelta tra Voto segreto, Testimone, Inchiesta e Confronto, Voltagabbana facoltativo, indagine ed esecuzione) | `giochi/dossier/` |
| Expansions | Camel Up: Economics (espansione per Camel Up 2ª edizione: il telefono fa da piramide con sequenza dei dadi fissata a inizio tappa e impronta SHA-256 verificabile, asta segreta per una licenza di spionaggio con tre domande, Borsa LMSR sul vincitore di tappa con prezzi d’apertura dalla classifica, portafogli, liquidazione, punteggio finale sterline + guadagno in Borsa / 10) | `giochi/camelup/` (logica in `motore.js`, prove in `prove/camelup.test.js`, simulazioni in `prove/camelup.bilanciamento.js`) |
| Expansions | Nome in Codice: Double Agents (espansione per Codenames, «Nome in Codice» in italiano: due mappe segrete diverse generate dal telefono, 3 doppi agenti condivisi che conquista chi li tocca per primo, punti intelligence fino a 7 con bonus di coppia, intercettazioni a sorpresa sulla prima scelta avversaria, messaggi criptati da 1 o 2, un’indagine segreta, annulla onesto, debriefing con tutti i segreti, regolamento illustrato) | `giochi/codenames/` (logica in `motore.js`, prove in `prove/codenames.test.js` e `prove/codenames.pagina.test.js`, simulazioni in `prove/codenames.bilanciamento.js`) |
| Expansions | 7 Wonders: Secret Societies (espansione per 7 Wonders con un solo telefono: società segrete con missione e potere, Concilio che vota una legge per l’Era II e III con Sigillo e veto, Patti pubblici con scelta segreta Leale/Traditore ribilanciati come «caccia al cervo», Patrocini, scommesse sulle costruzioni degli altri, verifica sì/no a fine Era, rivelazioni, archivio segreto, punti portati nel conteggio di 7 Wonders) | `giochi/societa/` (logica in `motore.js`, prove in `prove/societa.test.js` e `prove/societa.pagina.test.js`, conti in `prove/societa.bilanciamento.js`) |

> Le istruzioni complete per Claude (dove mettere parole e ruoli, convenzioni, come provare e pubblicare)
> sono in [`CLAUDE.md`](CLAUDE.md).

## Aggiungere un gioco

1. Crea la cartella `giochi/<nome>/` con dentro `index.html`.
   Nell'`<head>` metti le due righe comuni (passaggi morbidi tra le pagine), in cima alla pagina
   il link per tornare all'hub e in fondo lo script comune:
   ```html
   <style>@view-transition{navigation:auto}</style>
   <link rel="stylesheet" href="../../comune/app.css">
   <script src="../../giochi.js"></script>
   <script src="../../comune/pulizia.js"></script>
   ...
   <a href="../../">‹ Giochi</a>
   ...
   <script src="../../comune/app.js"></script>
   ```
2. Aggiungi una riga in [`giochi.js`](giochi.js):
   ```js
   { categoria: 'carte', nome: 'Scopa', descrizione: 'Primiera, settebello, scope', link: 'giochi/scopa/', colore: '#3A6A98' },
   ```
   Per una nuova categoria aggiungi una voce anche in `categorie`
   (con `diretto: true` la carta della home apre subito il primo gioco della categoria).
   Se la pagina usa altri file (come `parole.js` di Impostore), elencali in `extra`
   così funzionano anche senza connessione.

Fatto il push su `main`, GitHub Pages pubblica in circa un minuto e tutti vedono la novità
alla prossima apertura: il service worker (`sw.js`) chiede sempre prima la versione nuova alla
rete e usa la copia salvata solo senza connessione. Non c'è nessun numero di versione da cambiare.

## Dove stanno i dati

- **Segnapunti, 7 Wonders, Contapunti, Impostore, Lupus, Chi inizia, In fronte, Wavelength, Dossier, Hex ad Aste, Quoridor, Camel Up: Economics, Nome in Codice: Double Agents, 7 Wonders: Secret Societies, Claude Machine, ALIBI, MENTAL, Traccia, GRAVITÀ:** le partite e le impostazioni stanno sul
  telefono che li usa (localStorage). I nomi dei giocatori sono in comune tra Impostore e Lupus.
- **Poker:**
  - ogni tavolo sta su tre server MQTT pubblici e gratuiti (un messaggio per tavolo, sovrascritto a ogni mossa) e in
    una copia su ogni telefono che ci è entrato;
  - «Chiudi il tavolo» nel menu mostra a tutti la classifica finale e cancella il tavolo dai telefoni, mentre sui
    server resta solo la classifica (meno di 1 KB);
  - le copie dei tavoli fermi da più di 7 giorni si cancellano da sole.
- **Claude Machine, stanze:** ogni stanza sta sugli stessi tre server MQTT del poker; «Chiudi e cancella» la cancella
  per tutti (resta solo una lapide vuota, che scade dopo un giorno) e comunque i server la cancellano da soli dopo 12 ore.
- **Pulizia:**
  - un gioco non aperto da più di 7 giorni torna come nuovo: via nomi, squadre, impostazioni e partita;
  - il tasto «Pulisci tutto» in fondo alla home (da tenere premuto) lo fa subito per tutti i giochi;
  - gli storici di 7 Wonders, Dossier, Camel Up: Economics, Nome in Codice: Double Agents, Secret Societies, ALIBI,
    MENTAL (le sfide giocate e come sono andate) e Traccia (le tavole risolte) restano;
  - le chiavi di ogni gioco sono nel campo `dati` di `giochi.js` (vedi `comune/pulizia.js`).
- **Parole, domande e luoghi di Impostore e ruoli di Lupus:** solo nella repo, così sono uguali per tutti e non si perdono.
  - `giochi/impostore/parole.js`: pacchetti (Standard, Roma, Matematica, Musica, Personaggi, Meme), ognuno con le sue
    categorie. Per un pacchetto nuovo si copia un blocco e si cambia `id` e `nome`; `attivo: true` lo accende di base.
  - `giochi/lupus/ruoli.js`: ogni ruolo ha squadra, descrizione, se e quando si sveglia di notte, ordine di chiamata
    e cosa fa il narratore. In cima al file c'è la spiegazione di ogni campo. Le partite in corso
  di Dichiarare, Pegno e Tresette sono le stesse della vecchia app `segnapunti`, perché il sito è lo stesso.
- **MENTAL:** le sfide sono file della repo (`giochi/mental/sfide/`), uguali per tutti; niente cronometro: i giorni
  completati e come sono andati restano sul telefono (`gds-mental-storico`). Non c'è un server: la data viene
  dall'orologio del telefono.
- **Poker:** il tavolo passa da broker MQTT pubblici (EMQX, HiveMQ, Mosquitto) e ogni telefono ne tiene una copia.
  Chi conosce il codice del tavolo può vedere nomi e fiches.

## Provenienza

- `giochi/segnapunti/` viene dalla repo `segnapunti`, con l'aggiunta del link all'hub e della scelta del gioco via `#`.
- `giochi/poker/` viene dalla repo `pokercontachips`, con il link all'hub.
- `giochi/7wonders/` estende il calcolatore dei punti scienza con tutte le categorie, la classifica
  (a pari punti vince chi ha più monete) e lo storico delle partite.
