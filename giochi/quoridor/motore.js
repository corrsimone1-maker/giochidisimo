/* =====================================================================
   QUORIDOR: motore (regole e intelligenza del computer), senza pagina.
   Funziona nel browser (self.QD) e in node (require).

   Scacchiera 9×9. Casella (r, c): riga r dall'alto, colonna c da sinistra.
   Due giocatori:
     0  parte in basso (riga 8, colonna 4) e deve arrivare alla riga 0;
     1  parte in alto  (riga 0, colonna 4) e deve arrivare alla riga 8.
   Muove per primo il giocatore 0, poi si alterna (nessuno salta il turno).
   Ognuno ha 10 paletti. A ogni turno o si muove la pedina di una casella
   (in su, giù, a destra, a sinistra), oppure si mette un paletto.

   Salti: se la pedina avversaria è accanto, la si scavalca andando dritti
   sulla casella dietro. Se dietro c'è un paletto (o il bordo) ci si mette
   in diagonale, accanto all'avversario, purché in mezzo non ci sia un paletto.

   Paletti: lunghi due caselle, mai uno sull'altro, mai incrociati e mai
   tali da chiudere del tutto la strada a una delle due pedine (le pedine
   non contano come ostacolo in questo controllo).
     H[r·8 + c]  paletto orizzontale tra le righe r e r+1, sulle colonne c e c+1
     V[r·8 + c]  paletto verticale tra le colonne c e c+1, sulle righe r e r+1
   con r, c da 0 a 7.

   Mossa: { t: 'm', r, c }  la pedina va nella casella (r, c)
          { t: 'h', r, c }  paletto orizzontale H[r·8 + c]
          { t: 'v', r, c }  paletto verticale   V[r·8 + c]
   Scritta come testo (salvataggio): 'm43', 'h32', 'v15' (lettera, riga, colonna).

   Il computer: ricerca negamax con potatura alfa-beta e approfondimento
   progressivo. Valutazione = (passi che mancano all'avversario − passi che
   mancano a me) · PESO_PASSO + (miei paletti − suoi) · PESO_PALETTO.
   Dei paletti prova solo quelli che allungano davvero la strada
   dell'avversario (un paletto che non tocca il suo percorso più breve non
   può farlo): sono pochi e si ordinano per quanto fanno guadagnare.
   ===================================================================== */
(function (radice) {
  'use strict';

  const SU = 0, DX = 1, GIU = 2, SX = 3;
  const DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1];
  const PALETTI = 10;
  const PESO_PASSO = 10, PESO_PALETTO = 6;
  const PENA_RIPETIZIONE = 60;   // una mossa che riporta in una posizione già vista vale un po' meno
  const INF = 1e6;

  function nuovo() {
    return { r: [8, 0], c: [4, 4], w: [PALETTI, PALETTI], H: new Uint8Array(64), V: new Uint8Array(64), turno: 0, n: 0 };
  }
  function copia(S) {
    return { r: S.r.slice(), c: S.c.slice(), w: S.w.slice(), H: S.H.slice(), V: S.V.slice(), turno: S.turno, n: S.n };
  }
  const obiettivo = g => g === 0 ? 0 : 8;

  /* Il passo dalla casella (r, c) nella direzione d è fermato da un paletto o dal bordo? */
  function bloccato(S, r, c, d) {
    const H = S.H, V = S.V;
    if (d === SU) return r === 0 || (c < 8 && H[(r - 1) * 8 + c] === 1) || (c > 0 && H[(r - 1) * 8 + c - 1] === 1);
    if (d === GIU) return r === 8 || (c < 8 && H[r * 8 + c] === 1) || (c > 0 && H[r * 8 + c - 1] === 1);
    if (d === DX) return c === 8 || (r < 8 && V[r * 8 + c] === 1) || (r > 0 && V[(r - 1) * 8 + c] === 1);
    return c === 0 || (r < 8 && V[r * 8 + c - 1] === 1) || (r > 0 && V[(r - 1) * 8 + c - 1] === 1);
  }

  /* Caselle dove può andare la pedina di g (con i salti). Elenco di [r, c]. */
  function mossePedone(S, g) {
    const out = [], r = S.r[g], c = S.c[g], ar = S.r[1 - g], ac = S.c[1 - g];
    for (let d = 0; d < 4; d++) {
      if (bloccato(S, r, c, d)) continue;
      const nr = r + DR[d], nc = c + DC[d];
      if (nr !== ar || nc !== ac) { out.push([nr, nc]); continue; }
      if (!bloccato(S, nr, nc, d)) { out.push([nr + DR[d], nc + DC[d]]); continue; }
      for (const e of [(d + 1) % 4, (d + 3) % 4]) if (!bloccato(S, nr, nc, e)) out.push([nr + DR[e], nc + DC[e]]);
    }
    return out;
  }

  /* Passi che mancano a g per arrivare alla sua riga (l'altra pedina non conta), -1 se la strada è chiusa. */
  const Q = new Int8Array(81), D = new Int8Array(81), VIS = new Uint32Array(81), PAD = new Int8Array(81);
  let GEN = 0;
  function distanza(S, g) {
    const goal = obiettivo(g);
    if (S.r[g] === goal) return 0;
    GEN++;
    let a = 0, b = 0;
    const s = S.r[g] * 9 + S.c[g];
    Q[b++] = s; VIS[s] = GEN; D[s] = 0;
    while (a < b) {
      const x = Q[a++], r = (x / 9) | 0, c = x - r * 9, dd = D[x] + 1;
      for (let d = 0; d < 4; d++) {
        if (bloccato(S, r, c, d)) continue;
        const nr = r + DR[d], y = nr * 9 + c + DC[d];
        if (VIS[y] === GEN) continue;
        VIS[y] = GEN; D[y] = dd;
        if (nr === goal) return dd;
        Q[b++] = y;
      }
    }
    return -1;
  }
  /* Un percorso più breve di g: elenco di caselle (indici r·9 + c) dalla sua, compresa, alla riga d'arrivo. */
  function percorso(S, g) {
    const goal = obiettivo(g), s = S.r[g] * 9 + S.c[g];
    if (S.r[g] === goal) return [s];
    GEN++;
    let a = 0, b = 0;
    Q[b++] = s; VIS[s] = GEN; PAD[s] = -1;
    while (a < b) {
      const x = Q[a++], r = (x / 9) | 0, c = x - r * 9;
      for (let d = 0; d < 4; d++) {
        if (bloccato(S, r, c, d)) continue;
        const nr = r + DR[d], y = nr * 9 + c + DC[d];
        if (VIS[y] === GEN) continue;
        VIS[y] = GEN; PAD[y] = x;
        if (nr === goal) {
          const p = [];
          for (let z = y; z !== -1; z = PAD[z]) p.push(z);
          return p.reverse();
        }
        Q[b++] = y;
      }
    }
    return null;
  }

  /* Il posto del paletto è libero (niente paletto uguale, sovrapposto o incrociato)? */
  function posto(S, t, r, c) {
    if (!(r >= 0 && r <= 7 && c >= 0 && c <= 7)) return false;
    const i = r * 8 + c;
    if (t === 'h') return !(S.H[i] || S.V[i] || (c > 0 && S.H[i - 1]) || (c < 7 && S.H[i + 1]));
    return !(S.V[i] || S.H[i] || (r > 0 && S.V[i - 8]) || (r < 7 && S.V[i + 8]));
  }
  /* Motivo per cui g non può mettere il paletto lì, oppure null se può. */
  function motivoNo(S, g, t, r, c) {
    if (S.w[g] <= 0) return 'finiti';
    if (!posto(S, t, r, c)) return 'occupato';
    const arr = t === 'h' ? S.H : S.V, i = r * 8 + c;
    arr[i] = 1;
    const chiuso = distanza(S, 0) < 0 || distanza(S, 1) < 0;
    arr[i] = 0;
    return chiuso ? 'chiude' : null;
  }
  const muroLegale = (S, g, t, r, c) => motivoNo(S, g, t, r, c) === null;

  const vincitore = S => S.r[0] === 0 ? 0 : S.r[1] === 8 ? 1 : -1;

  /* La mossa è legale per chi ha il turno? (a partita finita nessuna mossa lo è) */
  function legale(S, m) {
    if (!m || vincitore(S) !== -1) return false;
    const g = S.turno;
    if (m.t === 'm') return mossePedone(S, g).some(([r, c]) => r === m.r && c === m.c);
    if (m.t === 'h' || m.t === 'v') return muroLegale(S, g, m.t, m.r, m.c);
    return false;
  }
  /* Tutte le mosse legali di chi ha il turno (serve alle prove). */
  function tutte(S) {
    if (vincitore(S) !== -1) return [];
    const g = S.turno, out = mossePedone(S, g).map(([r, c]) => ({ t: 'm', r, c }));
    for (const t of ['h', 'v']) for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (muroLegale(S, g, t, r, c)) out.push({ t, r, c });
    return out;
  }

  /* Gioca la mossa (senza controllarla) e restituisce quello che serve per disfarla. */
  function fai(S, m) {
    const g = S.turno;
    let prima = 0;
    if (m.t === 'm') { prima = S.r[g] * 9 + S.c[g]; S.r[g] = m.r; S.c[g] = m.c; }
    else { (m.t === 'h' ? S.H : S.V)[m.r * 8 + m.c] = 1; S.w[g]--; }
    S.turno = 1 - g; S.n++;
    return prima;
  }
  function disfai(S, m, prima) {
    S.turno = 1 - S.turno; S.n--;
    const g = S.turno;
    if (m.t === 'm') { S.r[g] = (prima / 9) | 0; S.c[g] = prima % 9; }
    else { (m.t === 'h' ? S.H : S.V)[m.r * 8 + m.c] = 0; S.w[g]++; }
  }

  /* Impronta di una posizione per accorgersi dei giri a vuoto. I paletti non si tolgono mai: con lo stesso
     numero di paletti messi, le pedine e il turno uguali dicono la stessa posizione. */
  const chiave = S => S.r[0] + '' + S.c[0] + S.r[1] + S.c[1] + S.turno + (20 - S.w[0] - S.w[1]);

  const testo = m => m.t + m.r + m.c;
  function daTesto(s) {
    if (typeof s !== 'string' || !/^[mhv][0-8][0-8]$/.test(s)) return null;
    const m = { t: s[0], r: +s[1], c: +s[2] };
    if (m.t !== 'm' && (m.r > 7 || m.c > 7)) return null;
    return m;
  }
  /* Rigioca un elenco di mosse scritte come testo. Restituisce lo stato o null se qualcosa non è legale. */
  function stato(elenco) {
    if (!Array.isArray(elenco)) return null;
    const S = nuovo();
    for (const s of elenco) {
      const m = daTesto(s);
      if (!m || !legale(S, m)) return null;
      fai(S, m);
    }
    return S;
  }

  /* ---------------------------------------------------------------------
     INTELLIGENZA DEL COMPUTER
     ------------------------------------------------------------------- */
  /* Quanto va bene la posizione per g (più alto = meglio). */
  function valuta(S, g) {
    const dm = distanza(S, g), dn = distanza(S, 1 - g);
    return (dn - dm) * PESO_PASSO + (S.w[g] - S.w[1 - g]) * PESO_PALETTO;
  }

  /* Mosse da provare per chi ha il turno, dalla più promettente: i passi della pedina (prima quelli che
     accorciano la strada) e i paletti che allungano il percorso più breve dell'avversario. */
  function candidati(S, maxPaletti) {
    const g = S.turno, o = 1 - g, out = [];
    const mia = distanza(S, g), sua = distanza(S, o);
    for (const [r, c] of mossePedone(S, g)) {
      const m = { t: 'm', r, c, k: 0 };
      const prima = fai(S, m);
      m.k = (mia - distanza(S, g)) * PESO_PASSO * 2;          // conviene di più chi accorcia la propria strada
      disfai(S, m, prima);
      out.push(m);
    }
    if (S.w[g] > 0 && maxPaletti > 0) {
      const p = percorso(S, o), visti = new Set(), muri = [];
      for (let i = 0; i + 1 < p.length; i++) {
        const ra = (p[i] / 9) | 0, ca = p[i] - ra * 9, rb = (p[i + 1] / 9) | 0, cb = p[i + 1] - rb * 9;
        if (rb !== ra) { const r = Math.min(ra, rb); for (const c of [ca - 1, ca]) muri.push(['h', r, c]); }
        else { const c = Math.min(ca, cb); for (const r of [ra - 1, ra]) muri.push(['v', r, c]); }
      }
      const lista = [];
      for (const [t, r, c] of muri) {
        if (r < 0 || r > 7 || c < 0 || c > 7) continue;
        const sigla = t + r + c;
        if (visti.has(sigla) || !posto(S, t, r, c)) continue;
        visti.add(sigla);
        const arr = t === 'h' ? S.H : S.V, i = r * 8 + c;
        arr[i] = 1;
        const dn = distanza(S, o), dm = distanza(S, g);
        arr[i] = 0;
        if (dn < 0 || dm < 0) continue;                       // chiuderebbe la strada: illegale
        const guadagno = (dn - sua) - (dm - mia);
        if (dn > sua) lista.push({ t, r, c, k: guadagno * PESO_PASSO - PESO_PALETTO });
      }
      lista.sort((a, b) => b.k - a.k);
      for (const m of lista.slice(0, maxPaletti)) out.push(m);
    }
    out.sort((a, b) => b.k - a.k);
    return out;
  }

  /* Ricerca negamax con alfa-beta: valore della posizione per chi ha il turno. */
  function cerca(S, prof, alfa, beta, ctx, ply) {
    const v = vincitore(S);
    if (v !== -1) return v === S.turno ? INF - ply : -INF + ply;
    if (prof === 0) return valuta(S, S.turno);
    if (ctx.finito()) return valuta(S, S.turno);
    let miglior = -INF;
    for (const m of candidati(S, ctx.paletti)) {
      const prima = fai(S, m);
      const x = -cerca(S, prof - 1, -beta, -alfa, ctx, ply + 1);
      disfai(S, m, prima);
      if (x > miglior) miglior = x;
      if (miglior > alfa) alfa = miglior;
      if (alfa >= beta) break;
    }
    return miglior;
  }

  /* Livelli: profondità massima, tempo massimo (ms), quanti paletti provare per mossa e quanto si può sbagliare
     (tolleranza: si sceglie a caso tra le mosse che valgono al massimo così poco meno della migliore). */
  const LIVELLI = {
    facile:    { prof: 1, ms: 100,  paletti: 4,  tolleranza: 12 },
    medio:     { prof: 2, ms: 500,  paletti: 8,  tolleranza: 0 },
    difficile: { prof: 5, ms: 1100, paletti: 10, tolleranza: 0 }
  };

  /* Sceglie la mossa del computer per chi ha il turno in S (S non cambia).
     opz: { livello, prof, ms, paletti, tolleranza, rand(n) → intero 0…n−1, adesso() → ms,
            storia: impronte (chiave) delle posizioni già avvenute in questa partita }
     Senza la storia due computer potrebbero girare a vuoto avanti e indietro all'infinito.
     Restituisce { m, valore, prof } con m = { t, r, c }. */
  function scegli(S, opz) {
    opz = opz || {};
    const L = LIVELLI[opz.livello || 'medio'] || LIVELLI.medio;
    const profMax = opz.prof || L.prof, ms = opz.ms === undefined ? L.ms : opz.ms;
    const tol = opz.tolleranza === undefined ? L.tolleranza : opz.tolleranza;
    const rand = opz.rand || (n => Math.floor(Math.random() * n));
    const adesso = opz.adesso || (() => Date.now());
    const storia = opz.storia ? new Set(opz.storia) : null, fine = adesso() + ms;
    const lavoro = copia(S);
    const ctx = { paletti: opz.paletti === undefined ? L.paletti : opz.paletti, finito: () => false };
    const radice = candidati(lavoro, ctx.paletti);
    if (!radice.length) return null;
    let ris = { m: radice[0], valore: 0, prof: 0 }, punti = null;
    for (let prof = 1; prof <= profMax; prof++) {
      ctx.finito = () => prof > 1 && adesso() > fine;     // il primo livello si completa sempre
      const val = [];
      let miglior = -INF, scaduto = false;
      for (const m of radice) {
        if (prof > 1 && adesso() > fine) { scaduto = true; break; }
        const prima = fai(lavoro, m);
        let x = -cerca(lavoro, prof - 1, -INF, -(miglior - tol - 1), ctx, 1);
        if (storia && Math.abs(x) < INF / 2 && storia.has(chiave(lavoro))) x -= PENA_RIPETIZIONE;
        disfai(lavoro, m, prima);
        val.push([m, x]);
        if (x > miglior) miglior = x;
      }
      if (scaduto || (prof > 1 && ctx.finito())) break;     // livello incompleto: si tiene il precedente
      punti = val; ris.prof = prof;
      // le mosse migliori per prime nel livello dopo
      val.sort((a, b) => b[1] - a[1]);
      radice.length = 0; for (const [m] of val) radice.push(m);
      if (Math.abs(miglior) > INF / 2) break;                // partita decisa
    }
    punti = punti || radice.map(m => [m, 0]);
    const best = Math.max(...punti.map(p => p[1]));
    const buone = punti.filter(p => p[1] >= best - tol);
    const scelta = buone[rand(buone.length)];
    return { m: { t: scelta[0].t, r: scelta[0].r, c: scelta[0].c }, valore: scelta[1], prof: ris.prof };
  }

  const QD = {
    PALETTI, LIVELLI, PESO_PASSO, PESO_PALETTO,
    nuovo, copia, obiettivo, bloccato, mossePedone, distanza, percorso, posto, motivoNo, muroLegale,
    vincitore, legale, tutte, fai, disfai, chiave, testo, daTesto, stato, valuta, candidati, scegli
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = QD;
  else radice.QD = QD;
})(typeof self !== 'undefined' ? self : this);
