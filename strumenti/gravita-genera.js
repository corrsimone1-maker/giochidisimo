// Cerca stanze per GRAVITÀ con una scalata casuale (hill climbing) giudicata dal solver.
//   node strumenti/gravita-genera.js <rotazioni> [larghezza] [altezza] [scalate] [seme] [monete] [punte] [blocchi]
//   DURO=1 node strumenti/gravita-genera.js 7 9 8 600 1 2 2 2   cerca per 600 s stanze da almeno 7 rotazioni, dure da ragionare
//   node strumenti/gravita-genera.js 5 8 7 12 1 1 1 0      cinque rotazioni, stanza 8×7, 12 scalate, seme 1, 1 moneta, 1 punta, nessun blocco
// Il seme rende la ricerca riproducibile (come negli altri strumenti della repo: chiunque lo lanci ottiene le stesse stanze).
// Stampa le stanze migliori con minimo di rotazioni, modi (1 = sequenza vincente unica) e quante cose non servono.
// Come si giudica una stanza (punteggio):
//   • il minimo di rotazioni deve essere quello chiesto (camminare è gratis: la difficoltà vera sono le rotazioni);
//   • una sola sequenza vincente (modi = 1) vale molto, due un po';
//   • OGNI moneta, punta e blocco deve servire: se toglierlo (o spostarlo a «.») non cambia né il minimo né i modi,
//     è decorazione e la stanza perde punti (come in MENTAL: ogni indizio serve);
//   • niente muri a caso: la stanza si deve leggere, quindi pochi muri e fatti a barre.
const GR = require('../giochi/gravita/motore.js');
const { risolvi, fatica } = require('./gravita.js');

function prng(seme) {            // mulberry32
  let a = seme >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const testo = m => m.map(r => r.join(''));
const conta = (m, c) => m.reduce((n, r) => n + r.filter(q => q === c).length, 0);

function vuota(w, h) {
  const m = Array.from({ length: h }, () => Array(w).fill('.'));
  for (let x = 0; x < w; x++) { m[0][x] = '#'; m[h - 1][x] = '#'; }
  for (let y = 0; y < h; y++) { m[y][0] = '#'; m[y][w - 1] = '#'; }
  return m;
}
function piazza(m, c, rnd) {
  const l = []; m.forEach((r, y) => r.forEach((q, x) => { if (q === '.') l.push([x, y]); }));
  if (!l.length) return false;
  const [x, y] = l[Math.floor(rnd() * l.length)]; m[y][x] = c; return true;
}
function iniziale(w, h, o, rnd) {
  const m = vuota(w, h);
  for (let i = 0, n = 2 + Math.floor(rnd() * 3); i < n; i++) barra(m, w, h, rnd);
  piazza(m, '@', rnd); piazza(m, 'E', rnd);
  for (let i = 0; i < o.monete; i++) piazza(m, 'o', rnd);
  for (let i = 0; i < o.punte; i++) piazza(m, 'S', rnd);
  for (let i = 0; i < o.blocchi; i++) piazza(m, 'B', rnd);
  return m;
}
function barra(m, w, h, rnd) {
  const orizz = rnd() < 0.5, len = 1 + Math.floor(rnd() * 3);
  let x = 1 + Math.floor(rnd() * (w - 2)), y = 1 + Math.floor(rnd() * (h - 2));
  for (let i = 0; i < len; i++) {
    const a = x + (orizz ? i : 0), b = y + (orizz ? 0 : i);
    if (a < 1 || b < 1 || a > w - 2 || b > h - 2) break;
    if (m[b][a] === '.') m[b][a] = '#';
  }
}
function muta(m, w, h, o, rnd) {
  const n = m.map(r => r.slice());
  const k = 1 + (rnd() < 0.35 ? 1 : 0);
  for (let i = 0; i < k; i++) {
    const t = rnd(), x = 1 + Math.floor(rnd() * (w - 2)), y = 1 + Math.floor(rnd() * (h - 2));
    if (t < 0.28) barra(n, w, h, rnd);
    else if (t < 0.42) { if (n[y][x] === '#') n[y][x] = '.'; }
    else if (t < 0.52 && o.buchi > 0) {                                  // apre o richiude un buco nel bordo
      const lato = Math.floor(rnd() * 4);
      let bx, by; if (lato < 2) { bx = 1 + Math.floor(rnd() * (w - 2)); by = lato ? h - 1 : 0; } else { by = 1 + Math.floor(rnd() * (h - 2)); bx = lato === 2 ? 0 : w - 1; }
      n[by][bx] = n[by][bx] === '#' ? '.' : '#';
    } else if (t < 0.66) {                                           // sposta il personaggio o l'uscita
      const c = rnd() < 0.5 ? '@' : 'E';
      for (let a = 0; a < h; a++) for (let b = 0; b < w; b++) if (n[a][b] === c) n[a][b] = '.';
      piazza(n, c, rnd);
    } else if (t < 0.78 && o.punte) { if (n[y][x] === 'S') n[y][x] = '.'; else if (n[y][x] === '.' && conta(n, 'S') < o.punte) n[y][x] = 'S'; }
    else if (t < 0.9 && o.monete) { if (n[y][x] === 'o') n[y][x] = '.'; else if (n[y][x] === '.' && conta(n, 'o') < o.monete) n[y][x] = 'o'; }
    else if (o.blocchi) { if (n[y][x] === 'B') n[y][x] = '.'; else if (n[y][x] === '.' && conta(n, 'B') < o.blocchi) n[y][x] = 'B'; }
  }
  if (conta(n, '@') !== 1 || conta(n, 'E') !== 1) return m;
  const aperti = n[0].concat(n[h - 1]).filter(c => c !== '#').length + n.slice(1, h - 1).filter(r => r[0] !== '#').length + n.slice(1, h - 1).filter(r => r[w - 1] !== '#').length;
  if (aperti > (o.buchi || 0)) return m;
  return n;
}

/* quante celle non-muro stanno fuori dalla regione libera più grande (4 vicini) */
function scollegate(m, w, h) {
  const visto = Array.from({ length: h }, () => Array(w).fill(false));
  let totale = 0, massimo = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (m[y][x] === '#') continue;
    totale++;
    if (visto[y][x]) continue;
    let n = 0; const pila = [[x, y]]; visto[y][x] = true;
    while (pila.length) {
      const [a, b] = pila.pop(); n++;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const c = a + dx, d = b + dy;
        if (c < 0 || d < 0 || c >= w || d >= h || visto[d][c] || m[d][c] === '#') continue;
        visto[d][c] = true; pila.push([c, d]);
      }
    }
    massimo = Math.max(massimo, n);
  }
  return totale - massimo;
}
const def = m => ({ id: 'prova', mappa: testo(m) });
/* Punteggio di una stanza per il numero di rotazioni voluto, o null se non vale (non valida, non si risolve). */
function punteggio(m, w, h, bersaglio, o, completo) {
  const d = def(m);
  if (GR.valida(d).length) return null;
  const r = risolvi(d, { maxRot: bersaglio + 3, tetto: 8e4 });
  if (r.minimo == null) return null;
  let s = -Math.abs(r.minimo - bersaglio) * 25;
  s += r.modi === 1 ? 20 : r.modi === 2 ? 6 : 0;
  const interni = conta(m, '#') - (2 * (w + h) - 4);
  s -= Math.max(0, interni - Math.round(w * h * 0.17)) * 4;
  s -= conta(m, 'S') * 1.5;
  s -= scollegate(m, w, h) * 3;                       // celle libere separate dal resto: rumore
  let inutili = 0;
  if (completo || (Math.abs(r.minimo - bersaglio) === 0 && r.modi <= 2)) {
    // ogni moneta, punta e blocco deve servire: se lo si toglie cambia il minimo o i modi
    m.forEach((riga, y) => riga.forEach((c, x) => {
      if (c !== 'o' && c !== 'S' && c !== 'B') return;
      const n = m.map(q => q.slice()); n[y][x] = '.';
      if (GR.valida(def(n)).length) return;                     // senza di lui la stanza non sta in piedi (un blocco che regge): serve
      const q = risolvi(def(n), { maxRot: bersaglio + 3, tetto: 8e4 });
      if (q.minimo === r.minimo && q.modi === r.modi) inutili++;
    }));
    s -= inutili * 18;
  } else s -= 6;
  return { s, r, inutili };
}

/* Modo «duro» (DURO=1): non insegue un numero preciso di rotazioni ma i bit di decisione (vedi fatica in
   gravita.js), con almeno `bersaglio` rotazioni. Accetta anche le mutazioni a pari merito, così si muove sui piani. */
function voto(m, w, h, bersaglio, o) {
  const d = def(m);
  if (GR.valida(d).length) return null;
  const f = fatica(d, 6000);
  if (!f || f.minimo == null || f.minimo > bersaglio + 4) return null;
  const interni = conta(m, '#') - (2 * (w + h) - 4);
  const s = Math.min(f.minimo, bersaglio + 1) * 4 + f.bit * 3 + Math.log2(f.stati)
    - Math.max(0, bersaglio - f.minimo) * 6 - Math.max(0, interni - Math.round(w * h * 0.2)) * 3 - scollegate(m, w, h) * 3;
  return { s, f };
}
/* quante monete, punte e blocchi si possono togliere senza che cambino minimo e sequenze vincenti */
function inutili(m, r) {
  let n = 0;
  m.forEach((riga, y) => riga.forEach((c, x) => {
    if (c !== 'o' && c !== 'S' && c !== 'B') return;
    const z = m.map(q => q.slice()); z[y][x] = '.';
    if (GR.valida(def(z)).length) return;
    const q = risolvi(def(z), { maxRot: r.minimo + 2, tetto: 8e4 });
    if (q.minimo === r.minimo && q.modi === r.modi) n++;
  }));
  return n;
}
function cercaDura(w, h, bersaglio, seme, o, secondi, passi, avvisa) {
  const rnd = prng(seme), fine = Date.now() + secondi * 1000;
  while (Date.now() < fine) {
    let m = null, p = null;
    for (let i = 0; i < 400 && !p; i++) { m = iniziale(w, h, o, rnd); p = voto(m, w, h, bersaglio, o); }
    if (!p) continue;
    for (let i = 0; i < passi && Date.now() < fine; i++) {
      let n = muta(m, w, h, o, rnd);
      if (rnd() < 0.3) n = muta(n, w, h, o, rnd);
      const q = voto(n, w, h, bersaglio, o);
      if (q && q.s >= p.s) { m = n; p = q; }
    }
    if (p.f.minimo < bersaglio) continue;
    const r = risolvi(def(m), { maxRot: p.f.minimo + 2, tetto: 8e4 });
    if (r.minimo == null || r.modi > 3) continue;
    avvisa({ mappa: testo(m), minimo: r.minimo, modi: r.modi, bit: +p.f.bit.toFixed(1), stati: p.f.stati, vicoli: +p.f.vicoli.toFixed(2), inutili: inutili(m, r), sequenza: r.sequenza });
  }
}

function cerca(w, h, bersaglio, scalate, seme, o, passi = 500) {
  const rnd = prng(seme), trovate = [];
  for (let t = 0; t < scalate; t++) {
    let m = null, p = null;
    for (let i = 0; i < 300 && !p; i++) { m = iniziale(w, h, o, rnd); p = punteggio(m, w, h, bersaglio, o, false); }
    if (!p) continue;
    for (let i = 0; i < passi; i++) {
      const n = muta(m, w, h, o, rnd);
      const q = punteggio(n, w, h, bersaglio, o, false);
      if (q && q.s >= p.s) { m = n; p = q; }
    }
    p = punteggio(m, w, h, bersaglio, o, true);
    if (p && p.r.minimo === bersaglio) trovate.push({ m, p });
  }
  return trovate.sort((a, b) => b.p.s - a.p.s);
}

if (require.main === module) {
  const [bers = 4, w = 8, h = 7, scalate = 12, seme = 1, monete = 1, punte = 1, blocchi = 0] = process.argv.slice(2).map(Number);
  const o = { monete, punte, blocchi, buchi: Number(process.env.BUCHI == null ? 1 : process.env.BUCHI) };
  if (process.env.DURO) {                       // una riga JSON per ogni stanza trovata; `scalate` = secondi
    cercaDura(w, h, bers, seme, o, scalate, Number(process.env.PASSI || 1500), t => console.log(JSON.stringify(t)));
    return;
  }
  const t0 = Date.now();
  const tr = cerca(w, h, bers, scalate, seme, o);
  for (const { m, p } of tr.slice(0, 6)) {
    console.log('// ' + p.r.minimo + ' rot, ' + p.r.modi + ' modi, ' + p.inutili + ' inutili, punteggio ' + p.s.toFixed(0) + ', sequenza ' + p.r.sequenza);
    console.log(testo(m).map(r => "'" + r + "'").join(',\n'));
  }
  console.error(tr.length + ' stanze con ' + bers + ' rotazioni su ' + scalate + ' scalate in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
}
module.exports = { cerca, cercaDura, punteggio, iniziale, muta, prng };
