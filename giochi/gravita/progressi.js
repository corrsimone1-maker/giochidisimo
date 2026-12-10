/* GRAVITÀ: progressi in comune tra la parte 2D e quella 3D (self.GRPROG).
   gds-gravita-storico  { v: 1, t: { idLivello: { m, f } } }   m = meno rotazioni con cui è stato risolto, f = firma
   del livello (mappa o strati, e budget): se un livello cambia, il record vecchio non vale più. Resta sempre.
   Gli id del 2D (mondo-.., materia-.., limite-..) e del 3D (d3-..) non si ripetono. */
(function (root) {
  'use strict';
  const K = 'gds-gravita-storico';
  const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const firma = def => fnv(def.mappa ? def.mappa.join('/') + '|' + (def.gravita || 'giu') + '|' + def.rotazioni
    : def.strati.map(s => s.join('/')).join('|') + '|' + def.budget);
  function storico() { let s = null; try { s = JSON.parse(localStorage.getItem(K)); } catch (e) {} return s && s.v === 1 && s.t ? s : { v: 1, t: {} }; }
  function record(def) { const e = storico().t[def.id]; return e && e.f === firma(def) ? e.m : null; }
  function salva(def, n) {
    const s = storico(), prima = record(def);
    if (prima != null && prima <= n) return false;
    s.t[def.id] = { m: n, f: firma(def) };
    try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) {}
    return true;
  }
  /* Ogni capitolo è aperto dall'inizio; dentro il capitolo un livello si apre risolvendo quello prima.
     Un livello già risolto resta aperto anche se nel frattempo ne sono comparsi di nuovi davanti. */
  const aperto = (lista, i) => i === 0 || lista[i - 1].capitolo !== lista[i].capitolo || record(lista[i - 1]) != null || record(lista[i]) != null;
  root.GRPROG = { K, firma, storico, record, salva, aperto };
})(typeof self !== 'undefined' ? self : this);
