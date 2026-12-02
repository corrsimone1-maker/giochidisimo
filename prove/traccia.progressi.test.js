// Prove dei riconoscimenti di Traccia sulla home: node prove/traccia.progressi.test.js
// (giochi/traccia/progressi.js). Usa le soluzioni di tutte le tavole di strumenti/traccia-soluzioni/soluzioni.json
// e le ricontrolla col motore vero: i riconoscimenti devono comparire quando si finisce e sparire se arrivano livelli.
const assert = require('assert');
const fs = require('fs');
const TR = require('../giochi/traccia/motore.js');
const P = require('../giochi/traccia/progressi.js');
const self = {}; eval(fs.readFileSync(__dirname + '/../giochi/traccia/tavole.js', 'utf8'));
const AREE = self.TRACCIA_AREE;
const SOL = JSON.parse(fs.readFileSync(__dirname + '/../strumenti/traccia-soluzioni/soluzioni.json', 'utf8'));
let ok = 0; const bene = m => { ok++; console.log('ok  ', m); };

const tutte = AREE.flatMap(a => a.tavole.map(t => ({ a, t })));
const copia = o => JSON.parse(JSON.stringify(o));
// storico con quello che si vuole: pieno(x) dà le soluzioni da salvare per la tavola x
const storico = pieno => { const t = {}; for (const { a, t: tv } of tutte) { const s = pieno({ a, t: tv }); if (s && s.length) t[tv.id] = s; } return { v: 1, t }; };
const una = x => SOL[x.t.id].soluzioni.slice(0, 1);
const tutteLeSol = x => SOL[x.t.id].soluzioni.slice();
const normale = x => x.a.tipo !== 'segreto';
const liv = (aree, st) => P.verifica(aree, TR, st);

// 0. i dati di partenza sono coerenti con le tavole
assert.strictEqual(tutte.length, Object.keys(SOL).length); bene('soluzioni.json ha tutte le tavole (' + tutte.length + ')');
for (const { t } of tutte) assert.ok(SOL[t.id].soluzioni.length >= (t.stella || 1), t.id);
bene('ogni tavola ha almeno una soluzione (le stellate tutte le loro)');
const stelle = tutte.filter(x => x.t.stella); assert.ok(stelle.length >= 1 && stelle.every(x => normale(x)));
bene('le stelle stanno nelle aree normali: ' + stelle.length);

// 1. senza progressi, o con progressi a metà: niente
assert.strictEqual(liv(AREE, { v: 1, t: {} }), 0); assert.strictEqual(liv(AREE, null), 0); assert.strictEqual(liv(AREE, {}), 0);
bene('storico vuoto, mancante o strano: 0');
assert.strictEqual(liv(AREE, storico(x => una(x).slice(0, normale(x) && x.t.id !== 'f1' ? 1 : 0))), 0);
bene('manca una sola tavola normale: 0');

// 2. tutte le tavole normali, una soluzione a testa (anche quelle con la stella, ma una sola): bordo oro
const soloNormali = storico(x => normale(x) ? una(x) : []);
assert.strictEqual(liv(AREE, soloNormali), 1); assert.strictEqual(P.candidato(AREE, soloNormali), 1);
bene('tutte le tavole normali, senza stelle né Segreto: oro (1)');

// 3. tutte le stelle ma niente Segreto, oppure Segreto senza stelle: ancora oro
assert.strictEqual(liv(AREE, storico(x => normale(x) ? tutteLeSol(x) : [])), 1);
bene('tutte le stelle ma senza Segreto: oro (1)');
const unaStellaMeno = storico(x => normale(x) ? (x.t.id === stelle[0].t.id ? una(x) : tutteLeSol(x)) : una(x));
assert.strictEqual(liv(AREE, unaStellaMeno), 1);
bene('Segreto fatto ma una stella a metà: oro (1)');
const segretoMeno = storico(x => normale(x) ? tutteLeSol(x) : (x.t.id === 'x3' ? [] : una(x)));
assert.strictEqual(liv(AREE, segretoMeno), 1);
bene('stelle fatte ma una tavola del Segreto no: oro (1)');

// 4. tutto: dark matter
const tutto = storico(x => tutteLeSol(x));
assert.strictEqual(liv(AREE, tutto), 2); assert.strictEqual(P.candidato(AREE, tutto), 2);
bene('tutte le tavole, tutte le stelle, tutto il Segreto: dark matter (2)');

// 5. le soluzioni doppie o sbagliate non contano
const doppie = copia(tutto); for (const id of stelle.map(x => x.t.id)) doppie.t[id] = [doppie.t[id][0], doppie.t[id][0]];
assert.strictEqual(liv(AREE, doppie), 1); bene('la stessa soluzione ripetuta non vale come due: oro (1)');
const brutte = copia(tutto); brutte.t[stelle[0].t.id] = [brutte.t[stelle[0].t.id][0], 'UUUUUUUUUUUU'];
assert.strictEqual(liv(AREE, brutte), 1); bene('una linea che non risolve non vale: oro (1)');
const stringa = copia(tutto); stringa.t.f1 = ['xyz']; stringa.t.f2 = [42];
assert.strictEqual(liv(AREE, stringa), 0); bene('stringhe senza senso: nessun riconoscimento');
assert.strictEqual(P.candidato(AREE, brutte), 2); // la stima veloce non guarda il motore: è sempre ≥ del vero
assert.ok(P.candidato(AREE, brutte) >= liv(AREE, brutte)); bene('la stima veloce non è mai più bassa del conto vero');

// 6. se un giorno si aggiungono livelli, tutto sparisce
const piu = copia(AREE);
piu.find(a => a.id === 'frecce').tavole.push({ id: 'f-nuova', w: 2, h: 2, sup: 'piano', start: [0, 0], end: [2, 2], endDir: 'down', gaps: [], s: {} });
assert.strictEqual(liv(piu, tutto), 0); assert.strictEqual(P.candidato(piu, tutto), 0);
bene('una tavola normale nuova: dark matter e oro spariscono (0)');
const piuSegreto = copia(AREE);
piuSegreto.find(a => a.tipo === 'segreto').tavole.push({ id: 'x-nuova', w: 2, h: 2, sup: 'piano', start: [0, 0], end: [2, 2], endDir: 'down', gaps: [], s: {} });
assert.strictEqual(liv(piuSegreto, tutto), 1); assert.strictEqual(liv(piuSegreto, soloNormali), 1);
bene('una tavola nuova nel Segreto: resta l’oro, la dark matter sparisce (1)');
const piuStella = copia(AREE);
const sx = piuStella.flatMap(a => a.tavole).find(t => t.stella); sx.stella += 1;
assert.strictEqual(liv(piuStella, tutto), 1); bene('una soluzione in più per una stella: la dark matter sparisce (1)');
const piuArea = copia(AREE); piuArea.push({ id: 'nuova', nome: 'Nuova', tipo: 'regola', tavole: [{ id: 'n1', w: 2, h: 2, sup: 'piano', start: [0, 0], end: [2, 2], endDir: 'down', gaps: [], s: {} }] });
assert.strictEqual(liv(piuArea, tutto), 0); bene('un’area nuova: tutto sparisce (0)');

// 7. una tavola cambiata (la linea salvata non regge più) fa sparire il riconoscimento
// (f1 si risolve con URRU: da (0,2) su a (0,1), poi a destra fino a (2,1) e su all'uscita; chiudo il passaggio (0,1)–(1,1))
const cambiata = copia(AREE); const f1 = cambiata[0].tavole[0]; assert.strictEqual(f1.id, 'f1'); f1.gaps.push([0, 1, 1, 1]);
assert.strictEqual(liv(AREE, storico(x => x.t.id === 'f1' ? ['URRU'] : una(x))), 1);
assert.strictEqual(liv(cambiata, storico(x => x.t.id === 'f1' ? ['URRU'] : una(x))), 0);
assert.strictEqual(liv(cambiata, tutto), 0); bene('una tavola modificata: la vecchia soluzione non vale più (0)');

// 8. AREE vuote o senza tavole non danno mai niente
assert.strictEqual(P.livello([], () => 5), 0); assert.strictEqual(P.livello(null, () => 5), 0);
bene('nessuna tavola: 0');

console.log(`\n${ok} prove passate`);
