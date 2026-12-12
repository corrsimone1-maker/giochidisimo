/* GRAVITÀ: progressi in comune tra la parte 2D e quella 3D (self.GRPROG). Lo usa anche la home, per il diamante e la dark matter.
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
  /* Il primo livello ancora da risolvere (e aperto) dopo il numero i, ricominciando dall'inizio; -1 se non ce ne sono.
     Con i = −1 parte dal primo. */
  function prossimo(lista, i) {
    for (let k = 1; k <= lista.length; k++) { const j = (i + k) % lista.length; if (record(lista[j]) == null && aperto(lista, j)) return j; }
    return -1;
  }
  /* Il gioco è finito (diamante) quando ogni livello di tutte le liste ha il suo record. Si ricalcola sempre dai livelli
     di adesso: se ne arrivano di nuovi (o uno cambia) il diamante sparisce finché non si risolvono. */
  const completo = (...liste) => liste.every(l => !!l && l.length > 0 && l.every(def => record(def) != null));
  /* La dark matter: in più, ogni livello è stato risolto col minimo di rotazioni. `minimi` è GRAVITA_MINIMI (minimi.js): vale solo la
     voce con la firma del livello di adesso, quindi un livello cambiato o nuovo, senza minimo aggiornato, toglie la dark matter. */
  const minimoValido = (minimi, def) => { const e = minimi && minimi[def.id]; return e && e.f === firma(def) && typeof e.m === 'number' ? e.m : null; };
  const perfetto = (minimi, ...liste) => completo(...liste) && liste.every(l => l.every(def => { const m = minimoValido(minimi, def); return m != null && record(def) <= m; }));
  /* Il diamante, disegnato a facce (colore = currentColor sul contorno). */
  const GEMMA = '<svg class="gemma" viewBox="0 0 32 28" aria-hidden="true"><path d="M7 2h18l6 8-15 17L1 10z" fill="#BDEBFF"/><path d="M7 2 1 10h9z" fill="#E9F9FF"/><path d="M7 2l3 8 6-8z" fill="#FFFFFF"/><path d="M16 2l6 8 3-8z" fill="#C9C6FF"/><path d="M25 2l6 8h-9z" fill="#8FD6F4"/><path d="M10 10l6-8 6 8z" fill="#A9E4FA"/><path d="M1 10h9l6 17z" fill="#7FCBEB"/><path d="M10 10h12L16 27z" fill="#D9F5FF"/><path d="M22 10h9L16 27z" fill="#9C9AF0"/><path d="M7 2h18l6 8-15 17L1 10zM1 10h30M7 2l3 8 6 17 6-17 3-8M10 10l6-8 6 8" fill="none" stroke="currentColor" stroke-width=".7" stroke-linejoin="round"/></svg>';
  root.GRPROG = { K, firma, storico, record, salva, aperto, prossimo, completo, minimoValido, perfetto, GEMMA };
})(typeof self !== 'undefined' ? self : this);
