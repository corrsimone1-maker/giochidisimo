// Solver e controllo dei livelli di GRAVITÀ (giochi/gravita/livelli.js).
//   node strumenti/gravita.js                  controlla tutti i livelli: minimo di rotazioni, modi, budget
//   node strumenti/gravita.js mondo-03         un livello solo, con la mappa e le mosse passo per passo
//   node strumenti/gravita.js --prova '<json>' controlla una definizione scritta lì per lì (id, mappa, rotazioni)
// Quello che conta in GRAVITÀ sono le ROTAZIONI (il budget): camminare non costa niente. Quindi la ricerca è a
// strati: lo strato k contiene tutti gli stati che si raggiungono con ESATTAMENTE k rotazioni e un numero
// qualunque di passi (la «chiusura dei passi»). Il primo strato con una vittoria dà il minimo di rotazioni.
//   modi  = quante sequenze diverse di rotazioni (come «+-++») vincono con quel minimo: 1 = soluzione unica
//           (cammini diversi tra una rotazione e l'altra, con le stesse rotazioni, contano come uno solo)
// Il budget scritto nel livello non entra nel calcolo (qui le rotazioni sono illimitate): si confronta dopo.
const fs = require('fs');
const path = require('path');
const GR = require('../giochi/gravita/motore.js');

const PASSI = ['m:-', 'm:+'], ROT = ['r:-', 'r:+'];

/* Chiude lo strato sotto i passi (a costo zero). `strato` è una Map chiave → { S, seq: Set(stringhe di rotazioni),
   padre: { k, key, az } | null }. Le stringhe si propagano finché non cambia più niente. */
function chiudi(L, strato, k, tetto) {
  const coda = [...strato.keys()];
  while (coda.length) {
    const key = coda.pop(), e = strato.get(key);
    for (const az of PASSI) {
      const r = GR.applica(L, e.S, az);
      if (!r || r.morte) continue;
      const k2 = GR.chiave(r.S);
      let f = strato.get(k2);
      if (!f) { f = { S: r.S, seq: new Set(), padre: { k, key, az } }; strato.set(k2, f); if (strato.size > tetto) return false; }
      let nuovo = false;
      for (const s of e.seq) if (!f.seq.has(s)) { f.seq.add(s); nuovo = true; }
      if (nuovo || f.seq.size === 0) coda.push(k2);
    }
  }
  return true;
}

/* Cerca il minimo di rotazioni. Restituisce
   { minimo, modi, percorso: ['m:+', 'r:-', …], stati } oppure { minimo: null, stati, troppi? }. */
function risolvi(def, { maxRot = 14, tetto = 4e5 } = {}) {
  const d = Object.assign({}, def); delete d.rotazioni;
  const { L, S } = GR.carica(d);
  const r0 = GR.assesta(L, S);
  if (r0.morte) return { minimo: null, stati: 0, errore: 'muore subito' };
  const S0 = r0.S;
  const strati = [new Map([[GR.chiave(S0), { S: S0, seq: new Set(['']), padre: null }]])];
  let totale = 1;
  for (let k = 0; k <= maxRot; k++) {
    if (!chiudi(L, strati[k], k, tetto)) return { minimo: null, stati: totale + strati[k].size, troppi: true };
    totale += strati[k].size;
    const vincenti = [...strati[k]].filter(([, e]) => GR.vinto(L, e.S));
    if (vincenti.length) {
      const sequenze = new Set(); for (const [, e] of vincenti) for (const s of e.seq) sequenze.add(s);
      // ricostruisce un percorso (passi compresi) risalendo i padri
      const percorso = []; let kk = k, key = vincenti[0][0];
      for (;;) {
        const e = strati[kk].get(key);
        if (!e.padre) break;
        percorso.push(e.padre.az); kk = e.padre.k; key = e.padre.key;
      }
      percorso.reverse();
      return { minimo: k, modi: sequenze.size, sequenza: [...sequenze][0], percorso, stati: totale, azioni: percorso.length };
    }
    if (k === maxRot) break;
    const prossimo = new Map();
    for (const [key, e] of strati[k]) {
      for (const az of ROT) {
        const r = GR.applica(L, e.S, az);
        if (!r || r.morte) continue;
        const k2 = GR.chiave(r.S), s = az === 'r:+' ? '+' : '-';
        let f = prossimo.get(k2);
        if (!f) { f = { S: r.S, seq: new Set(), padre: { k, key, az } }; prossimo.set(k2, f); }
        for (const q of e.seq) f.seq.add(q + s);
      }
    }
    if (!prossimo.size) return { minimo: null, stati: totale, finito: true };
    strati.push(prossimo);
  }
  return { minimo: null, stati: totale, maxRot };
}

/* Quante rotazioni servirebbero se le monete non servissero (per vedere se contano davvero). */
function senzaMonete(def) {
  const d = Object.assign({}, def, { mappa: def.mappa.map(r => r.replace(/o/g, '.')) });
  return risolvi(d).minimo;
}

/* Mappa a testo con lo stato sopra: utile per guardare una soluzione. */
function disegna(L, S) {
  const righe = [];
  for (let y = 0; y < L.h; y++) {
    let r = '';
    for (let x = 0; x < L.w; x++) {
      if (S.p[0] === x && S.p[1] === y) r += '@';
      else if (S.b.some(q => q[0] === x && q[1] === y)) r += 'B';
      else if (L.fisso[y * L.w + x]) r += 'X';
      else if (L.muro[y * L.w + x]) r += '#';
      else if (L.punte[y * L.w + x]) r += 'S';
      else if (L.moneta[y * L.w + x] >= 0) r += (S.c >> L.moneta[y * L.w + x]) & 1 ? '.' : 'o';
      else if (L.exit && L.exit[0] === x && L.exit[1] === y) r += 'E';
      else r += '.';
    }
    righe.push(r);
  }
  return righe;
}
const FRECCIA = { sx: '←', dx: '→', su: '↑', giu: '↓' };
const nome = a => ({ 'm:+': 'passo a destra', 'm:-': 'passo a sinistra', 'r:+': 'ruota in senso orario', 'r:-': 'ruota in senso antiorario' })[a];

function mostra(def) {
  const { L, S } = GR.carica(def), r = risolvi(def);
  let T = GR.assesta(L, S).S;
  console.log(def.id + (def.nome ? ' «' + def.nome + '»' : '') + '  gravità iniziale: ' + FRECCIA[T.g] + (def.rotazioni != null ? '  budget ' + def.rotazioni : ''));
  console.log(disegna(L, T).join('\n'));
  if (r.minimo == null) { console.log('NON SI RISOLVE (' + r.stati + ' stati)'); return; }
  console.log('minimo ' + r.minimo + ' rotazioni, ' + r.modi + ' ' + (r.modi === 1 ? 'modo' : 'modi') + ', sequenza ' + r.sequenza + ', ' + r.azioni + ' azioni in tutto');
  r.percorso.forEach((a, i) => {
    T = GR.applica(L, T, a).S;
    console.log('\n' + (i + 1) + '. ' + nome(a) + '   (gravità ' + FRECCIA[T.g] + ', monete ' + T.c.toString(2) + ')');
    console.log(disegna(L, T).join('\n'));
  });
}

function caricaLivelli() {
  const self = {}; // livelli.js è scritto per il browser (self.GRAVITA_LIVELLI)
  (function () { eval(fs.readFileSync(path.join(__dirname, '../giochi/gravita/livelli.js'), 'utf8')); }).call(self);
  return self.GRAVITA_LIVELLI;
}

if (require.main === module) {
  const arg = process.argv.slice(2);
  if (arg[0] === '--prova') {
    const def = JSON.parse(arg[1]); const e = GR.valida(def);
    if (e.length) { console.log('NON VALIDO: ' + e.join('; ')); process.exit(1); }
    mostra(def);
  } else {
    const liv = caricaLivelli();
    const scelti = arg.length ? liv.filter(l => arg.includes(l.id)) : liv;
    let ko = 0;
    if (arg.length) scelti.forEach(mostra);
    else for (const def of scelti) {
      const e = GR.valida(def), r = e.length ? null : risolvi(def);
      if (e.length) { ko++; console.log('KO ' + def.id + ': ' + e.join('; ')); continue; }
      if (r.minimo == null) { ko++; console.log('KO ' + def.id + ': non si risolve'); continue; }
      const sm = senzaMonete(def);
      const bud = def.rotazioni;
      const avviso = bud == null ? ' (senza budget)' : bud < r.minimo ? '  ← BUDGET TROPPO BASSO' : '';
      console.log(def.id.padEnd(10) + ' min ' + String(r.minimo).padStart(2) + ' rot, budget ' + String(bud == null ? '-' : bud).padStart(2) + ', ' + String(r.modi).padStart(3) + ' modi, senza monete ' + String(sm).padStart(2) + ', ' + String(r.stati).padStart(6) + ' stati   ' + r.sequenza + avviso);
      if (bud != null && bud < r.minimo) ko++;
    }
    process.exit(ko ? 1 : 0);
  }
}
module.exports = { risolvi, senzaMonete, disegna, caricaLivelli };
