// Prove di GRAVITÀ: node prove/gravita.test.js
// Motore (giochi/gravita/motore.js) contro una seconda implementazione scritta da zero in modo diverso
// (assestamento in ordine casuale, regole rilette dal testo), su casi fatti a mano e su stanze e
// sequenze di azioni a caso; solver contro una BFS indipendente; tutti i livelli di livelli.js.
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
const gioca = (mappa, g = 'giu') => { const { L, S } = GR.carica({ id: 't', mappa, gravita: g }); return { L, S: GR.assesta(L, S).S }; };
const fai = (c, az) => { const r = GR.applica(c.L, c.S, az); if (r) c.S = r.S; return r; };
const dove = c => c.S.p.join(',');
const blocchi = c => c.S.b.map(q => q.join(',')).sort().join(' ');

/* ---------- 1. validazione dei livelli ---------- */
assert.deepStrictEqual(GR.valida({ id: 'a', mappa: ['####', '#@E#', '####'] }), []);
const ha = (def, pezzo) => GR.valida(def).some(e => e.includes(pezzo));
assert.ok(ha({ id: 'a', mappa: ['####', '#@E#', '###'] }, 'lunghe uguale'));
assert.ok(ha({ id: 'a', mappa: ['####', '#@.#', '####'] }, 'una sola uscita'));
assert.ok(ha({ id: 'a', mappa: ['####', '#EE#', '####'] }, 'un solo personaggio'));
assert.ok(ha({ id: 'a', mappa: ['####', '#@E.', '####'] }, 'non è chiusa'));
assert.ok(ha({ id: 'a', mappa: ['####', '#@E?', '####'] }, 'non ammesso'));
assert.ok(ha({ id: 'A b', mappa: ['####', '#@E#', '####'] }, 'id'));
assert.ok(ha({ id: 'a', mappa: ['#####', '#.B.#', '#@E.#', '#####'] }, 'assestato'));   // il blocco in aria cade
bene('validazione: righe, uscita, personaggio, stanza chiusa, caratteri, id, stato iniziale assestato');

/* ---------- 2. regole, caso per caso ---------- */
{
  let c = gioca(['#####', '#...#', '#@..#', '#####']);
  assert.strictEqual(fai(c, 'm:dx') && dove(c), '2,2');
  assert.strictEqual(fai(c, 'm:sx') && dove(c), '1,2');
  assert.strictEqual(fai(c, 'm:sx'), null); assert.strictEqual(dove(c), '1,2');          // parete: non si muove e non conta
  assert.strictEqual(fai(c, 'm:su'), null); assert.strictEqual(fai(c, 'm:giu'), null);   // lungo la gravità: mai valido
  assert.strictEqual(fai(c, 'g:giu'), null);                                              // già in quella direzione
  bene('passo laterale, parete, muoversi lungo la gravità e gravità uguale non sono azioni valide');
}
{
  // gradino alto 1: si scavalca; alto 2: no; se c'è il soffitto sopra: no
  let c = gioca(['######', '#....#', '#....#', '#@.###', '######']);
  fai(c, 'm:dx'); assert.strictEqual(dove(c), '2,3');
  const r = fai(c, 'm:dx'); assert.strictEqual(r.tipo, 'gradino'); assert.strictEqual(dove(c), '3,2');
  const c2 = gioca(['######', '#....#', '#..#.#', '#@.###', '######']); fai(c2, 'm:dx'); assert.strictEqual(fai(c2, 'm:dx'), null);   // alto 2: (3,3) e (3,2)
  const c3 = gioca(['######', '#..#.#', '#@.#.#', '######']); fai(c3, 'm:dx'); assert.strictEqual(fai(c3, 'm:dx'), null);               // parete alta 2
  const c4 = gioca(['#####', '##.##', '#@#.#', '#####']); assert.strictEqual(fai(c4, 'm:dx'), null);                                  // soffitto: non c'è spazio sopra il personaggio
  bene('gradino: alto una cella sì; alto due, o con il soffitto sopra, no');
}
{
  // il gradino segue la gravità: con la gravità a destra si sale... verso destra
  const c = gioca(['######', '#....#', '#@...#', '#.##.#', '######'], 'dx');
  assert.strictEqual(dove(c), '4,2');
  bene('la gravità a destra assesta il personaggio contro la parete di destra');
}
{
  // cambio di gravità e caduta: tutto si ferma solo contro qualcosa
  const c = gioca(['#####', '#...#', '#...#', '#@..#', '#####']);
  fai(c, 'g:su'); assert.strictEqual(dove(c), '1,1');
  fai(c, 'g:dx'); assert.strictEqual(dove(c), '3,1');
  fai(c, 'g:giu'); assert.strictEqual(dove(c), '3,3');
  fai(c, 'g:sx'); assert.strictEqual(dove(c), '1,3');
  bene('quattro gravità: il personaggio finisce nei quattro angoli');
}
{
  // vittoria solo a riposo: attraversare l'uscita cadendo non basta
  const c = gioca(['#####', '#@..#', '#.#.#', '#.E.#', '#####'], 'dx');
  assert.strictEqual(GR.vinto(c.L, c.S), false);
  fai(c, 'g:giu');                        // cade lungo la colonna 3? sta in (3,1) → finisce in (3,3)
  assert.strictEqual(dove(c), '3,3'); assert.strictEqual(GR.vinto(c.L, c.S), false);
  const d = gioca(['#####', '#@#.#', '#.E.#', '#####']);   // scende in (1,2) e riposa contro la parete di sinistra... l'uscita è a destra
  fai(d, 'm:su'); fai(d, 'g:dx'); assert.strictEqual(GR.vinto(d.L, d.S), false);                // attraversa E e va fino a (3,2)
  fai(d, 'g:sx'); assert.strictEqual(GR.vinto(d.L, d.S), false);
  const e = gioca(['######', '#@..E#', '######']);
  assert.strictEqual(GR.vinto(e.L, e.S), false); fai(e, 'g:dx'); assert.strictEqual(GR.vinto(e.L, e.S), true);   // contro la parete, sull'uscita
  const f = gioca(['######', '#@.E.#', '######']); fai(f, 'g:dx'); assert.strictEqual(dove(f), '4,1'); assert.strictEqual(GR.vinto(f.L, f.S), false);
  bene('vittoria solo a stato assestato sull’uscita: attraversarla non basta');
}
{
  // blocchi mobili
  const c = gioca(['#####', '#B..#', '#B.@#', '#####']);   // già a terra
  assert.strictEqual(blocchi(c), '1,1 1,2');
  fai(c, 'g:sx'); assert.strictEqual(blocchi(c), '1,1 1,2'); assert.strictEqual(dove(c), '2,2');
  fai(c, 'g:su'); assert.strictEqual(blocchi(c), '1,1 1,2'); assert.strictEqual(dove(c), '2,1');          // i blocchi già contro la parete non si muovono
  const t = gioca(['######', '#..B.#', '#..B.#', '#....#', '######']);                                  // due blocchi in aria si posano in fondo, uno sull'altro
  assert.strictEqual(blocchi(t), '3,2 3,3');
  // un blocco cade sul personaggio senza schiacciarlo né spostarlo
  const s = gioca(['#####', '#.B.#', '#...#', '#.@.#', '#####'], 'su');
  assert.strictEqual(blocchi(s), '2,1'); assert.strictEqual(dove(s), '2,2'); // il personaggio sta sotto il blocco, contro il blocco
  fai(s, 'g:giu'); assert.strictEqual(dove(s), '2,3'); assert.strictEqual(blocchi(s), '2,2');   // il personaggio tocca terra per primo, il blocco gli si ferma sopra
  // colonna di blocchi: cade compatta, qualunque sia l'ordine nell'array
  const col = (ordine) => { const def = { id: 't', mappa: ['#####', '#B..#', '#B..#', '#B..#', '#...#', '#...#', '#####'] }; const { L, S } = GR.carica(def); S.b = ordine.map(i => S.b[i]); return GR.chiave(GR.assesta(L, S).S); };
  assert.strictEqual(col([0, 1, 2]), col([2, 1, 0])); assert.strictEqual(col([0, 1, 2]), col([1, 0, 2]));
  assert.ok(col([0, 1, 2]).endsWith('1,3;1,4;1,5'), col([0, 1, 2]));
  bene('blocchi mobili: si impilano, non schiacciano il personaggio, colonne che cadono compatte in ogni ordine');
}
{
  // un blocco è un ostacolo e anche un gradino
  const c = gioca(['######', '#....#', '#@B..#', '######']);
  assert.strictEqual(fai(c, 'm:dx').tipo, 'gradino'); assert.strictEqual(dove(c), '2,1');
  const d = gioca(['######', '#.B..#', '#@B..#', '######']); assert.strictEqual(fai(d, 'm:dx'), null);   // due blocchi in colonna: gradino alto 2
  const e = gioca(['######', '#....#', '#@B..#', '######']); const p0 = blocchi(e); fai(e, 'm:dx'); assert.strictEqual(blocchi(e), p0);   // non spinge
  bene('un blocco si scavalca come un gradino e non si spinge');
}

/* ---------- 3. seconda implementazione, scritta da zero ---------- */
function rif(mappa) {      // modello di riferimento: griglia di caratteri, stato come oggetti semplici
  const h = mappa.length, w = mappa[0].length;
  const solido = (x, y) => x < 0 || y < 0 || x >= w || y >= h || mappa[y][x] === '#' || mappa[y][x] === 'X';
  const D = { su: [0, -1], giu: [0, 1], sx: [-1, 0], dx: [1, 0] };
  const assestaRif = st => {
    const ent = [{ x: st.p.x, y: st.p.y, pl: true }].concat(st.b.map(q => ({ x: q.x, y: q.y })));
    const [gx, gy] = D[st.g];
    for (;;) {
      let mosso = false;
      for (const e of ent.map(v => v).sort(() => rnd() - .5)) {     // ordine casuale a ogni passata
        const nx = e.x + gx, ny = e.y + gy;
        if (solido(nx, ny) || ent.some(o => o.x === nx && o.y === ny)) continue;
        e.x = nx; e.y = ny; mosso = true;
      }
      if (!mosso) break;
    }
    return { g: st.g, p: { x: ent[0].x, y: ent[0].y }, b: ent.slice(1).map(e => ({ x: e.x, y: e.y })) };
  };
  const occupato = (st, x, y) => solido(x, y) || st.b.some(q => q.x === x && q.y === y);
  const applicaRif = (st, az) => {
    const [t, dir] = az.split(':');
    if (t === 'g') return dir === st.g ? null : assestaRif({ ...st, g: dir });
    const verticale = d => d === 'su' || d === 'giu';
    if (verticale(dir) === verticale(st.g)) return null;
    const [dx, dy] = D[dir], [gx, gy] = D[st.g];
    const nx = st.p.x + dx, ny = st.p.y + dy;
    if (!occupato(st, nx, ny)) return assestaRif({ ...st, p: { x: nx, y: ny } });
    const ax = st.p.x - gx, ay = st.p.y - gy, bx = nx - gx, by = ny - gy;        // sopra di sé e sopra l'ostacolo
    if (!occupato(st, ax, ay) && !occupato(st, bx, by)) return assestaRif({ ...st, p: { x: bx, y: by } });
    return null;
  };
  const chiaveRif = st => st.g + '|' + st.p.x + ',' + st.p.y + '|' + st.b.map(q => q.x + ',' + q.y).sort().join(';');
  const inizio = g => {
    const st = { g, p: null, b: [] };
    mappa.forEach((r, y) => [...r].forEach((c, x) => { if (c === '@') st.p = { x, y }; if (c === 'B') st.b.push({ x, y }); }));
    return st;
  };
  return { applicaRif, chiaveRif, inizio, assestaRif, solido, w, h };
}

/* stanza a caso: pareti, blocchi, personaggio e uscita; ritorna la mappa (non ancora assestata) */
function stanza(w, h, dens, nb) {
  const m = []; for (let y = 0; y < h; y++) { const r = []; for (let x = 0; x < w; x++) r.push(x === 0 || y === 0 || x === w - 1 || y === h - 1 || rnd() < dens ? '#' : '.'); m.push(r); }
  const liberi = []; m.forEach((r, y) => r.forEach((c, x) => { if (c === '.') liberi.push([x, y]); }));
  if (liberi.length < nb + 2) return null;
  const pesca = () => liberi.splice(ri(liberi.length), 1)[0];
  const a = pesca(), e = pesca(); m[a[1]][a[0]] = '@'; m[e[1]][e[0]] = 'E';
  for (let i = 0; i < nb; i++) { const b = pesca(); m[b[1]][b[0]] = 'B'; }
  return m.map(r => r.join(''));
}

/* ---------- 4. fuzz: motore contro riferimento, e invarianti ---------- */
{
  let stanzeProvate = 0, azioniProvate = 0, valide = 0, ladder = 0;
  for (let t = 0; t < 600; t++) {
    const mappa = stanza(5 + ri(5), 5 + ri(4), .18 + rnd() * .2, ri(4));
    if (!mappa) continue;
    const g0 = GR.DIREZIONI[ri(4)];
    const { L, S } = GR.carica({ id: 'f' + t, mappa, gravita: g0 });
    const R = rif(mappa);
    let s = GR.assesta(L, S).S;
    let r = R.assestaRif(R.inizio(g0));
    assert.strictEqual(GR.chiave(s), R.chiaveRif(r), 'stato iniziale ' + mappa.join('/'));
    stanzeProvate++;
    const storia = [s];
    for (let i = 0; i < 40; i++) {
      const az = GR.AZIONI[ri(8)];
      const a = GR.applica(L, s, az), b = R.applicaRif(r, az);
      azioniProvate++;
      assert.strictEqual(a === null, b === null, 'validità di ' + az + ' in ' + mappa.join('/'));
      if (!a) continue;
      valide++; if (a.tipo === 'gradino') ladder++;
      assert.strictEqual(GR.chiave(a.S), R.chiaveRif(b), 'risultato di ' + az + ' in ' + mappa.join('/'));
      // invarianti
      const T = a.S; const occ = new Set();
      for (const q of [T.p].concat(T.b)) { assert.ok(!R.solido(q[0], q[1]), 'dentro una parete'); const k = q.join(','); assert.ok(!occ.has(k), 'due elementi nella stessa cella'); occ.add(k); }
      assert.strictEqual(GR.chiave(GR.assesta(L, T).S), GR.chiave(T), 'lo stato non è assestato');        // assestare di nuovo non cambia niente
      assert.strictEqual(a.passi[a.passi.length - 1] === T || GR.chiave(a.passi[a.passi.length - 1]) === GR.chiave(T), true);
      assert.strictEqual(GR.chiave(GR.applica(L, s, az).S), GR.chiave(T), 'determinismo');
      s = T; r = b; storia.push(T);
    }
    // annulla: tornando indietro per la storia si ritrova ogni stato (gli stati sono immutabili)
    for (let i = storia.length - 1; i > 0; i--) assert.notStrictEqual(storia[i], storia[i - 1]);
  }
  assert.ok(valide > 3000 && ladder > 50, 'il fuzz deve toccare abbastanza azioni e gradini: ' + valide + '/' + ladder);
  bene(`${stanzeProvate} stanze a caso, ${azioniProvate} azioni (${valide} valide, ${ladder} gradini): motore = riferimento, stati assestati, niente sovrapposizioni, determinismo`);
}

/* ---------- 5. solver contro una BFS scritta in modo indipendente ---------- */
{
  let confrontati = 0, risolti = 0;
  for (let t = 0; t < 120; t++) {
    const mappa0 = stanza(6 + ri(3), 5 + ri(3), .2 + rnd() * .15, ri(3));
    if (!mappa0) continue;
    const { L, S } = GR.carica({ id: 'b' + t, mappa: mappa0 });
    const S0 = GR.assesta(L, S).S;
    const mm = mappa0.map(r => r.replace(/[@B]/g, '.')); const put = (x, y, c) => { mm[y] = mm[y].slice(0, x) + c + mm[y].slice(x + 1); };
    put(S0.p[0], S0.p[1], '@'); S0.b.forEach(q => put(q[0], q[1], 'B'));
    if (!mm.join('').includes('E')) continue;
    const def = { id: 'b' + t, mappa: mm };
    if (GR.valida(def).length) continue;
    const mio = risolvi(def, 5e4);
    if (mio.troppi) continue;
    // BFS indipendente sul riferimento
    const R = rif(mm), exit = (() => { for (let y = 0; y < mm.length; y++) { const x = mm[y].indexOf('E'); if (x >= 0) return { x, y }; } })();
    const st0 = R.assestaRif(R.inizio('giu'));
    const vistiR = new Set([R.chiaveRif(st0)]); let fr = [st0], d = 0, trovato = null;
    const vince = st => st.p.x === exit.x && st.p.y === exit.y;
    if (vince(st0)) trovato = 0;
    while (trovato == null && fr.length && d < 40) {
      d++; const nx = [];
      for (const st of fr) for (const az of GR.AZIONI) {
        const n = R.applicaRif(st, az); if (!n) continue;
        const k = R.chiaveRif(n); if (vistiR.has(k)) continue; vistiR.add(k); nx.push(n);
        if (vince(n)) trovato = d;
      }
      fr = nx;
    }
    assert.strictEqual(mio.minimo, trovato, 'minimo di azioni diverso in ' + mm.join('/'));
    confrontati++; if (trovato != null) risolti++;
    if (mio.minimo != null) {         // il percorso del solver, rigiocato, vince davvero e ha la lunghezza del minimo
      let T = S0; const { L: L2, S: S2 } = GR.carica(def); T = GR.assesta(L2, S2).S;
      for (const a of mio.percorso) T = GR.applica(L2, T, a).S;
      assert.ok(GR.vinto(L2, T)); assert.strictEqual(mio.percorso.length, mio.minimo);
    }
  }
  assert.ok(confrontati >= 80 && risolti >= 20, 'pochi casi: ' + confrontati + '/' + risolti);
  bene(`solver contro BFS indipendente su ${confrontati} stanze (${risolti} risolvibili): stesso minimo e percorso rigiocato vincente`);
}

/* ---------- 6. i livelli veri ---------- */
{
  assert.ok(LIVELLI.length >= 6);
  const ids = new Set(), capitoli = new Set(CAPITOLI.map(c => c.id)); assert.strictEqual(capitoli.size, CAPITOLI.length);
  for (const def of LIVELLI) {
    assert.ok(!ids.has(def.id), 'id doppio ' + def.id); ids.add(def.id);
    assert.ok(capitoli.has(def.capitolo), 'capitolo sconosciuto in ' + def.id);
    assert.deepStrictEqual(GR.valida(def), [], 'livello non valido: ' + def.id);
    const r = risolvi(def);
    assert.notStrictEqual(r.minimo, null, def.id + ' non si risolve');
    // il percorso trovato, rigiocato con il riferimento scritto da zero, porta davvero all'uscita
    const R = rif(def.mappa); let st = R.assestaRif(R.inizio(def.gravita || 'giu'));
    for (const a of r.percorso) { st = R.applicaRif(st, a); assert.ok(st, def.id + ': azione non valida nel riferimento'); }
    const ex = def.mappa.map((row, y) => [row.indexOf('E'), y]).find(q => q[0] >= 0);
    assert.ok(st.p.x === ex[0] && st.p.y === ex[1], def.id + ': il riferimento non arriva all’uscita');
    assert.ok(r.minimo >= 1, def.id);
  }
  bene(`${LIVELLI.length} livelli: id unici, capitoli noti, mappe valide, tutti risolvibili e la soluzione regge anche col riferimento`);
}

console.log(`\n${ok} prove passate`);
