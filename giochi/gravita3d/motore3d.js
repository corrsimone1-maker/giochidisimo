/* =====================================================================
   GRAVITÀ 3D (demo): motore, senza pagina. Lo usano la pagina, le prove e il solver
   (strumenti/gravita3d.js): self.GR3, oppure require da node.

   Un mondo a voxel N×N×N (N da 3 a 6) dentro il VUOTO: chi esce dal mondo muore.
   Il personaggio sta in una cella e cade nella direzione della gravità finché non
   appoggia. La gravità non si sceglie: si RUOTA il mondo di 90°, e le rotazioni possibili
   sono quattro (avanti, indietro, sinistra, destra rispetto alla vista), con un budget.

   LIVELLO (dati puri)
     { id, nome, nota, budget, strati: [strato0, strato1, …] }
     strati[y] è lo strato all'altezza y (strato 0 = il fondo all'inizio): N stringhe di N
     caratteri; la riga è z (la prima è la più lontana dalla vista, l'ultima la più vicina),
     la colonna è x (da sinistra a destra).
       # solido    . aria    ^ punta (letale)    @ personaggio    E uscita    o moneta
     All'inizio la gravità tira verso y = 0 (giù), la vista ha x a destra, y in alto, z verso chi guarda.

   STATO  { p: [x, y, z], r: [..], u: [..], c: maschera }
     r e u sono i versori (nel mondo) di «destra» e «su» dello SCHERMO; «verso chi guarda» è
     f = r × u. La gravità tira verso −u. c è la maschera delle monete raccolte.

   AZIONI (come testi)
     m:sx  m:dx  m:av  m:ind   passo a sinistra / destra / in avanti (verso il fondo dello schermo) / indietro
     g:sx  g:dx  g:av  g:ind   la gravità diventa quella che ora sullo schermo punta a sinistra / destra /
                               in avanti / indietro: il mondo ruota di 90° (costa una rotazione del budget)
   REGOLE
   • Passo: una cella nel piano perpendicolare alla gravità. Solido: non succede niente (azione non valida,
     non si conta). Punta: muori. Fuori dal mondo: muori (il vuoto). Non c'è gradino.
   • Dopo ogni azione si cade, cella per cella, nella direzione della gravità, finché la cella dopo è solida.
     Si raccolgono le monete che si attraversano; cadere su una punta o fuori dal mondo uccide.
   • VITTORIA: fermo (assestato) sull'uscita con TUTTE le monete.
   • Chi muore torna allo stato di prima: se l'azione era una rotazione, la rotazione è spesa lo stesso
     (budget), se era un passo no.
   ===================================================================== */
(function (root) {
  'use strict';

  const DIREZIONI = ['sx', 'dx', 'av', 'ind'];
  const AZIONI = DIREZIONI.map(d => 'm:' + d).concat(DIREZIONI.map(d => 'g:' + d));
  const z0 = v => [v[0] + 0, v[1] + 0, v[2] + 0];            // toglie gli «−0»
  const neg = v => z0([-v[0], -v[1], -v[2]]);
  const cross = (a, b) => z0([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
  const somma = (p, v) => [p[0] + v[0], p[1] + v[1], p[2] + v[2]];
  const avanti = S => cross(S.r, S.u);                       // f: verso chi guarda
  const cod = v => (v[0] ? 0 : v[1] ? 2 : 4) + (v[0] + v[1] + v[2] < 0 ? 1 : 0);
  const chiave = S => ((((S.p[0] * 8 + S.p[1]) * 8 + S.p[2]) * 6 + cod(S.r)) * 6 + cod(S.u)) * 65536 + S.c;

  const idx = (L, p) => p[0] + L.n * (p[1] + L.n * p[2]);
  const fuori = (L, p) => p[0] < 0 || p[1] < 0 || p[2] < 0 || p[0] >= L.n || p[1] >= L.n || p[2] >= L.n;

  function carica(def) {
    const st = def.strati, n = st.length;
    const L = { id: def.id, nome: def.nome, nota: def.nota, budget: def.budget, n, cella: new Uint8Array(n * n * n), monete: [], moneteIn: new Map(), uscita: null, start: null, tutte: 0 };
    for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
      const c = st[y][z][x], i = idx(L, [x, y, z]);
      if (c === '#') L.cella[i] = 1;
      else if (c === '^') L.cella[i] = 2;
      else if (c === '@') L.start = [x, y, z];
      else if (c === 'E') L.uscita = [x, y, z];
      else if (c === 'o') { L.moneteIn.set(i, L.monete.length); L.monete.push([x, y, z]); }
    }
    L.tutte = (1 << L.monete.length) - 1;
    return L;
  }

  /* Elenco degli errori di una definizione (vuoto = a posto). */
  function valida(def) {
    const err = [];
    if (!def || !/^[a-z0-9-]+$/.test(def.id || '')) err.push('id mancante o con caratteri non ammessi');
    if (!Array.isArray(def.strati)) return err.concat('strati mancanti');
    const n = def.strati.length;
    if (n < 3 || n > 6) err.push('il mondo deve essere un cubo da 3 a 6');
    let ok = true;
    def.strati.forEach(s => { if (!Array.isArray(s) || s.length !== n || s.some(r => typeof r !== 'string' || r.length !== n)) ok = false; });
    if (!ok) return err.concat('ogni strato deve avere N righe di N caratteri');
    let a = 0, e = 0, m = 0;
    for (const s of def.strati) for (const r of s) for (const c of r) {
      if (!'#.^@Eo'.includes(c)) err.push('carattere «' + c + '» non ammesso');
      if (c === '@') a++; if (c === 'E') e++; if (c === 'o') m++;
    }
    if (a !== 1) err.push('serve un solo personaggio (@)');
    if (e !== 1) err.push('serve una sola uscita (E)');
    if (m > 8) err.push('al massimo 8 monete');
    if (!Number.isInteger(def.budget) || def.budget < 1) err.push('budget di rotazioni mancante');
    if (err.length) return err;
    const L = carica(def), S = iniziale(L);
    if (!assesta(L, S, S.p).fermo) err.push('lo stato iniziale non è assestato: il personaggio cade appena si comincia');
    return err;
  }

  const iniziale = L => ({ p: L.start.slice(), r: [1, 0, 0], u: [0, 1, 0], c: 0 });

  /* Caduta: dallo stato T (già con la base giusta) finché non appoggia. Aggiunge a res.passi le celle
     attraversate (con la moneta raccolta, se c'è) e, se muore, la cella fatale. */
  function assesta(L, T, p0) {
    const res = { passi: [], morto: null, fermo: true };
    const g = neg(T.u);
    T.p = p0.slice();
    for (;;) {
      const q = somma(T.p, g);
      if (fuori(L, q)) { res.passi.push({ p: q, k: 'cade', moneta: -1, fatale: 'vuoto' }); res.morto = 'vuoto'; res.fermo = false; return res; }
      const k = L.cella[idx(L, q)];
      if (k === 1) return res;
      if (k === 2) { res.passi.push({ p: q, k: 'cade', moneta: -1, fatale: 'punta' }); res.morto = 'punta'; res.fermo = false; return res; }
      T.p = q; res.fermo = false;
      const m = L.moneteIn.has(idx(L, q)) ? L.moneteIn.get(idx(L, q)) : -1;
      if (m >= 0) T.c |= 1 << m;
      res.passi.push({ p: q.slice(), k: 'cade', moneta: m, fatale: null });
    }
  }

  /* La nuova base dopo una rotazione (la nuova gravità è −u'). */
  function ruota(S, dir) {
    const f = avanti(S);
    if (dir === 'dx') return { r: S.u.slice(), u: neg(S.r) };      // la gravità diventa r
    if (dir === 'sx') return { r: neg(S.u), u: S.r.slice() };      // −r
    if (dir === 'ind') return { r: S.r.slice(), u: neg(f) };       // +f (verso chi guarda)
    return { r: S.r.slice(), u: f };                               // 'av': −f
  }
  const vettore = (S, dir) => (dir === 'dx' ? S.r.slice() : dir === 'sx' ? neg(S.r) : dir === 'ind' ? avanti(S) : neg(avanti(S)));

  /* Applica un'azione. null se non è valida (solido davanti); altrimenti
     { az, tipo: 'passo'|'rot', da, base, passi: [{ p, k: 'passo'|'cade', moneta, fatale }], morto, S }
     S è il nuovo stato (null se si muore). */
  function applica(L, S, az) {
    const m = /^([mg]):(sx|dx|av|ind)$/.exec(az);
    if (!m) return null;
    const dir = m[2], res = { az, tipo: m[1] === 'm' ? 'passo' : 'rot', da: S, base: null, passi: [], morto: null, S: null };
    const T = { p: S.p.slice(), r: S.r, u: S.u, c: S.c };
    if (m[1] === 'g') { const b = ruota(S, dir); T.r = b.r; T.u = b.u; res.base = b; }
    else {
      const q = somma(S.p, vettore(S, dir));
      if (fuori(L, q)) { res.passi.push({ p: q, k: 'passo', moneta: -1, fatale: 'vuoto' }); res.morto = 'vuoto'; return res; }
      const k = L.cella[idx(L, q)];
      if (k === 1) return null;
      if (k === 2) { res.passi.push({ p: q, k: 'passo', moneta: -1, fatale: 'punta' }); res.morto = 'punta'; return res; }
      T.p = q;
      const mo = L.moneteIn.has(idx(L, q)) ? L.moneteIn.get(idx(L, q)) : -1;
      if (mo >= 0) T.c |= 1 << mo;
      res.passi.push({ p: q.slice(), k: 'passo', moneta: mo, fatale: null });
    }
    const c = assesta(L, T, T.p);
    for (const s of c.passi) res.passi.push(s);
    if (c.morto) { res.morto = c.morto; return res; }
    res.S = T;
    return res;
  }

  const vinto = (L, S) => !!L.uscita && S.p[0] === L.uscita[0] && S.p[1] === L.uscita[1] && S.p[2] === L.uscita[2] && S.c === L.tutte;

  /* ---------- una partita con il suo budget (la usano pagina e prove) ---------- */
  function sessione(def) {
    const L = carica(def), S0 = iniziale(L);
    return { L, S0, S: S0, storia: [], perse: 0, morti: 0, budget: L.budget };
  }
  const usate = s => s.storia.filter(h => h.az[0] === 'g').length + s.perse;
  const rimaste = s => s.budget - usate(s);
  /* Esiti: 'finito' (già vinto), 'nessuna-rotazione' (budget a zero), 'bloccato' (solido davanti),
     'morte' (torna lo stato di prima; una rotazione fatale è spesa), 'ok'. */
  function fai(s, az) {
    if (vinto(s.L, s.S)) return { esito: 'finito' };
    const rot = az[0] === 'g';
    if (rot && rimaste(s) <= 0) return { esito: 'nessuna-rotazione' };
    const r = applica(s.L, s.S, az);
    if (!r) return { esito: 'bloccato' };
    if (r.morto) { s.morti++; if (rot) s.perse++; return { esito: 'morte', r }; }
    s.storia.push({ S: s.S, az });
    s.S = r.S;
    return { esito: 'ok', r, vinto: vinto(s.L, s.S) };
  }
  function annulla(s) { if (!s.storia.length) return false; s.S = s.storia.pop().S; return true; }
  function ricomincia(s) { s.S = s.S0; s.storia = []; s.perse = 0; s.morti = 0; }

  const GR3 = { DIREZIONI, AZIONI, carica, valida, iniziale, applica, vinto, chiave, ruota, vettore, avanti, neg, cross, sessione, fai, annulla, ricomincia, usate, rimaste, idx, fuori };
  if (typeof module !== 'undefined' && module.exports) module.exports = GR3;
  root.GR3 = GR3;
})(typeof self !== 'undefined' ? self : this);
