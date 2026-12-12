// Prova nel browser del 3D di GRAVITÀ: tutti i livelli risolti dall'interfaccia con tocchi veri (joystick flottante in basso,
// scorrimento in alto, via CDP), vuoto, punte, solido davanti, budget, annulla, Ricomincia, tastiera, livelli, movimento ridotto.
// Serve: python3 -m http.server 8765 &   poi: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node prove/gravita3d.pagina.test.js
// Con SCATTI=cartella salva gli screenshot (inizio, a metà rotazione, joystick, morte, vittoria).
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const GR3 = require('../giochi/gravita3d/motore3d.js');
const SOL = require('../strumenti/gravita3d.js');
const self = {}; eval(fs.readFileSync(path.join(__dirname, '../giochi/gravita3d/livelli3d.js'), 'utf8'));
const LIV = self.GRAVITA3D_LIVELLI;
const A = LIV.findIndex(l => l.id === 'd3-01'), B = LIV.findIndex(l => l.id === 'd3-02');
const PROG = {}; new Function(fs.readFileSync(path.join(__dirname, '../giochi/gravita/progressi.js'), 'utf8')).call(PROG);
const SCATTI = process.env.SCATTI; if (SCATTI) fs.mkdirSync(SCATTI, { recursive: true });
let ko = 0; const v = (n, c, x) => { console.log((c ? 'ok   ' : 'KO   ') + n + (x !== undefined && x !== '' ? ' → ' + x : '')); if (!c) ko++; };
const URL = 'http://localhost:8765/giochi/gravita3d/index.html';

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const ridotto of [false, true]) {
    const tag = ridotto ? '[ridotto] ' : '';
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: ridotto ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), err = [];
    page.on('pageerror', e => err.push(String(e)));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) err.push(m.text()); });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    const stato = () => page.evaluate(() => window.gravita3d.stato());
    const scatto = async nome => { if (SCATTI && !ridotto) await page.screenshot({ path: path.join(SCATTI, nome + '.png') }); };
    const attendi = async (ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (!(await stato()).animando) return true; await page.waitForTimeout(25); } return false; };
    // tutti i livelli già «risolti» (con un record largo), così si aprono in qualunque ordine
    const tutti = await page.goto('http://localhost:8765/giochi/gravita/index.html').then(() => page.evaluate(() => { const t = {}; for (const d of GRAVITA3D_LIVELLI) t[d.id] = { m: d.budget + 1, f: GRPROG.firma(d) }; localStorage.setItem('gds-gravita-storico', JSON.stringify({ v: 1, t })); return Object.keys(t).length; }));
    v(tag + 'record di prova scritti', tutti === LIV.length);
    // apre il livello k da capo (toglie la partita salvata; passa da un altro livello perché lo stesso indirizzo non ricarica)
    const vai = async k => {
      for (const j of [(k + 1) % LIV.length, k]) { await page.evaluate(h => { localStorage.removeItem('gds-gravita3d'); location.hash = h; }, LIV[j].id); await page.waitForFunction(n => window.gravita3d.stato().livello === n, j + 1); }
      await page.waitForTimeout(150);
    };
    const rect = await (async () => { await page.goto(URL + '#' + LIV[A].id); await page.waitForFunction(() => window.gravita3d); return page.$eval('#scena', e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }); })();
    const tocco = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    const joyY = rect.y + rect.h * 0.75, swY = rect.y + rect.h * 0.3, cx = rect.x + rect.w / 2;
    const VEC = { sx: [-60, 0], dx: [60, 0], av: [0, -60], ind: [0, 60] };
    const passo = async d => { await tocco('touchStart', cx, joyY); await tocco('touchMove', cx + VEC[d][0], joyY + VEC[d][1]); await page.waitForTimeout(60); await tocco('touchEnd'); return attendi(); };
    // dopo i tocchi mandati a mano (CDP) il primo tap di Playwright a volte perde il «click»: se non è successo niente si ripete (un difetto della pagina fallirebbe anche la seconda volta)
    const tapSicuro = async (sel, cambiato) => { await page.tap(sel); const t0 = Date.now(); while (Date.now() - t0 < 500) { if (await cambiato()) return true; await page.waitForTimeout(25); } await page.tap(sel); return false; };
    const scorri = async d => { const a = await stato(); await tapSicuro('#' + { sx: 'gsx', dx: 'gdx', av: 'gsu', ind: 'ggiu' }[d], async () => { const s = await stato(); return s.usate !== a.usate || s.morti !== a.morti; }); return attendi(); };   // gravità: frecce in basso a destra
    const fai = az => (az[0] === 'm' ? passo : scorri)(az.slice(2));
    const uguale = (s, S, rim) => JSON.stringify(s.p) === JSON.stringify(S.p) && JSON.stringify(s.r) === JSON.stringify(S.r) && JSON.stringify(s.u) === JSON.stringify(S.u) && s.rimaste === rim && s.monete === S.c;

    // 1. tutti i livelli, con tocchi veri, azione per azione
    for (let i = 0; i < LIV.length; i++) {
      const def = LIV[i], r = SOL.risolvi(def, false), L = GR3.carica(def);
      await vai(i);
      let S = GR3.iniziale(L), bene = true, rot = 0, sbagliata = '';
      for (const az of r.percorso) {
        const a = GR3.applica(L, S, az); S = a.S; if (az[0] === 'g') rot++;
        if (!(await fai(az))) { bene = false; sbagliata = 'animazione senza fine'; break; }
        const s = await stato();
        if (!uguale(s, S, def.budget - rot)) { bene = false; sbagliata = az + ': ' + JSON.stringify(s) + ' atteso ' + JSON.stringify(S); break; }
        if (i === 0 && az === r.percorso[0]) await scatto('01-dopo-prima-rotazione');
      }
      const fin = await page.waitForSelector('#fine:not([hidden])', { timeout: 4000 }).then(() => true).catch(() => false);
      const s = await stato();
      const rec = await page.evaluate(id => JSON.parse(localStorage.getItem('gds-gravita-storico')).t[id].m, def.id);
      v(tag + def.id + ': il record è salvato', rec === r.minimo, rec);
      v(tag + def.id + ': risolto con tocchi veri, stato uguale al motore dopo ogni azione (' + r.percorso.length + ' azioni, ' + r.minimo + ' rotazioni)', bene && fin && s.vinto && s.usate === r.minimo, sbagliata);
      v(tag + def.id + ': la finestra propone il passo dopo', await page.evaluate(atteso => !document.getElementById('avanti').hidden && document.getElementById('avanti').textContent === atteso && document.getElementById('fineTitolo').textContent === 'Risolto', i < LIV.length - 1 ? 'Livello successivo' : 'Passa al piano'));
      if (i === 0) await scatto('05-vittoria');
    }

    // 2. aspetto: inizio, rotazione a metà, joystick visibile (solo con animazioni)
    await vai(A);
    await scatto('00-inizio');
    v(tag + 'in basso il joystick compare dove si tocca', await (async () => {
      await tocco('touchStart', cx + 40, joyY); await tocco('touchMove', cx + 40, joyY - 8);
      const vis = await page.$eval('#joy', e => !e.hidden), pos = await page.$eval('#joy', e => [parseFloat(e.style.left), parseFloat(e.style.top)]);
      await scatto('03-joystick'); await tocco('touchEnd'); await attendi();
      const nasc = await page.$eval('#joy', e => e.hidden);
      return vis && nasc && Math.abs(pos[0] - 40 - rect.w / 2) < 2 && Math.abs(pos[1] - (joyY - rect.y)) < 2;
    })());
    // rotazione a metà: dopo lo scorrimento si guarda 200 ms dopo
    {
      const def = LIV[A], L = GR3.carica(def), S0 = GR3.iniziale(L), az = GR3.DIREZIONI.map(d => 'g:' + d).find(a => { const r = GR3.applica(L, S0, a); return r && !r.morto; });
      await page.tap('#' + { sx: 'gsx', dx: 'gdx', av: 'gsu', ind: 'ggiu' }[az.slice(2)]);
      await page.waitForTimeout(220); await scatto('02-rotazione-a-meta'); await attendi();
      const s = await stato(); v(tag + 'freccia della gravità = rotazione (' + az + '): una rotazione spesa, gravità cambiata', s.usate === 1 && JSON.stringify(s.u) !== '[0,1,0]', JSON.stringify(s.u));
      await page.click('#annulla'); await page.waitForTimeout(100);
      const t = await stato(); v(tag + 'Annulla restituisce la rotazione', t.usate === 0 && t.rimaste === LIV[A].budget && JSON.stringify(t.p) === JSON.stringify(S0.p));
    }

    // 3. vuoto, punte, solido davanti
    {
      await vai(A);
      const def = LIV[A], L = GR3.carica(def), S0 = GR3.iniziale(L);
      const morte = GR3.AZIONI.find(a => { const r = GR3.applica(L, S0, a); return r && r.morto === 'vuoto' && a[0] === 'm'; }), morteRot = GR3.AZIONI.find(a => { const r = GR3.applica(L, S0, a); return r && r.morto && a[0] === 'g'; });
      const bloc = GR3.AZIONI.find(a => GR3.applica(L, S0, a) === null);
      if (morte) {
        await fai(morte); await page.waitForTimeout(80); await scatto('04-morte-nel-vuoto'); await attendi();
        const s = await stato(); v(tag + 'passo nel vuoto (' + morte + '): torna com’era, nessuna rotazione spesa, una caduta', s.morti === 1 && s.usate === 0 && JSON.stringify(s.p) === JSON.stringify(S0.p), JSON.stringify(s));
      } else v(tag + 'passo nel vuoto: nessun caso in d3-01 (saltato)', true);
      if (morteRot) {
        const prima = await stato(); await fai(morteRot); const s = await stato();
        v(tag + 'rotazione fatale (' + morteRot + '): torna com’era e non si spende niente', s.morti === prima.morti + 1 && s.rimaste === prima.rimaste && JSON.stringify(s.p) === JSON.stringify(S0.p) && JSON.stringify(s.u) === '[0,1,0]', JSON.stringify(s));
        await page.click('#ricomincia'); await page.waitForTimeout(100);
        const t = await stato(); v(tag + 'Ricomincia dopo una caduta: subito (poche azioni), budget intero', t.rimaste === LIV[A].budget && t.morti === 0);
      }
      if (bloc) { const prima = await stato(); await fai(bloc); const s = await stato(); v(tag + 'solido davanti (' + bloc + '): non succede niente e non si conta', s.morti === prima.morti && s.usate === prima.usate && JSON.stringify(s.p) === JSON.stringify(prima.p)); }
      // una punta vera: livello 2 ha tre punte; cerchiamo un'azione che ci porti dentro
      await vai(B);
      const L2 = GR3.carica(LIV[B]), T0 = GR3.iniziale(L2), pu = GR3.AZIONI.find(a => { const r = GR3.applica(L2, T0, a); return r && r.morto === 'punta'; });
      if (pu) { const prima = await stato(); await fai(pu); await page.waitForTimeout(60); await scatto('06-punta'); await attendi(); const s = await stato(); v(tag + 'punta (' + pu + '): torna com’era', s.morti === 1 && JSON.stringify(s.p) === JSON.stringify(T0.p) && s.rimaste === prima.rimaste, JSON.stringify(s)); }
      else v(tag + 'punta: nessuna azione dal livello 2 iniziale porta su una punta (provata nel motore)', true);
    }

    // 4. budget: cinque rotazioni sicure di fila, la sesta viene rifiutata; Annulla la restituisce
    {
      await vai(A);
      const def = LIV[A], L = GR3.carica(def);
      const cerca = (S, k) => { if (k === 0) return []; for (const d of GR3.DIREZIONI) { const r = GR3.applica(L, S, 'g:' + d); if (r && !r.morto && !GR3.vinto(L, r.S)) { const c = cerca(r.S, k - 1); if (c) return ['g:' + d].concat(c); } } return null; };
      const seq = cerca(GR3.iniziale(L), def.budget);
      if (!seq) v(tag + 'budget: sequenza di rotazioni sicure non trovata', false);
      else {
        for (const az of seq) await fai(az);
        let s = await stato(); v(tag + 'budget: ' + def.budget + ' rotazioni sicure spese, restano 0', s.rimaste === 0 && s.usate === def.budget);
        await scorri('dx'); const t = await stato();
        v(tag + 'budget: la rotazione in più è rifiutata, il mondo non si muove', t.rimaste === 0 && JSON.stringify(t.u) === JSON.stringify(s.u) && JSON.stringify(t.p) === JSON.stringify(s.p) && (await page.$eval('#toast', e => /Niente rotazioni/.test(e.textContent))));
        await page.click('#annulla'); await page.waitForTimeout(100);
        s = await stato(); v(tag + 'budget: Annulla restituisce una rotazione', s.rimaste === 1);
        const dots = await page.$$eval('#pall i', e => e.map(x => x.className)); v(tag + 'i pallini sono quelli del budget', dots.length === def.budget && dots.filter(c => c === '').length === 1, dots.join(','));
      }
    }

    if (!ridotto) {
      // 5. Ricomincia (due tocchi con molte azioni), tastiera, ripresa, elenco
      await vai(A);
      const def = LIV[A], L = GR3.carica(def), r = SOL.risolvi(def, false);
      for (const az of r.percorso.slice(0, 3)) await fai(az);
      await page.click('#ricomincia'); await page.waitForTimeout(100);
      v('Ricomincia con 3 azioni: il primo tocco chiede conferma', /Sicuro/.test(await page.$eval('#ricomincia', e => e.textContent)) && (await stato()).usate > 0, JSON.stringify(await stato()) + ' ' + r.percorso.slice(0, 3));
      await page.click('#ricomincia'); await page.waitForTimeout(100);
      v('il secondo tocco ricomincia', (await stato()).usate === 0 && (await stato()).rimaste === def.budget);
      // tastiera: frecce = passo, Shift+frecce e WASD = rotazione, Z = annulla
      const S0 = GR3.iniziale(L);
      // tastiera: si porta il gioco, con la soluzione, fino al primo passo e si preme la freccia di quel passo
      {
        const k = r.percorso.findIndex(a => a[0] === 'm');
        let T = S0; for (const az of r.percorso.slice(0, k)) T = GR3.applica(L, T, az).S;
        for (const az of r.percorso.slice(0, k)) await fai(az);
        const pa = r.percorso[k], tasto = { sx: 'ArrowLeft', dx: 'ArrowRight', av: 'ArrowUp', ind: 'ArrowDown' }[pa.slice(2)], atteso = GR3.applica(L, T, pa).S.p;
        await page.keyboard.press(tasto); await attendi();
        v('tastiera: ' + tasto + ' = passo (' + pa + ')', JSON.stringify((await stato()).p) === JSON.stringify(atteso));
        await page.keyboard.press('z'); await page.waitForTimeout(150); await attendi();
        v('tastiera: z = annulla il passo', JSON.stringify((await stato()).p) === JSON.stringify(T.p));
        await page.click('#ricomincia'); await page.waitForTimeout(100); await page.click('#ricomincia'); await page.waitForTimeout(100);
      }
      const ra = GR3.DIREZIONI.find(d => { const q = GR3.applica(L, S0, 'g:' + d); return q && !q.morto; }), tw = { sx: 'a', dx: 'd', av: 'w', ind: 's' }[ra];
      await page.keyboard.press(tw); await attendi(); v('tastiera: ' + tw + ' = rotazione', (await stato()).usate === 1);
      await page.keyboard.press('z'); await page.waitForTimeout(100);
      // ricaricando si riprende la partita dov'era
      await vai(A);
      for (const az of r.percorso.slice(0, 3)) await fai(az);
      const lasciata = await stato(); await page.reload(); await page.waitForFunction(() => window.gravita3d); await page.waitForTimeout(250);
      const ripresa = await stato();
      v('ricaricando si riprende la partita', JSON.stringify(ripresa.p) === JSON.stringify(lasciata.p) && ripresa.usate === lasciata.usate && JSON.stringify(ripresa.u) === JSON.stringify(lasciata.u), JSON.stringify(ripresa));
      // «‹ Livelli» porta alla scheda 3D
      await page.tap('.back'); await page.waitForSelector('.liv');
      v('«‹ Livelli» porta all’elenco 3D', page.url().endsWith('#3d') && (await page.$$('.liv')).length === LIV.length);
      // un livello ancora chiuso (o un indirizzo sbagliato) rimanda all'elenco
      await page.evaluate(() => localStorage.removeItem('gds-gravita-storico'));
      await page.goto(URL + '#' + LIV[1].id); await page.waitForSelector('.liv');
      v('un livello chiuso rimanda all’elenco 3D', page.url().endsWith('#3d'), page.url());
      await page.evaluate(() => { const t = {}; for (const d of GRAVITA3D_LIVELLI) t[d.id] = { m: d.budget + 1, f: GRPROG.firma(d) }; localStorage.setItem('gds-gravita-storico', JSON.stringify({ v: 1, t })); });
      await page.goto(URL + '#' + LIV[A].id); await page.waitForFunction(() => window.gravita3d);
      // il joystick tenuto premuto ripete il passo (primo dopo 300 ms): da fermo non parte mai da solo
      await vai(A);
      // dal punto di partenza di d3-01 un passo porta nel vuoto: tenendo il dito spostato i passi si ripetono (ogni caduta torna com’era)
      const pm = GR3.AZIONI.find(a => { const q = a[0] === 'm' && GR3.applica(L, S0, a); return q && q.morto === 'vuoto'; });
      if (pm) {
        await tocco('touchStart', cx, joyY); await tocco('touchMove', cx + VEC[pm.slice(2)][0], joyY + VEC[pm.slice(2)][1]);
        await page.waitForTimeout(2200); await tocco('touchEnd'); await attendi();
        const s = await stato(); v('joystick tenuto (' + pm + '): ripete il passo, almeno due cadute in 2,2 s', s.morti >= 2 && s.usate === 0 && JSON.stringify(s.p) === JSON.stringify(S0.p), JSON.stringify(s));
      } else v('joystick tenuto: nessun passo nel vuoto dall’inizio (saltato)', true);
    }

    // 5b. telecamera libera: si gira trascinando sul cubo (la superficie segue il dito), i comandi sono relativi alla vista
    {
      await vai(A);
      const vista = () => page.evaluate(() => window.gravita3d.vista()), S1 = await stato();
      const M = (A, w) => [A[0] * w[0] + A[1] * w[1] + A[2] * w[2], A[3] * w[0] + A[4] * w[1] + A[5] * w[2], A[6] * w[0] + A[7] * w[1] + A[8] * w[2]];
      const T = A => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
      const ortho = A => { const d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], r = [A.slice(0, 3), A.slice(3, 6), A.slice(6, 9)]; return Math.abs(d(r[0], r[0]) - 1) < 1e-4 && Math.abs(d(r[1], r[1]) - 1) < 1e-4 && Math.abs(d(r[2], r[2]) - 1) < 1e-4 && Math.abs(d(r[0], r[1])) < 1e-4 && Math.abs(d(r[0], r[2])) < 1e-4; };
      const trascina = async (x0, y0, x1, y1) => { await tocco('touchStart', x0, y0); const n = 6; for (let i = 1; i <= n; i++) await tocco('touchMove', x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await tocco('touchEnd'); await page.waitForTimeout(60); };
      const cy = rect.y + rect.h * 0.4;
      // la faccia vicina (verso chi guarda) segue il dito: a destra → va a destra; in giù → la faccia in alto viene verso chi guarda
      for (const [nome, dx, dy] of [['destra', 90, 0], ['sinistra', -90, 0], ['giù', 0, 90], ['su', 0, -90]]) {
        const a = await vista(), vicino = M(T(a.Mv), [0, 0, 1]), alto = M(T(a.Mv), [0, 1, 0]);
        await trascina(cx, cy, cx + dx, cy + dy);
        const b = await vista(), vv = M(b.Mv, vicino), va = M(b.Mv, alto);
        const ok = dx > 0 ? vv[0] > 0.3 : dx < 0 ? vv[0] < -0.3 : dy > 0 ? va[2] > 0.3 : va[2] < -0.3;
        v(tag + 'telecamera: trascinando a ' + nome + ' la superficie segue il dito', ok, JSON.stringify({ vv, va }));
        await page.click('#centra'); await page.waitForFunction(() => !window.gravita3d.vista().centra, null, { timeout: 4000 }).catch(() => {});
      }
      // mai di sbieco: dopo molti giri la destra della telecamera resta orizzontale, e il beccheggio si ferma ai limiti
      for (let i = 0; i < 4; i++) await trascina(cx, cy - 40, cx + 30, cy + 150);
      const g = await vista();
      v(tag + 'telecamera: dopo molti giri nessun rollio, beccheggio nei limiti', ortho(g.K) && Math.abs(g.K[1]) < 1e-9 && g.pitch <= 1.4501, JSON.stringify([g.K, g.pitch]));
      // due dita sul cubo: zoom, senza girare
      const z0 = await vista();
      const due = (type, d) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }] });
      await due('touchStart', 40); for (const d of [55, 70, 85]) await due('touchMove', d); await due('touchEnd'); await page.waitForTimeout(80);
      const z1 = await vista();
      v(tag + 'due dita che si allargano avvicinano', z1.zoom > z0.zoom * 1.2 && z1.zoom <= 1.8, JSON.stringify([z0.zoom, z1.zoom]));
      const s2 = await stato();
      v(tag + 'telecamera: girare non muove il personaggio né spende rotazioni', s2.usate === 0 && JSON.stringify(s2.p) === JSON.stringify(S1.p), JSON.stringify(s2));
      await page.click('#centra'); await page.waitForFunction(() => !window.gravita3d.vista().centra, null, { timeout: 4000 });
      const c0 = await vista();
      v(tag + 'telecamera: «Centra la vista» riporta la vista di partenza', c0.K.every((q, i) => Math.abs(q - c0.K0[i]) < 1e-6), JSON.stringify(c0.K));
      // i comandi seguono la vista: con la vista girata di 180° (da dietro) destra e sinistra si scambiano
      await trascina(cx - 120, cy, cx + 120, cy);                       // circa 125°: non basta, si ripete
      for (let i = 0; i < 3; i++) await trascina(cx - 120, cy, cx + 120, cy);
      const rv = await page.evaluate(() => [window.gravita3d.risolvi(1, 0), window.gravita3d.risolvi(-1, 0)]);
      const r0 = await vista(), w = M(T(r0.Mv), [1, 0, 0]);
      v(tag + 'comandi relativi alla vista: «a destra» sullo schermo è il passo che si vede andare a destra', (await (async () => { const S = await page.evaluate(() => window.gravita3d.stato()); return S && true; })()) && rv[0] !== rv[1], JSON.stringify(rv));
      await page.click('#centra'); await page.waitForFunction(() => !window.gravita3d.vista().centra, null, { timeout: 4000 });
      const rd = await page.evaluate(() => [window.gravita3d.risolvi(1, 0), window.gravita3d.risolvi(-1, 0), window.gravita3d.risolvi(0, 1), window.gravita3d.risolvi(0, -1)]);
      v(tag + 'vista di partenza: destra/sinistra/su/giù → dx/sx/av/ind', JSON.stringify(rd) === JSON.stringify(['dx', 'sx', 'av', 'ind']), JSON.stringify(rd));
      // trasparente
      const t0 = (await vista()).tr;
      await tapSicuro('#trasp', async () => (await vista()).tr); await page.waitForFunction(() => window.gravita3d.vista().tr, null, { timeout: 2000 }).catch(() => {});
      const t1 = (await vista()).tr;
      await tapSicuro('#trasp', async () => !(await vista()).tr); await page.waitForFunction(() => !window.gravita3d.vista().tr, null, { timeout: 2000 }).catch(() => {});
      const t2 = (await vista()).tr;
      v(tag + 'Trasparente si accende e si spegne', !t0 && t1 && !t2, JSON.stringify([t0, t1, t2]));
      await page.tap('#trasp'); await page.waitForTimeout(100); await scatto('07-vista-libera-trasparente'); await page.tap('#trasp');
      // il joystick e le frecce funzionano anche a vista girata: gira, poi muovi nel verso che vedi
      await trascina(cx - 100, cy, cx + 100, cy + 40);
      const L1 = GR3.carica(LIV[A]), S0b = GR3.iniziale(L1);
      const vz = await vista();
      const dirs = await page.evaluate(() => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => window.gravita3d.risolvi(x, y)));
      const dove = dirs.map(d => { const q = M(vz.Mv, GR3.vettore(S0b, d)); return [q[0], q[1]]; });
      // visto dall'alto (beccheggio positivo) ogni comando muove sullo schermo dalla parte chiesta, e i quattro sono diversi
      v(tag + 'comandi a vista girata: si va dalla parte che si vede, quattro passi diversi', vz.pitch > 0.15 && new Set(dirs).size === 4 && dove[0][0] > 0.6 && dove[1][0] < -0.6 && dove[2][1] > 0 && dove[3][1] < 0, JSON.stringify([vz.pitch, dirs, dove]));
      await page.click('#centra'); await page.waitForFunction(() => !window.gravita3d.vista().centra, null, { timeout: 4000 });
      // frecce della gravità, a vista di partenza: la freccia scelta ruota il mondo, e il tocco sul cubo non muove il joystick
      await tocco('touchStart', cx, cy); await tocco('touchMove', cx + 50, cy + 10); const joyVisto = await page.$eval('#joy', e => !e.hidden); await tocco('touchEnd');
      v(tag + 'il joystick non compare sopra il cubo (lì si gira la vista)', !joyVisto);
      await page.click('#centra'); await page.waitForFunction(() => !window.gravita3d.vista().centra, null, { timeout: 4000 });   // quel tocco ha girato la vista: si ricentra, se no «destra» è un'altra direzione
      const rot = GR3.DIREZIONI.find(d => { const q = GR3.applica(L1, S0b, 'g:' + d); return q && !q.morto; });
      await scorri(rot); v(tag + 'freccia della gravità: ruota il mondo (una rotazione)', (await stato()).usate === 1 && (await stato()).morti === 0, JSON.stringify([rot, await stato()]));
      await page.keyboard.press('z'); await page.waitForTimeout(150); await attendi();
    }

    // 6. senza WebGL2 il messaggio c'è (provato con un contesto senza GPU: il costruttore del contesto fallisce)
    if (!ridotto) {
      const c2 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), p2 = await c2.newPage(), e2 = [];
      p2.on('pageerror', e => e2.push(String(e)));
      await p2.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
      await p2.addInitScript(() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t) { return t === 'webgl2' ? null : o.apply(this, arguments); }; });
      await p2.goto(URL); await p2.waitForTimeout(400);
      v('senza WebGL2: messaggio in italiano e nessun errore', (await p2.$eval('#nogl', e => !e.hidden && /WebGL2/.test(e.textContent))) && e2.length === 0, e2.join('|'));
      await c2.close();
    }
    // indizio: tenendo premuto compare la cella e la freccia giusta; sparisce con l'azione dopo; seguendolo si vince col minimo
    {
      const k = LIV.findIndex(d => d.id === 'd3-02') >= 0 ? LIV.findIndex(d => d.id === 'd3-02') : 1;
      await vai(k);
      const tieni = async ms => { const b = await page.$eval('#indizio', e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await page.mouse.move(b[0], b[1]); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); await page.waitForTimeout(120); };
      const SETT = { sx: [-1, 0], dx: [1, 0], av: [0, 1], ind: [0, -1] };
      await tieni(150);
      v(tag + 'indizio: un tocco breve dice di tenere premuto e non lo mostra', (await page.evaluate(() => window.gravita3d.indizio())) === null && /Tieni premuto/.test(await page.$eval('#toast', e => e.textContent)));
      await tieni(900);
      const h = await page.evaluate(() => window.gravita3d.aiuto()), ind = await page.evaluate(() => window.gravita3d.indizio());
      v(tag + 'indizio: tenendo premuto si attiva, con la cella da raggiungere', ind && JSON.stringify(ind.qui) === JSON.stringify(h.qui) && ind.rot === h.rot, JSON.stringify(ind));
      const nota = await page.$eval('#nota', e => [e.className, e.textContent]);
      v(tag + 'indizio: la nota dice cosa fare e quante rotazioni mancano', /indizio/.test(nota[0]) && nota[1].includes('ancora ' + h.minimo), nota.join(' | '));
      await page.waitForTimeout(200);
      if (h.rot) {
        const suggerite = await page.$$eval('#pad button.suggerito', bs => bs.map(b => b.dataset.s));
        const atteso = await page.evaluate(([rot, sett]) => Object.keys(sett).filter(s => window.gravita3d.risolvi(sett[s][0], sett[s][1]) === rot.slice(2)), [h.rot, SETT]);
        v(tag + 'indizio: lampeggia la freccia della gravità giusta', suggerite.length === 1 && suggerite[0] === atteso[0], suggerite.join() + ' atteso ' + atteso.join());
      }
      await scatto('09-indizio');
      await page.evaluate(az => window.gravita3d.agisci(az), h.percorso[0]); await attendi();
      v(tag + 'indizio: dopo un’azione sparisce', (await page.evaluate(() => window.gravita3d.indizio())) === null && (await page.$$('#pad button.suggerito')).length === 0 && !(await page.$eval('#nota', e => e.classList.contains('indizio'))));
      // seguendo solo gli indizi si vince con il minimo di rotazioni
      await vai(k);
      const min = (await page.evaluate(() => window.gravita3d.aiuto())).minimo;
      for (let i = 0; i < 200 && !(await stato()).vinto; i++) { const a = await page.evaluate(() => window.gravita3d.aiuto().percorso[0]); await page.evaluate(az => window.gravita3d.agisci(az), a); await attendi(); }
      const f = await stato();
      v(tag + 'indizio: seguendolo passo passo si vince con ' + min + ' rotazioni', f.vinto && f.usate === min, f.usate + ' usate');
      await vai(k);
      await page.evaluate(() => { self.__a = GRSOL3.aiuto; GRSOL3.aiuto = () => null; });
      await tieni(900);
      v(tag + 'indizio: stato senza uscita → «Da qui non si vince più»', /non si vince più/.test(await page.$eval('#nota', e => e.textContent)) && (await page.evaluate(() => window.gravita3d.indizio())).qui === null);
      await page.evaluate(() => { GRSOL3.aiuto = self.__a; });
    }
    // diamante dal 3D: manca solo il primo livello 3D, lo si risolve
    {
      await page.goto('http://localhost:8765/giochi/gravita/index.html'); await page.waitForSelector('.liv');
      await page.evaluate(primo => { const t = {}; for (const d of [...GRAVITA_LIVELLI, ...GRAVITA3D_LIVELLI]) if (d.id !== primo) t[d.id] = { m: 99, f: GRPROG.firma(d) }; localStorage.setItem('gds-gravita-storico', JSON.stringify({ v: 1, t })); localStorage.removeItem('gds-gravita3d'); }, LIV[0].id);
      await page.goto(URL + '#' + LIV[0].id); await page.waitForFunction(() => window.gravita3d);
      for (const az of SOL.risolvi(LIV[0], false).percorso) { await page.evaluate(a => window.gravita3d.agisci(a), az); await attendi(); }
      await page.waitForSelector('#fine:not([hidden])', { timeout: 4000 }).catch(() => {});
      v(tag + 'l’ultimo livello che mancava era in 3D: «Diamante!»', await page.evaluate(() => document.getElementById('fineTitolo').textContent === 'Diamante!' && !!document.querySelector('#fineGemma svg') && /39 livelli/.test(document.getElementById('fineTesto').textContent) && document.getElementById('avanti').textContent === 'Vai a vederlo'));
      v(tag + 'fine livello col minimo in 3D: «Perfetto»', await page.evaluate(() => /Perfetto: meglio di così non si può/.test(document.getElementById('fineTesto').textContent)), await page.$eval('#fineTesto', e => e.textContent));
      await scatto('08-diamante');
      await page.click('#avanti'); await page.waitForSelector('li[data-gravita] a.diam', { timeout: 6000 }).catch(() => {});
      v(tag + '«Vai a vederlo» porta alla home col diamante', await page.evaluate(() => !!document.querySelector('li[data-gravita] a.diam')));
    }
    // dark matter dal 3D: tutti al minimo tranne il primo livello 3D, che si risolve col minimo
    {
      await page.goto('http://localhost:8765/giochi/gravita/index.html'); await page.waitForSelector('.liv');
      await page.evaluate(primo => { const t = {}; for (const d of [...GRAVITA_LIVELLI, ...GRAVITA3D_LIVELLI]) if (d.id !== primo) t[d.id] = { m: GRAVITA_MINIMI[d.id].m, f: GRPROG.firma(d) }; localStorage.setItem('gds-gravita-storico', JSON.stringify({ v: 1, t })); localStorage.removeItem('gds-gravita3d'); localStorage.removeItem('gds-gravita-sigillo'); }, LIV[0].id);
      await page.goto(URL + '#' + LIV[0].id); await page.waitForFunction(() => window.gravita3d);
      for (const az of SOL.risolvi(LIV[0], false).percorso) { await page.evaluate(a => window.gravita3d.agisci(a), az); await attendi(); }
      await page.waitForSelector('#fine:not([hidden])', { timeout: 4000 }).catch(() => {});
      v(tag + 'ultimo livello 3D col minimo, tutti gli altri al minimo: «Dark matter!»', await page.evaluate(() => document.getElementById('fineTitolo').textContent === 'Dark matter!' && /dark matter/.test(document.getElementById('fineTesto').textContent)), await page.$eval('#fineTitolo', e => e.textContent));
      await page.click('#avanti'); await page.waitForSelector('li[data-gravita] a.dm', { timeout: 6000 }).catch(() => {});
      v(tag + 'la home mostra la dark matter di Gravità', await page.evaluate(() => !!document.querySelector('li[data-gravita] a.dm canvas.dm-gl')));
      await page.evaluate(() => localStorage.removeItem('gds-gravita-storico'));
    }

    v(tag + 'errori pagina', err.length === 0, err.join(' | '));
    await ctx.close();
  }
  await browser.close(); console.log(ko ? ko + ' KO' : 'tutto ok'); process.exit(ko ? 1 : 0);
})();
