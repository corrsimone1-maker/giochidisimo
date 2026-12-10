// Solver e ricerca dei livelli della demo 3D di GRAVITÀ (giochi/gravita3d/).
//   node strumenti/gravita3d.js                    controlla i livelli di livelli3d.js: rotazioni minime, modi, azioni
//   node strumenti/gravita3d.js --duro N rotazioni seme monete punte secondi   stanze leggibili e dure (bit di decisione)
//   node strumenti/gravita3d.js d3-01              un livello solo, con la soluzione passo per passo
//   node strumenti/gravita3d.js --cerca N monete seme iterazioni [minimo] [massimo] [punte]
//                                                  cerca un mondo N×N×N con quelle monete (salita a passi: tiene le
//                                                  modifiche che non peggiorano) e stampa il migliore, pronto da incollare
// Costo: camminare non costa niente, ruotare costa una rotazione (il budget del livello). Il solver cerca il MINIMO di
// rotazioni (ricerca in ampiezza per strati di rotazioni, con la chiusura dei passi a piedi dentro ogni strato) e conta
//   modiRot   le sequenze di sole rotazioni di quella lunghezza che portano a una vittoria (1 = soluzione unica);
//   azioni    il minimo di azioni (passi + rotazioni) e in quanti modi (BFS normale).
const fs = require('fs');
const path = require('path');
const GR3 = require('../giochi/gravita3d/motore3d.js');
const PASSI = ['m:sx', 'm:dx', 'm:av', 'm:ind'];
const ROT = ['g:sx', 'g:dx', 'g:av', 'g:ind'];

/* Chiusura per passi a piedi: tutti gli stati raggiungibili dagli stati dati (compresi loro). */
function chiusura(L, stati, visto) {
  const dentro = new Map(), coda = [];
  for (const S of stati) { const k = GR3.chiave(S); if (!dentro.has(k)) { dentro.set(k, S); coda.push(S); } }
  while (coda.length) {
    const A = coda.pop();
    if (GR3.vinto(L, A)) continue;                     // chi ha vinto si ferma
    for (const az of PASSI) {
      const r = GR3.applica(L, A, az);
      if (!r || r.morto) continue;
      const k = GR3.chiave(r.S);
      if (dentro.has(k)) continue;
      dentro.set(k, r.S); coda.push(r.S);
    }
  }
  return [...dentro.values()];
}

/* Minimo di rotazioni e percorso. { minimo, percorso, stati } oppure { minimo: null }. */
function minRotazioni(L, tettoRot = 12) {
  const S0 = GR3.iniziale(L), visto = new Map([[GR3.chiave(S0), { S: S0, padre: null, az: null }]]);
  let fronte = [S0];
  for (let k = 0; k <= tettoRot; k++) {
    // chiusura a piedi dello strato k, registrando i padri
    const coda = fronte.slice(), strato = fronte.slice();
    let vincente = fronte.find(S => GR3.vinto(L, S)) || null;
    while (coda.length && !vincente) {
      const A = coda.pop(), kA = GR3.chiave(A);
      for (const az of PASSI) {
        const r = GR3.applica(L, A, az);
        if (!r || r.morto) continue;
        const kk = GR3.chiave(r.S);
        if (visto.has(kk)) continue;
        visto.set(kk, { S: r.S, padre: kA, az }); coda.push(r.S); strato.push(r.S);
        if (GR3.vinto(L, r.S)) { vincente = r.S; break; }
      }
    }
    if (vincente) {
      const percorso = []; let key = GR3.chiave(vincente);
      while (visto.get(key).padre !== null) { percorso.push(visto.get(key).az); key = visto.get(key).padre; }
      return { minimo: k, percorso: percorso.reverse(), stati: visto.size };
    }
    const prossimo = [];
    for (const A of strato) {
      const kA = GR3.chiave(A);
      for (const az of ROT) {
        const r = GR3.applica(L, A, az);
        if (!r || r.morto) continue;
        const kk = GR3.chiave(r.S);
        if (visto.has(kk)) continue;
        visto.set(kk, { S: r.S, padre: kA, az }); prossimo.push(r.S);
      }
    }
    if (!prossimo.length) return { minimo: null, stati: visto.size };
    fronte = prossimo;
  }
  return { minimo: null, stati: visto.size };
}

/* Quante sequenze di sole rotazioni, lunghe `minimo`, portano alla vittoria (con passi a piedi liberi in mezzo). */
function modiRotazioni(L, minimo, tetto = 400000) {
  let nodi = [chiusura(L, [GR3.iniziale(L)])], conta = 0, lavoro = 0;
  for (let k = 1; k <= minimo; k++) {
    const nuovi = [];
    for (const nodo of nodi) for (const az of ROT) {
      const m = new Map();
      for (const S of nodo) { if (GR3.vinto(L, S)) continue; const r = GR3.applica(L, S, az); if (r && !r.morto) m.set(GR3.chiave(r.S), r.S); }
      if (!m.size) continue;
      const cl = chiusura(L, [...m.values()]);
      lavoro += cl.length;
      if (lavoro > tetto) return null;
      if (k === minimo) { if (cl.some(S => GR3.vinto(L, S))) conta++; } else nuovi.push(cl);
    }
    nodi = nuovi;
  }
  return conta;
}

/* Minimo di azioni (BFS normale) e quanti percorsi di quella lunghezza. */
function minAzioni(L, tetto = 2e6) {
  const S0 = GR3.iniziale(L), info = new Map([[GR3.chiave(S0), 1]]);
  let fronte = [S0], d = 0;
  while (fronte.length) {
    d++; const prossimo = new Map(); let vittorie = 0;
    for (const A of fronte) {
      const nA = info.get(GR3.chiave(A));
      if (GR3.vinto(L, A)) continue;
      for (const az of GR3.AZIONI) {
        const r = GR3.applica(L, A, az);
        if (!r || r.morto) continue;
        const k = GR3.chiave(r.S);
        if (info.has(k) && !prossimo.has(k)) continue;
        if (prossimo.has(k)) { info.set(k, info.get(k) + nA); continue; }
        info.set(k, nA); prossimo.set(k, r.S);
      }
    }
    for (const [k, S] of prossimo) if (GR3.vinto(L, S)) vittorie += info.get(k);
    if (vittorie) return { azioni: d, modiAz: vittorie };
    fronte = [...prossimo.values()];
    if (info.size > tetto) return null;
  }
  return null;
}

/* Quanto è dura da ragionare (come fatica() in gravita.js): bit di decisione lungo una soluzione minima.
   A ogni rotazione: tra le scelte possibili (dove fermarsi camminando × le quattro rotazioni, contando gli stati
   diversi che ne escono) quante tengono il minimo. vicoli = stati da cui non si vince più. */
function fatica(L, tetto = 20000) {
  const S0 = GR3.iniziale(L);
  const nuovo = S => ({ S, p: [], z: [], da: [], d: Infinity, vinto: GR3.vinto(L, S) });
  const nodi = [nuovo(S0)], ids = new Map([[GR3.chiave(S0), 0]]);
  for (let i = 0; i < nodi.length; i++) {
    const n = nodi[i];
    if (n.vinto) continue;
    for (const az of GR3.AZIONI) {
      const r = GR3.applica(L, n.S, az);
      if (!r || r.morto) continue;
      const k = GR3.chiave(r.S);
      let j = ids.get(k);
      if (j == null) { j = nodi.length; if (j >= tetto) return null; ids.set(k, j); nodi.push(nuovo(r.S)); }
      const costo = az[0] === 'g' ? 1 : 0;
      (costo ? n.z : n.p).push(j); nodi[j].da.push([i, costo]);
    }
  }
  let strato = []; nodi.forEach((n, i) => { if (n.vinto) { n.d = 0; strato.push(i); } });
  for (let k = 0; strato.length; k++) {
    const dopo = [];
    while (strato.length) {
      const i = strato.pop();
      if (nodi[i].d !== k) continue;
      for (const [j, costo] of nodi[i].da) { const v = k + costo; if (v < nodi[j].d) { nodi[j].d = v; (costo ? dopo : strato).push(j); } }
    }
    strato = dopo;
  }
  const minimo = nodi[0].d;
  if (!isFinite(minimo)) return { minimo: null, stati: nodi.length };
  let s = 0, bit = 0;
  for (let r = minimo; r > 0; r--) {
    const visti = new Set([s]), pila = [s], scelte = new Set();
    while (pila.length) { const n = nodi[pila.pop()]; for (const j of n.z) scelte.add(j); for (const j of n.p) if (!visti.has(j)) { visti.add(j); pila.push(j); } }
    const buone = [...scelte].filter(j => nodi[j].d <= r - 1);
    bit += Math.log2(scelte.size / buone.length);
    s = buone[0];
  }
  return { minimo, bit, stati: nodi.length, vicoli: nodi.filter(n => !isFinite(n.d)).length / nodi.length };
}

/* ---------- ricerca di stanze leggibili (--duro) ----------
   Come --cerca, ma i solidi si mettono a barre e lastre (si leggono meglio dei cubetti sparsi), si premiano i bit
   di decisione e si contano i pezzi inutili (monete e punte che si possono togliere senza cambiare niente). */
function cercaDura(n, bersaglio, seme, nMonete, maxPunte, secondi, passi, avvisa) {
  const rnd = mulberry32(seme), ri = k => Math.floor(rnd() * k), cells = n * n * n, fine = Date.now() + secondi * 1000;
  const I = (x, y, z) => x + n * (y + n * z);
  const toStrati = g => Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, z) => g.slice(n * (y + n * z), n * (y + n * z) + n).join('')));
  const libera = g => { for (let t = 0; t < 200; t++) { const i = ri(cells); if (g[i] === '.') return i; } return -1; };
  const pezzo = (g, c) => {                                   // barra (1–3) o lastra 2×2, di solidi o di aria
    const o = [ri(n), ri(n), ri(n)], a = ri(3), b = (a + 1 + ri(2)) % 3, la = 1 + ri(3), lb = rnd() < 0.25 ? 2 : 1;
    for (let i = 0; i < la; i++) for (let j = 0; j < lb; j++) {
      const p = o.slice(); p[a] += i; p[b] += j;
      if (p.some(v => v >= n)) continue;
      const k = I(...p);
      if (c === '#' ? g[k] === '.' : g[k] === '#') g[k] = c;
    }
  };
  const quanti = (g, c) => g.reduce((a, q) => a + (q === c), 0);
  const isolati = g => { let q = 0; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) {
    if (g[I(x, y, z)] !== '#') continue;
    if (![[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => { const p = [x + a, y + b, z + c]; return p.every(v => v >= 0 && v < n) && g[I(...p)] === '#'; })) q++;
  } return q; };
  const voto = g => {
    const sol = quanti(g, '#');
    if (sol < cells * 0.12 || sol > cells * 0.34) return null;
    const d = { id: 'prova', budget: 99, strati: toStrati(g) };
    if (GR3.valida(d).length) return null;
    const f = fatica(GR3.carica(d), 6000);
    if (!f || f.minimo == null || f.minimo > bersaglio + (bersaglio > 4 ? 3 : 0)) return null;
    const s = Math.min(f.minimo, bersaglio + 1) * 8 + f.bit * 2 + Math.log2(f.stati)
      - Math.max(0, bersaglio - f.minimo) * 6 - isolati(g) * 1.2 - quanti(g, '^') * 0.6 - sol / cells * 8;
    return { s, f };
  };
  const muta = a => {
    const g = a.slice();
    for (let k = rnd() < 0.3 ? 2 : 1; k > 0; k--) {
      const t = rnd();
      if (t < 0.22) pezzo(g, '#');
      else if (t < 0.4) pezzo(g, '.');
      else if (t < 0.6) { const i = ri(cells); if (g[i] === '.') g[i] = '#'; else if (g[i] === '#') g[i] = '.'; }
      else if (t < 0.72 && maxPunte) { const i = ri(cells); if (g[i] === '^') g[i] = '.'; else if (g[i] === '.' && quanti(g, '^') < maxPunte) g[i] = '^'; }
      else { const c = ['@', 'E', 'o'][ri(nMonete ? 3 : 2)], da = g.map((q, j) => q === c ? j : -1).filter(j => j >= 0), j = da[ri(da.length)], b = libera(g); if (j >= 0 && b >= 0) { g[j] = '.'; g[b] = c; } }
    }
    return g;
  };
  while (Date.now() < fine) {
    let g = null, p = null;
    for (let t = 0; t < 600 && !p; t++) {
      g = new Array(cells).fill('.');
      for (let k = 0; k < n * 2; k++) pezzo(g, '#');
      for (const c of ['@', 'E'].concat(Array(nMonete).fill('o'))) { const i = libera(g); g[i] = c; }
      p = voto(g);
    }
    if (!p) continue;
    for (let i = 0, fermo = 0; i < passi && fermo < 500 && Date.now() < fine; i++, fermo++) {
      const h = muta(g), q = voto(h);
      if (q && q.s >= p.s) { if (q.s > p.s) fermo = 0; g = h; p = q; }
    }
    if (p.f.minimo < bersaglio) continue;
    const def = { id: 'prova', budget: p.f.minimo, strati: toStrati(g) }, L = GR3.carica(def);
    const modi = modiRotazioni(L, p.f.minimo);
    if (modi == null || modi > 4) continue;
    let inutili = 0;
    g.forEach((c, i) => {
      if (c !== 'o' && c !== '^') return;
      const h = g.slice(); h[i] = '.';
      const f = fatica(GR3.carica({ id: 'prova', budget: 99, strati: toStrati(h) }), 12000);
      if (f && f.minimo === p.f.minimo && Math.abs(f.bit - p.f.bit) < 0.01) inutili++;
    });
    avvisa({ strati: def.strati, minimo: p.f.minimo, modi, bit: +p.f.bit.toFixed(1), stati: p.f.stati, vicoli: +p.f.vicoli.toFixed(2), inutili, solidi: quanti(g, '#'), isolati: isolati(g), punte: quanti(g, '^') });
  }
}

function risolvi(def, conModi = true) {
  const L = GR3.carica(def), r = minRotazioni(L);
  if (r.minimo == null) return { minimo: null, stati: r.stati };
  const out = { minimo: r.minimo, percorso: r.percorso, stati: r.stati };
  if (conModi) { out.modiRot = modiRotazioni(L, r.minimo); const a = minAzioni(L); if (a) Object.assign(out, a); }
  return out;
}

/* Il mondo a testo, strato per strato dall'alto (come lo si vede all'inizio), con lo stato sopra. */
function disegna(L, S) {
  const n = L.n, righe = [];
  for (let z = 0; z < n; z++) {
    let r = '';
    for (let y = n - 1; y >= 0; y--) {
      for (let x = 0; x < n; x++) {
        const p = [x, y, z], i = GR3.idx(L, p);
        let c = '.';
        if (S && S.p[0] === x && S.p[1] === y && S.p[2] === z) c = '@';
        else if (L.cella[i] === 1) c = '#';
        else if (L.cella[i] === 2) c = '^';
        else if (L.uscita[0] === x && L.uscita[1] === y && L.uscita[2] === z) c = 'E';
        else if (L.moneteIn.has(i) && !(S && (S.c >> L.moneteIn.get(i)) & 1)) c = 'o';
        r += c;
      }
      r += ' ';
    }
    righe.push(r);
  }
  return righe;
}
/* Come nella definizione: elenco di strati (strato 0 = fondo), per incollarlo in livelli3d.js. */
function comeStrati(L) {
  const n = L.n, out = [];
  for (let y = 0; y < n; y++) {
    const s = [];
    for (let z = 0; z < n; z++) {
      let r = '';
      for (let x = 0; x < n; x++) {
        const i = GR3.idx(L, [x, y, z]);
        if (L.start[0] === x && L.start[1] === y && L.start[2] === z) r += '@';
        else if (L.uscita[0] === x && L.uscita[1] === y && L.uscita[2] === z) r += 'E';
        else if (L.moneteIn.has(i)) r += 'o';
        else r += L.cella[i] === 1 ? '#' : L.cella[i] === 2 ? '^' : '.';
      }
      s.push(r);
    }
    out.push(s);
  }
  return out;
}
const NOME = { sx: 'sinistra', dx: 'destra', av: 'avanti', ind: 'indietro' };
const nome = a => (a[0] === 'm' ? 'passo ' : 'ROTAZIONE ') + NOME[a.slice(2)];

function mostra(def) {
  const L = GR3.carica(def), r = risolvi(def);
  let S = GR3.iniziale(L);
  console.log(def.id + (def.nome ? ' «' + def.nome + '»' : '') + '  budget ' + def.budget + '   (strati dall\'alto verso il basso, una riga per z: lontano → vicino)');
  console.log(disegna(L, S).join('\n'));
  if (r.minimo == null) { console.log('NON SI RISOLVE'); return; }
  console.log('minimo ' + r.minimo + ' rotazioni, ' + r.modiRot + ' modi di rotazione; ' + r.azioni + ' azioni in ' + r.modiAz + ' modi');
  r.percorso.forEach((a, i) => { S = GR3.applica(L, S, a).S; console.log('\n' + (i + 1) + '. ' + nome(a)); console.log(disegna(L, S).join('\n')); });
}

/* ---------- ricerca ---------- */
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function valuta(strati, budgetProva) {
  const def = { id: 'prova', budget: budgetProva, strati: strati.map(s => s.map(r => r.join ? r.join('') : r)) };
  if (GR3.valida(def).length) return null;
  const L = GR3.carica(def), r = minRotazioni(L);
  if (r.minimo == null) return { score: -1 };
  return { min: r.minimo, L, def };
}

function cerca(n, nMonete, seme, iter, minimoVoluto, maxMin, maxPunte) {
  maxMin = maxMin || 6; maxPunte = maxPunte == null ? 3 : maxPunte;
  const rnd = mulberry32(seme), ri = k => Math.floor(rnd() * k);
  const cells = n * n * n;
  const toStrati = g => { const s = []; for (let y = 0; y < n; y++) { const st = []; for (let z = 0; z < n; z++) { let r = ''; for (let x = 0; x < n; x++) r += g[x + n * (y + n * z)]; st.push(r); } s.push(st); } return s; };
  const libera = (g, k = '.') => { for (let t = 0; t < 200; t++) { const i = ri(cells); if (g[i] === k) return i; } return -1; };
  let best = null, cur = null;
  const MAXSOL = Math.round(cells * 0.26), MINSOL = Math.round(cells * 0.14);
  const nPunte = g => g.filter(c => c === '^').length;
  const nSol = g => g.filter(c => c === '#').length;
  // partenza: mondo a caso valido e risolvibile
  for (let t = 0; t < 4000 && !cur; t++) {
    const g = new Array(cells).fill('.');
    for (let i = 0; i < cells; i++) { const q = rnd(); if (q < 0.2) g[i] = '#'; else if (q < 0.215) g[i] = '^'; }
    for (const c of ['@', 'E']) { const i = libera(g); if (i < 0) break; g[i] = c; }
    for (let m = 0; m < nMonete; m++) { const i = libera(g); if (i >= 0) g[i] = 'o'; }
    const v = valuta(toStrati(g), 99);
    if (v && v.min != null && v.min <= maxMin && nPunte(g) <= maxPunte) cur = { g, v, sc: v.min * 100 };
  }
  if (!cur) return null;
  best = cur;
  for (let it = 0; it < iter; it++) {
    const g = cur.g.slice(), m = rnd();
    const i = ri(cells);
    if (m < 0.55) { if (g[i] === '.') g[i] = '#'; else if (g[i] === '#') g[i] = '.'; else continue; }
    else if (m < 0.67) { if (g[i] === '.') g[i] = '^'; else if (g[i] === '^') g[i] = '.'; else continue; }
    else { // sposta @, E o una moneta
      const k = ['@', 'E', 'o'][ri(3)], da = g.findIndex(c => c === k);
      if (k === 'o') { const tutte = g.map((c, j) => c === 'o' ? j : -1).filter(j => j >= 0); if (!tutte.length) continue; const j = tutte[ri(tutte.length)]; const a = libera(g); if (a < 0) continue; g[j] = '.'; g[a] = 'o'; }
      else { const a = libera(g); if (a < 0) continue; g[da] = '.'; g[a] = k; }
    }
    const s = nSol(g); if (s > MAXSOL || s < MINSOL || nPunte(g) > maxPunte) continue;
    const v = valuta(toStrati(g), 99);
    if (!v || v.min == null || v.min > maxMin) continue;
    let sc = v.min * 100;
    if (v.min >= (minimoVoluto || 3)) { const modi = modiRotazioni(v.L, v.min); if (modi == null) continue; sc += 50 - Math.min(modi, 49); v.modi = modi; }
    if (sc >= cur.sc) { cur = { g, v, sc }; if (sc > best.sc) best = cur; }
  }
  return best;
}

if (require.main === module) {
  const arg = process.argv.slice(2);
  if (arg[0] === '--duro') {                    // una riga JSON per stanza: N rotazioni seme monete punte secondi [passi]
    const [n, rot, seme, mon, punte, sec, passi] = arg.slice(1).map(Number);
    cercaDura(n, rot, seme, mon, punte, sec, passi || 3000, t => console.log(JSON.stringify(t)));
  } else if (arg[0] === '--cerca') {
    const [n, mon, seme, iter, minv, maxm, maxp] = arg.slice(1).map(Number);
    const b = cerca(n, mon, seme, iter, minv, maxm, maxp);
    if (!b) { console.log('niente'); process.exit(1); }
    const L = b.v.L, def = { id: 'cerca', budget: b.v.min, strati: comeStrati(L) };
    const r = risolvi(def);
    console.log('seme ' + seme + ': min ' + r.minimo + ' rotazioni, ' + r.modiRot + ' modi, ' + r.azioni + ' azioni (' + r.modiAz + ' modi)');
    console.log(JSON.stringify(def.strati));
  } else {
    const self = {};
    (function () { eval(fs.readFileSync(path.join(__dirname, '../giochi/gravita3d/livelli3d.js'), 'utf8')); }).call(self);
    const liv = self.GRAVITA3D_LIVELLI;
    const scelti = arg.length ? liv.filter(l => arg.includes(l.id)) : liv;
    let ko = 0;
    if (arg.length) scelti.forEach(mostra);
    else for (const def of scelti) {
      const e = GR3.valida(def);
      if (e.length) { ko++; console.log('KO ' + def.id + ': ' + e.join('; ')); continue; }
      const r = risolvi(def);
      if (r.minimo == null) { ko++; console.log('KO ' + def.id + ': non si risolve'); continue; }
      console.log(def.id.padEnd(7) + 'fatica ' + fatica(GR3.carica(def)).bit.toFixed(1) + ' bit  budget ' + def.budget + '  minimo ' + r.minimo + ' rotazioni, ' + r.modiRot + ' modi; ' + r.azioni + ' azioni in ' + r.modiAz + ' modi   ' + r.percorso.map(a => (a[0] === 'g' ? 'G' : '') + a.slice(2)).join(' '));
    }
    process.exit(ko ? 1 : 0);
  }
}
module.exports = { fatica, cercaDura, risolvi, minRotazioni, modiRotazioni, minAzioni, chiusura, disegna, comeStrati, cerca, nome };
