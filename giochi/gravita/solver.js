/* =====================================================================
   GRAVITÀ — aiuto («Indizio»): da QUALUNQUE stato, il minimo di rotazioni che servono ancora a vincere.
   Serve alla pagina (tasto «Indizio») e alle prove. Camminare non costa niente, ruotare sì: la ricerca è a strati
   (strato k = stati raggiunti con k rotazioni e passi a piedi qualunque, in ampiezza, quindi a piedi si va per la via
   più corta). Il budget del livello non entra nel calcolo: si confronta dopo (rimaste = budget − S.r).
   GRSOL.aiuto(L, S) → null se non si vince più (o la ricerca è troppo grande), altrimenti
     { minimo, percorso: ['m:+', 'r:-', …], rot: 'r:+' | 'r:-' | null, qui: [x, y], ora: bool, stati }
     minimo  rotazioni che mancano; percorso  azioni da fare (passi compresi);
     rot     la prossima rotazione (null se da qui basta camminare fino all'uscita);
     qui     la cella in cui conviene trovarsi prima di quella rotazione (o l'uscita, se rot è null);
     ora     vero se ci si è già.
   ===================================================================== */
(function (root) {
  'use strict';
  const GR = root.GR || (typeof require !== 'undefined' ? require('./motore.js') : null);
  const PASSI = ['m:-', 'm:+'], ROT = ['r:-', 'r:+'];

  function cerca(L0, S0, { maxRot = 24, tetto = 3e5 } = {}) {
    const L = Object.assign({}, L0, { budget: null });
    const k0 = GR.chiave(S0), visto = new Map([[k0, { S: S0, padre: null, az: null }]]);
    const finale = key => {
      const percorso = []; let k = key;
      for (let e = visto.get(k); e.padre !== null; e = visto.get(k)) { percorso.push(e.az); k = e.padre; }
      return percorso.reverse();
    };
    let fronte = [S0];
    for (let k = 0; k <= maxRot; k++) {
      // chiusura a piedi dello strato (ampiezza: i passi a piedi sono i più corti)
      const strato = fronte.slice();
      for (let i = 0; i < strato.length; i++) {
        const A = strato[i], kA = GR.chiave(A);
        if (GR.vinto(L, A)) return { minimo: k, percorso: finale(kA), stati: visto.size };
        for (const az of PASSI) {
          const r = GR.applica(L, A, az);
          if (!r || r.morte) continue;
          const kk = GR.chiave(r.S);
          if (visto.has(kk)) continue;
          visto.set(kk, { S: r.S, padre: kA, az }); strato.push(r.S);
          if (visto.size > tetto) return null;
        }
      }
      const prossimo = [];
      for (const A of strato) {
        const kA = GR.chiave(A);
        for (const az of ROT) {
          const r = GR.applica(L, A, az);
          if (!r || r.morte) continue;
          const kk = GR.chiave(r.S);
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
    const Lb = Object.assign({}, L, { budget: null });
    let T = S, passi = 0, rot = null;
    for (const az of r.percorso) {
      if (az[0] === 'r') { rot = az; break; }
      T = GR.applica(Lb, T, az).S; passi++;
    }
    return { minimo: r.minimo, percorso: r.percorso, rot, qui: T.p.slice(), ora: passi === 0, stati: r.stati };
  }

  const GRSOL = { cerca, aiuto };
  if (typeof module !== 'undefined' && module.exports) module.exports = GRSOL;
  root.GRSOL = GRSOL;
})(typeof self !== 'undefined' ? self : this);
