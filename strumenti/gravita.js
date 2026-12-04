// Solver e controllo dei livelli di GRAVITÀ (giochi/gravita/livelli.js).
//   node strumenti/gravita.js                 controlla tutti i livelli e stampa minimo di azioni e soluzione
//   node strumenti/gravita.js g03             un livello solo, con la mappa e le mosse passo per passo
//   node strumenti/gravita.js --prova '<json>' controlla una definizione scritta lì per lì (id, mappa, gravita)
// Il solver è una ricerca in ampiezza (BFS) sugli stati: personaggio, blocchi mobili e direzione della gravità.
// Le azioni sono le otto del motore. Serve a verificare che ogni livello si possa risolvere, a sapere il minimo
// di azioni e in quanti modi diversi si arriva a quel minimo (1 = soluzione unica), non è nell'app.
const fs = require('fs');
const path = require('path');
const GR = require('../giochi/gravita/motore.js');

/* BFS dallo stato iniziale. Restituisce
   { minimo, percorso: ['g:su', …], modi, stati, cambiGravita } oppure { minimo: null, stati } se non si risolve.
   `modi` conta i percorsi di lunghezza minima (con tetto, per non esplodere). */
function risolvi(def, tetto = 3e6) {
  const { L, S } = GR.carica(def);
  const S0 = GR.assesta(L, S).S;
  if (GR.vinto(L, S0)) return { minimo: 0, percorso: [], modi: 1, stati: 1, cambiGravita: 0 };
  const k0 = GR.chiave(S0);
  const info = new Map([[k0, { d: 0, padre: null, az: null, n: 1 }]]);
  let fronte = [S0], d = 0, vincenti = [];
  while (fronte.length && !vincenti.length) {
    d++; const prossimo = [];
    for (const A of fronte) {
      const kA = GR.chiave(A), nA = info.get(kA).n;
      for (const m of GR.mosse(L, A)) {
        const k = GR.chiave(m.S), g = info.get(k);
        if (!g) {
          info.set(k, { d, padre: kA, az: m.az, n: nA });
          prossimo.push(m.S);
          if (GR.vinto(L, m.S)) vincenti.push(k);
        } else if (g.d === d) {
          g.n += nA;
          if (GR.vinto(L, m.S) && !vincenti.includes(k)) vincenti.push(k);
        }
      }
      if (info.size > tetto) return { minimo: null, stati: info.size, troppi: true };
    }
    fronte = prossimo;
  }
  if (!vincenti.length) return { minimo: null, stati: info.size };
  const percorso = []; let k = vincenti[0];
  while (info.get(k).padre !== null) { percorso.push(info.get(k).az); k = info.get(k).padre; }
  percorso.reverse();
  let modi = 0; for (const v of vincenti) modi += info.get(v).n;
  return { minimo: d, percorso, modi, stati: info.size, cambiGravita: percorso.filter(a => a[0] === 'g').length };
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
      else if (L.exit && L.exit[0] === x && L.exit[1] === y) r += 'E';
      else r += '.';
    }
    righe.push(r);
  }
  return righe;
}
const FRECCIA = { sx: '←', dx: '→', su: '↑', giu: '↓' };
const nome = a => (a[0] === 'm' ? 'passo ' : 'gravità ') + FRECCIA[a.slice(2)];

function mostra(def) {
  const { L, S } = GR.carica(def), r = risolvi(def);
  let T = GR.assesta(L, S).S;
  console.log(def.id + (def.nome ? ' «' + def.nome + '»' : '') + '  gravità iniziale: ' + FRECCIA[T.g]);
  console.log(disegna(L, T).join('\n'));
  if (r.minimo == null) { console.log('NON SI RISOLVE (' + r.stati + ' stati)'); return; }
  console.log('minimo ' + r.minimo + ' azioni, ' + r.modi + ' ' + (r.modi === 1 ? 'modo' : 'modi') + ', ' + r.cambiGravita + ' cambi di gravità');
  r.percorso.forEach((a, i) => {
    T = GR.applica(L, T, a).S;
    console.log('\n' + (i + 1) + '. ' + nome(a) + '   (gravità ' + FRECCIA[T.g] + ')');
    console.log(disegna(L, T).join('\n'));
  });
}

if (require.main === module) {
  const arg = process.argv.slice(2);
  const self = {}; // livelli.js è scritto per il browser (self.GRAVITA_LIVELLI)
  const carica = () => { (function () { eval(fs.readFileSync(path.join(__dirname, '../giochi/gravita/livelli.js'), 'utf8')); }).call(self); return self.GRAVITA_LIVELLI; };
  if (arg[0] === '--prova') {
    const def = JSON.parse(arg[1]); const e = GR.valida(def);
    if (e.length) { console.log('NON VALIDO: ' + e.join('; ')); process.exit(1); }
    mostra(def);
  } else {
    const liv = carica();
    const scelti = arg.length ? liv.filter(l => arg.includes(l.id)) : liv;
    let ko = 0;
    if (arg.length) scelti.forEach(mostra);
    else for (const def of scelti) {
      const e = GR.valida(def), r = e.length ? null : risolvi(def);
      if (e.length) { ko++; console.log('KO ' + def.id + ': ' + e.join('; ')); continue; }
      if (r.minimo == null) { ko++; console.log('KO ' + def.id + ': non si risolve'); continue; }
      console.log(def.id.padEnd(8) + String(r.minimo).padStart(3) + ' azioni, ' + String(r.modi).padStart(3) + ' modi, ' + r.cambiGravita + ' cambi gravità, ' + String(r.stati).padStart(6) + ' stati   ' + r.percorso.map(a => (a[0] === 'm' ? '' : 'G') + FRECCIA[a.slice(2)]).join(' '));
    }
    process.exit(ko ? 1 : 0);
  }
}
module.exports = { risolvi, disegna };
