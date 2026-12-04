/* =====================================================================
   GRAVITÀ: motore (senza pagina). Lo usano la pagina, le prove e il solver
   (strumenti/gravita.js): self.GR, oppure require da node.

   Il giocatore non cerca una strada verso l'uscita: cambia la direzione in cui
   il mondo tira gli oggetti e sé stesso, finché la strada diventa possibile.

   LIVELLO (definizione, dati puri)
     { id, nome, nota, gravita, mappa: ['########', '#@....E#', '########'] }
     id        unico, senza spazi, NON si cambia: è la chiave dei progressi salvati
     gravita   direzione iniziale: 'giu' | 'su' | 'sx' | 'dx' (di base 'giu')
     mappa     una stringa per riga, la y cresce verso il basso, la stanza è chiusa
               # parete (invalicabile)      X blocco fisso (come la parete, ma si vede)
               @ personaggio                E uscita (cella libera)
               B blocco mobile              . cella libera

   STATO (immutabile: ogni azione ne costruisce uno nuovo)
     { g, p: [x, y], b: [[x, y], ...] }
     b tiene l'ordine dei blocchi (serve alla pagina per animarli); per confrontare
     due stati si usa chiave(S), che li mette in ordine.

   REGOLE
   • Griglia di celle, al massimo un elemento solido per cella. Niente fisica continua:
     la gravità non è un'accelerazione, è una regola di assestamento.
   • Azioni (le sole due che esistono):
       muovi(dir)    il personaggio fa un passo
       gravita(dir)  cambia la direzione della gravità (è un'azione di gioco)
     Dopo ogni azione valida il mondo si assesta: il personaggio e i blocchi mobili
     scendono di una cella alla volta nella direzione della gravità finché non possono più.
   • Passo (muovi): verso una cella libera il personaggio ci va. Verso una parete o un blocco
     solo se la direzione è perpendicolare alla gravità, e allora c'è il GRADINO: se sia la
     cella sopra di lui sia quella sopra l'ostacolo («sopra» = contro la gravità) sono libere,
     si arrampica in un'azione sola e finisce sopra l'ostacolo. Un gradino è alto UNA cella.
   • Muoversi lungo l'asse della gravità non è mai un'azione valida: verso la gravità si è già
     appoggiati, contro la gravità si salirebbe di una cella per ricadere subito nella stessa
     (il passo non cambierebbe niente). Un'azione non valida non si conta e non fa nulla.
   • Cambiare gravità verso quella che c'è già non è valido.
   • VITTORIA: il livello è finito quando, a stato assestato, il personaggio sta sull'uscita.
     Attraversarla cadendo non basta: bisogna riuscire a fermarsi lì sopra.
   • Il personaggio e i blocchi mobili sono tutti solidi gli uni per gli altri: un blocco non
     schiaccia mai il personaggio e il personaggio non spinge i blocchi.

   ASSESTAMENTO (il punto delicato)
     A ogni tick si ordinano gli elementi mobili (personaggio e blocchi) dal più vicino al
     bordo verso cui tira la gravità al più lontano, e ognuno avanza di una cella se quella
     dopo è libera, vedendo già i movimenti di chi lo precede. Così una colonna di blocchi cade
     compatta e l'ordine dell'array non decide mai chi passa per primo. Si ripete finché
     nessuno si muove. Ogni tick avanza qualcuno nella direzione della gravità, quindi la
     simulazione termina sempre (c'è comunque un tetto di sicurezza).
   ===================================================================== */
(function (root) {
  'use strict';

  const DIR = { su: [0, -1], giu: [0, 1], sx: [-1, 0], dx: [1, 0] };
  const OPP = { su: 'giu', giu: 'su', sx: 'dx', dx: 'sx' };
  const DIREZIONI = ['sx', 'dx', 'su', 'giu'];
  const asse = d => (d === 'su' || d === 'giu' ? 'v' : 'o');
  /* le otto azioni, come testi: 'm:dx' (passo a destra), 'g:su' (la gravità tira in su) */
  const AZIONI = DIREZIONI.map(d => 'm:' + d).concat(DIREZIONI.map(d => 'g:' + d));

  const copia = S => ({ g: S.g, p: S.p.slice(), b: S.b.map(q => q.slice()) });
  const chiave = S => S.g + '|' + S.p[0] + ',' + S.p[1] + '|' + S.b.map(q => q[0] + ',' + q[1]).sort().join(';');

  /* Costruisce il livello (parte fissa) e lo stato iniziale, SENZA assestarlo: lo fa valida(). */
  function carica(def) {
    const righe = def.mappa, h = righe.length, w = h ? righe[0].length : 0;
    const muro = new Uint8Array(w * h), fisso = new Uint8Array(w * h);
    let start = null, exit = null; const b = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = righe[y][x];
      if (c === '#') muro[y * w + x] = 1;
      else if (c === 'X') { muro[y * w + x] = 1; fisso[y * w + x] = 1; }
      else if (c === '@') start = [x, y];
      else if (c === 'E') exit = [x, y];
      else if (c === 'B') b.push([x, y]);
    }
    const L = { id: def.id, nome: def.nome, nota: def.nota, w, h, muro, fisso, exit, start };
    return { L, S: { g: def.gravita || 'giu', p: start ? start.slice() : [0, 0], b } };
  }

  /* Controlla un livello e dice cosa non va (elenco vuoto = tutto a posto). */
  function valida(def) {
    const err = [];
    if (!def || !/^[a-z0-9-]+$/.test(def.id || '')) err.push('id mancante o con caratteri non ammessi');
    if (!Array.isArray(def.mappa) || !def.mappa.length) return err.concat('mappa mancante');
    const w = def.mappa[0].length;
    if (def.mappa.some(r => typeof r !== 'string' || r.length !== w)) return err.concat('le righe della mappa non sono tutte lunghe uguale');
    if (def.gravita && !DIR[def.gravita]) err.push('gravità iniziale sconosciuta');
    let n = 0, e = 0;
    def.mappa.forEach((r, y) => [...r].forEach((c, x) => {
      if (!'#X@EB.'.includes(c)) err.push('carattere «' + c + '» non ammesso');
      if (c === '@') n++; if (c === 'E') e++;
      if ((y === 0 || y === def.mappa.length - 1 || x === 0 || x === w - 1) && c !== '#' && c !== 'X') err.push('la stanza non è chiusa in (' + x + ',' + y + ')');
    }));
    if (n !== 1) err.push('serve un solo personaggio (@)');
    if (e !== 1) err.push('serve una sola uscita (E)');
    if (err.length) return err;
    const { L, S } = carica(def);
    if (chiave(assesta(L, S).S) !== chiave(S)) err.push('lo stato iniziale non è assestato: qualcosa cade appena si comincia');
    return err;
  }

  /* L'elemento in (x, y) c'è? Parete fuori mappa o dentro la mappa, blocco o personaggio. */
  function dentro(L, x, y) { return x >= 0 && y >= 0 && x < L.w && y < L.h; }
  function pieno(L, S, x, y, senzaPersonaggio) {
    if (!dentro(L, x, y) || L.muro[y * L.w + x]) return true;
    if (!senzaPersonaggio && S.p[0] === x && S.p[1] === y) return true;
    for (const q of S.b) if (q[0] === x && q[1] === y) return true;
    return false;
  }

  /* Assestamento: vedi in cima. Restituisce lo stato finale e i tick intermedi (per animare). */
  function assesta(L, S) {
    const [gx, gy] = DIR[S.g];
    const R = copia(S);
    const el = [R.p].concat(R.b);                       // riferimenti: si muovono in place sulla copia
    const occ = new Set(el.map(q => q[1] * L.w + q[0]));
    const passi = [];
    for (let giro = 0, tetto = L.w * L.h + 4; giro < tetto; giro++) {
      const ordine = el.slice().sort((a, b) => (b[0] * gx + b[1] * gy) - (a[0] * gx + a[1] * gy));
      let mosso = false;
      for (const q of ordine) {
        const nx = q[0] + gx, ny = q[1] + gy;
        if (!dentro(L, nx, ny) || L.muro[ny * L.w + nx] || occ.has(ny * L.w + nx)) continue;
        occ.delete(q[1] * L.w + q[0]); q[0] = nx; q[1] = ny; occ.add(ny * L.w + nx); mosso = true;
      }
      if (!mosso) break;
      passi.push(copia(R));
    }
    return { S: R, passi };
  }

  /* Azione 'm:dir' o 'g:dir'. null se non è valida; altrimenti
     { S, passi: [stati intermedi, l'ultimo è S], tipo: 'passo' | 'gradino' | 'gravita' }. */
  function applica(L, S, az) {
    const m = /^([mg]):(sx|dx|su|giu)$/.exec(az);
    if (!m) return null;
    const dir = m[2];
    if (m[1] === 'g') {
      if (dir === S.g) return null;
      const T = copia(S); T.g = dir;
      const r = assesta(L, T);
      return { S: r.S, passi: [T].concat(r.passi), tipo: 'gravita' };
    }
    if (asse(dir) === asse(S.g)) return null;
    const [dx, dy] = DIR[dir], [ux, uy] = DIR[OPP[S.g]];
    const tx = S.p[0] + dx, ty = S.p[1] + dy;
    const T = copia(S); let tipo = 'passo';
    if (!pieno(L, S, tx, ty)) { T.p = [tx, ty]; }
    else if (!pieno(L, S, S.p[0] + ux, S.p[1] + uy, true) && !pieno(L, S, tx + ux, ty + uy, true)) { T.p = [tx + ux, ty + uy]; tipo = 'gradino'; }
    else return null;
    const r = assesta(L, T);
    return { S: r.S, passi: [T].concat(r.passi), tipo };
  }

  const vinto = (L, S) => !!L.exit && S.p[0] === L.exit[0] && S.p[1] === L.exit[1];

  /* Le azioni valide nello stato S (con lo stato che producono). */
  function mosse(L, S) {
    const out = [];
    for (const az of AZIONI) { const r = applica(L, S, az); if (r) out.push({ az, S: r.S }); }
    return out;
  }

  const GR = { DIR, OPP, DIREZIONI, AZIONI, asse, carica, valida, assesta, applica, mosse, vinto, chiave, copia, pieno };
  if (typeof module !== 'undefined' && module.exports) module.exports = GR;
  root.GR = GR;
})(typeof self !== 'undefined' ? self : this);
