/* Prove di Wavelength senza pagina: node prove/wavelength.test.js */
const assert = require('node:assert');
global.self = {};
require('../giochi/wavelength/carte.js');
const WL = require('../giochi/wavelength/motore.js');
const CARTE = self.WAVELENGTH_CARTE;
const rand = n => Math.floor(Math.random() * n);
let gruppi = 0;
const prova = (nome, f) => { f(); gruppi++; console.log('ok  ', nome); };

prova('carte: due estremi diversi, apostrofi tipografici, niente doppioni', () => {
  const viste = new Set();
  for (const c of CARTE) {
    assert.ok(Array.isArray(c) && c.length === 2 && c.every(t => typeof t === 'string' && t.trim() === t && t && !t.includes("'")), String(c));
    assert.notEqual(c[0].toLowerCase(), c[1].toLowerCase());
    const k = c.map(t => t.toLowerCase()).sort().join('|');
    assert.ok(!viste.has(k), 'doppia: ' + k); viste.add(k);
  }
  assert.ok(CARTE.length >= 100);
});

prova('pesca: tutte le carte escono prima che una si ripeta', () => {
  const usate = [], uscite = new Set();
  for (let i = 0; i < CARTE.length; i++) uscite.add(WL.chiave(WL.pesca(CARTE, usate, rand)));
  assert.equal(uscite.size, CARTE.length);
  WL.pesca(CARTE, usate, rand);
  assert.equal(usate.length, 1, 'finito il mazzo si ricomincia');
});

prova('punti: spicchi 2, 3, 4, 3, 2 e sul confine vale il più alto', () => {
  const W = WL.SPICCHIO;
  for (const c of [4, 37.3, 90, 176]) for (const s of [-1, 1]) {
    const p = d => WL.punti(c + s * d, c);
    assert.deepEqual([0, W * .5, W * .5 + .1, W * 1.5, W * 1.5 + .1, W * 2.5, W * 2.5 + .1].map(p), [4, 4, 3, 3, 2, 2, 0]);
    assert.equal(WL.punti(c, c, true), 3, 'in cooperativa il centro vale 3');
  }
});

prova('il centro estratto sta sempre tra 4 e 176', () => {
  assert.equal(WL.centroCasuale(() => 0), WL.MIN);
  assert.equal(WL.centroCasuale(n => n - 1), WL.MAX);
});

const finoAllaMira = S => { assert.ok(WL.gira(S, rand)); assert.ok(WL.guarda(S)); assert.ok(WL.indizioDato(S)); };
function turno(S, centro, ago, lato) {
  finoAllaMira(S);
  S.centro = centro; WL.muovi(S, ago);
  if (S.modo === 'squadre') { assert.ok(WL.conferma(S)); assert.ok(WL.scegliLato(S, lato)); }
  assert.ok(WL.scopri(S));
}
const squadre = (turnoDi, punti) => Object.assign(WL.nuova('squadre', rand), { turno: turnoDi, punti: punti.slice() });

prova('partita a squadre: chi parte secondo ha 1 punto; fasi nell’ordine giusto', () => {
  for (let i = 0; i < 40; i++) { const S = WL.nuova('squadre', rand); assert.equal(S.punti[S.turno], 0); assert.equal(S.punti[1 - S.turno], 1); }
  const S = WL.nuova('squadre', rand);
  assert.equal(WL.indizioDato(S), false); assert.equal(WL.scopri(S), false); assert.equal(WL.muovi(S, 10), false);
  WL.gira(S, rand); assert.equal(WL.indizioDato(S), false, 'prima bisogna guardare');
  assert.ok(WL.gira(S, rand), 'si può rigirare prima di guardare');
  WL.guarda(S); const c = S.centro;
  assert.equal(WL.gira(S, rand), false, 'dopo aver guardato no'); assert.equal(S.centro, c);
});

prova('sinistra o destra: 1 punto agli avversari, mai se si fa 4', () => {
  let S = squadre(0, [0, 1]); turno(S, 100, 90, 1);
  assert.deepEqual(S.punti, [3, 2]);
  S = squadre(0, [0, 1]); turno(S, 100, 90, -1); assert.deepEqual(S.punti, [3, 1]);
  S = squadre(1, [1, 0]); turno(S, 90, 91, -1); assert.deepEqual(S.punti, [1, 4], 'centro pieno: niente agli avversari');
});

prova('rimonta: chi fa 4 ed è ancora indietro rigioca', () => {
  const S = squadre(0, [0, 6]); turno(S, 90, 90, 1);
  assert.equal(S.esito.rimonta, true); WL.prossimo(S); assert.equal(S.turno, 0);
  turno(S, 90, 90, 1); assert.equal(S.esito.rimonta, false, 'raggiunta la parità non più'); WL.prossimo(S); assert.equal(S.turno, 1);
});

prova('vittoria a 10, anche con il punto degli avversari; parità e spareggio', () => {
  let S = squadre(0, [7, 3]); turno(S, 100, 90, -1);
  assert.equal(S.finita, true); assert.equal(S.vince, 0); assert.equal(WL.prossimo(S), false);
  S = squadre(0, [2, 9]); turno(S, 20, 90, -1); assert.equal(S.vince, 1, 'il punto di «sinistra» porta a 10');
  S = squadre(0, [7, 9]); turno(S, 100, 90, 1);
  assert.equal(S.finita, false); assert.deepEqual(S.punti, [10, 10]); assert.ok(S.spareggio);
  WL.prossimo(S); assert.equal(S.turno, 1);
  turno(S, 90, 90, 1); assert.equal(S.finita, false, 'serve un turno a testa'); WL.prossimo(S);
  turno(S, 90, 90, 1); assert.equal(S.finita, false, 'pari anche lo spareggio'); assert.deepEqual(S.spareggio, { fatti: 0, punti: [0, 0] });
  WL.prossimo(S); turno(S, 100, 90, -1); WL.prossimo(S); turno(S, 20, 90, 1);
  assert.equal(S.finita, true); assert.equal(S.vince, S.spareggio.punti[0] > S.spareggio.punti[1] ? 0 : 1);
});

prova('cooperativa: 7 carte, il centro vale 3 e ne aggiunge una', () => {
  const S = WL.nuova('coop', rand);
  turno(S, 90, 90); assert.deepEqual(S.coop, { restanti: 7, punti: 3 }); WL.prossimo(S);
  turno(S, 100, 90); assert.deepEqual(S.coop, { restanti: 6, punti: 6 }, 'lo spicchio da 3 accanto non dà la carta'); WL.prossimo(S);
  for (let i = 0; i < 6; i++) { turno(S, 176, 4); if (i < 5) WL.prossimo(S); }
  assert.equal(S.finita, true); assert.equal(S.coop.restanti, 0);
  assert.equal(WL.giudizio(0), 'Pianeti diversi'); assert.equal(WL.giudizio(16), 'Vinto!'); assert.equal(WL.giudizio(40), 'Una mente sola');
});

prova('2000 partite a caso: finiscono tutte e lo stato resta valido', () => {
  for (let i = 0; i < 2000; i++) {
    const S = WL.nuova(i % 2 ? 'coop' : 'squadre', rand);
    let n = 0;
    while (!S.finita) {
      turno(S, WL.centroCasuale(rand), rand(181), rand(2) ? 1 : -1);
      assert.ok(WL.valida(JSON.parse(JSON.stringify(S))));
      if (!S.finita) assert.ok(WL.prossimo(S));
      assert.ok(++n < 2000);
    }
  }
  for (const rotta of [null, {}, { v: 1 }, Object.assign(WL.nuova('squadre', rand), { fase: 'mira' }), Object.assign(WL.nuova('coop', rand), { punti: 'x' })])
    assert.equal(WL.valida(rotta), false);
});

console.log(`\n${gruppi} gruppi di prove passati`);
