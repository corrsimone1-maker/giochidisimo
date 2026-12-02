/* =====================================================================
   TRACCIA: a che punto è chi gioca, per i riconoscimenti sulla home.
   Lo legge la home (index.html) per il rettangolo di Traccia; la pagina
   del gioco ha le sue funzioni e non usa questo file.

   livello(AREE, conta)  →  0, 1 o 2, dove conta(tavola) dice quante
   soluzioni diverse di quella tavola sono state trovate:
     0  niente         non tutte le tavole normali sono risolte
     1  bordo oro      risolte tutte le tavole delle aree normali
                       (le stelle e il Segreto non contano)
     2  dark matter    in più: tutte le stelle (ogni tavola con `stella`
                       ha tutte le sue soluzioni) e tutte le tavole del Segreto
   Si ricalcola ogni volta dalle tavole di tavole.js: se si aggiunge
   una tavola, o una stella, chi ha già finito torna al livello giusto
   (cioè perde dark matter o oro) finché non la risolve.

   candidato(AREE, st)    stima veloce dalle sole stringhe salvate, senza
                          motore: non è mai più bassa del vero.
   verifica(AREE, TR, st) il conto vero: rifà ogni linea col motore, come
                          fa la pagina di Traccia, e scarta quelle che non
                          reggono più (tavola cambiata).
   st è il contenuto di gds-traccia-storico: { v: 1, t: { id: ['RRUL…'] } }.
   ===================================================================== */
(function (root) {
  'use strict';
  const DIR = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };

  function livello(AREE, conta) {
    let normali = true, tutto = true, quante = 0;
    for (const a of AREE || []) {
      for (const t of a.tavole || []) {
        quante++;
        const n = conta(t);
        if (n < 1) { tutto = false; if (a.tipo !== 'segreto') normali = false; }
        else if (t.stella && n < t.stella) tutto = false;
      }
    }
    if (!quante || !normali) return 0;
    return tutto ? 2 : 1;
  }

  const stringhe = (st, id) => (st && st.t && Array.isArray(st.t[id]) ? st.t[id] : []);

  function candidato(AREE, st) {
    return livello(AREE, t => new Set(stringhe(st, t.id).filter(s => typeof s === 'string' && /^[UDLR]+$/.test(s))).size);
  }

  /* La stessa verifica di rifai() nella pagina: la linea deve riuscire passo per passo,
     essere valida e rispettare tutte le regole. Restituisce la chiave dell'insieme di lati. */
  function rifai(TR, G, p, str) {
    if (typeof str !== 'string' || !/^[UDLR]+$/.test(str)) return null;
    let r = p.start.slice();
    const vs = [G.start], es = [];
    for (const ch of str) {
      const st = TR.passo(G, r, DIR[ch]);
      if (!st) return null;
      vs.push(st.v); es.push(st.e); r = st.b;
    }
    const cammino = { vs, es };
    if (!TR.valido(p, cammino) || !TR.controlla(p, cammino).ok) return null;
    return TR.chiave(es);
  }

  function verifica(AREE, TR, st) {
    const conto = {};
    for (const a of AREE || []) {
      for (const t of a.tavole || []) {
        const lista = stringhe(st, t.id);
        if (!lista.length) { conto[t.id] = 0; continue; }
        let G; try { G = TR.grafo(t); } catch (e) { conto[t.id] = 0; continue; }
        const chiavi = new Set();
        for (const s of lista) { let k = null; try { k = rifai(TR, G, t, s); } catch (e) { k = null; } if (k != null) chiavi.add(k); }
        conto[t.id] = chiavi.size;
      }
    }
    return livello(AREE, t => conto[t.id] || 0);
  }

  const API = { livello, candidato, verifica };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.TRACCIA_PROGRESSI = API;
})(typeof self !== 'undefined' ? self : this);
