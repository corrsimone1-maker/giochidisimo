// GRAVITÀ: scrive giochi/gravita/minimi.js, il minimo di rotazioni di ogni livello (piano e 3D), calcolato col solver
// dallo stato iniziale. Serve alla dark matter della home (tutti i livelli col minimo) e al «perfetto» dell'elenco.
// Ogni voce porta anche la firma del livello: se un livello cambia, il suo minimo vecchio non vale più (e la dark matter
// sparisce finché non si rilancia questo file). Uso: node strumenti/gravita-minimi.js   (poi node prove/gravita.test.js)
const fs = require('fs'), path = require('path');
const R = p => path.join(__dirname, '..', p);
const GR = require(R('giochi/gravita/motore.js')), SOL = require(R('giochi/gravita/solver.js'));
const GR3 = require(R('giochi/gravita3d/motore3d.js')), SOL3 = require(R('giochi/gravita3d/solver3d.js'));
function carica(file) { const self = {}; (function () { eval(fs.readFileSync(R(file), 'utf8')); }).call(self); return self; }
const prog = (() => { const self = {}; eval(fs.readFileSync(R('giochi/gravita/progressi.js'), 'utf8')); return self.GRPROG; })();
const L2 = carica('giochi/gravita/livelli.js').GRAVITA_LIVELLI, L3 = carica('giochi/gravita3d/livelli3d.js').GRAVITA3D_LIVELLI;

function calcola() {
  const t = {};
  for (const def of L2) { const { L, S } = GR.carica(def), a = SOL.aiuto(L, GR.assesta(L, S).S); if (!a) throw new Error(def.id + ': senza soluzione'); t[def.id] = { m: a.minimo, f: prog.firma(def) }; }
  for (const def of L3) { const L = GR3.carica(def), a = SOL3.aiuto(L, GR3.iniziale(L)); if (!a) throw new Error(def.id + ': senza soluzione'); t[def.id] = { m: a.minimo, f: prog.firma(def) }; }
  return t;
}
const testo = t => '/* GRAVITÀ: il minimo di rotazioni di ogni livello (piano e 3D), con la firma del livello a cui si riferisce.\n' +
  '   Si scrive con `node strumenti/gravita-minimi.js` (non a mano) e la prova controlla che sia aggiornato. Serve alla dark matter\n' +
  '   della home e al «perfetto» dell\'elenco: se un livello cambia (o ne arriva uno nuovo) senza rilanciare lo strumento, quel livello\n' +
  '   non ha un minimo valido e la dark matter sparisce, mai il contrario. */\n' +
  'self.GRAVITA_MINIMI = ' + JSON.stringify(t, null, 1).replace(/\n\s+/g, ' ').replace(/\n}/, ' }') + ';\n';
module.exports = { calcola, testo };
if (require.main === module) { fs.writeFileSync(R('giochi/gravita/minimi.js'), testo(calcola())); console.log('scritto giochi/gravita/minimi.js'); }
