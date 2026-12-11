// Prove del 3D di GRAVITÀ: node prove/gravita3d.test.js
// Motore (giochi/gravita3d/motore3d.js, che ragiona con le basi della vista) contro una seconda implementazione scritta
// da zero in modo diverso: il mondo viene ruotato DAVVERO (le celle cambiano posto), la gravità è sempre «giù» e i passi sono
// sempre quelli dello schermo. Poi casi fatti a mano (vuoto, punte, monete, uscita, budget), solver e livelli.
const assert = require('assert');
const fs = require('fs');
const GR3 = require('../giochi/gravita3d/motore3d.js');
const SOL = require('../strumenti/gravita3d.js');
const self = {}; eval(fs.readFileSync(__dirname + '/../giochi/gravita3d/livelli3d.js', 'utf8'));
const LIVELLI = self.GRAVITA3D_LIVELLI;
let ok = 0; const bene = m => { ok++; console.log('ok  ', m); };
let seme = 987654321; const rnd = () => (seme = (seme * 1664525 + 1013904223) >>> 0) / 4294967296;
const ri = n => Math.floor(rnd() * n);

/* ---------- riferimento: mondo ruotato davvero ---------- */
// punto (x, y, z) nel mondo-schermo: x a destra, y in alto, z verso chi guarda. Rotazioni del mondo (n = lato):
//   dx  (in senso orario visto da chi guarda): il «su» va a destra   (x, y, z) → (y, n−1−x, z)
//   sx  (antiorario)                                                  (x, y, z) → (n−1−y, x, z)
//   ind (la cima viene verso chi guarda)                              (x, y, z) → (x, n−1−z, y)
//   av  (la cima va via)                                              (x, y, z) → (x, z, n−1−y)
const ROTP = { dx: (p, n) => [p[1], n - 1 - p[0], p[2]], sx: (p, n) => [n - 1 - p[1], p[0], p[2]], ind: (p, n) => [p[0], n - 1 - p[2], p[1]], av: (p, n) => [p[0], p[2], n - 1 - p[1]] };
const PASSO = { sx: [-1, 0, 0], dx: [1, 0, 0], av: [0, 0, -1], ind: [0, 0, 1] };
function rifIniziale(def) {
  const n = def.strati.length, w = { n, cel: new Map(), monete: new Set(), uscita: null, p: null, prese: 0, totale: 0 };
  for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
    const c = def.strati[y][z][x], k = x + ',' + y + ',' + z;
    if (c === '#' || c === '^') w.cel.set(k, c);
    if (c === 'o') { w.monete.add(k); w.totale++; }
    if (c === 'E') w.uscita = [x, y, z];
    if (c === '@') w.p = [x, y, z];
  }
  return w;
}
const kk = p => p.join(',');
function rifRuota(w, d) {                                   // ruota davvero tutto il mondo
  const f = p => ROTP[d](p, w.n), cel = new Map(), mon = new Set();
  for (const [k, c] of w.cel) cel.set(kk(f(k.split(',').map(Number))), c);
  for (const k of w.monete) mon.add(kk(f(k.split(',').map(Number))));
  return { n: w.n, cel, monete: mon, uscita: f(w.uscita), p: f(w.p), prese: w.prese, totale: w.totale };
}
function rifCade(w) {                                       // gravità sempre verso y−1
  for (;;) {
    const q = [w.p[0], w.p[1] - 1, w.p[2]];
    if (q[1] < 0) return 'vuoto';
    const c = w.cel.get(kk(q));
    if (c === '#') return null;
    if (c === '^') return 'punta';
    w.p = q; if (w.monete.delete(kk(q))) w.prese++;
  }
}
// azione sul riferimento: { esito: 'bloccato'|'vuoto'|'punta'|'ok', w }; w è nuovo (il vecchio non cambia)
function rifAzione(w0, az) {
  const [t, d] = az.split(':');
  let w = { n: w0.n, cel: w0.cel, monete: new Set(w0.monete), uscita: w0.uscita, p: w0.p.slice(), prese: w0.prese, totale: w0.totale };
  if (t === 'g') w = rifRuota(w, d);
  else {
    const q = [w.p[0] + PASSO[d][0], w.p[1] + PASSO[d][1], w.p[2] + PASSO[d][2]];
    if (q.some(v => v < 0 || v >= w.n)) return { esito: 'vuoto' };
    const c = w.cel.get(kk(q));
    if (c === '#') return { esito: 'bloccato' };
    if (c === '^') return { esito: 'punta' };
    w.p = q; if (w.monete.delete(kk(q))) w.prese++;
  }
  const m = rifCade(w);
  if (m) return { esito: m };
  return { esito: 'ok', w };
}
const rifVinto = w => kk(w.p) === kk(w.uscita) && w.prese === w.totale;

/* posizione di un punto del mondo vista nello schermo, dato lo stato del motore (basi r, u, f) */
const comp = (p, v, n) => { const i = v[0] ? 0 : v[1] ? 1 : 2; return (v[0] + v[1] + v[2]) > 0 ? p[i] : n - 1 - p[i]; };
const schermo = (S, n) => [comp(S.p, S.r, n), comp(S.p, S.u, n), comp(S.p, GR3.avanti(S), n)];
const pop = m => { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; };

/* ---------- 1. validazione ---------- */
const buono = { id: 'a', budget: 1, strati: [['...', '...', '...'], ['...', '...', '...'], ['...', '...', '...']].map(s => s.slice()) };
const mk = (n, celle, extra = {}) => {                       // celle: { 'x,y,z': carattere }; il fondo (y = 0) è solido
  const st = []; for (let y = 0; y < n; y++) { const s = []; for (let z = 0; z < n; z++) { let r = ''; for (let x = 0; x < n; x++) r += celle[x + ',' + y + ',' + z] || (y === 0 && !extra.senzaFondo ? '#' : '.'); s.push(r); } st.push(s); }
  return Object.assign({ id: 't', budget: 5, strati: st }, extra.def || {});
};
{
  assert.deepStrictEqual(GR3.valida(mk(3, { '0,1,0': '@', '2,1,2': 'E' })), []);
  const ha = (def, pezzo) => GR3.valida(def).some(e => e.includes(pezzo));
  assert.ok(ha(mk(3, { '2,1,2': 'E' }), 'un solo personaggio'));
  assert.ok(ha(mk(3, { '0,1,0': '@' }), 'una sola uscita'));
  assert.ok(ha(mk(3, { '0,1,0': '@', '1,1,0': '@', '2,1,2': 'E' }), 'un solo personaggio'));
  assert.ok(ha(mk(3, { '0,1,0': '@', '2,1,2': 'E', '1,1,1': '?' }), 'non ammesso'));
  assert.ok(ha(mk(3, { '0,2,0': '@', '2,1,2': 'E' }), 'assestato'));             // il personaggio in aria cade
  assert.ok(ha(Object.assign(mk(3, { '0,1,0': '@', '2,1,2': 'E' }), { budget: 0 }), 'budget'));
  assert.ok(ha(Object.assign(mk(3, { '0,1,0': '@', '2,1,2': 'E' }), { id: 'A b' }), 'id'));
  assert.ok(ha({ id: 'a', budget: 1, strati: [['..', '..'], ['..', '..']] }, 'cubo'));
  assert.ok(ha({ id: 'a', budget: 1, strati: [['...', '...'], ['...', '...', '...'], ['...', '...', '...']] }, 'N righe'));
  bene('validazione: personaggio, uscita, caratteri, stato iniziale assestato, budget, id, dimensioni');
}

/* ---------- 2. regole, caso per caso ---------- */
const parti = def => GR3.sessione(def);
const fai = (s, az) => GR3.fai(s, az);
const muro = (n, f) => { const o = {}; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) f(a, b, o); return o; };
{
  // vuoto: passo fuori dal mondo; la morte non cambia lo stato e non costa budget
  const s = parti(mk(3, { '0,1,0': '@', '2,1,2': 'E' }));
  assert.strictEqual(fai(s, 'm:sx').esito, 'morte'); assert.strictEqual(fai(s, 'm:sx').r.morto, 'vuoto');
  assert.deepStrictEqual(s.S.p, [0, 1, 0]); assert.strictEqual(GR3.rimaste(s), 5); assert.strictEqual(s.morti, 2);
  assert.strictEqual(fai(s, 'm:av').r.morto, 'vuoto');                                         // z = −1
  assert.strictEqual(fai(s, 'm:dx').esito, 'ok'); assert.deepStrictEqual(s.S.p, [1, 1, 0]);
  bene('passo fuori dal mondo = vuoto, stato invariato, nessun budget speso');
}
{
  // caduta nel vuoto per una rotazione: gravità verso x+ da un mondo senza pareti: si esce
  const s = parti(mk(3, { '0,1,0': '@', '2,1,2': 'E' }));
  const r = fai(s, 'g:dx');
  assert.strictEqual(r.esito, 'morte'); assert.strictEqual(r.r.morto, 'vuoto');
  assert.deepStrictEqual(s.S.p, [0, 1, 0]); assert.strictEqual(GR3.rimaste(s), 5);          // la rotazione fatale non si spende (come nel piano)
  assert.strictEqual(s.storia.length, 0); assert.strictEqual(s.morti, 1);
  bene('rotazione che fa cadere nel vuoto: stato di prima, nessuna rotazione spesa, una caduta');
}
{
  // punte: passo contro una punta, caduta su una punta
  const s = parti(mk(3, { '0,1,0': '@', '1,1,0': '^', '2,1,2': 'E' }));
  assert.strictEqual(fai(s, 'm:dx').r.morto, 'punta'); assert.deepStrictEqual(s.S.p, [0, 1, 0]); assert.strictEqual(GR3.rimaste(s), 5);
  const v = parti(mk(3, { '0,1,0': '@', '2,1,0': '^', '2,1,2': 'E' }));
  const r = fai(v, 'g:dx');                                                    // gravità verso x+: cade (1,1,0), poi la punta in (2,1,0)
  assert.strictEqual(r.esito, 'morte'); assert.strictEqual(r.r.morto, 'punta'); assert.strictEqual(GR3.rimaste(v), 5);
  assert.deepStrictEqual(r.r.passi.map(p => p.p.join()), ['1,1,0', '2,1,0']);
  bene('punta: passo contro una punta e caduta su una punta; non si spende niente');
}
{
  // monete: raccolte cadendo e camminando
  const parete = muro(4, (a, b, o) => { o[a + ',' + b + ',3'] = '#'; });        // parete piena a z = 3: ci si ferma lì
  const s = parti(mk(4, Object.assign(parete, { '0,1,0': '@', '0,1,1': 'o', '1,1,2': 'o', '3,1,0': 'E' })));
  assert.strictEqual(s.L.monete.length, 2);
  const r = fai(s, 'g:ind');                                                   // gravità verso z+: cade fino a z = 2 e prende la moneta in (0,1,1)
  assert.strictEqual(r.esito, 'ok'); assert.deepStrictEqual(s.S.p, [0, 1, 2]); assert.strictEqual(pop(s.S.c), 1);
  assert.deepStrictEqual(r.r.passi.filter(p => p.moneta >= 0).map(p => p.p.join()), ['0,1,1']);
  assert.strictEqual(fai(s, 'm:dx').esito, 'ok'); assert.deepStrictEqual(s.S.p, [1, 1, 2]); assert.strictEqual(pop(s.S.c), 2);   // camminando
  bene('monete: raccolte cadendo (si attraversano) e camminando');
}
{
  // uscita: serve fermarsi sopra con tutte le monete
  const s = parti(mk(4, { '0,1,0': '@', '1,1,0': 'o', '2,1,0': 'E' }));
  assert.strictEqual(GR3.vinto(s.L, s.S), false);
  fai(s, 'm:dx'); const r = fai(s, 'm:dx');
  assert.strictEqual(r.esito, 'ok'); assert.strictEqual(r.vinto, true);
  assert.strictEqual(fai(s, 'm:sx').esito, 'finito');                          // a livello vinto non si agisce più
  // con una moneta mancante, l'uscita è chiusa: ci si può stare sopra senza vincere
  const t = parti(mk(4, { '0,1,0': '@', '2,1,0': 'E', '1,1,1': 'o' }));
  fai(t, 'm:dx'); const r2 = fai(t, 'm:dx'); assert.strictEqual(r2.esito, 'ok'); assert.strictEqual(r2.vinto, false); assert.deepStrictEqual(t.S.p, [2, 1, 0]);
  // attraversare l'uscita cadendo non basta: con la parete a x = 3 ci si ferma in (2,1,0) e l'uscita è in (1,1,0)
  const par = muro(4, (a, b, o) => { o['3,' + a + ',' + b] = '#'; });
  const u = parti(mk(4, Object.assign(par, { '0,1,0': '@', '1,1,0': 'E' })));
  const c = fai(u, 'g:dx');
  assert.strictEqual(c.esito, 'ok'); assert.deepStrictEqual(u.S.p, [2, 1, 0]); assert.strictEqual(c.vinto, false);
  bene('uscita: serve fermarsi sopra con tutte le monete; attraversarla cadendo non basta; dopo la vittoria non si agisce');
}
{
  // un solido davanti: azione non valida, non si conta, non è una morte
  const s = parti(mk(3, { '0,1,0': '@', '1,1,0': '#', '2,1,2': 'E' }, { def: { budget: 2 } }));
  assert.strictEqual(fai(s, 'm:dx').esito, 'bloccato'); assert.strictEqual(s.storia.length, 0); assert.strictEqual(s.morti, 0);
  bene('solido davanti = azione non valida, non conta');
}
{
  // budget in una scatola chiusa a x = 3 e z = 3: tre rotazioni sicure di fila (dx, ind, sx)
  const scatola = Object.assign(muro(4, (a, b, o) => { o['3,' + a + ',' + b] = '#'; }), muro(4, (a, b, o) => { o[a + ',' + b + ',3'] = '#'; }));
  const mkS = b => parti(mk(4, Object.assign({}, scatola, { '1,1,1': '@', '0,3,0': 'E' }), { def: { budget: b } }));
  const s = mkS(2);
  assert.strictEqual(fai(s, 'g:dx').esito, 'ok'); assert.deepStrictEqual(s.S.p, [2, 1, 1]); assert.strictEqual(GR3.rimaste(s), 1);
  assert.strictEqual(fai(s, 'g:ind').esito, 'ok'); assert.deepStrictEqual(s.S.p, [2, 1, 2]); assert.strictEqual(GR3.rimaste(s), 0);
  assert.strictEqual(fai(s, 'g:sx').esito, 'nessuna-rotazione');               // budget a zero: rifiutata, e non si muove niente
  assert.deepStrictEqual(s.S.p, [2, 1, 2]);
  assert.strictEqual(fai(s, 'm:dx').esito, 'ok');                              // i passi restano possibili (la vista ora ha «destra» = y+)
  // annulla restituisce il budget; Ricomincia riporta tutto all'inizio
  assert.ok(GR3.annulla(s)); assert.strictEqual(GR3.rimaste(s), 0);            // annulla il passo: nessuna rotazione restituita
  assert.ok(GR3.annulla(s)); assert.strictEqual(GR3.rimaste(s), 1);            // annulla la seconda rotazione
  assert.ok(GR3.annulla(s)); assert.strictEqual(GR3.rimaste(s), 2); assert.deepStrictEqual(s.S.p, [1, 1, 1]);
  assert.strictEqual(GR3.annulla(s), false);
  // una rotazione fatale non entra nella storia: il budget resta quello e Annulla toglie la rotazione buona di prima
  const t = mkS(3); fai(t, 'g:dx');                                            // (2,1,1)
  const r = fai(t, 'g:av');                              // gravità −f (verso z−): dal (2,1,1) cade (2,1,0) e poi esce: vuoto
  assert.strictEqual(r.esito, 'morte'); assert.strictEqual(GR3.rimaste(t), 2);
  GR3.annulla(t); assert.strictEqual(GR3.rimaste(t), 3);
  GR3.ricomincia(t); assert.strictEqual(GR3.rimaste(t), 3); assert.strictEqual(t.morti, 0);
  bene('budget: rotazioni a zero rifiutate (i passi no); annulla restituisce la rotazione; la rotazione fatale non si spende; Ricomincia riporta tutto all’inizio');
}

/* ---------- 3. motore contro riferimento: mondi e azioni a caso ---------- */
function mondoACaso(n) {
  for (;;) {
    const celle = {}, liberi = [];
    for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
      const q = rnd(), k = x + ',' + y + ',' + z;
      if (q < 0.25) celle[k] = '#'; else if (q < 0.30) celle[k] = '^'; else { celle[k] = '.'; liberi.push(k); }
    }
    const pick = () => liberi.splice(ri(liberi.length), 1)[0];
    celle[pick()] = '@'; celle[pick()] = 'E'; for (let m = ri(4); m > 0; m--) celle[pick()] = 'o';
    const st = []; for (let y = 0; y < n; y++) { const s = []; for (let z = 0; z < n; z++) { let r = ''; for (let x = 0; x < n; x++) r += celle[x + ',' + y + ',' + z]; s.push(r); } st.push(s); }
    const def = { id: 'caso', budget: 99, strati: st };
    if (!GR3.valida(def).length) return def;
  }
}
{
  let confronti = 0, morti = 0, vinti = 0, rot = 0, monete = 0;
  for (let prova = 0; prova < 1500; prova++) {
    const n = 3 + ri(4), def = mondoACaso(n), L = GR3.carica(def);
    let S = GR3.iniziale(L), w = rifIniziale(def);
    assert.deepStrictEqual(schermo(S, n), w.p);
    for (let i = 0; i < 40; i++) {
      const az = GR3.AZIONI[ri(8)];
      const a = GR3.applica(L, S, az), b = rifAzione(w, az);
      if (!a) { assert.strictEqual(b.esito, 'bloccato', JSON.stringify({ def, az })); continue; }
      if (a.morto) { assert.strictEqual(b.esito, a.morto, JSON.stringify({ def, az })); morti++; confronti++; continue; }
      assert.strictEqual(b.esito, 'ok', JSON.stringify({ def, az, S }));
      S = a.S; w = b.w; confronti++; if (az[0] === 'g') rot++;
      assert.deepStrictEqual(schermo(S, n), w.p, JSON.stringify({ def, az }));
      assert.strictEqual(pop(S.c), w.prese); monete += w.prese ? 1 : 0;
      assert.strictEqual(GR3.vinto(L, S), rifVinto(w)); if (rifVinto(w)) { vinti++; break; }
      // la gravità tira davvero «giù» dello schermo: sotto i piedi c'è un solido, o appena sotto c'è il bordo?
      const sotto = GR3.neg(S.u), q = [S.p[0] + sotto[0], S.p[1] + sotto[1], S.p[2] + sotto[2]];
      assert.ok(!GR3.fuori(L, q) && L.cella[GR3.idx(L, q)] === 1, 'a riposo il personaggio appoggia su un solido');
    }
  }
  assert.ok(confronti > 20000 && morti > 500 && rot > 5000 && vinti > 20, `copertura: ${confronti} confronti, ${morti} morti, ${rot} rotazioni, ${vinti} vittorie`);
  bene(`motore = riferimento col mondo ruotato davvero: ${confronti} azioni a caso (${rot} rotazioni, ${morti} morti, ${vinti} vittorie), stessa posizione, monete, morte e vittoria`);
}

/* ---------- 4. le basi restano giuste (destrorse, ortonormali) ---------- */
{
  let S = { p: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], c: 0 };
  const seen = new Set();
  for (let i = 0; i < 2000; i++) {
    const b = GR3.ruota(S, GR3.DIREZIONI[ri(4)]);
    S = { p: S.p, r: b.r, u: b.u, c: 0 };
    const f = GR3.avanti(S), dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
    assert.strictEqual(dot(S.r, S.u), 0); assert.strictEqual(dot(S.r, f), 0); assert.strictEqual(dot(S.u, f), 0);
    assert.deepStrictEqual(GR3.cross(S.r, S.u), f); seen.add(S.r + '|' + S.u);
  }
  assert.strictEqual(seen.size, 24);                                          // le 24 orientazioni del cubo, tutte raggiungibili
  // la rotazione a destra seguita da quella a sinistra restituisce la base
  const S0 = { r: [1, 0, 0], u: [0, 1, 0] }; for (const [a, c] of [['dx', 'sx'], ['sx', 'dx'], ['av', 'ind'], ['ind', 'av']]) { const b1 = GR3.ruota(S0, a), b2 = GR3.ruota({ r: b1.r, u: b1.u }, c); assert.deepStrictEqual([b2.r, b2.u], [S0.r, S0.u]); }
  bene('le basi restano ortonormali e destrorse; si raggiungono tutte le 24 orientazioni; le rotazioni opposte si annullano');
}

/* ---------- 5. solver contro una ricerca indipendente (Dijkstra sui costi) ---------- */
{
  // riferimento: Dijkstra 0/1 sulle posizioni del RIFERIMENTO (mondo ruotato davvero): costo 1 per rotazione
  function minRif(def) {
    const w0 = rifIniziale(def), n = def.strati.length, chiaveW = w => kk(w.p) + '|' + [...w.monete].sort().join(';') + '|' + [...w.cel].map(([k, c]) => k + c).sort().join(';') + '|' + kk(w.uscita);
    const dist = new Map([[chiaveW(w0), 0]]), code = [[w0, 0]]; let best = Infinity;
    while (code.length) {
      code.sort((a, b) => a[1] - b[1]); const [w, d] = code.shift();
      if (d > dist.get(chiaveW(w))) continue;
      if (rifVinto(w)) { best = Math.min(best, d); continue; }
      for (const az of GR3.AZIONI) {
        const r = rifAzione(w, az); if (r.esito !== 'ok') continue;
        const nd = d + (az[0] === 'g' ? 1 : 0), k = chiaveW(r.w);
        if (!dist.has(k) || nd < dist.get(k)) { dist.set(k, nd); code.push([r.w, nd]); }
      }
    }
    return best === Infinity ? null : best;
  }
  let n = 0;
  for (let prova = 0; prova < 60; prova++) {
    const def = mondoACaso(3 + ri(2));
    const a = SOL.risolvi(def, false).minimo, b = minRif(def);
    assert.strictEqual(a == null ? null : a, b, 'rotazioni minime: solver e riferimento devono coincidere ' + JSON.stringify(def)); n++;
  }
  bene(`rotazioni minime del solver = Dijkstra sul riferimento (mondo ruotato davvero), su ${n} mondi a caso`);
}

/* ---------- 6. i livelli ---------- */
{
  const ids = new Set();
  LIVELLI.forEach((def, i) => {
    assert.deepStrictEqual(GR3.valida(def), [], def.id); assert.ok(!ids.has(def.id)); ids.add(def.id);
    const r = SOL.risolvi(def);
    assert.ok(r.minimo >= 2, def.id + ': almeno 2 rotazioni'); assert.ok(def.budget >= r.minimo && def.budget <= r.minimo + 1, def.id + ': budget = minimo (+1 al massimo)');
    assert.ok(r.modiRot <= 2, def.id + ': soluzione unica o quasi (' + r.modiRot + ' modi)');
    // la soluzione del solver rigiocata col riferimento e con la sessione (budget compreso)
    let w = rifIniziale(def); const s = GR3.sessione(def);
    for (const az of r.percorso) { const b = rifAzione(w, az); assert.strictEqual(b.esito, 'ok'); w = b.w; const e = fai(s, az); assert.strictEqual(e.esito, 'ok'); }
    assert.ok(rifVinto(w) && GR3.vinto(s.L, s.S), def.id + ': la soluzione vince');
    assert.strictEqual(GR3.usate(s), r.minimo); assert.ok(GR3.rimaste(s) >= 0);
    // con un budget più basso del minimo non si vince: l'ultima rotazione viene rifiutata
    const t = GR3.sessione(Object.assign({}, def, { budget: r.minimo - 1 })); let rif = false;
    for (const az of r.percorso) { const e = fai(t, az); if (e.esito === 'nessuna-rotazione') { rif = true; break; } }
    assert.ok(rif, def.id + ': con meno rotazioni del minimo la soluzione non si completa');
    console.log('     ' + def.id + ': minimo ' + r.minimo + ' rotazioni (budget ' + def.budget + '), ' + r.modiRot + ' ' + (r.modiRot === 1 ? 'modo' : 'modi') + ', ' + r.azioni + ' azioni, ' + s.L.monete.length + ' monete');
  });
  bene('livelli: validi, almeno 2 rotazioni, soluzione unica o quasi, budget giusto, la soluzione vince anche nel riferimento');
}

/* ---------- indizio: solver da qualunque stato (solver3d.js) contro una ricerca di riferimento scritta qui ---------- */
{
  const SOL3 = require('../giochi/gravita3d/solver3d.js');
  const AZ = GR3.AZIONI;
  function distRif(L, S0) {
    const dist = new Set([GR3.chiave(S0)]);
    let strato = [S0];
    for (let k = 0; k < 30; k++) {
      const coda = strato.slice(), prossimo = [];
      for (let i = 0; i < coda.length; i++) {
        const A = coda[i];
        if (GR3.vinto(L, A)) return k;
        for (const az of AZ) {
          const r = GR3.applica(L, A, az); if (!r || r.morto) continue;
          const key = GR3.chiave(r.S); if (dist.has(key)) continue;
          dist.add(key);
          (az[0] === 'g' ? prossimo : coda).push(r.S);
        }
      }
      if (!prossimo.length) return null;
      strato = prossimo;
    }
    return null;
  }
  let stati = 0, morti = 0;
  for (const def of LIVELLI) {
    const L = GR3.carica(def); let T = GR3.iniziale(L);
    assert.strictEqual(SOL3.aiuto(L, T).minimo, SOL.minRotazioni(L).minimo, def.id + ': minimo dall\'inizio');
    for (let i = 0; i < 40; i++) {
      const a = AZ[ri(AZ.length)], u = GR3.applica(L, T, a);
      if (!u || u.morto) continue;
      T = u.S;
      const h = SOL3.aiuto(L, T), rif = distRif(L, T);
      stati++;
      if (rif == null) { assert.strictEqual(h, null, def.id + ': stato senza uscita ma l\'indizio ne trova una'); morti++; continue; }
      assert.ok(h, def.id + ': indizio mancante'); assert.strictEqual(h.minimo, rif, def.id + ': minimo dopo ' + i + ' azioni');
      let V = T, rot = 0;
      for (const z of h.percorso) { const w = GR3.applica(L, V, z); assert.ok(w && !w.morto, def.id + ': percorso dell\'indizio non valido'); V = w.S; if (z[0] === 'g') rot++; }
      assert.ok(GR3.vinto(L, V) && rot === h.minimo, def.id + ': il percorso dell\'indizio non vince in ' + h.minimo);
      assert.strictEqual(h.rot, h.percorso.find(z => z[0] === 'g') || null, 'prossima rotazione');
      if (h.rot === null) assert.deepStrictEqual(h.qui, L.uscita, def.id + ': senza rotazioni si va all\'uscita');
    }
  }
  bene('indizio: minimo dall\'inizio = solver dei livelli; ' + stati + ' stati a caso (' + morti + ' senza uscita) uguali alla ricerca di riferimento, percorso che vince');
}

console.log('\n' + ok + ' gruppi di prove ok');
