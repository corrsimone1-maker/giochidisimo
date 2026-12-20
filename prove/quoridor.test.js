// Prove di Quoridor: node prove/quoridor.test.js
// Il motore (giochi/quoridor/motore.js) contro una seconda implementazione scritta da zero in modo diverso: il
// riferimento tiene i paletti come segmenti sulle linee della griglia (da un punto all'altro) e decide
// sovrapposizioni, incroci e passi bloccati con la geometria, non con le tabelle H/V del motore.
// Poi: casi fatti a mano (salti, diagonali, strada chiusa), partite a caso confrontate mossa per mossa,
// salvataggio, intelligenza del computer (mosse sempre legali, vittoria subito, parata, tempo, partite che finiscono).
const assert = require('assert');
const QD = require('../giochi/quoridor/motore.js');
let ok = 0; const bene = m => { ok++; console.log('ok  ', m); };

let seme = 424242; const rnd = () => (seme = (seme * 1664525 + 1013904223) >>> 0) / 4294967296;
const ri = n => Math.floor(rnd() * n);

/* ---------- riferimento ---------- */
/* Paletto = segmento di due unità sulle linee della griglia (punti da 0 a 9):
   orizzontale  { o: 'h', x, y }  da (x, y) a (x+2, y)   [motore: H(r, c) = { x: c, y: r+1 }]
   verticale    { o: 'v', x, y }  da (x, y) a (x, y+2)   [motore: V(r, c) = { x: c+1, y: r }]  */
const Rif = {
  nuovo: () => ({ ped: [[8, 4], [0, 4]], muri: [], turno: 0, w: [10, 10] }),
  muro: (t, r, c) => t === 'h' ? { o: 'h', x: c, y: r + 1 } : { o: 'v', x: c + 1, y: r },
  /* il passo dalla casella (r, c) alla vicina (r2, c2) attraversa un'unità di linea coperta da un paletto? */
  passoBloccato(R, r, c, r2, c2) {
    if (r2 < 0 || r2 > 8 || c2 < 0 || c2 > 8) return true;
    if (r2 !== r) {                                   // si attraversa la linea orizzontale y = max(r, r2), unità che parte da x = c
      const y = Math.max(r, r2);
      return R.muri.some(m => m.o === 'h' && m.y === y && (m.x === c || m.x + 1 === c));
    }
    const x = Math.max(c, c2);                        // si attraversa la linea verticale x = max(c, c2), unità che parte da y = r
    return R.muri.some(m => m.o === 'v' && m.x === x && (m.y === r || m.y + 1 === r));
  },
  distanza(R, g) {                                    // ricerca a strati; l'altra pedina non conta
    const goal = g === 0 ? 0 : 8, vis = new Set(), start = R.ped[g];
    let strato = [start]; vis.add(start.join());
    for (let d = 0; strato.length; d++) {
      const nuovi = [];
      for (const [r, c] of strato) {
        if (r === goal) return d;
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const r2 = r + dr, c2 = c + dc;
          if (Rif.passoBloccato(R, r, c, r2, c2) || vis.has(r2 + ',' + c2)) continue;
          vis.add(r2 + ',' + c2); nuovi.push([r2, c2]);
        }
      }
      strato = nuovi;
    }
    return -1;
  },
  mossePedone(R, g) {
    const [r, c] = R.ped[g], [ar, ac] = R.ped[1 - g], out = [];
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const r1 = r + dr, c1 = c + dc;
      if (Rif.passoBloccato(R, r, c, r1, c1)) continue;
      if (r1 !== ar || c1 !== ac) { out.push(r1 + ',' + c1); continue; }
      // l'avversario è sulla casella davanti: salto dritto se la casella dietro di lui è raggiungibile…
      if (!Rif.passoBloccato(R, r1, c1, r1 + dr, c1 + dc)) { out.push((r1 + dr) + ',' + (c1 + dc)); continue; }
      // …altrimenti diagonale: a destra o a sinistra dell'avversario
      for (const [er, ec] of dr === 0 ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]])
        if (!Rif.passoBloccato(R, r1, c1, r1 + er, c1 + ec)) out.push((r1 + er) + ',' + (c1 + ec));
    }
    return out.sort();
  },
  /* due paletti si toccano male se si sovrappongono (stessa linea, meno di due unità di distanza) o si incrociano a metà */
  conflitto(a, b) {
    if (a.o === b.o) return a.o === 'h' ? a.y === b.y && Math.abs(a.x - b.x) < 2 : a.x === b.x && Math.abs(a.y - b.y) < 2;
    const h = a.o === 'h' ? a : b, v = a.o === 'h' ? b : a;
    return h.x < v.x && v.x < h.x + 2 && v.y < h.y && h.y < v.y + 2;
  },
  muroLegale(R, g, t, r, c) {
    if (r < 0 || r > 7 || c < 0 || c > 7 || R.w[g] <= 0) return false;
    const m = Rif.muro(t, r, c);
    if (R.muri.some(x => Rif.conflitto(x, m))) return false;
    R.muri.push(m);
    const aperta = Rif.distanza(R, 0) >= 0 && Rif.distanza(R, 1) >= 0;
    R.muri.pop();
    return aperta;
  },
  gioca(R, m) {
    const g = R.turno;
    if (m.t === 'm') R.ped[g] = [m.r, m.c]; else { R.muri.push(Rif.muro(m.t, m.r, m.c)); R.w[g]--; }
    R.turno = 1 - g;
  },
  vincitore: R => R.ped[0][0] === 0 ? 0 : R.ped[1][0] === 8 ? 1 : -1
};

/* ---------- strumenti ---------- */
const giocaTutti = (S, mosse) => { for (const t of mosse) { const m = QD.daTesto(t); assert.ok(QD.legale(S, m), 'mossa legale ' + t); QD.fai(S, m); } return S; };
const dest = (S, g) => QD.mossePedone(S, g).map(([r, c]) => r + ',' + c).sort();
/* porta le pedine dove serve saltando i turni: scrive direttamente lo stato (per i casi a mano) */
const metti = (S, p0, p1, turno = 0) => { S.r[0] = p0[0]; S.c[0] = p0[1]; S.r[1] = p1[0]; S.c[1] = p1[1]; S.turno = turno; return S; };

/* ---------- 1. posizione iniziale e passi ---------- */
{
  const S = QD.nuovo();
  assert.deepEqual([S.r[0], S.c[0], S.r[1], S.c[1], S.w[0], S.w[1], S.turno], [8, 4, 0, 4, 10, 10, 0]);
  assert.deepEqual(dest(S, 0), ['7,4', '8,3', '8,5']);
  assert.deepEqual(dest(S, 1), ['0,3', '0,5', '1,4']);
  assert.equal(QD.distanza(S, 0), 8); assert.equal(QD.distanza(S, 1), 8);
  assert.equal(QD.tutte(S).length, 3 + 128, 'all’inizio 3 passi e 128 paletti');
  bene('posizione iniziale: 3 passi, 128 paletti, 8 caselle al traguardo per tutti e due');
}

/* ---------- 2. salti ---------- */
{
  let S = metti(QD.nuovo(), [4, 4], [3, 4]);
  assert.deepEqual(dest(S, 0), ['2,4', '4,3', '4,5', '5,4'], 'salto dritto sopra l’avversario');
  S = metti(QD.nuovo(), [4, 4], [3, 4]); S.H[2 * 8 + 4] = 1;           // paletto tra le righe 2 e 3, colonne 4 e 5: dietro l’avversario
  assert.deepEqual(dest(S, 0), ['3,3', '3,5', '4,3', '4,5', '5,4'], 'dietro c’è un paletto: niente salto dritto, due diagonali');
  S = metti(QD.nuovo(), [1, 4], [0, 4]);
  assert.deepEqual(dest(S, 0), ['0,3', '0,5', '1,3', '1,5', '2,4'], 'dietro c’è il bordo: diagonali');
  S = metti(QD.nuovo(), [5, 4], [4, 4]); S.H[3 * 8 + 4] = 1; S.V[4 * 8 + 4] = 1;   // dietro l’avversario e a destra di lui (e di me)
  assert.deepEqual(dest(S, 0), ['4,3', '5,3', '6,4'], 'un paletto tra l’avversario e una diagonale la toglie');
  S = metti(QD.nuovo(), [4, 4], [4, 5], 1);                                          // in orizzontale, e muove l’altro
  assert.deepEqual(dest(S, 1), ['3,5', '4,3', '4,6', '5,5'], 'salto di lato: il giocatore 1 scavalca il giocatore 0');
  bene('salti: dritto, diagonali con paletto o bordo dietro, diagonale tolta da un paletto, salto di lato');
}

/* ---------- 3. paletti: sovrapposizione, incrocio, strada chiusa, quanti sono ---------- */
{
  let S = QD.nuovo();
  assert.ok(QD.muroLegale(S, 0, 'h', 3, 3));
  QD.fai(S, { t: 'h', r: 3, c: 3 }); S.turno = 0;
  assert.ok(!QD.muroLegale(S, 0, 'h', 3, 3), 'stesso posto');
  assert.ok(!QD.muroLegale(S, 0, 'h', 3, 2) && !QD.muroLegale(S, 0, 'h', 3, 4), 'sovrapposto di una casella');
  assert.ok(QD.muroLegale(S, 0, 'h', 3, 1) && QD.muroLegale(S, 0, 'h', 3, 5), 'uno di seguito all’altro va bene');
  assert.ok(!QD.muroLegale(S, 0, 'v', 3, 3), 'incrocio a croce');
  assert.ok(QD.muroLegale(S, 0, 'v', 2, 3) && QD.muroLegale(S, 0, 'v', 4, 3), 'verticale sopra o sotto: nessun incrocio');
  assert.ok(QD.muroLegale(S, 0, 'v', 3, 2) && QD.muroLegale(S, 0, 'v', 3, 4), 'verticale di lato: nessun incrocio');
  assert.ok(!QD.muroLegale(S, 0, 'h', -1, 0) && !QD.muroLegale(S, 0, 'h', 0, 8) && !QD.muroLegale(S, 0, 'v', 8, 0), 'fuori dalla scacchiera');
  assert.equal(QD.motivoNo(S, 0, 'h', 3, 3), 'occupato');
  S = QD.nuovo(); S.w[0] = 1;
  assert.ok(QD.muroLegale(S, 0, 'h', 0, 0)); S.w[0] = 0;
  assert.ok(!QD.muroLegale(S, 0, 'h', 0, 0)); assert.equal(QD.motivoNo(S, 0, 'h', 0, 0), 'finiti');
  // strada chiusa: una tasca in alto a sinistra (caselle (0,0) e (0,1)), chiusa sotto da H(0,0); l’ultimo lato è V(0,1)
  S = QD.nuovo(); S.H[0] = 1;
  assert.ok(QD.muroLegale(S, 0, 'v', 0, 1), 'con la pedina fuori dalla tasca il paletto va bene');
  metti(S, [8, 4], [0, 0]);
  assert.ok(!QD.muroLegale(S, 0, 'v', 0, 1), 'con la pedina dentro la tasca chiuderebbe la strada');
  assert.equal(QD.motivoNo(S, 0, 'v', 0, 1), 'chiude');
  metti(S, [8, 4], [0, 1]); assert.equal(QD.motivoNo(S, 0, 'v', 0, 1), 'chiude');
  // a chiudere conta anche la propria strada
  S = QD.nuovo(); S.H[7 * 8 + 0] = 1;                                                 // sotto le caselle (7,0) e (7,1)
  metti(S, [8, 0], [0, 4]);                                                           // il giocatore 0 è in (8,0): dalla riga 8 la strada è lunga ma c’è
  assert.ok(QD.distanza(S, 0) > 0);
  S.V[7 * 8 + 0] = 1;                                                                 // tra col 0 e 1, righe 7 e 8: da (8,0) si può solo restare…
  assert.equal(QD.distanza(S, 0), -1, 'pedina murata dentro la tasca d’angolo');
  bene('paletti: stesso posto, sovrapposti, incrociati, fuori, finiti e quello che chiude la strada (anche la propria)');
}

/* ---------- 4. partite a caso: motore contro riferimento, mossa per mossa ---------- */
{
  let giochi = 0, plies = 0, vittorie = 0, salti = 0, diag = 0;
  for (let k = 0; k < 400; k++) {
    const S = QD.nuovo(), R = Rif.nuovo();
    const maxPlies = 40 + ri(160);
    while (S.n < maxPlies) {
      const g = S.turno;
      assert.equal(g, R.turno);
      // stesso vincitore, stesse distanze, stessi passi, stessi paletti legali
      assert.equal(QD.vincitore(S), Rif.vincitore(R));
      for (const q of [0, 1]) assert.equal(QD.distanza(S, q), Rif.distanza(R, q), 'distanza di ' + q + ' alla mossa ' + S.n);
      if (QD.vincitore(S) !== -1) { vittorie++; assert.equal(QD.tutte(S).length, 0); break; }
      assert.deepEqual(dest(S, g), Rif.mossePedone(R, g), 'passi alla mossa ' + S.n + ' (partita ' + k + ')');
      const pm = dest(S, g);
      const vicina = Math.abs(S.r[0] - S.r[1]) + Math.abs(S.c[0] - S.c[1]) === 1;
      if (vicina) for (const d of pm) { const [r, c] = d.split(',').map(Number); if (Math.abs(r - S.r[g]) + Math.abs(c - S.c[g]) === 2) { if (r !== S.r[g] && c !== S.c[g]) diag++; else salti++; } }
      const legaliM = new Set(), legaliR = new Set();
      for (const m of QD.tutte(S)) if (m.t !== 'm') legaliM.add(m.t + m.r + m.c);
      for (const t of ['h', 'v']) for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (Rif.muroLegale(R, g, t, r, c)) legaliR.add(t + r + c);
      assert.deepEqual([...legaliM].sort(), [...legaliR].sort(), 'paletti legali alla mossa ' + S.n + ' (partita ' + k + ')');
      // mossa a caso: 65% un passo (di preferenza verso il traguardo), 35% un paletto legale
      let m;
      if (rnd() < 0.35 && legaliM.size) { const t = [...legaliM][ri(legaliM.size)]; m = QD.daTesto(t); }
      else { const d = pm[ri(pm.length)].split(',').map(Number); m = { t: 'm', r: d[0], c: d[1] }; }
      assert.ok(QD.legale(S, m));
      QD.fai(S, m); Rif.gioca(R, m); plies++;
    }
    giochi++;
  }
  assert.ok(vittorie > 20 && salti > 30 && diag > 10, `copertura: ${vittorie} vittorie, ${salti} salti dritti, ${diag} diagonali`);
  bene(`400 partite a caso contro il riferimento (${plies} mosse): stessi passi, stessi paletti legali, stesse distanze, stesso vincitore (${vittorie} vittorie, ${salti} salti dritti, ${diag} diagonali)`);
}

/* ---------- 5. fai e disfai ---------- */
{
  for (let k = 0; k < 200; k++) {
    const S = QD.nuovo();
    for (let i = 0; i < 30 && QD.vincitore(S) === -1; i++) {
      const tutte = QD.tutte(S), m = tutte[ri(tutte.length)];
      const prima = JSON.stringify([S.r, S.c, S.w, [...S.H], [...S.V], S.turno, S.n]);
      const x = QD.fai(S, m);
      QD.disfai(S, m, x);
      assert.equal(JSON.stringify([S.r, S.c, S.w, [...S.H], [...S.V], S.turno, S.n]), prima, 'disfai riporta tutto com’era');
      QD.fai(S, m);
    }
  }
  bene('fai e disfai si annullano a vicenda (200 partite)');
}

/* ---------- 6. salvataggio ---------- */
{
  const S = QD.nuovo(), mosse = [];
  for (let i = 0; i < 25; i++) { const t = QD.tutte(S), m = t[ri(t.length)]; mosse.push(QD.testo(m)); QD.fai(S, m); if (QD.vincitore(S) !== -1) break; }
  const T = QD.stato(mosse);
  assert.ok(T); assert.equal(JSON.stringify([T.r, T.c, T.w, [...T.H], [...T.V], T.turno]), JSON.stringify([S.r, S.c, S.w, [...S.H], [...S.V], S.turno]), 'rigiocando le mosse si ritrova lo stesso stato');
  assert.equal(QD.stato(['m43', 'm00']), null, 'mossa non legale');
  assert.equal(QD.stato(['m74', 'm14', 'm64']) !== null, true);
  assert.equal(QD.stato(['x43']), null); assert.equal(QD.stato(['m9a']), null); assert.equal(QD.stato(['h88']), null); assert.equal(QD.stato(['h38', 'x']), null);
  assert.equal(QD.stato('m73'), null); assert.equal(QD.stato([7]), null); assert.equal(QD.stato(['h33', 'h33']), null, 'paletto già messo');
  assert.deepEqual(QD.daTesto('v15'), { t: 'v', r: 1, c: 5 }); assert.equal(QD.testo({ t: 'h', r: 3, c: 2 }), 'h32');
  // nessuna mossa dopo la vittoria
  const W = QD.nuovo(); metti(W, [1, 4], [5, 0]); QD.fai(W, { t: 'm', r: 0, c: 4 });
  assert.equal(QD.vincitore(W), 0); assert.ok(!QD.legale(W, { t: 'm', r: 5, c: 1 }), 'partita finita: niente mosse'); assert.deepEqual(QD.tutte(W), []);
  bene('salvataggio: le mosse scritte si rigiocano allo stesso stato; testi sbagliati, mosse illegali e mosse dopo la vittoria si rifiutano');
}

/* ---------- 7. il computer ---------- */
{
  const R = n => ri(n);
  // sempre una mossa legale, a tutti i livelli, in posizioni a caso (con tempo breve per far presto)
  let provate = 0;
  for (const liv of ['facile', 'medio', 'difficile']) for (let k = 0; k < 25; k++) {
    const S = QD.nuovo(), storia = [QD.chiave(S)];
    for (let i = 0, n = 5 + ri(60); i < n && QD.vincitore(S) === -1; i++) { const t = QD.tutte(S), m = t[ri(t.length)]; QD.fai(S, m); storia.push(QD.chiave(S)); }
    if (QD.vincitore(S) !== -1) continue;
    const copia = JSON.stringify([S.r, S.c, S.w, [...S.H], [...S.V], S.turno]);
    const r = QD.scegli(S, { livello: liv, rand: R, ms: 40, storia });
    assert.ok(r && QD.legale(S, r.m), liv + ': mossa legale ' + JSON.stringify(r && r.m));
    assert.equal(JSON.stringify([S.r, S.c, S.w, [...S.H], [...S.V], S.turno]), copia, 'scegli non tocca lo stato');
    provate++;
  }
  assert.ok(provate > 50);
  bene(`il computer sceglie sempre una mossa legale (${provate} posizioni a caso, tre livelli) e non tocca lo stato`);

  // arriva al traguardo se può
  for (const liv of ['facile', 'medio', 'difficile']) {
    const S = metti(QD.nuovo(), [1, 2], [6, 6]);
    const r = QD.scegli(S, { livello: liv, rand: R, ms: 100 });
    assert.deepEqual(r.m, { t: 'm', r: 0, c: 2 }, liv + ': vince subito');
    const T = metti(QD.nuovo(), [6, 6], [7, 3], 1);
    assert.deepEqual(QD.scegli(T, { livello: liv, rand: R, ms: 100 }).m, { t: 'm', r: 8, c: 3 }, liv + ': vince subito anche in alto');
  }
  bene('a un passo dal traguardo il computer ci va (tre livelli, dall’alto e dal basso)');

  // se l'avversario sta per arrivare e un paletto lo ferma, medio e difficile lo mettono
  for (const liv of ['medio', 'difficile']) {
    // tocca al giocatore 0 (in (5,2), a 5 passi); il giocatore 1 è in (7,6), a un passo dalla riga 8
    const P = metti(QD.nuovo(), [5, 2], [7, 6], 0);
    const r = QD.scegli(P, { livello: liv, rand: R, ms: 300 });
    assert.equal(r.m.t !== 'm', true, liv + ': deve parare con un paletto, ha fatto ' + JSON.stringify(r.m));
    const T = QD.copia(P); QD.fai(T, r.m);
    assert.ok(QD.distanza(T, 1) >= 2, liv + ': dopo la parata all’avversario manca più di un passo, ' + QD.distanza(T, 1));
  }
  bene('se l’avversario sta per arrivare, medio e difficile mettono il paletto che lo ferma');

  // i tempi: con 150 ms a disposizione il livello difficile risponde in meno di mezzo secondo anche a metà partita
  {
    const S = QD.nuovo();
    for (const t of ['m74', 'm14', 'm64', 'm24', 'h35', 'h53', 'm54', 'm34']) QD.fai(S, QD.daTesto(t));
    const t0 = Date.now(); const r = QD.scegli(S, { livello: 'difficile', rand: R, ms: 150 }); const dt = Date.now() - t0;
    assert.ok(QD.legale(S, r.m)); assert.ok(dt < 600, 'tempo ' + dt + ' ms');
    bene(`tempo massimo rispettato: 150 ms richiesti, ${dt} ms impiegati (profondità ${r.prof})`);
  }

  // le partite finiscono: computer contro computer, tutti i livelli, con la storia delle posizioni
  {
    let maxLen = 0;
    for (const [a, b] of [['facile', 'facile'], ['medio', 'facile'], ['facile', 'difficile'], ['medio', 'medio'], ['difficile', 'medio']]) for (let k = 0; k < 4; k++) {
      const S = QD.nuovo(), storia = [QD.chiave(S)], liv = [a, b];
      while (QD.vincitore(S) === -1 && S.n < 300) {
        const r = QD.scegli(S, { livello: liv[S.turno], rand: R, ms: 30, storia });
        assert.ok(QD.legale(S, r.m)); QD.fai(S, r.m); storia.push(QD.chiave(S));
      }
      assert.notEqual(QD.vincitore(S), -1, `${a} contro ${b}: partita non finita`);
      maxLen = Math.max(maxLen, S.n);
    }
    bene(`computer contro computer: 20 partite tra tutti i livelli, tutte finite (la più lunga ${maxLen} mosse)`);
  }
}

console.log(`\n${ok} gruppi di prove passati`);
