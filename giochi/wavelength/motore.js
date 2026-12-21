/* Wavelength: la logica, senza pagina (self.WL, oppure require da node).
   La scala è il mezzo cerchio: 0 gradi all'estremo sinistro, 180 all'estremo destro.
   Il bersaglio ha cinque spicchi larghi SPICCHIO gradi: 2, 3, 4, 3, 2.

   Stato di una partita:
   { v, modo: 'squadre'|'coop', fase: 'gira'|'indizio'|'mira'|'lato'|'esito', turno: 0|1, punti: [a, b],
     carta: [sinistra, destra] | null, centro: gradi | null, visto, ago, lato: -1|1|null,
     esito: { presi, avversari, rimonta, centro } | null, spareggio: { fatti, punti } | null,
     coop: { restanti, punti }, finita, vince: 0|1|null } */
(function (radice) {
  'use strict';

  const SPICCHIO = 7;
  const MIN = 4, MAX = 176;          // il 4 resta sempre tutto visibile
  const VITTORIA = 10;
  const CARTE_COOP = 7;

  /* rand(n) deve dare un intero uniforme tra 0 e n-1 */
  const centroCasuale = rand => MIN + rand((MAX - MIN) * 10 + 1) / 10;

  /* Sul confine tra due spicchi vale quello più alto */
  function punti(ago, centro, coop) {
    const d = Math.abs(ago - centro) - 1e-9;
    if (d <= SPICCHIO / 2) return coop ? 3 : 4;
    if (d <= SPICCHIO * 1.5) return 3;
    if (d <= SPICCHIO * 2.5) return 2;
    return 0;
  }

  function nuova(modo, rand) {
    const coop = modo === 'coop';
    const turno = coop ? 0 : rand(2);
    const p = [0, 0];
    if (!coop) p[1 - turno] = 1;     // chi gioca per secondo parte con 1 punto
    return { v: 1, modo: coop ? 'coop' : 'squadre', fase: 'gira', turno, punti: p, carta: null, centro: null, visto: false,
      ago: 90, lato: null, esito: null, spareggio: null, coop: { restanti: CARTE_COOP, punti: 0 }, finita: false, vince: null };
  }

  /* La ruota si può rigirare finché nessuno ha guardato */
  function gira(S, rand) {
    if (S.finita || S.visto || (S.fase !== 'gira' && S.fase !== 'indizio')) return false;
    S.centro = centroCasuale(rand);
    S.fase = 'indizio';
    return true;
  }
  function guarda(S) {
    if (S.fase !== 'indizio') return false;
    S.visto = true;
    return true;
  }
  function indizioDato(S) {
    if (S.fase !== 'indizio' || !S.visto) return false;
    S.fase = 'mira'; S.ago = 90;
    return true;
  }
  function muovi(S, ago) {
    if (S.fase !== 'mira' || !Number.isFinite(ago)) return false;
    S.ago = Math.min(180, Math.max(0, ago));
    return true;
  }
  /* A squadre, dopo la lancetta tocca agli avversari dire «sinistra» o «destra» */
  function conferma(S) {
    if (S.fase !== 'mira' || S.modo !== 'squadre') return false;
    S.fase = 'lato'; S.lato = null;
    return true;
  }
  function indietro(S) {
    if (S.fase !== 'lato') return false;
    S.fase = 'mira'; S.lato = null;
    return true;
  }
  function scegliLato(S, lato) {
    if (S.fase !== 'lato' || (lato !== -1 && lato !== 1)) return false;
    S.lato = lato;
    return true;
  }

  function scopri(S) {
    if (S.modo === 'coop') {
      if (S.fase !== 'mira') return false;
      const presi = punti(S.ago, S.centro, true);
      S.coop.punti += presi;
      S.coop.restanti -= 1;
      // anche lo spicchio accanto vale 3: la carta in più la dà solo quello al centro
      const centro = punti(S.ago, S.centro, false) === 4;
      if (centro) S.coop.restanti += 1;
      S.esito = { presi, avversari: 0, rimonta: false, centro };
      S.finita = S.coop.restanti === 0;
      S.fase = 'esito';
      return true;
    }
    if (S.fase !== 'lato' || S.lato === null) return false;
    const t = S.turno, altra = 1 - t;
    const presi = punti(S.ago, S.centro, false);
    const avversari = presi < 4 && Math.sign(S.centro - S.ago) === S.lato ? 1 : 0;
    S.punti[t] += presi;
    S.punti[altra] += avversari;
    let rimonta = false;
    if (S.spareggio) {
      // spareggio: un turno a testa, vince chi in quei due turni ha preso di più
      S.spareggio.fatti += 1;
      S.spareggio.punti[t] += presi;
      S.spareggio.punti[altra] += avversari;
      if (S.spareggio.fatti === 2) {
        const [a, b] = S.spareggio.punti;
        if (a !== b) { S.finita = true; S.vince = a > b ? 0 : 1; }
        else S.spareggio = { fatti: 0, punti: [0, 0] };
      }
    } else if (Math.max(S.punti[0], S.punti[1]) >= VITTORIA) {
      if (S.punti[0] !== S.punti[1]) { S.finita = true; S.vince = S.punti[0] > S.punti[1] ? 0 : 1; }
      else S.spareggio = { fatti: 0, punti: [0, 0] };
    } else {
      rimonta = presi === 4 && S.punti[t] < S.punti[altra];
    }
    S.esito = { presi, avversari, rimonta, centro: presi === 4 };
    S.fase = 'esito';
    return true;
  }

  function prossimo(S) {
    if (S.fase !== 'esito' || S.finita) return false;
    if (S.modo === 'squadre' && !S.esito.rimonta) S.turno = 1 - S.turno;
    Object.assign(S, { fase: 'gira', carta: null, centro: null, visto: false, ago: 90, lato: null, esito: null });
    return true;
  }

  /* Giudizio finale della partita cooperativa */
  const GIUDIZI = [[25, 'Una mente sola'], [22, 'Telepatia'], [19, 'Sulla stessa lunghezza d’onda'], [16, 'Vinto!'],
    [13, 'Ci siamo quasi'], [10, 'Niente male'], [7, 'Qualcosa arriva, ogni tanto'], [4, 'Meglio riparlarne'], [0, 'Pianeti diversi']];
  const giudizio = p => GIUDIZI.find(g => p >= g[0])[1];

  /* Controlla una partita salvata: se non è coerente si butta */
  function valida(S) {
    const intero = n => Number.isInteger(n) && n >= 0;
    if (!S || S.v !== 1 || !['squadre', 'coop'].includes(S.modo)) return false;
    if (!['gira', 'indizio', 'mira', 'lato', 'esito'].includes(S.fase)) return false;
    if (S.turno !== 0 && S.turno !== 1) return false;
    if (!Array.isArray(S.punti) || S.punti.length !== 2 || !S.punti.every(intero)) return false;
    if (!S.coop || !intero(S.coop.restanti) || !intero(S.coop.punti)) return false;
    if (S.carta !== null && !(Array.isArray(S.carta) && S.carta.length === 2 && S.carta.every(t => typeof t === 'string'))) return false;
    if (S.fase !== 'gira' && !(Number.isFinite(S.centro) && S.centro >= MIN && S.centro <= MAX)) return false;
    if (!Number.isFinite(S.ago) || S.ago < 0 || S.ago > 180) return false;
    if (S.fase === 'esito' && !(S.esito && intero(S.esito.presi))) return false;
    return true;
  }

  /* La prossima carta: una a caso tra quelle non ancora uscite (usate = chiavi già viste) */
  const chiave = c => c[0] + '|' + c[1];
  function pesca(carte, usate, rand) {
    let libere = carte.filter(c => !usate.includes(chiave(c)));
    if (!libere.length) { usate.length = 0; libere = carte.slice(); }
    const c = libere[rand(libere.length)];
    usate.push(chiave(c));
    return c.slice();
  }

  const WL = { SPICCHIO, MIN, MAX, VITTORIA, CARTE_COOP, centroCasuale, punti, nuova, gira, guarda, indizioDato, muovi,
    conferma, indietro, scegliLato, scopri, prossimo, giudizio, valida, chiave, pesca };
  if (typeof module !== 'undefined' && module.exports) module.exports = WL; else radice.WL = WL;
})(typeof self !== 'undefined' ? self : this);
