/* =====================================================================
   GRAVITÀ: motore (senza pagina). Lo usano la pagina, le prove e il solver
   (strumenti/gravita.js): self.GR, oppure require da node.

   Il giocatore non cerca una strada verso l'uscita: ruota il mondo, e la gravità cambia.
   La stanza è sospesa nel VUOTO: chi esce dalla mappa muore.

   LIVELLO (definizione, dati puri)
     { id, nome, nota, gravita, rotazioni, mappa: ['#######', '#@...E##', '#######'] }
     id         unico, senza spazi, NON si cambia: è la chiave dei progressi salvati
     gravita    direzione iniziale nella stanza: 'giu' | 'su' | 'sx' | 'dx' (di base 'giu')
     rotazioni  budget: quante rotazioni si possono fare in tutto (senza: illimitate)
     mappa      una stringa per riga, la y cresce verso il basso. Fuori dalla mappa c'è il vuoto,
                quindi la stanza NON deve essere chiusa: un'apertura sul bordo è un buco nel mondo.
               # parete (invalicabile)     X blocco fisso (come la parete, ma si vede)
               @ personaggio               E uscita (cella libera)
               B blocco mobile             o moneta
               S punta (letale)            . cella libera

   STATO (immutabile: ogni azione ne costruisce uno nuovo)
     { g, p: [x, y], b: [[x, y], ...], c, r }
     g gravità (nella stanza), p personaggio, b blocchi mobili (uno uscito dalla mappa resta fuori: è perso),
     c maschera delle monete raccolte, r rotazioni usate. Per confrontare due stati si usa chiave(S),
     che non guarda r e mette i blocchi in ordine.

   AZIONI (le sole quattro che esistono, come testi)
     m:+  m:-   un passo verso la DESTRA / SINISTRA dello schermo
     r:+  r:-   il mondo ruota di 90° in senso orario / antiorario (spende una rotazione)
   Lo schermo gira insieme al mondo: la gravità punta sempre in basso sullo schermo. Per questo i passi
   sono solo «destra» e «sinistra» (lungo l'asse della gravità non si può muovere), e nella stanza vuol dire:
     destra dello schermo = ORARIO[g]  (la direzione in cui tirerebbe la gravità dopo una rotazione oraria)
   e la gravità, dopo la rotazione, è  ORARIO[g]  (oraria) oppure  ANTI[g]  (antioraria).
   Non si sceglie la direzione della gravità: da ognuna si può andare solo nelle due vicine.

   REGOLE
   • Passo: verso una cella libera ci si va; verso una parete o un blocco non succede niente (azione non
     valida, non si conta); fuori dalla mappa o su una punta si muore. Non c'è gradino.
   • Dopo ogni azione il mondo si assesta: il personaggio e i blocchi mobili scendono di una cella alla volta
     nella direzione della gravità finché non possono più. Il personaggio raccoglie le monete che attraversa
     (anche cadendo), muore sulle punte e nel vuoto. I blocchi ignorano monete e punte; uno che cade fuori
     dalla mappa è perso.
   • Chi muore non cambia lo stato: l'azione si annulla (anche una rotazione: il budget non si spende).
   • Il personaggio e i blocchi sono tutti solidi gli uni per gli altri: un blocco non schiaccia il
     personaggio e il personaggio non spinge i blocchi.
   • VITTORIA: a stato assestato, il personaggio sta sull'uscita e ha TUTTE le monete.
     Attraversarla cadendo non basta; senza tutte le monete è chiusa.
   • Rotazioni finite (budget): non se ne possono fare altre; i passi sono sempre liberi.

   ASSESTAMENTO (il punto delicato)
     A ogni tick si ordinano gli elementi mobili (personaggio e blocchi) dal più vicino al
     bordo verso cui tira la gravità al più lontano, e ognuno avanza di una cella se quella
     dopo è libera (anche fuori mappa), vedendo già i movimenti di chi lo precede. Così una colonna
     di blocchi cade compatta e l'ordine dell'array non decide mai chi passa per primo. Si ripete
     finché nessuno si muove; chi esce dalla mappa smette di contare.
   ===================================================================== */
(function (root) {
  'use strict';

  const DIR = { su: [0, -1], giu: [0, 1], sx: [-1, 0], dx: [1, 0] };
  const OPP = { su: 'giu', giu: 'su', sx: 'dx', dx: 'sx' };
  /* nuova gravità (nella stanza) dopo una rotazione ORARIA del mondo: la parete di destra va in basso */
  const ORARIO = { giu: 'dx', dx: 'su', su: 'sx', sx: 'giu' };
  const ANTI = { giu: 'sx', sx: 'su', su: 'dx', dx: 'giu' };
  const DIREZIONI = ['sx', 'dx', 'su', 'giu'];
  const AZIONI = ['m:-', 'm:+', 'r:-', 'r:+'];
  /* la direzione (nella stanza) dei passi a destra e a sinistra dello schermo */
  const destraDi = g => ORARIO[g];
  const sinistraDi = g => OPP[ORARIO[g]];

  const copia = S => ({ g: S.g, p: S.p.slice(), b: S.b.map(q => q.slice()), c: S.c, r: S.r });

  /* Costruisce il livello (parte fissa) e lo stato iniziale, SENZA assestarlo: lo fa valida(). */
  function carica(def) {
    const righe = def.mappa, h = righe.length, w = h ? righe[0].length : 0;
    const muro = new Uint8Array(w * h), fisso = new Uint8Array(w * h), punte = new Uint8Array(w * h), moneta = new Int8Array(w * h).fill(-1);
    let start = null, exit = null; const b = [], monete = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = righe[y][x], i = y * w + x;
      if (c === '#') muro[i] = 1;
      else if (c === 'X') { muro[i] = 1; fisso[i] = 1; }
      else if (c === '@') start = [x, y];
      else if (c === 'E') exit = [x, y];
      else if (c === 'B') b.push([x, y]);
      else if (c === 'S') punte[i] = 1;
      else if (c === 'o') { moneta[i] = monete.length; monete.push([x, y]); }
    }
    const L = {
      id: def.id, nome: def.nome, nota: def.nota, w, h, muro, fisso, punte, moneta, monete, exit, start,
      tutte: monete.length >= 31 ? -1 : (1 << monete.length) - 1,
      budget: def.rotazioni == null ? null : def.rotazioni,
    };
    return { L, S: { g: def.gravita || 'giu', p: start ? start.slice() : [0, 0], b, c: 0, r: 0 } };
  }

  /* Un blocco uscito dalla mappa è perso: lo si riconosce dalla posizione. */
  const dentro = (L, x, y) => x >= 0 && y >= 0 && x < L.w && y < L.h;
  const chiave = S => S.g + '|' + S.p[0] + ',' + S.p[1] + '|' + S.c + '|'
    + S.b.map(q => q[0] + ',' + q[1]).sort().join(';');

  /* Controlla un livello e dice cosa non va (elenco vuoto = tutto a posto). */
  function valida(def) {
    const err = [];
    if (!def || !/^[a-z0-9-]+$/.test(def.id || '')) err.push('id mancante o con caratteri non ammessi');
    if (!def || !Array.isArray(def.mappa) || !def.mappa.length) return err.concat('mappa mancante');
    const w = def.mappa[0].length;
    if (def.mappa.some(r => typeof r !== 'string' || r.length !== w)) return err.concat('le righe della mappa non sono tutte lunghe uguale');
    if (def.gravita && !DIR[def.gravita]) err.push('gravità iniziale sconosciuta');
    if (def.rotazioni != null && !(Number.isInteger(def.rotazioni) && def.rotazioni >= 0)) err.push('rotazioni: un numero intero, zero o più');
    let n = 0, e = 0, o = 0;
    def.mappa.forEach(r => [...r].forEach(c => {
      if (!'#X@EBoS.'.includes(c)) err.push('carattere «' + c + '» non ammesso');
      if (c === '@') n++; if (c === 'E') e++; if (c === 'o') o++;
    }));
    if (n !== 1) err.push('serve un solo personaggio (@)');
    if (e !== 1) err.push('serve una sola uscita (E)');
    if (o > 20) err.push('al massimo 20 monete');
    if (err.length) return err;
    const { L, S } = carica(def), r = assesta(L, S);
    if (r.morte) err.push('il personaggio muore appena si comincia (' + r.morte + ')');
    else if (chiave(r.S) !== chiave(S)) err.push('lo stato iniziale non è assestato: qualcosa cade appena si comincia');
    return err;
  }

  /* C'è qualcosa di solido in (x, y) per il personaggio? Parete o blocco; la mappa finita non conta
     (fuori c'è il vuoto, non un muro). */
  function solido(L, S, x, y) {
    if (!dentro(L, x, y)) return false;
    if (L.muro[y * L.w + x]) return true;
    for (const q of S.b) if (q[0] === x && q[1] === y) return true;
    return false;
  }

  /* Assestamento: vedi in cima. Restituisce { S, passi, morte }: lo stato finale, i tick intermedi
     (per animare) e, se il personaggio muore, 'vuoto' o 'punta' (S è allora lo stato al momento della morte). */
  function assesta(L, S) {
    const [gx, gy] = DIR[S.g];
    const R = copia(S);
    const el = [R.p].concat(R.b);                       // riferimenti: si muovono in place sulla copia
    const occ = new Set();
    for (const q of el) if (dentro(L, q[0], q[1])) occ.add(q[1] * L.w + q[0]);
    const passi = []; let morte = null;
    for (let giro = 0, tetto = L.w * L.h + L.w + L.h + 8; giro < tetto && !morte; giro++) {
      const ordine = el.filter(q => dentro(L, q[0], q[1])).sort((a, b) => (b[0] * gx + b[1] * gy) - (a[0] * gx + a[1] * gy));
      let mosso = false;
      for (const q of ordine) {
        const nx = q[0] + gx, ny = q[1] + gy, ni = ny * L.w + nx, den = dentro(L, nx, ny);
        if (den && (L.muro[ni] || occ.has(ni))) continue;
        occ.delete(q[1] * L.w + q[0]); q[0] = nx; q[1] = ny; if (den) occ.add(ni);
        mosso = true;
        if (q === R.p) {
          if (!den) morte = 'vuoto';
          else if (L.punte[ni]) morte = 'punta';
          else if (L.moneta[ni] >= 0) R.c |= 1 << L.moneta[ni];
        }
        if (morte) break;
      }
      if (!mosso) break;
      passi.push(copia(R));
    }
    return { S: R, passi, morte };
  }

  /* Azione 'm:±' o 'r:±'. null se non è valida; altrimenti
     { S, passi: [stati intermedi], tipo: 'passo' | 'rotazione', morte }.
     Se il personaggio muore, S è lo stato di PRIMA (l'azione non vale) e passi mostra come è morto. */
  function applica(L, S, az) {
    const m = /^([mr]):([+-])$/.exec(az);
    if (!m) return null;
    const piu = m[2] === '+', T = copia(S);
    if (m[1] === 'r') {
      if (L.budget != null && S.r >= L.budget) return null;
      T.g = piu ? ORARIO[S.g] : ANTI[S.g]; T.r = S.r + 1;
      const r = assesta(L, T);
      return r.morte ? { S, passi: [T].concat(r.passi), tipo: 'rotazione', morte: r.morte }
        : { S: r.S, passi: [T].concat(r.passi), tipo: 'rotazione', morte: null };
    }
    const [dx, dy] = DIR[piu ? destraDi(S.g) : sinistraDi(S.g)];
    const tx = S.p[0] + dx, ty = S.p[1] + dy;
    if (!dentro(L, tx, ty)) { T.p = [tx, ty]; return { S, passi: [T], tipo: 'passo', morte: 'vuoto' }; }
    if (solido(L, S, tx, ty)) return null;
    T.p = [tx, ty];
    const ti = ty * L.w + tx;
    if (L.punte[ti]) return { S, passi: [T], tipo: 'passo', morte: 'punta' };
    if (L.moneta[ti] >= 0) T.c |= 1 << L.moneta[ti];
    const r = assesta(L, T);
    return r.morte ? { S, passi: [T].concat(r.passi), tipo: 'passo', morte: r.morte }
      : { S: r.S, passi: [T].concat(r.passi), tipo: 'passo', morte: null };
  }

  const vinto = (L, S) => !!L.exit && S.p[0] === L.exit[0] && S.p[1] === L.exit[1] && S.c === L.tutte;

  /* Le azioni valide e non mortali nello stato S (con lo stato che producono). */
  function mosse(L, S) {
    const out = [];
    for (const az of AZIONI) { const r = applica(L, S, az); if (r && !r.morte) out.push({ az, S: r.S }); }
    return out;
  }

  const GR = { DIR, OPP, ORARIO, ANTI, DIREZIONI, AZIONI, destraDi, sinistraDi, dentro, carica, valida, assesta, applica, mosse, vinto, chiave, copia, solido };
  if (typeof module !== 'undefined' && module.exports) module.exports = GR;
  root.GR = GR;
})(typeof self !== 'undefined' ? self : this);
