// Prove di GRAVITÀ: node prove/gravita.test.js
// Motore (giochi/gravita/motore.js) contro una seconda implementazione scritta da zero in modo diverso: il
// riferimento ruota DAVVERO il mondo (coordinate a quarti di giro, gravità sempre verso il basso dello schermo,
// assestamento a passi in ordine casuale) invece di usare le tabelle di direzioni del motore. Poi: casi fatti a
// mano, stanze e sequenze di azioni a caso, solver contro una ricerca indipendente, tutti i livelli di livelli.js.
const assert = require('assert');
const fs = require('fs');
const GR = require('../giochi/gravita/motore.js');
const { risolvi } = require('../strumenti/gravita.js');
const self = {}; eval(fs.readFileSync(__dirname + '/../giochi/gravita/livelli.js', 'utf8'));
const LIVELLI = self.GRAVITA_LIVELLI, CAPITOLI = self.GRAVITA_CAPITOLI;
let ok = 0; const bene = m => { ok++; console.log('ok  ', m); };

let seme = 12345; const rnd = () => (seme = (seme * 1664525 + 1013904223) >>> 0) / 4294967296;
const ri = n => Math.floor(rnd() * n);

/* ---------- strumenti per i casi a mano ---------- */
const gioca = (mappa, g = 'giu', rotazioni) => { const { L, S } = GR.carica({ id: 't', mappa, gravita: g, rotazioni }); return { L, S: GR.assesta(L, S).S }; };
/* esegue l'azione; se muore lo stato non cambia. Restituisce il risultato del motore (o null se non valida) */
const fai = (c, az) => { const r = GR.applica(c.L, c.S, az); if (r) c.S = r.S; return r; };
const dove = c => c.S.p.join(',');
const blocchi = c => c.S.b.map(q => q.join(',')).sort().join(' ');

/* ---------- riferimento: il mondo ruota davvero ---------- */
const QUARTI = { giu: 0, dx: 1, su: 2, sx: 3 };       // quanti quarti di giro orari ha fatto il mondo dalla stanza
const QG = ['giu', 'dx', 'su', 'sx'];
const giraCW = (x, y, W, H) => [H - 1 - y, x];          // un quarto di giro orario: la parete di destra va in basso
function ruota(pt, W, H, k) { let [x, y] = pt, w = W, h = H; for (let i = 0; i < k; i++) { [x, y] = giraCW(x, y, w, h); [w, h] = [h, w]; } return [x, y, w, h]; }
/* Un'azione calcolata nel sistema di riferimento ruotato. Restituisce null (non valida), { morte } o { S }. */
function riferimento(L, S, az) {
  const m = /^([mr]):([+-])$/.exec(az); if (!m) return null;
  let k = QUARTI[S.g];
  if (m[1] === 'r') {
    if (L.budget != null && S.r >= L.budget) return null;
    k = (k + (m[2] === '+' ? 1 : 3)) % 4;
  }
  const mappa = pt => { const r = ruota(pt, L.w, L.h, k); return [r[0], r[1]]; };
  const [, , W, H] = ruota([0, 0], L.w, L.h, k);
  const muri = new Set(), punte = new Set(), monete = new Map();
  for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
    const i = y * L.w + x, [a, b] = mappa([x, y]);
    if (L.muro[i]) muri.add(a + ',' + b);
    if (L.punte[i]) punte.add(a + ',' + b);
    if (L.moneta[i] >= 0) monete.set(a + ',' + b, L.moneta[i]);
  }
  let p = mappa(S.p), c = S.c;
  const blocchiR = S.b.map(q => (GR.dentro(L, q[0], q[1]) ? mappa(q) : null));        // null = perso
  const fuoriR = (x, y) => x < 0 || y < 0 || x >= W || y >= H;
  const blocco = (x, y) => blocchiR.some(q => q && q[0] === x && q[1] === y);
  if (m[1] === 'm') {
    const nx = p[0] + (m[2] === '+' ? 1 : -1), ny = p[1];
    if (fuoriR(nx, ny)) return { morte: 'vuoto' };
    if (muri.has(nx + ',' + ny) || blocco(nx, ny)) return null;
    p = [nx, ny];
    if (punte.has(nx + ',' + ny)) return { morte: 'punta' };
    if (monete.has(nx + ',' + ny)) c |= 1 << monete.get(nx + ',' + ny);
  }
  // assestamento: un passo alla volta verso il basso, un elemento a caso per volta
  let morto = null;
  for (let giri = 0; giri < 4000; giri++) {
    const el = [-1].concat(blocchiR.map((q, i) => (q ? i : -2)).filter(i => i >= 0));   // -1 = personaggio
    const mosse = [];
    for (const e of el) {
      const q = e === -1 ? p : blocchiR[e], nx = q[0], ny = q[1] + 1;
      if (fuoriR(nx, ny)) { mosse.push(e); continue; }
      if (muri.has(nx + ',' + ny)) continue;
      if (e !== -1 && nx === p[0] && ny === p[1]) continue;     // un blocco non schiaccia il personaggio
      if (blocco(nx, ny)) continue;
      mosse.push(e);
    }
    if (!mosse.length) break;
    const e = mosse[ri(mosse.length)];
    const q = e === -1 ? p : blocchiR[e];
    const nx = q[0], ny = q[1] + 1;
    if (e === -1) {
      p = [nx, ny];
      if (fuoriR(nx, ny)) { morto = 'vuoto'; break; }
      if (punte.has(nx + ',' + ny)) { morto = 'punta'; break; }
      if (monete.has(nx + ',' + ny)) c |= 1 << monete.get(nx + ',' + ny);
    } else if (fuoriR(nx, ny)) blocchiR[e] = null;
    else blocchiR[e] = [nx, ny];
  }
  if (morto) return { morte: morto };
  // torna alla stanza: (4 - k) quarti di giro orari
  const indietro = q => { const r = ruota(q, W, H, (4 - k) % 4); return [r[0], r[1]]; };
  const np = indietro(p);
  const nb = blocchiR.map(q => (q ? indietro(q) : [-1, -1]));                         // fuori dalla mappa = perso
  const g = QG[k];
  return { S: { g, p: np, b: nb, c, r: m[1] === 'r' ? S.r + 1 : S.r } };
}
/* confronto motore / riferimento: stessa validità, stessa morte, stesso stato (blocchi persi contati a parte) */
function confronta(L, S, az, etichetta) {
  const e = GR.applica(L, S, az), r = riferimento(L, S, az);
  const dove0 = () => etichetta + ' ' + az + ' da ' + GR.chiave(S);
  if (!e || !r) { assert.strictEqual(!!e, !!r, 'validità diversa: ' + dove0()); return null; }
  if (e.morte || r.morte) { assert.strictEqual(e.morte, r.morte || null, 'morte diversa: ' + dove0()); return null; }
  const T = e.S, U = r.S;
  assert.strictEqual(T.g, U.g, 'gravità: ' + dove0());
  assert.strictEqual(T.p.join(), U.p.join(), 'personaggio: ' + dove0() + ' → motore ' + T.p + ' rif ' + U.p);
  assert.strictEqual(T.c, U.c, 'monete: ' + dove0());
  assert.strictEqual(T.r, U.r, 'rotazioni: ' + dove0());
  const inGriglia = lista => lista.filter(q => q && GR.dentro(L, q[0], q[1])).map(q => q.join()).sort().join(';');
  assert.strictEqual(inGriglia(T.b), inGriglia(U.b), 'blocchi: ' + dove0());
  assert.strictEqual(T.b.filter(q => !GR.dentro(L, q[0], q[1])).length, U.b.filter(q => !GR.dentro(L, q[0], q[1])).length, 'blocchi persi: ' + dove0());
  return T;
}

/* ---------- 1. validazione dei livelli ---------- */
assert.deepStrictEqual(GR.valida({ id: 'a', mappa: ['####', '#@E#', '####'] }), []);
const ha = (def, pezzo) => GR.valida(def).some(e => e.includes(pezzo));
assert.ok(ha({ id: 'a', mappa: ['####', '#@E#', '###'] }, 'lunghe uguale'));
assert.ok(ha({ id: 'a', mappa: ['####', '#@.#', '####'] }, 'una sola uscita'));
assert.ok(ha({ id: 'a', mappa: ['####', '#EE#', '####'] }, 'un solo personaggio'));
assert.ok(ha({ id: 'a', mappa: ['####', '#@E?', '####'] }, 'non ammesso'));
assert.ok(ha({ id: 'A b', mappa: ['####', '#@E#', '####'] }, 'id'));
assert.ok(ha({ id: 'a', mappa: ['#####', '#.B.#', '#@E.#', '#####'] }, 'assestato'));            // il blocco in aria cade
assert.ok(ha({ id: 'a', mappa: ['####', '#@E#'] }, 'muore'));                                    // sotto non c'è niente: il vuoto
assert.ok(ha({ id: 'a', mappa: ['####', '#@E#', '####'], rotazioni: -1 }, 'rotazioni'));
assert.deepStrictEqual(GR.valida({ id: 'a', mappa: ['###', '#@E', '###'] }), []);                  // la stanza può essere aperta sul vuoto
bene('validazione: righe, uscita, personaggio, caratteri, id, budget, stato iniziale assestato e vivo; stanza aperta ammessa');

/* ---------- 2. regole, caso per caso ---------- */
{
  const c = gioca(['#####', '#...#', '#@..#', '#####']);
  assert.strictEqual(fai(c, 'm:+') && dove(c), '2,2');
  assert.strictEqual(fai(c, 'm:-') && dove(c), '1,2');
  assert.strictEqual(fai(c, 'm:-'), null); assert.strictEqual(dove(c), '1,2');              // parete: non si muove e non conta
  assert.strictEqual(fai(c, 'su'), null); assert.strictEqual(fai(c, 'g:giu'), null);        // azioni che non esistono più
  bene('passo a destra e a sinistra; contro la parete non è un\'azione valida; le vecchie azioni non esistono');
}
{
  // quattro rotazioni orarie: i quattro angoli, e si torna alla gravità di partenza
  const c = gioca(['#####', '#...#', '#@..#', '#####']);
  const giri = [['r:+', 'dx', '3,2'], ['r:+', 'su', '3,1'], ['r:+', 'sx', '1,1'], ['r:+', 'giu', '1,2']];
  for (const [az, g, p] of giri) { fai(c, az); assert.strictEqual(c.S.g, g); assert.strictEqual(dove(c), p); }
  assert.strictEqual(c.S.r, 4);
  const d = gioca(['#####', '#...#', '#@..#', '#####']);
  const anti = [['r:-', 'sx', '1,2'], ['r:-', 'su', '1,1'], ['r:-', 'dx', '3,1'], ['r:-', 'giu', '3,2']];
  for (const [az, g, p] of anti) { fai(d, az); assert.strictEqual(d.S.g, g); assert.strictEqual(dove(d), p); }
  bene('rotazione oraria: giù → destra → su → sinistra → giù; antioraria al contrario; ogni rotazione spende una');
}
{
  // i passi seguono lo schermo: con la gravità a destra «destra» vuol dire in su, con la gravità in su vuol dire a sinistra
  const c = gioca(['#####', '#...#', '#...#', '#@..#', '#####']);
  fai(c, 'r:+'); assert.strictEqual(dove(c), '3,3');                                         // gravità a destra
  fai(c, 'm:+'); assert.strictEqual(dove(c), '3,2');                                         // destra dello schermo = su nella stanza
  fai(c, 'm:+'); assert.strictEqual(dove(c), '3,1');
  assert.strictEqual(fai(c, 'm:+'), null);                                                   // il soffitto della stanza è «la destra» finita
  fai(c, 'm:-'); assert.strictEqual(dove(c), '3,2');
  fai(c, 'r:+'); assert.strictEqual(c.S.g, 'su'); assert.strictEqual(dove(c), '3,1');
  fai(c, 'm:+'); assert.strictEqual(dove(c), '2,1');                                         // gravità in su: destra dello schermo = sinistra
  fai(c, 'r:+'); assert.strictEqual(c.S.g, 'sx'); assert.strictEqual(dove(c), '1,1');
  fai(c, 'm:+'); assert.strictEqual(dove(c), '1,2');                                         // gravità a sinistra: destra dello schermo = giù
  bene('i passi sono relativi allo schermo: destra = ORARIO[g] (su con gravità a destra, sinistra con gravità in su, giù con gravità a sinistra)');
}
{
  // il vuoto: stanza aperta a destra
  const c = gioca(['#####', '#@...', '#####']);
  fai(c, 'm:+'); fai(c, 'm:+'); fai(c, 'm:+'); assert.strictEqual(dove(c), '4,1');
  let r = GR.applica(c.L, c.S, 'm:+'); assert.strictEqual(r.morte, 'vuoto'); assert.strictEqual(GR.chiave(r.S), GR.chiave(c.S));   // lo stato resta quello di prima
  assert.ok(r.passi.length >= 1 && r.passi[r.passi.length - 1].p[0] === 5);                                                        // ma si vede uscire
  r = GR.applica(c.L, c.S, 'r:+'); assert.strictEqual(r.morte, 'vuoto'); assert.strictEqual(r.S.r, 0);                               // anche una rotazione che butta fuori: non si spende
  r = GR.applica(c.L, c.S, 'r:-'); assert.strictEqual(r.morte, null);                                                                // verso sinistra non c'è il vuoto
  bene('vuoto: un passo o una rotazione che portano fuori dalla mappa uccidono, senza cambiare stato né spendere rotazioni');
}
{
  // le punte: passo contro una punta e caduta attraverso una punta
  const c = gioca(['#####', '#@S.#', '#####']);
  let r = GR.applica(c.L, c.S, 'm:+'); assert.strictEqual(r.morte, 'punta');
  const d = gioca(['#######', '#@..S.#', '#######']);
  r = GR.applica(d.L, d.S, 'r:+'); assert.strictEqual(r.morte, 'punta'); assert.strictEqual(r.S.r, 0);
  const e = gioca(['#######', '#@..S.#', '#######']);
  fai(e, 'm:+'); fai(e, 'm:+'); r = GR.applica(e.L, e.S, 'm:+'); assert.strictEqual(r.morte, 'punta');
  bene('punte: letali camminandoci sopra e attraversandole cadendo');
}
{
  // monete: raccolte cadendo e camminando; l'uscita è chiusa finché ne manca una
  const c = gioca(['#######', '#@.o..#', '#######']);
  fai(c, 'r:+'); assert.strictEqual(dove(c), '5,1'); assert.strictEqual(c.S.c, 1);
  const d = gioca(['#######', '#@.E.o#', '#######']);
  fai(d, 'm:+'); fai(d, 'm:+'); assert.strictEqual(dove(d), '3,1'); assert.strictEqual(GR.vinto(d.L, d.S), false);     // sull'uscita ma senza la moneta
  fai(d, 'm:+'); fai(d, 'm:+'); assert.strictEqual(d.S.c, 1);
  fai(d, 'm:-'); assert.strictEqual(GR.vinto(d.L, d.S), false); fai(d, 'm:-'); assert.strictEqual(GR.vinto(d.L, d.S), true);
  bene('monete: si raccolgono cadendo e camminando; sull\'uscita senza tutte le monete non si vince');
}
{
  // vittoria solo a riposo: attraversare l'uscita cadendo non basta
  const f = gioca(['######', '#@.E.#', '######']);
  fai(f, 'r:+'); assert.strictEqual(dove(f), '4,1'); assert.strictEqual(GR.vinto(f.L, f.S), false);
  const e = gioca(['#####', '#@.E#', '#####']);
  fai(e, 'r:+'); assert.strictEqual(dove(e), '3,1'); assert.strictEqual(GR.vinto(e.L, e.S), true);                       // contro la parete, fermo sopra l'uscita
  bene('vittoria: fermi sopra l\'uscita; attraversarla cadendo non basta');
}
{
  // budget: le rotazioni finiscono, i passi no
  const c = gioca(['#####', '#...#', '#...#', '#@..#', '#####'], 'giu', 1);
  assert.ok(fai(c, 'r:+')); assert.strictEqual(fai(c, 'r:+'), null); assert.strictEqual(fai(c, 'r:-'), null);
  assert.ok(fai(c, 'm:+')); assert.strictEqual(c.S.r, 1);
  const z = gioca(['#####', '#...#', '#@..#', '#####'], 'giu', 0);
  assert.strictEqual(fai(z, 'r:+'), null); assert.ok(fai(z, 'm:+'));
  assert.strictEqual(GR.mosse(z.L, z.S).filter(m => m.az[0] === 'r').length, 0);
  bene('budget: finite le rotazioni sono rifiutate, i passi no; con zero rotazioni si cammina e basta');
}
{
  // blocchi: cadono insieme, il personaggio non li spinge, si impilano, uno che esce dalla mappa è perso
  const c = gioca(['#####', '#...#', '#B@.#', '#####']);
  fai(c, 'r:+'); assert.strictEqual(dove(c), '3,2'); assert.strictEqual(blocchi(c), '2,2');        // il personaggio arriva prima, il blocco lo segue
  assert.strictEqual(fai(c, 'm:-'), null);                                                          // (gravità a destra: «sinistra» = giù: parete)
  fai(c, 'm:+'); assert.strictEqual(dove(c), '3,1'); assert.strictEqual(blocchi(c), '3,2');        // il personaggio sale e il blocco scivola sotto di lui
  const d = gioca(['#####', '#@#B.', '#####']);
  fai(d, 'r:+'); assert.strictEqual(dove(d), '1,1'); assert.strictEqual(GR.dentro(d.L, d.S.b[0][0], d.S.b[0][1]), false);   // il blocco è uscito
  const e = gioca(['########', '#@#BSo.#', '########']);
  fai(e, 'r:+'); assert.strictEqual(e.S.c, 0); assert.strictEqual(blocchi(e), '6,1');              // il blocco ignora punta e moneta
  const f = gioca(['#####', '#BB@#', '#####']);
  assert.strictEqual(fai(f, 'm:-'), null);                                                          // il personaggio non spinge: contro un blocco non si passa
  bene('blocchi: cadono con il personaggio (l\'ordine non conta), non si spingono, ignorano monete e punte, fuori dalla mappa sono persi');
}
{
  // colonna di blocchi che cade compatta, a qualunque ordine nell'array
  const a = gioca(['#######', '#B.B.@#', '#######'], 'giu'); // tutti a terra: non cambia niente
  const x = GR.assesta(a.L, { g: 'dx', p: a.S.p.slice(), b: [[3, 1], [1, 1]], c: 0, r: 0 }).S;
  const y = GR.assesta(a.L, { g: 'dx', p: a.S.p.slice(), b: [[1, 1], [3, 1]], c: 0, r: 0 }).S;
  assert.strictEqual(GR.chiave(x), GR.chiave(y)); assert.strictEqual(x.b.map(q => q.join()).sort().join(' '), '3,1 4,1');
  bene('assestamento: l\'ordine dei blocchi nell\'array non decide chi cade per primo');
}

/* ---------- 3. stanze a caso: motore contro riferimento ---------- */
function stanzaCasuale() {
  for (;;) {
    const w = 4 + ri(4), h = 4 + ri(4), righe = [];
    for (let y = 0; y < h; y++) { let r = ''; for (let x = 0; x < w; x++) {
      const t = rnd(), bordo = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      r += t < (bordo ? .78 : .2) ? '#' : t < .85 ? '.' : t < .89 ? 'S' : t < .93 ? 'o' : t < .97 ? 'B' : '.';
    } righe.push(r); }
    const m = righe.map(s => [...s]);
    const libera = () => { for (let i = 0; i < 99; i++) { const x = ri(w), y = ri(h); if (m[y][x] === '.') return [x, y]; } return null; };
    const a = libera(); if (!a) continue; m[a[1]][a[0]] = '@';
    const b = libera(); if (!b) continue; m[b[1]][b[0]] = 'E';
    const def = { id: 'caso', mappa: m.map(r => r.join('')), gravita: QG[ri(4)] };
    if (GR.valida(def).length) continue;
    if ((def.mappa.join('').match(/o/g) || []).length > 3) continue;
    return def;
  }
}
{
  let stanze = 0, azioni = 0, morti = 0, valide = 0, vittorie = 0, rotazioniFatte = 0;
  for (let n = 0; n < 700; n++) {
    const def = stanzaCasuale(); stanze++;
    const { L, S } = GR.carica(def); let T = GR.assesta(L, S).S;
    for (let i = 0; i < 40; i++) {
      const az = ['m:-', 'm:+', 'r:-', 'r:+'][ri(4)], etichetta = def.mappa.join('/') + ' ' + def.gravita;
      const U = confronta(L, T, az, etichetta); azioni++;
      const e = GR.applica(L, T, az);
      if (e && e.morte) morti++;
      if (U) { valide++; if (az[0] === 'r') rotazioniFatte++; T = U; if (GR.vinto(L, T)) vittorie++; }
    }
  }
  assert.ok(morti > 200 && valide > 3000 && rotazioniFatte > 800, 'troppo poca varietà nei casi: ' + [morti, valide, rotazioniFatte]);
  bene('motore = riferimento col mondo ruotato davvero: ' + stanze + ' stanze, ' + azioni + ' azioni a caso (' + valide + ' valide, ' + rotazioniFatte + ' rotazioni, ' + morti + ' morti, ' + vittorie + ' arrivi sull\'uscita con tutte le monete)');
}

/* ---------- 4. solver contro una ricerca indipendente ---------- */
/* Ricerca a stringhe: per ogni sequenza di rotazioni (2^k) si vede se esiste un modo di camminare tra una e l'altra
   che porta alla vittoria. Usa solo il riferimento. Restituisce quante sequenze di lunghezza k vincono. */
function vincenti(def, k) {
  const { L, S } = GR.carica(Object.assign({}, def, { rotazioni: undefined }));
  const S0 = GR.assesta(L, S).S;
  const chiusura = insieme => {
    const visti = new Map(insieme.map(s => [GR.chiave(s), s])), coda = [...visti.values()];
    while (coda.length) { const s = coda.pop(); for (const az of ['m:-', 'm:+']) { const r = riferimento(L, s, az); if (r && r.S) { const q = GR.chiave(r.S); if (!visti.has(q)) { visti.set(q, r.S); coda.push(r.S); } } } }
    return [...visti.values()];
  };
  let n = 0;
  for (let m = 0; m < (1 << k); m++) {
    let ins = chiusura([S0]);
    for (let i = 0; i < k; i++) {
      const az = (m >> i) & 1 ? 'r:+' : 'r:-', nuovi = [];
      for (const s of ins) { const r = riferimento(L, s, az); if (r && r.S) nuovi.push(r.S); }
      ins = chiusura(nuovi); if (!ins.length) break;
    }
    if (ins.some(s => GR.vinto(L, s))) n++;
  }
  return n;
}
{
  let confrontati = 0, risolti = 0;
  for (let n = 0; n < 160; n++) {
    const def = stanzaCasuale();
    const r = risolvi(def, { maxRot: 5 });
    if (r.minimo == null) {
      // il solver dice «non entro 5 rotazioni»: la ricerca indipendente deve essere d'accordo per ogni k ≤ 5
      for (let k = 0; k <= 5; k++) assert.strictEqual(vincenti(def, k), 0, 'il solver non trova ma esiste una soluzione di ' + k + ' rotazioni: ' + def.mappa.join('/') + ' ' + def.gravita);
    } else {
      risolti++;
      for (let k = 0; k < r.minimo; k++) assert.strictEqual(vincenti(def, k), 0, 'il solver dice minimo ' + r.minimo + ' ma ce n\'è una da ' + k + ': ' + def.mappa.join('/'));
      assert.strictEqual(vincenti(def, r.minimo), r.modi, 'modi diversi (' + r.modi + ') in ' + def.mappa.join('/') + ' ' + def.gravita);
      // il percorso trovato vince davvero, passo per passo, anche nel riferimento
      const { L, S } = GR.carica(Object.assign({}, def, { rotazioni: undefined }));
      let T = GR.assesta(L, S).S, rot = 0;
      for (const az of r.percorso) { const u = riferimento(L, T, az); assert.ok(u && u.S, 'percorso non valido nel riferimento'); T = u.S; if (az[0] === 'r') rot++; }
      assert.ok(GR.vinto(L, T) && rot === r.minimo, 'il percorso non vince o usa troppe rotazioni');
    }
    confrontati++;
  }
  assert.ok(risolti >= 20, 'poche stanze risolvibili per fidarsi del confronto: ' + risolti);
  bene('solver: minimo di rotazioni e numero di modi = ricerca indipendente a stringhe, su ' + confrontati + ' stanze a caso (' + risolti + ' risolvibili); il percorso trovato vince nel riferimento');
}

/* ---------- 5. i livelli ---------- */
{
  const visti = new Set();
  assert.ok(LIVELLI.length >= 1 && CAPITOLI.length >= 1);
  for (const def of LIVELLI) {
    assert.ok(!visti.has(def.id), 'id doppio ' + def.id); visti.add(def.id);
    assert.ok(CAPITOLI.some(c => c.id === def.capitolo), def.id + ': capitolo sconosciuto');
    assert.deepStrictEqual(GR.valida(def), [], def.id + ' non valido');
    assert.ok(Number.isInteger(def.rotazioni), def.id + ': serve il budget di rotazioni');
    const r = risolvi(def);
    assert.ok(r.minimo != null, def.id + ' non si risolve');
    assert.ok(def.rotazioni >= r.minimo, def.id + ': budget ' + def.rotazioni + ' sotto il minimo ' + r.minimo);
    assert.ok(def.rotazioni <= r.minimo + 2, def.id + ': budget troppo largo (' + def.rotazioni + ' su un minimo di ' + r.minimo + ')');
    // il percorso del solver, rigiocato col motore con il budget del livello, vince
    const { L, S } = GR.carica(def); let T = GR.assesta(L, S).S;
    for (const az of r.percorso) { const u = GR.applica(L, T, az); assert.ok(u && !u.morte, def.id + ': percorso del solver non valido'); T = u.S; }
    assert.ok(GR.vinto(L, T), def.id + ': il percorso non vince');
  }
  bene('livelli: ' + LIVELLI.length + ' validi, risolvibili, con budget da minimo a minimo+2 e il percorso del solver che vince col budget');
}

/* ---------- indizio: solver da qualunque stato (solver.js) contro una ricerca 0-1 scritta qui ---------- */
{
  const SOL = require('../giochi/gravita/solver.js');
  // distanza in rotazioni dalla vittoria: Dijkstra a costi 0 (passi) e 1 (rotazioni) su tutti gli stati, senza budget
  function distRif(L0, S0) {
    const L = Object.assign({}, L0, { budget: null }), dist = new Map([[GR.chiave(S0), 0]]);
    let strato = [S0];
    for (let k = 0; k < 30; k++) {
      const coda = strato.slice(), prossimo = [];
      for (let i = 0; i < coda.length; i++) {
        const A = coda[i];
        if (GR.vinto(L, A)) return k;
        for (const az of GR.AZIONI) {
          const r = GR.applica(L, A, az); if (!r || r.morte) continue;
          const key = GR.chiave(r.S); if (dist.has(key)) continue;
          dist.set(key, k + (az[0] === 'r' ? 1 : 0));
          (az[0] === 'r' ? prossimo : coda).push(r.S);
        }
      }
      if (!prossimo.length) return null;
      strato = prossimo;
    }
    return null;
  }
  let stati = 0, morti = 0;
  for (const def of LIVELLI) {
    const { L, S } = GR.carica(def); let T = GR.assesta(L, S).S;
    const da0 = SOL.aiuto(L, T), r0 = risolvi(def);
    assert.strictEqual(da0.minimo, r0.minimo, def.id + ': minimo dall\'inizio');
    // passeggiata a caso: dallo stato di adesso, indizio = ricerca di riferimento; il percorso suggerito vince con quelle rotazioni
    for (let i = 0; i < 40; i++) {
      const a = GR.AZIONI[ri(GR.AZIONI.length)], u = GR.applica(L, T, a);
      if (!u || u.morte) continue;
      T = u.S;
      const h = SOL.aiuto(L, T), rif = distRif(L, T);
      stati++;
      if (rif == null) { assert.strictEqual(h, null, def.id + ': stato senza uscita ma l\'indizio ne trova una'); morti++; continue; }
      assert.ok(h, def.id + ': indizio mancante'); assert.strictEqual(h.minimo, rif, def.id + ': minimo dopo ' + i + ' azioni');
      let V = T, rot = 0;
      for (const z of h.percorso) { const w = GR.applica(Object.assign({}, L, { budget: null }), V, z); assert.ok(w && !w.morte, def.id + ': percorso dell\'indizio non valido'); V = w.S; if (z[0] === 'r') rot++; }
      assert.ok(GR.vinto(L, V) && rot === h.minimo, def.id + ': il percorso dell\'indizio non vince in ' + h.minimo);
      assert.strictEqual(h.rot, h.percorso.find(z => z[0] === 'r') || null, 'prossima rotazione');
      assert.ok(h.ora === (h.percorso.length === 0 || h.percorso[0][0] === 'r'), 'ora = nessun passo prima della rotazione');
      if (h.rot === null) assert.deepStrictEqual(h.qui, L.exit, def.id + ': senza rotazioni si va all\'uscita');
    }
  }
  bene('indizio: minimo dall\'inizio = solver dei livelli; ' + stati + ' stati a caso (' + morti + ' senza uscita) uguali alla ricerca di riferimento, percorso che vince');
}

/* ---------- minimi.js (dark matter): aggiornato, uguale al calcolo fresco, e GRPROG.perfetto ---------- */
{
  const M = require('../strumenti/gravita-minimi.js');
  const fresco = M.testo(M.calcola());
  assert.strictEqual(fs.readFileSync(__dirname + '/../giochi/gravita/minimi.js', 'utf8'), fresco, 'giochi/gravita/minimi.js non è aggiornato: node strumenti/gravita-minimi.js');
  const tutti = M.calcola(), n = Object.keys(tutti).length;
  const s2 = {}; eval(fs.readFileSync(__dirname + '/../giochi/gravita3d/livelli3d.js', 'utf8').replace(/self\./g, 's2.'));
  assert.strictEqual(n, LIVELLI.length + s2.GRAVITA3D_LIVELLI.length, 'un minimo per ogni livello, piano e 3D');
  // GRPROG.perfetto con un localStorage finto
  const mem = {}; global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  const P = {}; (function (self) { eval(fs.readFileSync(__dirname + '/../giochi/gravita/progressi.js', 'utf8')); })(P);
  const L3 = s2.GRAVITA3D_LIVELLI, MIN = tutti, tutto = [...LIVELLI, ...L3];
  const scrivi = fx => { const t = {}; for (const d of tutto) { const m = fx(d); if (m != null) t[d.id] = { m, f: P.GRPROG.firma(d) }; } mem[P.GRPROG.K] = JSON.stringify({ v: 1, t }); };
  scrivi(d => MIN[d.id].m);
  assert.ok(P.GRPROG.completo(LIVELLI, L3) && P.GRPROG.perfetto(MIN, LIVELLI, L3), 'tutti al minimo: dark matter');
  scrivi(d => d.id === 'mondo-01' ? MIN[d.id].m + 1 : MIN[d.id].m);
  assert.ok(P.GRPROG.completo(LIVELLI, L3) && !P.GRPROG.perfetto(MIN, LIVELLI, L3), 'uno sopra il minimo: solo diamante');
  scrivi(d => d.id === 'mondo-01' ? null : MIN[d.id].m);
  assert.ok(!P.GRPROG.perfetto(MIN, LIVELLI, L3), 'uno mancante: niente');
  scrivi(d => MIN[d.id].m);
  const vecchio = JSON.parse(JSON.stringify(MIN)); vecchio['mondo-03'].f = 'xxxx';
  assert.ok(!P.GRPROG.perfetto(vecchio, LIVELLI, L3), 'firma del minimo diversa (livello cambiato): niente dark matter');
  delete vecchio['mondo-03'];
  assert.ok(!P.GRPROG.perfetto(vecchio, LIVELLI, L3) && !P.GRPROG.perfetto(undefined, LIVELLI, L3) && !P.GRPROG.perfetto({}, LIVELLI, L3), 'minimo mancante: niente dark matter');
  bene('minimi.js uguale al calcolo fresco (' + n + ' livelli); GRPROG.perfetto: minimo, sopra, mancante, firma cambiata');
}

console.log('\n' + ok + ' gruppi di prove ok');
