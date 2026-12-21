# Istruzioni per Claude: Giochi di Simo

Leggi questo file prima di toccare la repo. Simo chiede le modifiche in chat (spesso dal telefono)
e vuole che tu faccia **tutto da solo**: modifica, prova, commit e push. Lui non tocca GitHub.

- **Sito:** https://corrsimone1-maker.github.io/giochidisimo/
- **Repo:** `corrsimone1-maker/giochidisimo`, branch `main`. GitHub Pages pubblica da `main` / root:
  dopo il push il sito si aggiorna da solo in circa un minuto.
- **Lingua:** tutto in italiano, sia l'interfaccia sia i commenti nel codice.

## Come si lavora

1. Aggiungi la repo alla sessione (con permesso di push), clonala e lavora su `main`.
2. Fai la modifica.
3. Prova in un browser vero. Playwright è in `/opt/node-tools/node_modules/playwright`, con
   `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`. Servi la repo con `python3 -m http.server`,
   blocca i Google Fonts (dalla sandbox non si raggiungono) e usa un viewport da iPhone
   (`390×844`, `hasTouch`, `isMobile`). Controlla gli errori della pagina e guarda gli screenshot.
4. Fai commit e push su `main`. Messaggi di commit in italiano.
5. Aspetta che finisca la pubblicazione: l'API `GET /repos/corrsimone1-maker/giochidisimo/actions/runs?per_page=1`
   deve dare `completed`/`success` sull'ultimo commit.
6. Verifica la pagina pubblicata con WebFetch aggiungendo `?v=<sha>`, perché la cache di GitHub
   tiene la versione vecchia fino a una decina di minuti. Dalla shell `github.io` di solito non si raggiunge.
7. Rispondi corto: cosa è cambiato e dove si trova nell'app.

**Versione:** in fondo alla home, al centro della riga con «Pulisci tutto» e «Condividi», c'è un «vN» piccolissimo
(`<span class="ver">` in `index.html`, scritto nell'HTML, non da JavaScript, così si legge anche con WebFetch). **Alzalo di 1
a ogni modifica pubblicata** (nello stesso commit; è partito dal numero dei commit della repo: 49 il 23/11/2026, quindi v50 con quello che l'ha introdotto: una stima, non va tenuta precisa): serve a Simo, e a te nella verifica del punto 6, per sapere se sul telefono
è arrivata la versione nuova. Se vedi il numero vecchio, la cache di GitHub non si è ancora aggiornata (fino a una decina di minuti).

## Struttura

| File | Cosa fa |
|---|---|
| `index.html` | Home: quattro carte da gioco (categorie), l'elenco dei giochi di ogni categoria e in basso la riga con «Pulisci tutto» a sinistra (da tenere premuto) e il tastino «Condividi» a destra (foglio di condivisione del telefono, altrimenti copia il link). Quella riga deve restare **l'ultima cosa** della home (scorre con le carte). |
| `giochi.js` | **Registro unico** di categorie e giochi. La home e la copia offline si costruiscono da qui. |
| `sw.js` | Service worker: chiede prima alla rete, usa la cache solo offline. Salva le pagine di `giochi.js` e i file `extra`. |
| `comune/app.js` | Incluso in **ogni** pagina: blocca lo zoom con le dita e il rimbalzo, registra il service worker e offre `gdsAppare(el)` per far entrare una schermata. |
| `comune/app.css` | Incluso in **ogni** pagina: passaggi morbidi (circa 0,2 s) tra le pagine, tra home e categorie, per le schermate (`.appare`) e le finestre (`.velo`). |
| `comune/pulizia.js` | Incluso nell'`<head>` di **ogni** pagina, dopo `giochi.js` e prima dello script del gioco. Cancella i dati dei giochi non aperti da più di 7 giorni e dà `gdsPulizia.tutto()` al tasto «Pulisci tutto» della home (vedi «Pulizia dei dati»). |
| `giochi/<nome>/index.html` | Una pagina per gioco, autonoma (HTML, CSS e JS nello stesso file). |
| `giochi/impostore/parole.js`, `numeri.js`, `luoghi.js` | **Parole di Impostore** (in pacchetti), **domande** della variante Numeri e **luoghi** della variante Luoghi. |
| `giochi/lupus/ruoli.js` | **Ruoli di Lupus**. |
| `strumenti/traccia-soluzioni/` | Schermate con le soluzioni di tutte le tavole di Traccia (una scheda per area) e `soluzioni.json`. Servono solo a Simo, l'app non le usa. Se una tavola cambia, rifarle. |
| `giochi/traccia/progressi.js` | Calcola, dai progressi salvati e dalle tavole di adesso, se Traccia è «completato» (0 niente, 1 oro, 2 dark matter). Lo usa solo la home per il rettangolo di Traccia (vedi «Avvisi sulla home»). |
| `giochi/traccia/darkmatter.js` | Lo shader WebGL2 della dark matter dei rettangoli di Traccia e di GRAVITÀ sulla home (`DARKMATTER.avvia(canvas)`); la home lo carica solo quando serve (vedi «Avvisi sulla home»). |
| `giochi/gravita/minimi.js`, `strumenti/gravita-minimi.js` | Minimo di rotazioni di ogni livello di GRAVITÀ (piano e 3D), per la dark matter; il file si scrive con lo strumento (vedi «Avvisi sulla home»). |
| `giochi/mental/sfide/`, `strumenti/mental.js` e `strumenti/mental-enigmi.js` | **Sfide di MENTAL**, un file per mese, lo strumento che ne prepara di nuove e il catalogo degli enigmi scritti a mano (vedi la sezione MENTAL). |
| `comune/lib/` | **Librerie esterne copiate nella repo** (`mqtt.min.js` per poker e stanze di Claude Machine, `qrcode.js` per il QR del tavolo), con versione, licenza e impronta nel `LEGGIMI.md`. |
| `icone/icona.svg` | **Icona dell'app** (asso di cuori con la S, pedone, piramide a tre livelli sospesi, dado, stelle). I PNG si rigenerano con `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node icone/genera.js`; se cambi l'icona, alza anche il `?v=` nei link `icone/…` delle pagine e del manifest. |

Categorie in `giochi.js`:
- `carte` (Dichiarare, Pegno, Tresette, Conta Monete);
- `contapunti` (con `diretto: true`: la carta della home apre subito il gioco);
- `giochi` (Impostore, Lupus, Perudo, Hex ad Aste, Quoridor, Claude Machine, MENTAL, ALIBI, Traccia, GRAVITÀ);
- `altro` (Poker, 7 Wonders, Wavelength, Chi inizia, In fronte; ha `unita: ['app/gioco','app/giochi']`, quindi la carta dice «n app/giochi»).
- `expansions` (Secret Hitler: Dossier, Camel Up: Economics, Nome in Codice: Double Agents, 7 Wonders: Secret Societies; carta «Expansions» con il fascicolo «Riservato», `unita: ['espansione','espansioni']`).

## Richieste frequenti

### Impostore: varianti e modi → `giochi/impostore/index.html`

Nel pannello «Partita» si sceglie la **variante** (`cfg.variante`) e, sotto, il **modo dell'impostore**:
- **Parole:** come sempre; modi «sa di esserlo» e «sa, con indizio» (vede la categoria; è `cfg.indizio`, che prima era in Impostazioni).
  Le Impostazioni (pacchetti) si vedono solo con Parole.
- **Numeri** (`cfg.modoN`): tutti hanno la stessa domanda e, quando guardano la carta, **scrivono il loro numero** di nascosto
  (obbligatorio, solo cifre con `,` `.` `-`). Finito il giro, la schermata della discussione mostra la domanda vera e i numeri di
  tutti insieme; poi ognuno spiega il suo, in senso antiorario.
- **Luoghi** (`cfg.modoL`): tutti hanno lo stesso luogo; chi inizia fa una domanda a chi ha alla sua destra, che risponde e fa la
  domanda dopo, in senso antiorario. Nella discussione c'è «Elenco dei luoghi» (tutti, per categoria, come la carta di riferimento di
  Spyfall). Con l'impostore che sa di esserlo, a fine round il luogo si mostra solo col tasto, dopo il suo tentativo di indovinarlo.
- **Modi** di Numeri e Luoghi: `sa` (carta rossa, niente indizio), `indizio` (Numeri: «La risposta è …» col `tipo` del gruppo; Luoghi:
  la categoria), `nonsa` (l'impostore riceve un **altro membro dello stesso gruppo**, con una carta identica a quelle degli altri; con più
  impostori hanno tutti lo stesso). Ogni variante ricorda il suo modo.
- Si pesca un **gruppo** non uscito di recente (`cfg.usateN`, `cfg.usateL`, come `cfg.usate` per le parole); dentro il gruppo uno è di
  tutti e un altro dell'impostore (`dueDiversi`). Reset torna a Parole e ai modi di base ma tiene quello che è già uscito.
- **Prove:** `node prove/impostore.test.js` (contenuti) e `prove/impostore.pagina.test.js` (tutte le varianti e i modi nel browser).

### Aggiungere domande (Numeri) → `giochi/impostore/numeri.js`

`self.NUMERI` è un array di gruppi `{ tipo, domande: [...] }` (spiegazione in cima al file):
- le domande di un gruppo si rispondono con **un numero**, sono **simili ma non troppo** (stesso ordine di grandezza, risposte un po'
  diverse) e finiscono con `?`; meglio domande su di sé che di cultura generale;
- `tipo` completa «La risposta è …» (`un numero di ore`, `una cifra in euro`, `un voto da 1 a 10`…) ed è l'indizio dell'impostore;
- almeno due domande per gruppo, apostrofi tipografici, niente doppioni; poi `node prove/impostore.test.js`.

### Aggiungere luoghi (Luoghi) → `giochi/impostore/luoghi.js`

`self.LUOGHI` è un array di categorie `{ cat, gruppi: [[...], ...] }` (spiegazione in cima al file):
- `cat` è l'indizio: deve dire che tipo di posto è senza svelarlo, quindi ogni categoria ha **almeno due gruppi**;
- un gruppo sono luoghi **simili ma non troppo** (`['aeroporto', 'stazione dei treni', 'porto']`): reggono le stesse domande generiche ma
  danno risposte diverse a quelle precise. Almeno due per gruppo;
- un luogo nuovo va nel gruppo giusto, oppure se ne fa uno nuovo con due o tre luoghi simili; nomi comuni minuscoli, nomi propri
  maiuscoli, niente doppioni; poi `node prove/impostore.test.js`.

### Aggiungere parole a Impostore → `giochi/impostore/parole.js`

Le parole si cambiano **solo qui**: nell'app non c'è un editor, per scelta di Simo.

`self.PACCHETTI` è un array di pacchetti `{ id, nome, descrizione, attivo, categorie: { 'Categoria': [...] } }`.
I pacchetti si accendono e spengono dalle Impostazioni dell'app. `attivo: true` vuol dire acceso di base, e oggi lo è solo `standard`.

Pacchetti e categorie attuali:
- **standard**: Cibo, Frutta e verdura, Bevande, Animali, Luoghi, Casa, Oggetti, Vestiti e accessori, Mestieri, Sport,
  Giochi e svaghi, Mezzi di trasporto, Natura e meteo, Feste ed eventi, Strumenti musicali, Corpo e salute,
  Città nel mondo, Tecnologia, Religione e misteri, Idee e concetti, Effetti e sindromi, Situazioni,
  Vita all’italiana, Scuola e università, Arte e storia
- **roma**: Luoghi di Roma, Romanità
- **matematica**: Concetti matematici, Matematici, Vita da matematico
- **musica**: Cantanti italiani, Cantanti e gruppi stranieri, Canzoni
- **personaggi**: Persone famose, Personaggi di fantasia, Film, serie e TV
- **meme**: Meme (ci sono anche «aura» e «caracalla», meme loro), Slang di internet

Regole per le parole:
- Prima controlla quali parole ci sono **già**, in qualunque pacchetto. Confronta senza maiuscole né accenti.
  Le doppie non si aggiungono: dillo a Simo.
- Metti ogni parola nella categoria giusta. Se non ce n'è una adatta, creane una nuova nel pacchetto giusto.
  La categoria è l'indizio che vede l'impostore, quindi il nome deve avere senso.
- I nomi comuni vanno minuscoli (`friggitrice ad aria`), i nomi propri e i marchi maiuscoli (`IKEA`, `Walter White`).
- Usa gli apostrofi tipografici dentro le stringhe con apici (`'Vita all’italiana'`), oppure le virgolette doppie se serve `'`.
- Le parole di internet o «nostre» vanno in `meme`. Le persone e i personaggi vanno in `personaggi`.
  Ricorda a Simo che quei pacchetti sono spenti di base.
- Dopo la modifica verifica che non ci siano doppioni:

```bash
node -e "const self={}; eval(require('fs').readFileSync('giochi/impostore/parole.js','utf8'));
const n=w=>w.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim(), s=new Map();
for (const p of self.PACCHETTI) for (const [c,ws] of Object.entries(p.categorie)) for (const w of ws)
{ const k=n(w); if (s.has(k)) console.log('DOPPIA', w, s.get(k), p.id+'/'+c); s.set(k, p.id+'/'+c); }
console.log('ok');"
```

### Aggiungere o cambiare ruoli di Lupus → `giochi/lupus/ruoli.js`

Anche i ruoli si cambiano **solo qui**: nell'app si sceglie soltanto quanti giocatori hanno ogni ruolo.
In cima al file c'è la spiegazione di ogni campo:
- `id`: unico, senza spazi, da non cambiare una volta usato;
- `nome`;
- `squadra`: `villaggio` | `lupi` | `ambiguo` | `solo`;
- `descrizione`: la legge chi riceve il ruolo;
- `notte`: `''` (non si sveglia) | `prima` | `ogni` | `dalla2`;
- `ordine`: posizione nella notte;
- `narratore`: cosa fa il narratore quando chiama il ruolo, **obbligatorio se `notte` non è vuoto**;
- `branco: true`: si sveglia con i lupi;
- `coiLupi`: nota per il narratore nel turno dei lupi;
- `avviso`: nota in cima alla prima notte;
- `origine`.

Ordine della notte usato finora (il turno del branco è sempre `20`):

```
prima notte: 1 cupido · 3 massone · 4 sorelle · 5 fratelli · 6 mitomane · 7 giudice · 8 selvaggio · 9 canelupo
ogni notte:  10 veggente · 15 guardia · [20 branco] · 21 lupobianco · 22 padre · 23 grandelupo · 25 gufo
             30 strega · 35 volpe · 38 pifferaio · 40 medium (dalla seconda notte)
```

- Un ruolo nuovo va messo nel blocco della sua squadra, con un `ordine` coerente: chi protegge o indaga prima dei lupi, chi reagisce alla vittima dopo.
- Per i ruoli presi da giochi veri (Lupus in Tabula, Lupi di Miller's Hollow, ecc.) controlla le regole su una fonte prima di scrivere la descrizione.
- I ruoli inventati da Simo si scrivono come li descrive lui.
- Nella risposta segnala quello che non hai potuto verificare.

### Lupus col narratore automatico → `giochi/lupus/motore.js` e `index.html`

Chiesto da Simo il 2/11/2026 («mi gasa»): così gioca anche chi farebbe il narratore. In Impostazioni «Chi narra»:
**Una persona** (come prima: il telefono passa al narratore con la scaletta) oppure **Il telefono** (`cfg.narratore`).
Col telefono i giocatori sono **tutti**, nell'ordine in cui sono seduti (antiorario: a destra il successivo, a sinistra il
precedente; serve a volpe, domatore e cavaliere). Opzione «Di chi muore si scopre il ruolo» (`cfg.rivela`, accesa di base).
- **`motore.js`** (`self.LUPUS`, in `extra`, si prova da node): stato `G.A` (spiegato in cima al file), `passi(G)` della notte
  (stesso `ordine` di `ruoli.js`; turno del branco a 20, poi lupo bianco 21 nelle notti pari, padre 22 una volta, grande lupo
  23 finché nessun lupo è morto), `alba(G)`, `voto(G, i)`, `cacciatori`/`sparo`, `vittoria(G)`, `serveGiro(G)`.
  Un passo **finto** (titolari morti, potere finito, villaggio senza poteri dopo l'anziano) si chiama lo stesso e aspetta 6–11 s:
  la pausa non deve dire niente. Ogni ruolo nuovo con `notte` deve avere un `tipo` in `passi` e un'azione in `AZIONI` (pagina);
  se no vale `guarda` (aprono gli occhi, «Fatto»).
- **Notte** (pagina): la voce (`speechSynthesis`, italiana, `parla()` va avanti da sola se il telefono non chiama la fine)
  dice «X, apri gli occhi», chi si sveglia sceglie sul telefono al centro (`scegli`, `avviso`, `bottoni`), poi «X, chiudi gli
  occhi» e 2–4 s a caso. Le scelte vanno in `G.A.nd` e si applicano all'alba; la veggente, la volpe, la medium e la mitomane
  vedono subito il risultato sullo schermo. Lo stato si salva dopo ogni passo: ricaricando, «Riprendi la notte» riparte dal
  passo in corso (serve un tocco perché iOS faccia parlare la pagina). Schermo acceso con Wake Lock dove c'è.
- **Alba**: morti con la causa (e il ruolo, se `rivela`), detti a voce; ringhio del domatore; gufo. Poi, nell'ordine: il
  **cacciatore** morto spara (schermata pubblica), si controlla la **vittoria**, il **giro dei messaggi** (il telefono passa a
  tutti i vivi; gli innamorati di cupido, gli infettati dal padre e gli incantati dal pifferaio leggono il loro messaggio, gli
  altri «Niente di nuovo per te»: si fa ogni volta che quei ruoli sono in gioco, così non svela niente; chi muore nel frattempo
  si salta), infine il **voto** (chi elimina il voto, «Nessuno», «Parità» col capro espiatorio; idiota; «Seconda votazione» del
  giudice, che così si scopre) e «Tutti chiudono gli occhi: notte».
- **Vittoria**: villaggio senza lupi; lupi almeno quanti gli altri (Lupus in Tabula); innamorati ultimi due; lupo bianco ultimo;
  pifferaio con tutti incantati; angelo eliminato al giorno zero o la prima notte (con l'angelo in gioco si comincia dal
  **giorno zero**). Se il gruppo gioca con un'altra regola c'è «Continua la partita».
- Semplificazioni da sapere: una sola mitomane; la strega non vede la vittima se il padre l'ha infettata; le scelte dei lupi
  le tocca uno di loro. Nelle prove `sessionStorage['gds-lupus-vel'] = '0.01'` accelera tutte le pause.
- **Prove:** `node prove/lupus.test.js` (regole); `prove/lupus.pagina.test.js` nel browser (serve `python3 -m http.server 8765`;
  voce finta che registra le frasi).

### Aggiungere un gioco o un'app nuova

1. Crea `giochi/<nome>/index.html`, partendo da una pagina simile. Il Contapunti va bene per le pagine sempre in orizzontale, Impostore per quelle a «passa il telefono».
2. Aggiungi una riga in `giochi.js`:
   - `categoria`, `nome`, `descrizione`, `link`;
   - `colore`: **diverso da tutti gli altri** (oggi, scelti da Simo: Dichiarare verde acceso `#2ED15A`,
     Pegno burgundy `#A3324F`, Tresette lilla `#B39DF0`, Conta Monete oro `#E3B23C`, Contapunti indaco `#4F58D9`,
     Impostore nero `#000000` con `filo: '#FFFFFF'`, Lupus blu notte `#1F2E8C`, Perudo fucsia `#E0249A`, Poker rosso caramella `#E8102A`,
     7 Wonders rosa aranciato color tramonto `#FF8A70`, Chi inizia blu `#3A78E0`, In fronte argento `#C3CAD5`,
     Dossier turchese acceso `#08E8DE`, Hex ad Aste blu elettrico `#006BFF`, Camel Up: Economics sabbia calda `#C8A273`,
     Nome in Codice: Double Agents verde acido `#B7E449`, 7 Wonders: Secret Societies porpora `#9B4DDB`, Claude Machine arancione Claude `#D97757`,
     ALIBI giallo evidenziatore `#F2D21B`, MENTAL verde menta `#3DDCA0`, Traccia crema della linea `#FFE9BD`, GRAVITÀ azzurro cielo `#4FC3F7`,
     Quoridor legno noce `#B8804A` e Wavelength petrolio `#15907F`: scelti da Claude, da confermare con Simo);
   - `filo` (facoltativo): un filo sottile sul lato interno della striscia, per i colori troppo scuri sul fondo;
   - `extra` se la pagina carica altri file, così funzionano anche offline;
   - `dati` con tutte le chiavi che il gioco salva sul telefono (nomi, squadre, impostazioni, partita), tranne gli
     storici. Vedi «Pulizia dei dati».
3. Aggiorna la tabella nel `README.md`.

Convenzioni che Simo ha chiesto, da rispettare in ogni pagina:
- **Pagina:**
  - tema **scuro** (palette notte `#141C2F` / `#1B2540`, oro `#D8A84A`, font Bricolage Grotesque e Figtree);
  - il **lilla** gli piace;
  - in alto a sinistra il link `‹ Giochi` → `../../`;
  - nell'`<head>` `<style>@view-transition{navigation:auto}</style>` e `<link rel="stylesheet" href="../../comune/app.css">`
    (la prima riga va scritta nella pagina, non in `app.css`: da lì Chrome a volte la legge tardi e salta il passaggio),
    subito dopo `<script src="../../giochi.js"></script>` e `<script src="../../comune/pulizia.js"></script>`;
  - in fondo `<script src="../../comune/app.js"></script>`;
  - viewport `width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover`.
- **Reset:** dove si imposta una partita c'è un tasto **Reset** piccolo e sottolineato in alto a destra. Riporta tutto a com'era all'inizio e va toccato due volte entro 3 secondi.
- **Tocchi per sbaglio:**
  - le azioni pericolose si fanno **tenendo premuto** (mescolare, sbloccare, riprendere una moneta);
  - dove serve c'è il blocco schermo: un tocco blocca, per sbloccare si tiene premuto;
  - le azioni frequenti ma sbagliabili hanno «Annulla».
- **Pagine sempre in orizzontale** (Contapunti, Conta Monete, lo schermo nero di In fronte): Simo tiene il telefono in verticale con la rotazione bloccata. Quando è `orientation:portrait` la pagina si gira di 90° con
  `width:100dvh;height:100vw;transform-origin:0 0;transform:rotate(90deg) translateY(-100%)`.
  Usa `clientWidth`/`offsetWidth`, non `getBoundingClientRect`, per le misure dentro la pagina girata.
- **Animazioni:** quello che si apre entra sfumando e salendo di poco, in circa 0,2 s (Simo le vuole pulite e veloci).
  Una finestra sopra la pagina, nascosta con `hidden`, prende la classe `velo`; quando la pagina cambia schermata chiama
  `if (window.gdsAppare) gdsAppare(el)`.
- **Niente schermate intermedie** di impostazioni se non le chiede: si entra subito nel gioco, e le impostazioni stanno in un tasto piccolo.
- **Casualità:** sempre con `crypto.getRandomValues` e scarto dei valori che distorcono il modulo (vedi `randInt` nelle pagine).
- **Dati:** in `localStorage` con prefisso `gds-`. Chiavi in uso:
  - `gds-giocatori` (nomi in comune tra Impostore, Lupus, Dossier, Camel Up: Economics, Secret Societies, ALIBI e il versus a un telefono di Claude Machine);
  - `gds-impostore-v2`, `gds-lupus` (con `narratore` e `rivela`), `gds-lupus-partita` (col narratore automatico anche `auto`, `rivela` e lo stato `A`);
  - `gds-contapunti`, `gds-chiinizia`, `gds-perudo`, `gds-contamonete`;
  - `gds-infronte` (`modo`, i testi `una` e `piu`, le opzioni `maiuscolo`, `mescola`, `capovolto` e `giro`: `{ firma, ordine, i }`, a che parola si è con «Più parole»);
  - `gds-hex` (impostazioni: `n`, `colori`, `mazzo`), `gds-hex-partita` (`n`, `mosse: [[casella, squadra], ...]`, `sel`, `gettone`);
  - `gds-quoridor` (impostazioni: `modo` 1|2, `liv`, `col`: i due colori), `gds-quoridor-partita` (`mosse`: elenco di testi come `m74`, `h35`, `v15`);
  - `gds-dossier` (impostazioni), `gds-dossier-partita` (partita in corso, segreti compresi), `gds-dossier-storico` (risultati, per bilanciare);
  - `gds-camelup` (impostazioni e chi inizia), `gds-camelup-partita` (partita: eventi e sequenze dei dadi, segreti compresi), `gds-camelup-storico` (risultati, per bilanciare);
  - `gds-codenames` (`cfg` e `primo`), `gds-codenames-partita` (partita: mappa segreta ed eventi), `gds-codenames-storico` (risultati, per bilanciare);
  - `gds-societa` (`cfg`), `gds-societa-partita` (partita: società, decreti, eventi, schede segrete comprese, e `ui`), `gds-societa-storico` (riassunti, per bilanciare);
  - `gds-alibi` (modo, livello, luogo, telefoni), `gds-alibi-partita` (`par` e `caso` intero, telefoni, `io`, consegna, accusa, taccuino `tac`), `gds-alibi-storico` (casi chiusi: risolto o no, durata);
  - `gds-machine` (impostazioni e nome), `gds-machine-partita` (partita o sessione di stanza), `gds-machine-stanze` (stanze aperte su questo telefono);
  - `gds-mental-partite` (tavole a metà di MENTAL, per data, e allenamenti `data|prova`), `gds-mental-storico` (l'esito ufficiale di ogni giorno giocato, con le consegne sbagliate: è «Le mie sfide»);
  - `gds-mental-visto` (il giorno di Roma in cui è stata aperta la sfida di MENTAL, la scrive la pagina di MENTAL e la legge la home per il bordino; sta solo lì, non in `dati`);
  - `gds-traccia` (dove eri rimasto: `area`, `idx` per area), `gds-traccia-storico` (`{ v: 1, t: { idTavola: ['RRUL…'] }, logo }`: le soluzioni trovate come direzioni, cioè i progressi e le stelle);
  - `gds-gravita` e `gds-gravita3d` (dove eri rimasto: `liv`, `az`), `gds-gravita-storico` (`{ v: 1, t: { idLivello: { m, f } } }`: record di rotazioni e firma della mappa), `gds-gravita-sigillo` (`{ d: 1 }` diamante, `{ d: 1, dm: 1 }` dark matter: la home l'ha visto, si può cancellare senza danni);
  - `gds-traccia-sigillo` (`{ h, l }`: ultimo livello di «completato» calcolato dalla home, `l` = 0/1/2, e l'impronta `h` di storico e tavole con cui è stato calcolato; serve a non far lampeggiare il rettangolo, si può cancellare senza danni);
  - `gds-wavelength` (`modo`, `usate`: le carte già uscite), `gds-wavelength-partita` (lo stato di `WL`, bersaglio compreso);
  - `giochidisimo:7wonders` e `giochidisimo:7wonders:storico`;
  - poker, con il vecchio prefisso `fiches:` (vedi la sezione Poker);
  - `gds-ultimo-uso` (quando è stato aperto l'ultima volta ogni gioco, la scrive `comune/pulizia.js`).

  Non cambiare il formato di una chiave senza convertire i dati vecchi.
- **Giro al tavolo:** si gioca sempre in **senso antiorario** (il prossimo è a destra), tranne a poker. Nei testi
  scrivi «antiorario» e, quando le regole originali dicono «a sinistra», adatta a «a destra».
- **Disegni:** solo disegni originali. Niente riproduzioni di disegni protetti: per esempio le facce vere delle monete in euro non si copiano, e infatti le monete di Conta Monete sono inventate.

### Avvisi sulla home (MENTAL, Traccia e GRAVITÀ) → `index.html`

Chiesti da Simo il 2/12/2026, per vedere a colpo d'occhio cosa c'è da fare. Tutto si ricalcola ogni volta che si apre la home
(e quando si torna sulla pagina), niente è scritto «a mano».
- **MENTAL da vedere:** un bordino leggero (menta `#3DDCA0`) sulla **carta Giochi** della home e sul **rettangolo di MENTAL** nell'elenco,
  finché la sfida di oggi non è stata aperta. La pagina di MENTAL scrive in `gds-mental-visto` il giorno (di Roma) quando mostra la
  sfida di oggi (`segnaVisto` in `giochi/mental/index.html`, anche da `#gioca=oggi`); la home confronta con `oggiRoma()`. Ogni giorno
  nuovo il bordino ritorna. Non compare prima del lancio né dopo l'ultimo giorno di `MENTAL_INDICE` (la home carica
  `giochi/mental/sfide/indice.js`: se sfide pronte finiscono, niente bordino). Il segno è marcato dall'elemento `data-mental`.
- **Traccia completato** (rettangolo di Traccia nell'elenco Giochi), calcolato da `giochi/traccia/progressi.js`:
  - **bordo oro** (`.game.oro`): tutte le tavole delle aree normali risolte, almeno una soluzione a testa (stelle e Segreto non contano).
    Al posto della descrizione c'è il suggerimento `SUGGERIMENTO_DM` («Tutti i livelli fatti! Prova a completare tutte le stelle e i livelli
    segreti per ottenere la dark matter.»);
  - **dark matter** (`.game.dm`): in più tutte le stelle (ogni tavola con `stella` ha tutte le sue soluzioni) e tutte le tavole
    del Segreto. Fondo animato **disegnato con WebGL2** (`giochi/traccia/darkmatter.js`, `self.DARKMATTER.avvia(canvas)`, in `extra` di Traccia,
    caricato dalla home solo quando serve con `dmAvvia()`): vene di plasma magenta, azzurre e lilla nel fumo viola, indaco, prugna e blu,
    su **tutto** il rettangolo (scelta di Simo dopo aver visto 9 proposte in GIF: «a passo d'uomo», molto lento). È un fragment shader
    con rumore 4D (due dimensioni sono un cerchio nel tempo): il ciclo di `PERIODO` (6 s) si richiude senza salti; `RAGGIO` è quanto si
    muove (più alto = più movimento). 24 fps, risoluzione ridotta che scende da sola se il telefono fa fatica, si ferma con pagina
    nascosta o rettangolo fuori vista, con «movimento ridotto» disegna un solo fotogramma; senza WebGL2 resta il fondo CSS di `.dm-gl`.
    Cornice e angoli dorati come le copertine dei libri, titolo dorato e, al posto della descrizione, «Completato al 100%» in
    maiuscoletto piccolo tra due ghirigori dorati (`FIORITURA`, uno specchiato; niente simbolo sotto il titolo).
  - **Se si aggiungono livelli spariscono da soli:** si ricalcola dalle tavole di `tavole.js` di quel momento (tavola nuova, area
    nuova, una soluzione in più per una stella, tavola modificata la cui vecchia linea non regge più: il motore la ricontrolla come fa
    la pagina). Una tavola nuova nel Segreto toglie solo la dark matter, una nei livelli normali toglie anche l'oro. Non serve toccare
    niente, ma se aggiungi tavole **rilancia** `node prove/traccia.progressi.test.js`.
  - **Come funziona:** la home legge `gds-traccia-storico`; se c'è carica (a richiesta) `tavole.js` e `progressi.js`, e `motore.js`
    solo se la stima veloce dice che potrebbe essere completo. Il risultato va in `gds-traccia-sigillo` con un'impronta di storico +
    tavole: finché l'impronta è la stessa non si ricalcola, e il primo disegno usa l'ultimo livello salvato (niente lampo).
- **GRAVITÀ completato → diamante** (`.game.diam`): tutti i livelli di `giochi/gravita/livelli.js` e `giochi/gravita3d/livelli3d.js`
  hanno un record valido (`GRPROG.completo`). Rettangolo a facce di diamante chiare (SVG fatto da `facce()`, sempre uguale), bordo
  iridato, un riflesso che passa, qualche scintilla (ferme con «movimento ridotto»), nome blu notte e «Completato al 100%» al posto
  della descrizione. La home carica `progressi.js` e i due file dei livelli solo se c'è `gds-gravita-storico`; **se si aggiungono
  livelli il diamante sparisce da solo** finché non si risolvono. Si prova nelle due `prove/gravita*.pagina.test.js`.
- **GRAVITÀ al minimo → dark matter** (chiesta da Simo il 12/12/2026, al posto dell'idea delle stelle): se **tutti** i 39 livelli
  hanno il record uguale al **minimo di rotazioni** (`GRPROG.perfetto`), il rettangolo diventa **dark matter**, identico a quello di
  Traccia (`.game.dm`, canvas `dm-gl`, angoli e «Completato al 100%»; `dmAvvia()` avvia un'istanza per canvas, quindi anche due
  insieme). Il minimo viene da `giochi/gravita/minimi.js` (`self.GRAVITA_MINIMI = { id: { m, f } }`, `f` = firma del livello),
  **scritto da `node strumenti/gravita-minimi.js`** col solver e controllato da `prove/gravita.test.js` (deve essere uguale al calcolo
  fresco). **Se cambi o aggiungi un livello rilancia lo strumento**: una voce mancante o con firma diversa vuol dire «niente dark
  matter» (mai il contrario), e la prova si ferma finché il file non è aggiornato. La home carica `minimi.js` solo a diamante ottenuto;
  il sigillo diventa `{ d: 1, dm: 1 }`. A fine livello l'ultimo che completa la dark matter dà «Dark matter!»; nell'elenco di GRAVITÀ
  la riga sotto il titolo dice «Dark matter: tutto al minimo».
- **Prove:** `node prove/traccia.progressi.test.js` (livelli 0/1/2 con le soluzioni di tutte le 83 tavole, soluzioni doppie o
  sbagliate, livelli aggiunti, tavola modificata); nel browser serve l'orologio spostato in un giorno dentro `MENTAL_INDICE`
  (`page.clock.setFixedTime`) e `localStorage` di Traccia pieno, poi si guardano le classi `nuovo`, `oro`, `dm` e gli screenshot.

### Pulizia dei dati → `comune/pulizia.js`

Simo vuole ritrovare tutto se chiude l'app per sbaglio, ma dopo una settimana non gli interessa più niente:
nomi, squadre, impostazioni e partite di un gioco che non usa vanno via.
- **Automatica:** quando un gioco non viene aperto da più di **7 giorni**, alla prossima apertura di qualunque pagina
  si cancella tutto quello che salva. Aprire o usare il gioco rinnova i 7 giorni: l'uso si segna all'apertura, al ritorno
  in primo piano, all'uscita e al cambio di `#`, in `gds-ultimo-uso`.
- **Tasto «Pulisci tutto»** in fondo alla home, a sinistra di Condividi, da tenere premuto 1,2 s: cancella subito i dati
  di tutti i giochi, compresi nome e tavoli del poker.
- **Restano sempre:**
  - gli storici (`giochidisimo:7wonders:storico`, `gds-dossier-storico`, che serve a bilanciare gli indizi, `gds-camelup-storico`,
    `gds-codenames-storico`, `gds-societa-storico`, `gds-alibi-storico`, `gds-mental-storico`, `gds-traccia-storico`, cioè i progressi di Traccia, `gds-gravita-storico`, i record di GRAVITÀ,
    `gds-mental-visto`, `gds-traccia-sigillo` e `gds-gravita-sigillo`, segni che la home ricalcola da sola);
  - `fiches:device`;
  - tutto ciò che non è elencato. Sullo stesso indirizzo `corrsimone1-maker.github.io` ci sono anche altri siti di
    Simo, quindi **mai** `localStorage.clear()`.
- **Cosa cancella:** il campo `dati` di ogni gioco in `giochi.js`, che può essere:
  - una chiave intera;
  - alcuni campi di una chiave: il segnapunti tiene `g1`/`g2`/`g3` di Dichiarare, Pegno e Tresette nella stessa chiave;
  - `{ poker: true }`.
- **Chiavi in comune:** una chiave in comune (`gds-giocatori`, `tab` del segnapunti) si cancella solo quando sono
  scaduti tutti i giochi che la elencano.
- **Prima volta:** i giochi che hanno già dei dati partono da adesso.
- **Poker:** le copie dei tavoli ferme da più di 7 giorni (ora `t` del tavolo) o chiuse si tolgono anche se il poker si
  usa, insieme a `fiches:session` / `fiches:last` se puntavano a quelle.
- **Se un gioco salva una chiave nuova,** aggiungila al suo `dati`, aggiungi un caso in `prove/pulizia.test.js` e lancialo:
  ```
  python3 -m http.server 8765 &
  PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node prove/pulizia.test.js
  ```

### Secret Hitler: Dossier → `giochi/dossier/index.html`

Espansione di Simo per il Secret Hitler fisico: tema «bunker» scuro (rosso spento `#A6463D`, verde acqua spento `#4E8C86`,
font Stardos Stencil e Special Elite solo in questa pagina). Si usano tabellone, mazzo delle leggi e carte Ja/Nein veri;
l'app sostituisce le buste dei ruoli e dà gli imprevisti.
- **Indizi:** `frase()` e `nuovoIndizio()` generano frasi vere sul mondo reale (chi è del partito fascista, chi è Hitler),
  che non nominano chi le riceve e sono vere tra il 30% e il 70% dei mondi possibili. Una forma nuova va aggiunta in `frase()`
  e nell'elenco `tipi` del livello giusto in `LIVELLI`; poi verifica con un controllo indipendente che migliaia di indizi
  generati siano tutti veri.
- **Opzioni:** rapporti al Presidente a ogni legge liberale, poteri liberali (Voto segreto, Testimone, Inchiesta, Confronto)
  sotto le caselle di `SLOT`, Voltagabbana alla 3ª legge liberale. Tutte si scelgono in Impostazioni prima della partita.
- Le regole spiegate stanno nella schermata «Come funziona» della pagina: se cambi una meccanica, aggiornala anche lì.

### Camel Up: Economics → `giochi/camelup/`

Espansione di Simo per Camel Up **2ª edizione** (cinque cammelli, due pazzi, dado grigio). Tema «deserto di notte» (sabbia
`#D9BE90`, bronzo `#A97A4C`, oro spento `#C8AA66`, font Marcellus e Figtree solo in questa pagina); colori vivi solo per i cammelli.
Si usano tabellone, cammelli, tessere e sterline veri: il telefono sostituisce **solo la piramide**, gestisce asta e spionaggio,
la Borsa e i crediti virtuali (separati dalle sterline). **Non conosce il tabellone**: non va fatto finta che i prezzi lo seguano.
- **`motore.js`** (in `extra`): tutta la logica, senza pagina. La partita salvata è `{ id, cfg, nomi, primo, partenza, tappe:
  { n: { seq, sale, hash } }, eventi }` e lo stato si ricava **rigiocando gli eventi** (`CU.stato`). Eventi: `asta`, `primo`,
  `dado`, `compra`, `vendi`, `tavolo`, `spia`, `traguardo`, `liquida`, `punteggi` (spiegati in cima al file). Ogni evento cambia
  saldo, portafoglio e mercato insieme. Gli eventi portano `g` (chi agisce) e il dado anche `k`: un doppio tocco viene rifiutato.
- **Dadi:** la sequenza di ogni tappa (permutazione dei sei dadi + risultati, `randIntCrypto` con scarto) si fissa una volta in
  `preparaTappa` e non cambia più, nemmeno annullando. Impegno: `sha256(testoImpegno(...))` (SHA-256 scritto a mano, sincrono).
- **Annulla:** toglie l'ultimo evento. `asta` e `spia` non si annullano (si vedrebbero offerte o risposte).
- **Borsa:** LMSR con le forme chiuse `R·b·log1p(p·expm1(±1/b))`; crediti in **centesimi interi**, acquisti per eccesso e
  vendite per difetto (niente arbitraggio). Prezzi d'apertura `APERTURA` per posto in classifica (prima tappa e dalle altre),
  stimati con `prove/camelup.bilanciamento.js`. `TIPI_MERCATO.testa` (testa a testa) è pronto nel motore ma spento: per
  accenderlo servono schermate e scelta delle coppie.
- **Parametri di base diversi dalla proposta originale** (decisi con le simulazioni, spiegati nella schermata Regole):
  apertura dalla classifica (non 20% a tutti), capitale 60 (non 40), domande 5/2/2 (non 6/4/2).
- **Prove:** `node prove/camelup.test.js` (piramide, distribuzioni, impegno, asta, spionaggio, LMSR, limiti, turni, annullamenti,
  fuzz sui saldi). Se cambi una regola aggiungi un caso. `node prove/camelup.bilanciamento.js` stampa i numeri del bilanciamento.
- Le regole spiegate stanno in `renderRegole()`: se cambi una meccanica o un parametro di base, aggiornale lì.

### Nome in Codice: Double Agents → `giochi/codenames/`

Nell'elenco della home si chiama **«Nome in Codice: Double Agents»** (scelta di Simo; in `giochi.js` gli spazi
dentro «Nome in Codice» e «Double Agents» sono `\u00A0`, così la riga va a capo solo dopo i due punti). Dentro la pagina
resta «Codenames», più corto.

Espansione di Simo per il Codenames fisico (25 carte parola e tessere vere, niente carte chiave). Tema «bunker di intelligence»
(antracite `#0B0D0C`, verde acido `#B7E449`, salvia `#7E8F70`, ambra `#E2A94C` per avvisi e doppi agenti; rosso `#E0574B` e blu
`#4D8CF0` solo per le squadre; font Chakra Petch, IBM Plex Mono e Figtree solo in questa pagina).
- **Mappa:** 7 solo rossi, 7 solo blu, 3 doppi (`D`), 7 neutrali, 1 assassino, mescolati con Fisher–Yates e `randIntCrypto`.
  Posizioni 0–24 = A1…E5 (colonne A–E, righe 1–5 viste dai capispia). Ogni capospia vede le sue 10 parole tutte uguali.
- **`motore.js`** (in `extra`): tutta la logica, senza pagina. Partita `{ v, id, cfg, mappa, primo, eventi, svelate, annullati, ui }`;
  lo stato si ricava **rigiocando gli eventi** (`DA.stato`). Eventi: `indagine`, `indizio`, `criptato`, `intercetta`, `tocco`
  (con `k` contro i doppi tocchi), `stop` (spiegati in cima al file). Punti: `e + d + (d ≥ 2 ? 1 : 0)`.
- **Privacy:** la plancia usa solo `DA.vistaPubblica(S)`, le mappe solo `DA.vistaPrivata(S, s)`. Le prove controllano che la plancia
  sia identica con o senza intercettazione (e ovunque sia), per qualunque messaggio criptato e qualunque indagine. Il gettone di
  intercettazione si scala **al primo tocco**, così il contatore non dice se l'intercettazione c'è. Le schermate riservate si aprono
  tenendo premuto e si chiudono da sole con `visibilitychange` (telefono bloccato) e dopo 3 minuti di sola consultazione.
- **Annulla:** toglie l'ultimo evento. Non si annullano `indagine`, `criptato` e il primo tocco contro un'intercettazione piazzata
  (mostrerebbero segreti già visti). Un tocco annullato finisce in `svelate`: la carta resta «nota» a tutti.
- **Parametri di base diversi dalla proposta originale** (decisi con le simulazioni, spiegati nel capitolo 13 del regolamento):
  `bonusRisposta: 1` (un'intercettazione in più a chi gioca per secondo; senza, chi inizia vinceva ~59%). Niente intercettazione
  sull'assassino; le intercettazioni sono «a sorpresa» (gli agenti non sanno se ci sono). La soglia non supera 7 (`LIMITI`).
- **Prove:** `node prove/codenames.test.js` (generazione e uniformità, viste e indistinguibilità, punteggio, intercettazioni, criptati,
  indagine, turni, annullamenti, 5.000 partite casuali). `node prove/codenames.bilanciamento.js` stampa le simulazioni.
  Nel browser: `prove/codenames.pagina.test.js` (serve `python3 -m http.server 8765`). Se cambi una regola aggiungi un caso.
- Il regolamento sta in `renderRegole()` (14 capitoli con schemi): se cambi una meccanica o un parametro di base, aggiornalo lì.

### 7 Wonders: Secret Societies → `giochi/societa/`

Espansione di Simo per il 7 Wonders fisico, da un progetto scritto con un'altra IA e ribilanciato. Tema «Concilio a lume di candela»
(prugna notte `#110D14`, foglia d'oro `#D4AF6A` per le azioni, porpora `#A068D6` per ciò che è segreto, ceralacca `#C8473F` per tradimenti
e avvisi, alloro `#8FB06A` per la lealtà; colori delle carte di 7 Wonders solo nei requisiti; font Cinzel e Figtree solo in questa pagina).
Il gioco vero resta intatto: carte, monete, conflitti e punteggio sono quelli fisici. Un solo telefono al centro.
- **`motore.js`** (in `extra`, `self.SS`): tutta la logica. Partita `{ v, id, cfg, nomi, soc, decreti: { 2, 3 }, spareggio, eventi, ui }`; tutto il
  caso si estrae in `nuovaPartita` (società, tre decreti per Conclave uno per famiglia e mai ripetuti, ordine di spareggio), poi lo stato si
  ricava **rigiocando gli eventi** (`SS.stato`). Eventi: `fineEra`, `relazione`, `urne`, `scheda`, `apriEra`, `verifica`, `missioni` (spiegati in cima
  al file). Fasi: Era I → Conclave II (mercato, cabina, esito) → Era II → verifica → Conclave III → Era III → verifica → missioni → fine.
- **Requisiti** come stringhe (`col:v:2`, `stadi:1`, `colori:3`, `vinci`, `norosse`, …) con testi in `requisito()`/`breve()`. A fine Era il telefono
  chiede solo le domande sì/no che servono (`domande()`), sempre **tutti** gli obblighi, anche dei traditori, così le domande non svelano niente.
- **Privacy:** lo schermo condiviso usa solo `SS.vistaPubblica(S)`; le prove controllano che non cambi con voti, Sigilli, intenzioni, scommesse
  e poteri. La cabina passa di mano con una schermata neutra che si apre tenendo premuto; le schermate riservate si coprono con
  `visibilitychange`. Una scheda sigillata non si annulla; le azioni pubbliche sì. Lo Scrutinio guardato resta usato anche se si copre la cabina
  (`P.ui.scrut`).
- **Parametri di base diversi dalla proposta** (spiegati nel capitolo «Scelte di bilanciamento» del regolamento e in
  `prove/societa.bilanciamento.js`): Patto +4/+4, tradito −1 (con i numeri originali Δ = 1 − c non dipendeva dalla fiducia nel partner),
  obblighi da 2 carte, Agente Libero +1 con 3 colori, scommesse senza moneta (pagarla in pubblico svelava chi scommetteva), decreti da 2 carte e
  Tregua Sacra, società che non dipendono da moduli spenti (Velo solo con le scommesse). Preset in `SS.PRESET` (Consigliata, Numeri della
  proposta, Alta posta).
- **Fine partita:** «Porta i punti nel conteggio di 7 Wonders» somma i punti nella riga Extra di `giochidisimo:7wonders` (aggiunge i nomi
  mancanti, accende Extra) e segna 7 Wonders come usato in `gds-ultimo-uso`, se no `pulizia.js` cancellerebbe subito i punti scritti.
- **Prove:** `node prove/societa.test.js` (generazione, fasi, validazioni, elezione, matrice dei Patti, poteri, missioni, privacy, annullamenti,
  5.000 partite casuali); nel browser `prove/societa.pagina.test.js` (serve `python3 -m http.server 8765`). Se cambi una regola aggiungi un caso.
- Il regolamento sta in `htmlRegole()` (12 capitoli): se cambi una meccanica o un parametro, aggiornalo lì.

### ALIBI → `giochi/alibi/`

Gioco investigativo nato da un dossier di progetto di Simo (scritto con un'altra IA, «progetto sospeso»); direzione artistica e
regole lasciate a Claude. Tema «giallo di notte»: grafite fredda (`#0D0F12`, piani `#15181D`/`#1C2026`), giallo evidenziatore
`#F2D21B` come unico accento, rosso `#D2453A` solo per la scena del delitto e i timbri, pianta disegnata col gesso; font Playfair
Display (titoli in corsivo), Courier Prime (fascicoli e verbali) e Figtree solo in questa pagina.
- **Idea:** il caso non si scrive, si **simula**. Un luogo (pianta con stanze e porte); le posizioni di tutti all'ora del delitto, poi
  passeggiate a caso all'indietro e in avanti (si resta o si passa una porta per quarto d'ora); nella scena, all'ora del delitto, solo il
  colpevole. Le dichiarazioni dicono dov'era ognuno e, se se lo ricorda, chi c'era (i verbali pubblici ricordano meno: `memoriaPub`).
- **Due modi, due modi di nascondere la verità:**
  - `traditore`: i sospettati sono i giocatori; il colpevole mente a voce come vuole, gli innocenti dicono il vero; il personale ha
    verbali pubblici veri. Il caso regge **qualunque bugia**: ogni innocente è scagionato da un testimone che non è né lui né il
    colpevole (G2). La «trappola» G1 (alibi smentibile direttamente) c'è solo in circa un caso su quattro: negli altri si arriva per
    eliminazione, e il regolamento lo dice. Il fascicolo del colpevole suggerisce le stanze dichiarabili senza smentirsi (`alibi`).
  - `coop`: i sospettati sono personaggi con un verbale pubblico **vero ma con dei rifiuti** («si rifiuta di rispondere», `vuoti`);
    all'ora del delitto tacciono il colpevole e altri `rifiuti` sospettati. Nessuno mente. (Una prima versione con un sospettato
    bugiardo era sbagliata: siccome mentiva solo il colpevole, qualunque contraddizione lo indicava subito.)
- **`motore.js`** (in `extra`, `self.AL`): `genera({ codice, nomi, livello, modo, luogo })` è **deterministico** (seme da `VERSIONE` e
  parametri, mulberry32): lo stesso link dà lo stesso caso su ogni telefono, senza rete. `candidati(caso, dich, disponibili)` rifà il
  ragionamento completo («se il colpevole fosse i, tutto torna?»; nel modo traditore non ci si fida di i). Un caso si accetta se:
  - ha una spiegazione semplice per ogni innocente (`spiega`: `dice`, `con`, `prima`, `dopo`);
  - i soli verbali pubblici non bastano (`candidati(pubblici)` ≥ 2);
  - a Medio e Difficile nessun giocatore ci arriva da solo col suo fascicolo: nel modo traditore solo da 5 giocatori (con 2 o 3
    innocenti è impossibile insieme alle ragioni semplici: dimostrazione nel commento in `tentativo`), nel coop con almeno 2 giocatori;
  - nel traditore: qualche innocente non l'ha visto nessuno all'ora del delitto (`soli`) e il colpevole ha almeno una stanza alibi;
  - nel coop: con tutto quello che si sa il colpevole è uno solo.
  **Se cambi la generazione, alza `VERSIONE`**: va nel link (`v=`), e un telefono con un'altra versione avvisa invece di aprire un caso
  diverso.
- **Luoghi** in `LUOGHI` (Villa Ardenza, Teatro Politeama, Espresso del Brennero, Museo Civico): stanze come rettangoli 300×210 (la pagina le
  disegna), `porte` solo tra stanze con un muro in comune (nel treno carrozze in fila), `in` con la preposizione, sigle di due lettere per il
  taccuino. Per aggiungere un luogo: stanze, porte, sigle, personale, sospettati e delitti, poi `node prove/alibi.test.js`.
- **Pagina:** un telefono che gira (consegna dei fascicoli tenendo premuto, rilettura dal tasto «Fascicoli», fascicolo che si chiude se il
  telefono si blocca o dopo 3 minuti) oppure **ognuno col suo**: il link `#c=…&l=…&m=…&u=…&v=…&n=Nome|Nome` (con `URLSearchParams`)
  rigenera il caso; chi lo apre sceglie chi è (`io`). Il link si toglie dalla barra dopo la lettura. Il caso intero si salva in
  `P.caso`; la costruzione mostra «Ricostruisco la serata…». Taccuino per telefono (`tac`), accusa unica tenendo premuto (a maggioranza,
  dice il regolamento), soluzione ragionata (`AL.soluzione`), ricostruzione completa e passi del colpevole sulla pianta.
- **Prove:** `node prove/alibi.test.js` (parametri, codici, determinismo, salvataggio, `candidati` contro una **forza bruta** sui percorsi,
  bugie a caso del colpevole, 3.000 casi con tutte le garanzie e la spiegazione controllata frase per frase; circa 3 minuti); nel browser
  `prove/alibi.pagina.test.js` (serve `python3 -m http.server 8765`; nomi con accenti, apostrofi, `+` e `#` nel link, avviso di versione).
- Il regolamento sta in `htmlRegole()`: se cambi una regola o un livello, aggiornalo lì.

### MENTAL → `giochi/mental/`

La sfida del giorno, da un progetto scritto con un'altra IA («MENTAL», report di Simo) adattato: **niente server,
niente classifica e niente cronometro** (scelte di Simo: gli bastano i giorni completati per confrontarsi a mano; il
cronometro l'ha fatto togliere perché una sfida lasciata aperta contava per giorni). Ogni giorno
(giorno di Roma, cambio a mezzanotte italiana anche con l'ora legale) c'è **una sola sfida, uguale per tutti**, già
preparata e controllata; la #1 è il 22 ottobre 2026 (`LANCIO`). **Simo vuole varietà**: i giochi del progetto erano solo
idee, va bene qualunque cosa dove bisogna pensare (rompicapi, enigmi, indovinelli, problemi…), e lo stesso tipo deve
tornare di rado. Tema «notte d'inchiostro»: indaco `#0D0F22` (piani `#15183A`/`#1C2048`), menta `#3DDCA0` per azioni e
sfide risolte, lavanda `#B2A7FF` per note e selezioni, ambra `#F2B84B` per le sfide in corso, corallo `#FF6B6B` solo per errori e
mine; font Bricolage Grotesque e Figtree.
- **File:**
  - `comune.js` (`self.MENTAL`): date di Roma (`giornoRoma`, `prossimaMezzanotte`, `numero`), `prng` riproducibile,
    livelli, **palinsesto** (`scegliDelGiorno`, `tipoSfida`, `famigliaSfida`, `MINIMO`), titoli (`TITOLI`, per tipo),
    `quadratoLatino`.
  - `motori/<gioco>.js`: un motore per gioco, senza pagina, stessa interfaccia: `id`, `nome`, `tipo` (come si disegna:
    `segni`, `binario`, `cifre`, `campo`, `nonogramma`, `testo`, `risposta`, `codice`, `calcolatrice`, `travasi`,
    `flotta`, `tende`, `luci`, `ponti`),
    `famiglia`, `TECNICHE` (con `peso`), `MISURE`, `breve`, `regole`, `nuovoStato`, `conflitti`, `completo`,
    `statoRisolto`, `conta(p, cap)` (ricerca **completa**, con `conta.ultima`), `risolvi(p)` (risolutore «umano»: solo
    tecniche dichiarate, mai tentativi; `{ risolto, sol, passi, conteggio }`), `livello(p, ris)`,
    `genera(r, livello, tentativi, seme)`, `valida(p)`. Facoltativi: `tipoDi`, `famigliaDi`, `nomeDi`, `breveDi` (un
    motore con più tipi) e, per le sfide che si consegnano, `giusta`, `vuota`, `soluzione`, `testoHTML`, `figura`, `forma`.
    Giochi: `corone` (Queens), `stelle` (Star Battle a due stelle), `binario` (Takuzu), `sudoku`, `campo` (prato fiorito
    senza fortuna: le mine sono scritte mescolate col seme, solo per non leggerle per sbaglio), `grattacieli`,
    `futoshiki`, `nonogramma`, `cavalieri` («Sinceri e bugiardi»), `codice` (tipi `codice:lucchetto`, cifre tutte
    diverse e risposte a parole, e `codice:colori`, alla Mastermind; ogni tentativo serve), `linea` («In fila»: ordinare
    da indizi; ogni indizio serve), `bilancia` («La moneta falsa» da pesate già fatte; ogni pesata serve),
    `calcolatrice` («La calcolatrice rotta»: minimo di mosse, al massimo 2–3 strade minime), `travasi` (brocche senza
    tacche: minimo di mosse), `enigma` (gli enigmi del catalogo, tipi `enigma:<categoria>`), `gabbie` (alla KenKen:
    quadrato latino con le gabbie e i loro conti), `kakuro` («Somme»; nero `nere: [[i, giù, destra]]`), `flotta`
    (battaglia navale in solitario, con caselle già scoperte e la loro forma), `tende` (il campeggio: una tenda per
    albero), `luci` (alla Akari), `ponti` (alla Hashiwokakero), `logigramma` («Chi è chi»: tabella persone × categorie,
    indizi sì/no e, con le case in fila, accanto/più a sinistra/subito a sinistra), `criptaritmo` (somma di parole
    italiane in lettere; si risponde col valore della parola del risultato). Nei criptaritmi i casi da provare fanno
    parte del gioco: il livello conta le ipotesi del risolutore, con un tetto di 25.
  - `viste.js`: i tipi che non sono griglie (`VISTE.risposta`, con le forme `numero`, `frazione`, `parola`, `parole`,
    `ordine`, `moneta`, `tabella`; `codice`, `calcolatrice`, `travasi`: `disegna`, `strumenti`, `esito`).
    `viste-griglie.js`: `VISTE.flotta`, `tende`, `luci`, `ponti` (con `griglia: true`: nell'esito la soluzione si disegna
    con `disegna`). Tocco: vuota → pezzo → segno → vuota; trascinando si mette il segno. Nei ponti si tocca un'isola e poi
    l'altra (o direttamente il ponte): 1, 2, nessuno. Le altre griglie le disegna `disegnaGioco` in `index.html`
    (`gabbie` e `kakuro` dentro `tavCifre`, che per il kakuro usa `E.gruppiDi` per note ed evidenziazioni).
  - `strumenti/mental-enigmi.js`: il **catalogo degli enigmi scritti a mano** (regole in cima al file). Campi: `id`
    (unico, non si cambia), `cat` (vedi `CATEGORIE` in `motori/enigma.js`: indovinello, sciarada, anagramma, cifrario,
    problema, probabilita, contare, geometria, logica, strategia), `livello`, `titolo`, `forma` (`numero`, `frazione`,
    `parola`, `parole`, `ordine`, `scelta`), `testo`, `risposta`, `accetta`, `spiegazione` e `verifica` (funzione che
    ricalcola la risposta da zero) oppure, per i giochi di parole, `controllo` (perché la risposta è unica). Ogni voce
    va in calendario **una volta sola**; nei file delle sfide la soluzione è mescolata (`ve`), non si legge a occhio.
  - `strumenti/mental-riserva.json`: sfide generate e già controllate, tenute da parte; lo strumento le usa prima di
    generarne di nuove.
  - `sfide/AAAA-MM.js` (`MENTAL.mese('AAAA-MM', [sfide])`) e `sfide/indice.js` (`self.MENTAL_INDICE`: mesi, primo, ultimo).
    Una sfida: `{ data, n, gioco, livello, titolo, tecniche, p }`. **Non si modificano a mano.**
  - `index.html`: oggi (con il conto alla rovescia per la sfida dopo), partita, esito (risolta o no, quando, consegne
    sbagliate, condividi senza spoiler, soluzione, «le chiavi» cioè le tecniche che servivano, passi del ragionamento per
    Sinceri e bugiardi), calendario, «Le mie sfide» (risolte per tipo, sfida per sfida, «Copia l’elenco»).
    Indirizzi: `#gioca=AAAA-MM-GG`, `#prova=…` (allenamento), `#esito=…`, `#calendario=AAAA-MM`, `#sfide` (vale anche
    il vecchio `#tempi`).
- **Regole della pagina:** **niente cronometro** da nessuna parte (né in partita, né nell'esito, né in «Le mie sfide» o
  nella condivisione). Lo storico tiene solo le ore `inizio` e `fine`, che non si mostrano: servono a dire «il giorno
  stesso», «dopo mezzanotte» o «recuperata». Le voci salvate prima hanno anche `ms` e `pen`: restano, ma non si leggono.
  Conta il **primo tentativo** di ogni giorno, poi si rigioca per allenamento senza cambiare il risultato; un giorno passato
  si recupera dal calendario e vale come «recuperata» (`giornata: false`); finita dopo mezzanotte vale come «dopo
  mezzanotte». Nelle sfide che si consegnano (enigmi, codici, in fila, moneta falsa, chi è chi, criptaritmi, Sinceri e bugiardi) le consegne
  sbagliate si contano (`consegne`) e compaiono nell'esito, nella condivisione e in «Le mie sfide». Mina = persa; «Mi arrendo» (tenendo premuto) = non risolta. Niente sfide future nel
  calendario; un giorno senza sfida pronta mostra un avviso, mai una sfida inventata. La serie conta i giorni di fila
  risolti il giorno stesso. Lo storico salva anche `nome` e `firma` (impronta della sfida): una partita a metà di una
  sfida che nel frattempo è cambiata riparte pulita.
- **Palinsesto** (`scegliDelGiorno` in `comune.js`; le prove lo ricontrollano dal 24 ottobre 2026, perché i primi due
  giorni sono usciti col palinsesto vecchio): ogni sfida ha un **tipo** (il gioco, oppure `codice:…` o `enigma:…`) e una
  **famiglia** (griglia, cifre, logica, numeri, parole, figure). Mai la stessa famiglia due giorni di fila; lo stesso
  tipo mai prima di `MINIMO` (6) giorni e in generale il più tardi possibile; domenica estrema, sabato esperta o
  estrema, in settimana metà impegnativa e metà esperta.
- **Sfide nuove** → `strumenti/mental.js`:
  ```
  node strumenti/mental.js --scorta 60     # sfide fino a oggi + 60 giorni (se ci sono già, non fa niente)
  node strumenti/mental.js --rimescola     # rifà i giorni dopo oggi e mescola tutto (vedi sotto)
  node strumenti/mental.js --controlla     # ricontrolla da zero le sfide pubblicate e il catalogo
  ```
  `--scorta` aggiunge solo giorni **dopo l'ultimo** (una sfida pubblicata non cambia mai): per ogni giorno il palinsesto
  sceglie tra le categorie del catalogo con enigmi non ancora usati e i giochi generati (prima dalla riserva, poi con un
  seme fatto dalla data: chiunque lo lanci ottiene le stesse sfide). Scrive solo se ogni sfida passa i controlli: dati
  validi, soluzione unica (ricerca completa) o minimo di mosse verificato, risolta dal risolutore umano con la stessa
  soluzione, livello giusto; per gli enigmi la loro verifica.
  `--rimescola` cambia solo i giorni **dopo oggi** (o dopo `--dopo AAAA-MM-GG`; i giorni futuri non si vedono nel
  calendario, quindi nessuno li ha giocati): tiene le sfide già pronte (al massimo 4 per tipo generato, le altre vanno in
  riserva), aggiunge gli enigmi del catalogo non usati e 4 sfide per ogni gioco che non c'era, genera le estreme che
  mancano per le domeniche e rimette tutto in calendario col palinsesto; si ferma quando le regole non si possono più
  rispettare (il resto lo prepara `--scorta`). Va lanciato quando si aggiunge un gioco o tanti enigmi.
  Simo ha in mente un'**azione programmata** che lo lancia ogni settimana; il testo da darle è:
  > Lavora sulla repo corrsimone1-maker/giochidisimo seguendo CLAUDE.md (sezione MENTAL). 1) Scrivi da 3 a 5 enigmi
  > nuovi in `strumenti/mental-enigmi.js`, originali e diversi da quelli che ci sono, seguendo le regole in cima al file
  > (una sola risposta giusta; `verifica` che la ricalcola da zero quando si può); non cambiare le voci esistenti.
  > 2) Lancia `node strumenti/mental.js --scorta 60`. 3) Lancia `node prove/mental.test.js`: se passa, fai commit
  > («MENTAL: enigmi nuovi e sfide fino al <ultimo giorno>») e push su main e aspetta che la pubblicazione finisca.
  > Non modificare le sfide già pubblicate, i motori o la pagina. Se qualcosa fallisce non fare push e scrivi cosa è successo.
- **Gioco nuovo:** motore in `motori/` con la stessa interfaccia (e la sua `famiglia`), titoli in `TITOLI`, nome
  nell'elenco `GIOCHI` di `strumenti/mental.js`, script in `index.html` e in `extra` di `giochi.js`, un disegno (in
  `disegnaGioco` per le griglie, in `viste.js` per il resto), un caso con forza bruta in `prove/mental.test.js`, poi
  `--rimescola`. **Enigma nuovo:** una voce nel catalogo e `node prove/mental.test.js`; entra in calendario con la
  prossima `--scorta` (o subito con `--rimescola`). Le stime alla Fermi del progetto originale non ci sono: servono dati
  veri con fonti e un controllo che non si può automatizzare con la stessa sicurezza.
- **Prove:** `node prove/mental.test.js` (date e ora legale, ogni motore contro una forza bruta o una ricerca
  indipendente, il prato fiorito passo per passo, il catalogo con le sue verifiche e le risposte lette all'italiana,
  palinsesto su due anni, tutte le sfide pubblicate e la riserva, lo strumento in una cartella temporanea anche col
  rimescolamento; circa 2 minuti); nel browser `prove/mental.pagina.test.js` (serve `python3 -m http.server 8765`; orologio
  del browser spostato: lancio, ricaricamento, ogni tipo di sfida finito dall'interfaccia, consegne sbagliate, mina,
  resa, calendario, mezzanotte a partita aperta).

### GRAVITÀ → `giochi/gravita/`

Gioco da soli (dossier di Simo), rifatto il 7/12/2026 perché la versione a gradino era «troppo facile: puoi andare ovunque». Ora la
stanza non cambia: **si ruota il mondo** e la gravità porta personaggio e blocchi mobili; monete, punte e muri sono fissi nella stanza.
**Uscito dalla beta l'11/12/2026** (v62, chiesto da Simo). Chi risolve **tutti** i livelli, piani e 3D, ha il **diamante** (vedi
«Avvisi sulla home»). La **dark matter** (12/12/2026, Simo) la ha chi li finisce **tutti col numero minimo di rotazioni**: niente stelle (vedi «Avvisi sulla home»).
- **Regole:** si cammina di una cella a destra/sinistra **dello schermo** (gratis, senza limite); si **ruota il mondo** di 90° in senso
  orario o antiorario (costa: ogni livello ha un budget `rotazioni`, oltre il quale la rotazione è rifiutata). Dopo ogni azione tutto
  ciò che è mobile cade nella gravità. Fuori dalla griglia c'è il **vuoto**: cadendoci (o toccando una punta) si muore e lo stato
  torna com'era e non si spende niente, nel piano come nel 3D (prima di v62 nel 3D la rotazione fatale restava spesa: con budget pari
  al minimo obbligava a ricominciare senza dirlo). I blocchi `B` cadono come
  il personaggio ma non si spingono; fuori mappa sono persi. Si vince **fermi** sull'uscita con tutte le monete.
- **`motore.js`** (`self.GR`): `carica`, `valida`, `assesta`, `applica(L, S, az)` (`m:+`, `m:-`, `r:+`, `r:-`; `null` se non valida),
  `vinto`, `chiave`. Mappa: `# X @ E B o S .`; la stanza può essere aperta (fuori = vuoto). Il formato è spiegato in cima al file.
- **`livelli.js`** (`GRAVITA_CAPITOLI`, `GRAVITA_LIVELLI`): 26 livelli, capitolo I «Il mondo» (10), II «La materia» (8, coi blocchi),
  III «Il limite» (8, duri: 7–12 rotazioni). Il 10/12/2026 Simo ha chiesto di togliere i troppo facili (via `mondo-02`, `mondo-06`,
  `mondo-07`, `materia-02`, `materia-03`: quegli id non si riusano) e di aggiungerne di tosti come gli ultimi. Gli `id` sono le chiavi
  dei record: non si cambiano. Il budget è il minimo (+1 nei primi livelli). Un livello nuovo si sceglie col solver
  (`node strumenti/gravita.js` controlla tutti: minimo, modi, **fatica** in bit di decisione, cioè log2 di scelte/buone sommato
  lungo la soluzione; i facili stanno a 1–5, gli ultimi del I e II a 8–9, il III a 13–27) e col generatore
  (`DURO=1 node strumenti/gravita-genera.js <rotazioni> <w> <h> <secondi> <seme> <monete> <punte> <blocchi>`, una riga JSON per
  stanza trovata; si prendono quelle con `inutili: 0` e `modi` 1).
- **Elenco:** due schede, «Piano» e «3D» (`#3d`), con record e miniature. Ogni capitolo è aperto dall'inizio, dentro si va in ordine
  (`progressi.js`, `self.GRPROG`: firma, record, `aperto`, `prossimo`, `completo`, il disegno `GEMMA`; lo usano 2D, 3D e home).
- **Fine di un livello:** il tasto principale porta al livello dopo; dall'ultimo di una parte a quello che manca, o all'altra parte
  («Passa al 3D» / «Passa al piano»). Il livello che completa tutto mostra «Diamante!» e porta alla home; l'elenco allora ha
  «Completato al 100%» sotto il titolo.
- **Pagina** (`index.html`): elenco per capitoli con le miniature; la stanza è un SVG che **ruota davvero** (animazione 380 ms).
  Comandi: joystick **fluido** nella zona in basso (compare dove si tocca), rotazione con scorrimento orizzontale sulla stanza
  (a destra = oraria), due dita che ruotano, secondo pollice che tocca la metà destra/sinistra mentre il primo tiene il joystick,
  tasti tondi ↺/↻ negli angoli della zona del joystick (non sulla stanza: sui telefoni piccoli la coprivano), tastiera (frecce o A/D = passi, Q/E = rotazioni, Z = annulla). **Annulla** toglie una rotazione oppure tutta la
  camminata di fila. **Ricomincia** chiede due tocchi solo con almeno 6 azioni. Record = meno rotazioni, valido finché la mappa
  (con gravità e budget) non cambia (`firma`).
- **Dati:** `gds-gravita` e `gds-gravita3d` (dove eri rimasto: `liv`, `az`), `gds-gravita-storico` (record 2D e 3D, resta sempre) e
  `gds-gravita-sigillo` (`{ d: 1 }` o `{ d: 1, dm: 1 }`: la home l'ha già visto completo, per non far lampeggiare il rettangolo). In `giochi.js` il campo `anche: ['giochi/gravita3d/']` dice a `pulizia.js` che quella pagina è lo stesso gioco.
- **3D** → `giochi/gravita3d/` (`motore3d.js`, `livelli3d.js`, WebGL2 scritto a mano, in `extra` di GRAVITÀ): mondo di voxel con sei
  direzioni di gravità, budget e **vuoto** fuori dal cubo. 13 livelli in tre capitoli (`GRAVITA3D_CAPITOLI`), da 3³ con 2 rotazioni a
  5³ con 8; l'indirizzo è `#idLivello`, l'elenco sta in `../gravita/#3d`. Comandi: **telecamera sempre libera** trascinando sopra il
  cubo, ma **orbita** (imbardata `yaw` e beccheggio `pitch` limitato), **mai rollio**: la trackball di prima si inclinava e a Simo
  sembrava strana; due dita (o rotella) per lo zoom; **joystick** flottante nel terzo basso (mentre si tiene, dischetti azzurri sul
  pavimento mostrano dove si può andare) e quattro frecce per la gravità. Joystick e frecce sono relativi alla vista (`risolvi(x, y)`
  guarda solo l'imbardata: «su» è allontanarsi, o avvicinarsi se si guarda da sotto). In basso a sinistra Annulla, «Trasparente» e
  «Centra la vista». Il cubo si centra nello spazio tra i contatori e i tasti (conta sui telefoni piccoli). Livelli nuovi: `node strumenti/gravita3d.js --duro N rotazioni seme monete punte secondi` (stesse regole del 2D:
  `inutili: 0`, `modi` 1; fatica da 3 a 34 bit nell'elenco).
  Nel 2D e nel 3D il riferimento delle prove ruota **davvero** il mondo, così il motore non si controlla con se stesso.
- **Indizio** (scelto da Claude il 11/12/2026, «fai tu»): tasto «Indizio» nella barra del piano e nella colonna di sinistra del 3D, da **tenere
  premuto** 0,7 s (un tocco breve dice come si fa). Mostra solo la **prossima** mossa, mai la soluzione: la cella dove andare (cornice
  azzurra: anello tratteggiato nel piano, cubo nel 3D) e il tasto di rotazione / la freccia della gravità che lampeggia, più «ancora N» (rotazioni
  che mancano). Se da lì non si vince più, o servono più rotazioni di quelle che restano, dice «annulla». Non tocca record né storico; sparisce
  alla prima azione, ad Annulla e a Ricomincia. Lo calcola `giochi/gravita/solver.js` (`self.GRSOL.aiuto(L, S)`) e `giochi/gravita3d/solver3d.js`
  (`self.GRSOL3`): ricerca a strati **da qualunque stato** (come `strumenti/gravita.js`, che resta lo strumento per i livelli), passi a piedi in
  ampiezza; minimo di rotazioni identico al riferimento nelle prove (`prove/gravita*.test.js`, gruppo «indizio»); stanno in `extra`.
- **Perfetto** (12/12/2026, scelto da Claude): se il record di un livello è già il **minimo** di rotazioni (calcolato dal solver dallo stato
  iniziale, mai mostrato) la carta nell'elenco ha il bordo e la spunta in oro (`.liv.perfetto`, calcolata dopo il disegno, una carta alla volta; la
  pagina dell'elenco carica `motore3d.js` e `solver3d.js` per i minimi del 3D). A fine livello: «Perfetto: meglio di così non si può.» oppure
  «Si può fare con meno rotazioni.» (senza dire quante). Il minimo è lo stesso della dark matter (`giochi/gravita/minimi.js` se è ancora valido, altrimenti il solver).
- **Idee non fatte:** inclinare il telefono (DeviceOrientation) per ruotare; meccaniche più strane nel 3D; le stelle non servono più (la dark matter è legata al minimo di rotazioni).
- **Prove:** `node prove/gravita.test.js`, `node prove/gravita3d.test.js` (motore contro riferimento, solver contro enumerazione,
  tutti i livelli); nel browser `prove/gravita.pagina.test.js` e `prove/gravita3d.pagina.test.js` (servono `python3 -m http.server 8765`;
  risolvono tutti i livelli con tocchi veri; `SCATTI=cartella` salva gli screenshot).

### Traccia → `giochi/traccia/`

Gioco da soli alla The Witness (chiesto da Simo per usare l'app anche quando si è da soli): si traccia col dito una linea dal
cerchio all'uscita e i simboli nelle caselle dicono cosa deve valere nelle zone in cui la linea divide la griglia (o nelle caselle
stesse). Tema «cianotipia» (carta blu `#0d2747` coi quadretti, lastre `#163f73`, solchi `#5a82b7`, la linea crema `#ffe9bd` è
l'unica luce; rosso matita `#ff6c5c` solo per gli errori, oro `#ffd36b` solo per le stelle; lati incollati verde acqua `#6fd6c4` e
lilla `#c4a8ff`; font Major Mono Display solo per il marchio, B612 Mono, Figtree).
- **Aree** (in `tavole.js`, `self.TRACCIA_AREE`), **tutte aperte, in qualunque ordine** (scelta di Simo); dentro un'area le tavole si
  aprono una dopo l'altra. Ogni area ha **una regola sola** per tutte le sue tavole. Le `sigla` (numeri romani) si possono cambiare,
  gli `id` no:
  - regole sul piano: Frecce (in ogni zona i vettori si annullano, una diagonale vale due passi), Numeri (il numero è quante caselle
    ha la sua zona), Lati (camminando dal cerchio all'uscita i soli stanno a sinistra, le lune a destra), Specchi (zona simmetrica
    rispetto all'asse dello specchio, che passa per il centro della sua casella), Contorni (`c0`–`c3`: quanti dei quattro lati della
    casella fa la linea, come i triangoli di The Witness) e Occhi (`o1`…: quante caselle vede la casella in su, giù, sinistra e destra
    prima della linea o del bordo, la sua esclusa; solo sul piano). Contorni e Occhi sono le regole «da ragionare» che Simo ha
    chiesto: le ultime tavole sono 6×6 e chiedono 15–25 idee (vedi `strumenti/traccia.js`);
  - superfici coi lati incollati, tutte coi Numeri: Cilindro, Möbius, Sfera, Toro, Klein, RP², Bitoro. Sulle superfici chiuse non c'è
    uscita: la linea deve tornare al cerchio (un anello). La Sfera è la busta (sopra con destra, sinistra con sotto: il gemello è
    girato di 90°; serve `w = h`); il Bitoro è una L (`L: [a, c]`: manca il blocco con `i >= a` e `j < c`) coi lati incollati per
    traslazione, e tutti gli angoli della L sono un punto solo con angolo 6π;
  - Segreto: cinque tavole con le regole insieme, si apre quando si hanno **tutte** le stelle; chi ha già risolto una sua tavola non
    lo perde quando arrivano stelle nuove.
- **Stelle:** le tavole con `stella: n` hanno esattamente n soluzioni diverse (stessi lati = stessa soluzione, anche un anello al
  contrario); trovarle tutte dà la stella. Oggi una per area, 13 in tutto. Le altre tavole con simboli hanno **una sola soluzione**;
  quelle senza simboli sono labirinti (va bene tutto).
- **`motore.js`** (`self.TR`, anche `require`):
  - `cuciture(p)`: le coppie di segmenti del bordo incollati punto per punto (`{ a, b, col, segni }`, con `col` e `segni` per il
    disegno); `grafo(p)` ne ricava per ogni lato la normale e l'isometria verso il gemello (`G.bordi`), identifica vertici e lati con
    union-find e calcola l'angolo attorno a ogni vertice: dove supera un giro (sul bitoro) il vertice è **singolare** e la linea non ci
    passa, perché da lì non c'è un solo modo di andare dritto;
  - `passo(G, r, d)`: un passo dalla copia `r` di un vertice; se esce da un lato incollato rientra dal gemello: `a` è la copia da cui
    riparte, `dd` la direzione da lì (sulla sfera gira), `giro` la rotazione da `d` a `dd`;
  - `zone`, `controlla(p, { vs, es })` (regole, con i simboli sbagliati), `valido`, `cammini` (tutte le linee, con la potatura dei
    contorni e degli occhi, che sono monotoni), `soluzioni`, `gemello` (la copia di un lato sul lato incollato).
  Le regole sono **solo qui**: la pagina usa le stesse funzioni.
- **Pagina:** il cursore è il dito più uno spostamento che cambia a ogni salto, così il dito continua a guidare la linea dall'altra
  parte, sempre nelle direzioni dello schermo (sulla sfera quello che il dito ha fatto oltre il lato si gira come il gemello, poi si
  torna dritti). Se si solleva il dito prima dell'uscita la linea **resta in sospeso** e si riprende toccandone la punta (sul toro il
  dito finirebbe fuori dallo schermo); dal cerchio si ricomincia. Le soluzioni si salvano come stringhe di direzioni `U D L R` dal
  cerchio (la direzione d'uscita di ogni passo) e si rifanno col motore all'apertura: quelle che non reggono più (tavola cambiata) si
  scartano. «Regola» mostra il testo dell'area solo tenendo premuto (è uno spoiler); «Come si gioca» spiega solo i comandi. Reset (due
  tocchi) cancella i progressi. `#idArea` apre un'area. Schermata della tavola (Simo la vuole piena): in alto il numero grande della
  tavola con area, superficie e stato; al centro la griglia, misurata da `adatta()` per riempire lo spazio libero; sotto il
  suggerimento e, sui telefoni alti (`schermoAlto()`, almeno 760 px), la mappa dell'area con le tavole in miniatura, altrimenti la
  fila compatta con le frecce. I lati gemelli hanno lo stesso colore e lo stesso numero di frecce; il bitoro ha la lastra a L e una
  stellina sui punti singolari.
- **Guarda da fuori** (`vista3d.js`, in `extra`): sulle tavole risolte delle superfici il tasto «3D» in alto apre la tavola avvolta
  sulla superficie, in WebGL scritto a mano (niente librerie: funziona senza rete). La tavola risolta diventa una texture ritagliata
  sul quadrato fondamentale (i tratti della linea sui lati incollati si ripetono sul gemello); `FORME` dà per ogni superficie la
  mappa (s, t) → R³ e, per Klein e RP², → R⁴: cilindro arrotolato, nastro di Möbius allungato (con le nostre proporzioni non esiste
  un nastro di carta: Schwartz, Annals 2025, serve un rapporto > √3; Simo ha detto di cambiare le proporzioni), sfera (con
  u = s + t − 1 e v = s − t la busta incolla (u, v) con (−u, v) sul bordo: v è la latitudine, u la longitudine; gli angoli piegati
  sono i poli), ciambella, bottiglia di Klein e superficie di Boy (Bryant–Kusner) con le loro autointersezioni (Simo le vuole: sono
  istruttive); in R⁴ Klein `(A cos u, A sin u, r sin v cos(u/2), r sin v sin(u/2))` e RP² `(x² − y², 2xy, 2xz, 2yz)` sulla
  semisfera, ruotati nei piani (x, w) e (y, w) e proiettati, con la quarta coordinata come colore. Il bitoro è una palla con due
  manici, costruita a pezzi (`bitoro()`): il blocco A copre la palla tranne quattro foglie che si toccano in cima nel punto
  singolare (lì i 6π diventano un giro: gli angoli di A diventano punte); B è il manico sopra e C quello sotto, dalle foglie est–ovest
  e nord–sud; i bordi in comune usano le stesse curve dalle due parti, quindi gli incollamenti sono esatti; le prove controllano che
  sia un embedding (χ = −2 della griglia in R³, punti lontani restano lontani). Sulle superfici orientabili la tavola si legge da
  fuori, non allo specchio (le prove lo controllano). Trascinare ruota, pizzicare avvicina, doppio tocco torna all'inizio.
- **Tavola nuova:** `node strumenti/traccia.js contorni|occhi|numeri '<base json>' [quante] [seme]` (spiegazione in cima al file):
  per contorni e occhi toglie i simboli finché la tavola resta risolvibile **ragionando** e stampa la fatica (idee e prova più lunga);
  per i numeri enumera tutte le linee e toglie i numeri finché la soluzione resta unica. Poi si aggiunge in `tavole.js` con un `id`
  nuovo (gli `id` non si cambiano: sono le chiavi dei progressi) e si lancia `node prove/traccia.test.js`. Frecce solo su superfici
  orientabili, Lati, Specchi e Occhi solo sul piano, Contorni su caselle con quattro lati diversi, uscita su un bordo vero.
- **Prove:** `node prove/traccia.test.js` (circa un minuto: χ delle otto superfici e Gauss–Bonnet, ogni passo da ogni copia di ogni
  vertice e le zone confrontati con una seconda implementazione scritta da zero, che incolla con mappe scritte a mano per ogni
  superficie; contorni, occhi e potatura contro conti fatti a mano; **ogni tavola** enumerata dalle due implementazioni con le stesse
  soluzioni, e ogni soluzione tracciabile col dito; le forme di «Guarda da fuori» contro le cuciture);
  nel browser `prove/traccia.pagina.test.js` (serve `python3 -m http.server 8765`; risolve tutte le 83 tavole e le stelle
  trascinando con tocchi veri, anche riprendendo dalla punta, poi linee sbagliate, sospesa, Segreto, vista 3D di ogni superficie
  anche in R⁴, salvataggi, Reset, finestre; circa 4 minuti; `SCATTI=cartella`).

### In fronte → `giochi/infronte/index.html`

Scritta **bianca su nero, in grassetto, grande quanto tutto lo schermo in orizzontale** (richiesta di Simo), da mettere in fronte a chi
deve indovinare. Si scrive in verticale nella pagina (tema notte normale, con l'anteprima dello schermo vero rimpicciolito) e si tocca
**Mostra** (con «Una parola» anche Invio): lo schermo nero `#palco` si gira di 90° come le pagine sempre in orizzontale.
- **Modi:** «Una parola» (anche un nome o una frase) e «Più parole» (una per riga, le righe vuote non contano): il **doppio tocco** passa
  alla parola dopo, dopo l'ultima compare «Fine» in grigio e il doppio tocco dopo ricomincia (rimescolato se c'è «Mescola»). Il giro
  si salva: «Riprendi» riparte da lì, finché l'elenco non cambia (`firma`).
- **Uscita:** si torna a scrivere **tenendo premuto** 0,7 s (anello bianco dopo 0,15 s), col tasto indietro (c'è `#mostra` nella
  cronologia) o con Esc. Le dita che partono a meno di 28 px dal bordo dello schermo non contano: sono quelle di chi tiene il telefono.
- **Opzioni** (tasto piccolo in alto): Tutto maiuscolo (acceso di base), Mescola, Capovolgi (con la rotazione bloccata gira lo schermo di
  −90° invece di 90°, per tenere il telefono dall'altro lato). Reset (due tocchi) cancella i testi e il giro, non le opzioni.
- **Impaginazione** (`impagina()`): prova la scritta su 1–6 righe (a capo solo tra le parole, righe il più possibile pari) con le lettere
  più strette; la grandezza è la più alta che entra in larghezza (righe misurate nel DOM) e in altezza (inchiostro vero da
  `measureText`, dalla cima della prima riga al fondo dell'ultima); ogni riga in più costa il 6%. Poi allarga le lettere (`font-stretch`
  da 62% a 125%) finché la riga più lunga ci sta. Le righe si mettono sulla linea di base con un segnaposto (`.b`). Margini: quelli
  dell'isola dinamica uguali sui due lati corti, così la scritta resta al centro. Lo schermo si tiene acceso con Wake Lock dove c'è.
- **Font:** Archivo variabile (larghezza 62–125, OFL, licenza in `font/OFL.txt`) copiato nella repo da `@fontsource-variable/archivo@5.3.0`
  (`files/archivo-latin-wdth-normal.woff2`, SHA-256 `e3a28ead…8f5e`), in `extra`: funziona anche senza rete. Tutto si misura col font vero,
  quindi se manca si adatta al font di riserva.
- **Prove:** `prove/infronte.pagina.test.js` (serve `python3 -m http.server 8765`): controlla sui **pixel** degli screenshot che la scritta
  stia dentro i margini, al centro, e riempia un lato, per parole corte, lunghe, frasi, accenti e minuscole, girata, capovolta e in
  orizzontale vero; poi doppio tocco, «Fine», mescola, riprendi, tieni premuto, bordo, indietro e Reset.

### Hex ad Aste → `giochi/hex/index.html`

Hex in cui il diritto di mettere una pedina si vince con un'asta di carte vere (una carta coperta a testa, vince la più alta,
pareggio al gettone di priorità che poi passa). **L'app gestisce solo la scacchiera**: non simula le carte e non sceglie mai
da sola chi muove; dopo ogni pedina torna su «Chi ha vinto l'asta?».
- **Squadre:** 0 collega alto e basso (Rosso di base, carte rosse), 1 sinistra e destra (Blu di base, carte nere). I colori sono
  coppie fisse in `COPPIE`, così non possono essere uguali o troppo simili.
- **Geometria:** casella (r, c), indice `r·N + c`, esagoni col lato in alto, centro `x = 1,5·c`, `y = √3·(r + c/2)`: è il rombo
  classico ruotato di 90°, con i bordi sinistro e destro verticali, perché in verticale le caselle vengono più grandi.
  Vicini: le sei direzioni di `DIREZIONI`, con controllo dei limiti (niente «a capo» tra le righe). Vittoria: `cammino()`, ricerca
  in ampiezza dal proprio bordo di partenza, che restituisce il cammino più corto da evidenziare. Le strisce colorate sono
  quattro triangoli centro-angoli ritagliati da una maschera lungo il contorno.
- **Annulla mossa** (tieni premuto 1,2 s): toglie l'ultima di `mosse` e riseleziona la sua squadra, anche a partita finita.
- Il regolamento sta in `renderRegole()` e segue colori e mazzo scelti: se cambi una meccanica, aggiornalo lì.
- **Verifica:** se tocchi la geometria, controlla che le adiacenze ricavate dai poligoni disegnati (due vertici in comune)
  coincidano con `vicini()` e che su scacchiere piene a caso ci sia sempre esattamente un vincitore.

### Quoridor → `giochi/quoridor/`

Chiesto da Simo il 20/12/2026 («o muovi la pallina o metti il paletto, devi raggiungere l'altra estremità»): **il primo gioco con
giocatore contro computer**. Si sceglie **1 giocatore** (contro il computer, in alto) oppure **2 giocatori** (stesso telefono)
nell'**ingranaggio**, che ha anche il livello del computer (Facile, Medio, Difficile), i **colori** dei due giocatori (otto, mai uguali: rosso, blu, oro, turchese, rosa, verde, lilla, avorio; tutti spenti, niente tinte
accese: a Simo il rosso vivo dava mal di testa e arancio e oro erano troppo simili, quindi l'arancio non c'è più), **Ricomincia**
(tenendo premuto) e Reset (due tocchi). Tema notte di tutta l'app (blu notte, oro `#D8A84A`); i giocatori di base sono **rosso spento `#C9594F`**
(in basso, muove per primo) e **blu `#5C8FD6`**. Grafica **leggera** (richiesta di Simo il 20/12/2026: «più elegante, tasti più piccoli»):
righe dei giocatori sottili (38 px) con tacche fini, Muovi/Paletto in un unico controllo a due metà (36 px) con le icone a tratto
(pedina, paletto), Annulla/Ruota piccoli senza riempimento, solo «Metti il paletto» e «Rigioca» pieni in oro. Un colore salvato che non
esiste più (l'arancio) torna al colore di base. Le strisce colorate sopra e sotto la scacchiera dicono dove deve arrivare ognuno: la striscia del **proprio** colore.
- **Regole:** scacchiera 9×9, 10 paletti a testa, un'azione a turno (un passo, oppure un paletto). Salti dritti sopra l'avversario e,
  se dietro c'è un paletto o il bordo, diagonali (solo se in mezzo non c'è un paletto). Paletti da due caselle, mai sovrapposti né
  incrociati, mai tali da chiudere del tutto la strada a **una** delle due pedine (le pedine non contano nel controllo). Niente patta:
  chi arriva alla riga opposta vince subito.
- **`motore.js`** (`self.QD`, anche `require`, in `extra`): tutta la logica e il computer, senza pagina. Stato `{ r, c, w, H, V, turno, n }`;
  paletti `H[r·8 + c]` (orizzontale tra le righe r e r+1, sulle colonne c e c+1) e `V[r·8 + c]`. Mosse `{ t: 'm'|'h'|'v', r, c }`, scritte
  come testo (`m74`, `h35`) nella partita salvata: **si rigioca da capo a ogni apertura** (`QD.stato`) e una partita con una mossa non
  legale si scarta tutta. Funzioni: `mossePedone`, `muroLegale`/`motivoNo` (`occupato`, `chiude`, `finiti`), `distanza` (passi minimi, −1 se chiuso),
  `percorso`, `fai`/`disfai`, `chiave` (impronta di una posizione), `scegli` (il computer).
- **Il computer** (`QD.scegli(S, { livello, storia, rand, ms })`): negamax con alfa-beta e approfondimento progressivo entro un tempo massimo
  (`ms`). Valuta `(passi dell'avversario − miei passi)·10 + (miei paletti − suoi)·6`. Dei paletti prova solo quelli che toccano il **percorso più
  breve** dell'avversario e allungano davvero la sua strada (gli altri non possono servire), ordinati per guadagno. `storia` (le impronte delle
  posizioni già avvenute) serve a **non girare a vuoto**: due computer senza storia si rincorrevano avanti e indietro per sempre. Livelli in `LIVELLI`:
  Facile profondità 1 con `tolleranza` 12 (sceglie a caso tra le mosse quasi buone, così sbaglia), Medio 2, Difficile 5 entro 1,1 s
  (su 30 partite per coppia: Medio batte Facile ~85%, Difficile batte Medio ~60–67% e Facile ~70%; oltre la profondità 4–5 non si vede più
  un miglioramento: il limite è la valutazione, non la ricerca). Nella pagina il
  computer aspetta almeno 650 ms prima di muovere (si deve vedere cosa fa) e non gioca con l'ingranaggio aperto.
  I livelli sono stati scelti con `node prove/quoridor.bilanciamento.js` (vittorie tra livelli e contro un «corridore» che non mette paletti).
- **Pagina:** scacchiera SVG con caselle e fessure (`CEL`, `GAP`, `PAS`); le caselle dove si può andare si illuminano con un puntino, si tocca una.
  «Paletto»: si tocca vicino all'incrocio e compare l'**anteprima** (orizzontale se il tocco è più di lato che in su o in giù); **Ruota** la gira,
  **Metti il paletto** la conferma; se non si può, l'anteprima è rossa e la riga in alto dice perché. Le tacche accanto al nome sono i paletti
  rimasti e «a N passi» è la strada più corta di ognuno. **Annulla** (tenendo premuto): contro il computer toglie la sua risposta **e** la tua mossa,
  in due una sola; anche a partita finita. Due dita e trascinamenti non contano come tocco.
- **Prove:** `node prove/quoridor.test.js` (motore contro un riferimento scritto da zero con i paletti come segmenti sulla griglia, su 400 partite a caso;
  salti, paletti, salvataggio, computer: sempre mosse legali, vince subito, para, tempo, partite che finiscono); nel browser
  `prove/quoridor.pagina.test.js` (serve `python3 -m http.server 8765`; tocchi veri, paletti non permessi, annulla, 2 giocatori, vittoria,
  ingranaggio, impaginazione su 5 misure di telefono; `SCATTI=cartella`). Se cambi una regola o il computer, aggiungi un caso.
- Il regolamento sta in `renderRegole()`: se cambi una meccanica, aggiornalo lì.

### Wavelength → `giochi/wavelength/`

Chiesto da Simo il 21/12/2026 («aggiungi wavelength con questo nome, con un tasto per girarlo o girarlo a mano»), in **Altro**.
Il gioco delle scale: la ruota nasconde un bersaglio, il sensitivo lo guarda e dà un indizio, la squadra sposta la lancetta.
Un solo telefono. Disegno della ruota e carte sono **originali** (non si copiano quelli della scatola).
- **Carte** → `carte.js` (`self.WAVELENGTH_CARTE`, coppie `[sinistra, destra]`): si aggiungono solo lì; apostrofi tipografici,
  niente doppioni, poi `node prove/wavelength.test.js`.
- **`motore.js`** (`self.WL`, in `extra`): spicchi 2-3-4-3-2 larghi 7°, sul confine vale il più alto. **Squadre** (Lilla e Oro):
  chi gioca per secondo parte con 1; sinistra/destra vale 1 agli avversari (non se si fa 4); rimonta (4 ed è ancora indietro:
  rigioca); si vince a 10, pari → un turno a testa. **Cooperativa:** 7 carte, centro 3 (e una carta in più, solo il centro,
  non lo spicchio accanto che vale anch'esso 3), giudizio finale, vinto da 16.
- **Pagina:** «Gira la ruota» oppure si trascina col dito (con lo slancio): gira solo l'anello, il bersaglio si estrae a caso
  con `crypto`. Il bersaglio si guarda **tenendo premuto** e **a coperchio chiuso non è nella pagina**; dopo averlo guardato
  non si rigira né si cambia carta. Lancetta trascinata; si scopre tenendo premuto. Quando un tasto tenuto premuto scatta, il
  dito che si alza non deve premere il tasto comparso sotto (`tenuto`/`rilasciato` in `tieniPremuto`).
- **Prove:** `node prove/wavelength.test.js`; nel browser `prove/wavelength.pagina.test.js` (serve `python3 -m http.server 8765`;
  `SCATTI=cartella`).

### Claude Machine → `giochi/machine/`

Gioco di deduzione ispirato a Turing Machine, nome scelto da Simo. Tema «officina di notte»: grafite calda (`#191613`,
piani `#221E1A`/`#2B2621`), un solo accento arancione Claude `#D97757`, niente superfici chiare (Simo non vuole il bianco),
font Bricolage Grotesque e Figtree. Codice segreto di tre cifre da 1 a 5: blu ▲, giallo ■, viola ●.
- **Plancia** (Simo la vuole leggera per gli occhi, poche informazioni a schermo): in alto il codice di prova, con gli appunti
  sulla stessa griglia (selettore Prova/Appunti); poi i verificatori, ognuno con le sue regole (si barrano toccandole) e i
  codici già provati su di lui; in fondo il registro per round, chiuso. Round, domande del round (tre pallini) e pulsanti
  stanno nella barra fissa in basso (`barra()`). Niente spiegazioni a fine partita: solo codice e statistiche.
- **`motore.js`** (in `extra`): carte, generatore, regole del round, senza pagina (`self.CM`, o `require` da node).
  - Carta = criterio con le sue regole; `tipo` `classico` o `malato`; due carte dello stesso `gruppo` non stanno mai nello
    stesso puzzle (dicono quasi la stessa cosa, per esempio «somma multipla di 3» e «numero multiplo di 3»). Gli `id` finiscono
    nelle stanze: non si cambiano. Nei testi `{b}` `{g}` `{v}` diventano le forme colorate.
  - Puzzle `{ v: 1, livello, ver: [{ carte: [id] | [id, id], vera }], codice }`; `vera` indicizza le regole delle carte del
    verificatore, in ordine. Garanzie controllate da `genera()` e `controlla()`: (U) codice unico, (N) nessun verificatore
    inutile, (D) dalle sole carte restano almeno 2 codici (serve almeno una domanda).
  - `LIVELLI`: Medio 4 verificatori classici; Difficile 5 con 2–3 carte malate; Insano 6 verificatori con **due carte** ciascuno
    (la regola vera viene da una sola) e 7–12 carte malate. `candidati` = quanti codici restano ragionando solo sulle carte
    (Medio 2–6, Difficile 4–12, Insano 8–40): è la manopola della difficoltà.
  - Per aggiungere una carta: `aggiungi(...)` nel blocco giusto, poi `node prove/machine.test.js`, che ricontrolla tutto da zero.
- **Modalità** (`S.loc`, `S.vs`, `S.st` nella pagina):
  - collaborativa con un telefono (anche da soli): una dichiarazione sbagliata perde la partita;
  - versus con un telefono che gira in senso antiorario: schede private aperte tenendo premuto, che si richiudono se il telefono
    si blocca; le dichiarazioni si scoprono a fine round con `CM.fineRound` (meno domande vince, chi sbaglia è eliminato, l'ultimo
    rimasto vince);
  - stanze (ognuno col suo): collaborativa con nastro unico di squadra; versus in contemporanea, il round si chiude quando tutti
    hanno finito. Lo stato del versus si ricava da quello di tutti (`statoVersus`), uguale su ogni telefono.
- **Stanze** su tre broker MQTT pubblici (gli stessi del poker), topic `claude-machine/v1/<C>/meta` (scritto una volta da chi
  crea: modo, livello, puzzle, host, t) e `claude-machine/v1/<C>/g/<pid>` (stato di ogni giocatore, scritto solo dal suo
  telefono, con `n` crescente). MQTT 5 con `messageExpiryInterval`: 12 ore la stanza, 24 la lapide; se un server rifiuta la
  versione 5 si ricollega in 3.1.1 e lì vale solo la scadenza controllata dall'app.
  - **Chiudi e cancella** (tenendo premuto, per chiunque nella stanza): lapide `{ chiusa, t, prossima? }` sul meta e messaggio
    vuoto su ogni giocatore, su tutti i server. Chi la riceve svuota il suo topic ed esce. Un telefono scrive il suo stato solo
    dopo aver visto il meta aperto, quindi una stanza chiusa non si riapre; chi l'ha creata la riscrive su un server che l'ha
    persa solo nei primi 2 minuti o se un altro server la mostra ancora aperta.
  - «Nuova partita» a fine partita (solo chi ha creato la stanza): crea una stanza nuova e chiude la vecchia con `prossima`, così
    gli altri telefoni passano da soli alla nuova.
  - Le stanze di questo telefono stanno in `gds-machine-stanze` (con `pid`, per rientrare come prima); in Impostazioni si
    rientra o si cancellano tenendo premuto; quelle con più di 12 ore si cancellano da sole all'apertura della pagina.
- **Prove:** `node prove/machine.test.js` (carte, puzzle ricontrollati da zero, `fineRound`); nel browser
  `prove/machine.stanze.test.js` (serve `python3 -m http.server 8765`; broker finti in node, un contesto per telefono;
  con `SCATTI=cartella` salva gli screenshot). Se cambi stanze, round o chiusura, aggiungi un caso.
- Il regolamento sta in `htmlRegole()`: se cambi una meccanica, aggiornalo lì.

### Poker (Fiches) → `giochi/poker/index.html`

Fiches sul telefono, multigiocatore senza server nostro. Ogni tavolo è un messaggio *retained* sul topic
`fiches-tavolo/v1/<codice>` di tre broker MQTT pubblici (EMQX, HiveMQ, Mosquitto), sovrascritto a ogni mossa
(al massimo 20-30 KB: log, storico e `aids` hanno un tetto). In più ogni telefono ne tiene una copia.
- **Dati sul telefono:** `fiches:st:<codice>` (copia del tavolo), `fiches:session`, `fiches:last`, `fiches:name`, `fiches:device`.
- **Replica:** `Sync` nel blocco `CORE-START`…`CORE-END`. Ordine totale tra stati in `better()`, rebase delle mosse proprie.
- **Chiudi il tavolo** (ultimo tasto del menu), azione `close`:
  - vale per tutti e non si annulla;
  - le puntate in corso tornano a chi le ha messe;
  - lo stato diventa `phase: 'closed'`, ridotto alla classifica (meno di 1 KB): è la «lapide» che resta sui broker;
  - ogni telefono che la riceve mostra la classifica finale, cancella la sua copia e torna alla home;
  - in `better()` uno stato chiuso vince su ogni stato aperto della stessa partita, così un telefono che si risveglia
    con mosse fatte offline non riapre il tavolo;
  - chi riceve la chiusura la ripubblica anche sui broker rimasti indietro.
  
  **Non** cancellare la lapide con un messaggio vuoto: un telefono rimasto offline ripubblicherebbe il tavolo aperto.
- **Pulizia:** le copie locali dei tavoli chiusi o fermi da più di 7 giorni le toglie `comune/pulizia.js`
  (vedi «Pulizia dei dati»). Lo spazio del sito (pochi MB) è in comune con tutti i giochi.
- **Prove:**
  - `node prove/poker.test.js` prova il core: chiusura, telefono addormentato, broker rimasti indietro, chiusura e mossa
    nello stesso istante. Se cambi `better()`, `Sync` o le azioni, rilancialo e aggiungi un caso.
  - Nel browser i broker veri non si raggiungono dalla sandbox. Con `page.route` si sostituisce `mqtt.min.js` con un client
    finto e si tiene un broker finto in node (`exposeBinding`), con un contesto separato per ogni telefono.

## Cose da sapere

- **Niente script da altri siti** (CDN come jsDelivr, unpkg, cdnjs, né analytics): il sito sta su
  `corrsimone1-maker.github.io`, lo stesso indirizzo di vistidisimo, e ogni script che gira qui può leggere la memoria
  del browser di tutti i siti di Simo su questo indirizzo, compreso il token GitHub di vistidisimo. Una libreria si copia
  in `comune/lib/` dal pacchetto npm (vedi il `LEGGIMI.md` lì) e si mette in `extra` del gioco. I Google Fonts vanno
  bene: sono solo CSS e font, non eseguono codice.

- Su iPhone lo schermo regge al massimo 5 dita insieme: al sesto tocco iOS li annulla tutti. Chi inizia ha la modalità nascosta «un tocco alla volta» proprio per questo.
- Il poker usa broker MQTT pubblici. Dalla sandbox non si raggiungono, quindi negli errori di console dei test sono normali (vedi la sezione Poker per provarlo con un broker finto).
- Le vecchie repo separate (`segnapunti`, `pokercontachips`) Simo le cancella: è tutto qui.
