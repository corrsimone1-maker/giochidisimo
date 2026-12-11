/* =====================================================================
   GRAVITÀ 3D — aiuto («Indizio»): da QUALUNQUE stato, il minimo di rotazioni (cambi di gravità) che servono ancora.
   Come ../gravita/solver.js: ricerca a strati, camminare non costa niente (passi a piedi in ampiezza, quindi i più corti).
   Il budget non entra nel calcolo (nel 3D `applica` non lo guarda): si confronta dopo.
   GRSOL3.aiuto(L, S) → null se non si vince più, altrimenti
     { minimo, percorso: ['m:dx', 'g:av', …], rot: 'g:…' | null, qui: [x, y, z], ora: bool, stati }
   ===================================================================== */
(function (root) {
  'use strict';
  const GR3 = root.GR3 || (typeof require !== 'undefined' ? require('./motore3d.js') : null);
  const PASSI = ['m:sx', 'm:dx', 'm:av', 'm:ind'], ROT = ['g:sx', 'g:dx', 'g:av', 'g:ind'];

  function cerca(L, S0, { maxRot = 24, tetto = 4e5 } = {}) {
    const visto = new Map([[GR3.chiave(S0), { S: S0, padre: null, az: null }]]);
    const finale = key => {
      const percorso = []; let k = key;
      for (let e = visto.get(k); e.padre !== null; e = visto.get(k)) { percorso.push(e.az); k = e.padre; }
      return percorso.reverse();
    };
    let fronte = [S0];
    for (let k = 0; k <= maxRot; k++) {
      const strato = fronte.slice();
      for (let i = 0; i < strato.length; i++) {
        const A = strato[i], kA = GR3.chiave(A);
        if (GR3.vinto(L, A)) return { minimo: k, percorso: finale(kA), stati: visto.size };
        for (const az of PASSI) {
          const r = GR3.applica(L, A, az);
          if (!r || r.morto) continue;
          const kk = GR3.chiave(r.S);
          if (visto.has(kk)) continue;
          visto.set(kk, { S: r.S, padre: kA, az }); strato.push(r.S);
          if (visto.size > tetto) return null;
        }
      }
      const prossimo = [];
      for (const A of strato) {
        const kA = GR3.chiave(A);
        for (const az of ROT) {
          const r = GR3.applica(L, A, az);
          if (!r || r.morto) continue;
          const kk = GR3.chiave(r.S);
          if (visto.has(kk)) continue;
          visto.set(kk, { S: r.S, padre: kA, az }); prossimo.push(r.S);
        }
      }
      if (!prossimo.length) return null;
      fronte = prossimo;
    }
    return null;
  }

  function aiuto(L, S, opz) {
    const r = cerca(L, S, opz);
    if (!r) return null;
    let T = S, passi = 0, rot = null;
    for (const az of r.percorso) {
      if (az[0] === 'g') { rot = az; break; }
      T = GR3.applica(L, T, az).S; passi++;
    }
    return { minimo: r.minimo, percorso: r.percorso, rot, qui: T.p.slice(), ora: passi === 0, stati: r.stati };
  }

  const GRSOL3 = { cerca, aiuto };
  if (typeof module !== 'undefined' && module.exports) module.exports = GRSOL3;
  root.GRSOL3 = GRSOL3;
})(typeof self !== 'undefined' ? self : this);
