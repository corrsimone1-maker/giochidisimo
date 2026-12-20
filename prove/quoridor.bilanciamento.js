// Bilanciamento di Quoridor: il computer contro se stesso (livelli, profondità, pesi) e contro un «corridore»
// che non mette mai paletti. Serve a scegliere i parametri dei livelli in giochi/quoridor/motore.js.
// Uso: node prove/quoridor.bilanciamento.js [partite per coppia, 30 di base]
//   Con ms=Infinity (senza limite di tempo) i risultati non dipendono dalla velocità del computer.
const QD = require('../giochi/quoridor/motore.js');
const PARTITE = +process.argv[2] || 30;

let seme = 20261220;
const rnd = n => { seme = (seme * 1664525 + 1013904223) >>> 0; return Math.floor(seme / 4294967296 * n); };

/* Un giocatore è una funzione (stato) → mossa */
const computer = opz => (S, storia) => QD.scegli(S, Object.assign({ rand: rnd, storia }, opz)).m;
const corridore = (S) => {                       // cammina sempre sul percorso più breve
  const p = QD.percorso(S, S.turno), x = p[1], r = (x / 9) | 0;
  const m = { t: 'm', r, c: x - r * 9 };
  if (QD.legale(S, m)) return m;               // l'altra pedina è davanti: una mossa qualunque che accorcia
  let best = null, bd = 99;
  for (const [rr, cc] of QD.mossePedone(S, S.turno)) {
    const T = QD.copia(S); QD.fai(T, { t: 'm', r: rr, c: cc }); const d = QD.distanza(T, S.turno);
    if (d < bd) { bd = d; best = { t: 'm', r: rr, c: cc }; }
  }
  return best;
};

function partita(g0, g1, max = 400) {
  const S = QD.nuovo(), gioc = [g0, g1], storia = [QD.chiave(S)];
  while (QD.vincitore(S) === -1 && S.n < max) {
    const m = gioc[S.turno](S, storia);
    if (!QD.legale(S, m)) throw new Error('mossa illegale ' + JSON.stringify(m));
    QD.fai(S, m); storia.push(QD.chiave(S));
  }
  return { v: QD.vincitore(S), n: S.n, w: S.w.slice() };
}
/* A contro B, metà partite con A in basso (muove per primo) e metà in alto. Restituisce le vittorie di A. */
function sfida(nomeA, A, nomeB, B) {
  let a = 0, b = 0, lunghezze = 0, nonFinite = 0;
  const t0 = Date.now();
  for (let i = 0; i < PARTITE; i++) {
    const aSotto = i % 2 === 0;
    const r = partita(aSotto ? A : B, aSotto ? B : A);
    lunghezze += r.n;
    if (r.v === -1) { nonFinite++; continue; }
    if ((r.v === 0) === aSotto) a++; else b++;
  }
  console.log(`${nomeA.padEnd(26)} contro ${nomeB.padEnd(26)}  ${String(a).padStart(3)} – ${String(b).padEnd(3)}  (media ${Math.round(lunghezze / PARTITE)} mosse${nonFinite ? ', NON FINITE ' + nonFinite : ''}, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  return a / Math.max(1, a + b);
}

const L = n => computer({ livello: n, ms: Infinity });
sfida('facile', L('facile'), 'corridore', corridore);
sfida('medio', L('medio'), 'corridore', corridore);
sfida('difficile', L('difficile'), 'corridore', corridore);
sfida('medio', L('medio'), 'facile', L('facile'));
sfida('difficile', L('difficile'), 'medio', L('medio'));
sfida('difficile', L('difficile'), 'facile', L('facile'));
