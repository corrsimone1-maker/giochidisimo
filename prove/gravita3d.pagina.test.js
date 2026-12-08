// Prova nel browser della demo 3D di GRAVITÀ: i due livelli risolti dall'interfaccia con tocchi veri (joystick flottante in basso,
// scorrimento in alto, via CDP), vuoto, punte, solido davanti, budget, annulla, Ricomincia, tastiera, livelli, movimento ridotto.
// Serve: python3 -m http.server 8765 &   poi: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node prove/gravita3d.pagina.test.js
// Con SCATTI=cartella salva gli screenshot (inizio, a metà rotazione, joystick, morte, vittoria).
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const GR3 = require('../giochi/gravita3d/motore3d.js');
const SOL = require('../strumenti/gravita3d.js');
const self = {}; eval(fs.readFileSync(path.join(__dirname, '../giochi/gravita3d/livelli3d.js'), 'utf8'));
const LIV = self.GRAVITA3D_LIVELLI;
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
    const rect = await (async () => { await page.goto(URL + '#1'); await page.waitForFunction(() => window.gravita3d); return page.$eval('#scena', e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }); })();
    const tocco = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    const joyY = rect.y + rect.h * 0.75, swY = rect.y + rect.h * 0.3, cx = rect.x + rect.w / 2;
    const VEC = { sx: [-60, 0], dx: [60, 0], av: [0, -60], ind: [0, 60] };
    const passo = async d => { await tocco('touchStart', cx, joyY); await tocco('touchMove', cx + VEC[d][0], joyY + VEC[d][1]); await page.waitForTimeout(60); await tocco('touchEnd'); return attendi(); };
    const scorri = async d => { await tocco('touchStart', cx, swY); await tocco('touchMove', cx + VEC[d][0] / 3, swY + VEC[d][1] / 3); await tocco('touchMove', cx + VEC[d][0], swY + VEC[d][1]); await tocco('touchEnd'); return attendi(); };
    const fai = az => (az[0] === 'm' ? passo : scorri)(az.slice(2));
    const uguale = (s, S, rim) => JSON.stringify(s.p) === JSON.stringify(S.p) && JSON.stringify(s.r) === JSON.stringify(S.r) && JSON.stringify(s.u) === JSON.stringify(S.u) && s.rimaste === rim && s.monete === S.c;

    // 1. i due livelli, con tocchi veri, azione per azione
    for (let i = 0; i < LIV.length; i++) {
      const def = LIV[i], r = SOL.risolvi(def, false), L = GR3.carica(def);
      await page.evaluate(h => { location.hash = h; }, String(i + 1)); await page.waitForFunction(n => window.gravita3d.stato().livello === n, i + 1); await page.waitForTimeout(150);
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
      v(tag + def.id + ': risolto con tocchi veri, stato uguale al motore dopo ogni azione (' + r.percorso.length + ' azioni, ' + r.minimo + ' rotazioni)', bene && fin && s.vinto && s.usate === r.minimo, sbagliata);
      if (i === 0) await scatto('05-vittoria');
    }

    // 2. aspetto: inizio, rotazione a metà, joystick visibile (solo con animazioni)
    await page.evaluate(() => { location.hash = '1'; }); await page.waitForFunction(() => window.gravita3d.stato().livello === 1 && window.gravita3d.stato().usate === 0); await page.waitForTimeout(300);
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
      const def = LIV[0], L = GR3.carica(def), S0 = GR3.iniziale(L), az = GR3.DIREZIONI.map(d => 'g:' + d).find(a => { const r = GR3.applica(L, S0, a); return r && !r.morto; });
      await tocco('touchStart', cx, swY); await tocco('touchMove', cx + VEC[az.slice(2)][0], swY + VEC[az.slice(2)][1]); await tocco('touchEnd');
      await page.waitForTimeout(220); await scatto('02-rotazione-a-meta'); await attendi();
      const s = await stato(); v(tag + 'scorrimento in alto = rotazione (' + az + '): una rotazione spesa, gravità cambiata', s.usate === 1 && JSON.stringify(s.u) !== '[0,1,0]', JSON.stringify(s.u));
      await page.click('#annulla'); await page.waitForTimeout(100);
      const t = await stato(); v(tag + 'Annulla restituisce la rotazione', t.usate === 0 && t.rimaste === LIV[0].budget && JSON.stringify(t.p) === JSON.stringify(S0.p));
    }

    // 3. vuoto, punte, solido davanti
    {
      const def = LIV[0], L = GR3.carica(def), S0 = GR3.iniziale(L);
      const morte = GR3.AZIONI.find(a => { const r = GR3.applica(L, S0, a); return r && r.morto === 'vuoto' && a[0] === 'm'; }), morteRot = GR3.AZIONI.find(a => { const r = GR3.applica(L, S0, a); return r && r.morto && a[0] === 'g'; });
      const bloc = GR3.AZIONI.find(a => GR3.applica(L, S0, a) === null);
      if (morte) {
        await fai(morte); await page.waitForTimeout(80); await scatto('04-morte-nel-vuoto'); await attendi();
        const s = await stato(); v(tag + 'passo nel vuoto (' + morte + '): torna com’era, nessuna rotazione spesa, una caduta', s.morti === 1 && s.usate === 0 && JSON.stringify(s.p) === JSON.stringify(S0.p), JSON.stringify(s));
      } else v(tag + 'passo nel vuoto: nessun caso nel livello 1 (saltato)', true);
      if (morteRot) {
        const prima = await stato(); await fai(morteRot); const s = await stato();
        v(tag + 'rotazione fatale (' + morteRot + '): torna com’era ma la rotazione è spesa', s.morti === prima.morti + 1 && s.rimaste === prima.rimaste - 1 && JSON.stringify(s.p) === JSON.stringify(S0.p) && JSON.stringify(s.u) === '[0,1,0]', JSON.stringify(s));
        await page.click('#ricomincia'); await page.waitForTimeout(100);
        const t = await stato(); v(tag + 'Ricomincia dopo una perdita: subito (poche azioni), budget restituito', t.rimaste === LIV[0].budget && t.morti === 0 && t.perse === 0);
      }
      if (bloc) { const prima = await stato(); await fai(bloc); const s = await stato(); v(tag + 'solido davanti (' + bloc + '): non succede niente e non si conta', s.morti === prima.morti && s.usate === prima.usate && JSON.stringify(s.p) === JSON.stringify(prima.p)); }
      // una punta vera: livello 2 ha tre punte; cerchiamo un'azione che ci porti dentro
      await page.evaluate(() => { location.hash = '2'; }); await page.waitForFunction(() => window.gravita3d.stato().livello === 2); await page.waitForTimeout(150);
      const L2 = GR3.carica(LIV[1]), T0 = GR3.iniziale(L2), pu = GR3.AZIONI.find(a => { const r = GR3.applica(L2, T0, a); return r && r.morto === 'punta'; });
      if (pu) { const prima = await stato(); await fai(pu); await page.waitForTimeout(60); await scatto('06-punta'); await attendi(); const s = await stato(); v(tag + 'punta (' + pu + '): torna com’era', s.morti === 1 && JSON.stringify(s.p) === JSON.stringify(T0.p) && s.rimaste === prima.rimaste - (pu[0] === 'g' ? 1 : 0), JSON.stringify(s)); }
      else v(tag + 'punta: nessuna azione dal livello 2 iniziale porta su una punta (provata nel motore)', true);
    }

    // 4. budget: cinque rotazioni sicure di fila, la sesta viene rifiutata; Annulla la restituisce
    {
      await page.evaluate(() => { location.hash = '1'; }); await page.waitForFunction(() => window.gravita3d.stato().livello === 1); await page.waitForTimeout(150);
      const def = LIV[0], L = GR3.carica(def);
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
      // 5. Ricomincia (due tocchi con molte azioni), tastiera, livelli dai pallini
      // (si passa dal livello 2 perché con lo stesso indirizzo la pagina non ricarica il livello)
      await page.evaluate(() => { location.hash = '2'; }); await page.waitForFunction(() => window.gravita3d.stato().livello === 2);
      await page.evaluate(() => { location.hash = '1'; }); await page.waitForFunction(() => window.gravita3d.stato().livello === 1 && window.gravita3d.stato().usate === 0); await page.waitForTimeout(150);
      const def = LIV[0], L = GR3.carica(def), r = SOL.risolvi(def, false);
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
      // livelli dai pallini
      await page.tap('#chips button:nth-child(2)'); await page.waitForFunction(() => window.gravita3d.stato().livello === 2); await page.waitForTimeout(100);
      v('i pallini in alto cambiano livello', (await stato()).rimaste === LIV[1].budget && (await page.$eval('#nota', e => e.textContent)) === LIV[1].nota);
      // il joystick tenuto premuto ripete il passo (primo dopo 300 ms): da fermo non parte mai da solo
      await page.evaluate(() => { location.hash = '1'; }); await page.waitForFunction(() => window.gravita3d.stato().livello === 1); await page.waitForTimeout(150);
      // dal punto di partenza di livello 1 un passo porta nel vuoto: tenendo il dito spostato i passi si ripetono (ogni caduta torna com’era)
      const pm = GR3.AZIONI.find(a => { const q = a[0] === 'm' && GR3.applica(L, S0, a); return q && q.morto === 'vuoto'; });
      if (pm) {
        await tocco('touchStart', cx, joyY); await tocco('touchMove', cx + VEC[pm.slice(2)][0], joyY + VEC[pm.slice(2)][1]);
        await page.waitForTimeout(2200); await tocco('touchEnd'); await attendi();
        const s = await stato(); v('joystick tenuto (' + pm + '): ripete il passo, almeno due cadute in 2,2 s', s.morti >= 2 && s.usate === 0 && JSON.stringify(s.p) === JSON.stringify(S0.p), JSON.stringify(s));
      } else v('joystick tenuto: nessun passo nel vuoto dall’inizio (saltato)', true);
    }

    // 5b. «Guarda»: la telecamera si gira col dito, i comandi del gioco restano fermi, chiusa la vista torna da sola
    {
      await page.evaluate(() => { location.hash = '2'; }); await page.waitForFunction(() => window.gravita3d.stato().livello === 2);
      await page.evaluate(() => { location.hash = '1'; }); await page.waitForFunction(() => window.gravita3d.stato().livello === 1 && window.gravita3d.stato().usate === 0); await page.waitForTimeout(200);
      const g = () => page.evaluate(() => window.gravita3d.guardaStato()), S1 = await stato();
      v(tag + 'Guarda: all’inizio è spento e «Trasparente» non si vede', !(await g()).on && await page.$eval('#trasp', e => e.hidden));
      await page.tap('#guarda'); await page.waitForTimeout(100);
      v(tag + 'Guarda: acceso, compare «Trasparente»', (await g()).on && !(await page.$eval('#trasp', e => e.hidden)));
      await tocco('touchStart', cx - 60, joyY); await tocco('touchMove', cx, joyY); await tocco('touchMove', cx + 80, joyY + 30); await page.waitForTimeout(60);
      const joyVisto = await page.$eval('#joy', e => !e.hidden); await tocco('touchEnd');
      const g1 = await g();
      v(tag + 'Guarda: trascinare gira la visuale (rotazione e inclinazione) senza muovere il joystick', !joyVisto && g1.yaw > 0.8 && g1.pit > 0.1, JSON.stringify(g1));
      await tocco('touchStart', cx, swY); await tocco('touchMove', cx, swY - 90); await tocco('touchMove', cx, swY - 200); await tocco('touchEnd'); await page.waitForTimeout(100);
      const s2 = await stato();
      v(tag + 'Guarda: scorrere in alto non ruota il mondo e il personaggio non si muove', s2.usate === 0 && JSON.stringify(s2.p) === JSON.stringify(S1.p), JSON.stringify(s2));
      v(tag + 'Guarda: l’inclinazione ha un limite (mai capovolta)', Math.abs((await g()).pit + 0.52) <= 1.4501);
      await page.tap('#trasp'); await page.waitForFunction(() => window.gravita3d.guardaStato().tr, null, { timeout: 2000 }).catch(() => {}); await page.waitForTimeout(150);
      v(tag + 'Guarda: «Trasparente» si accende', (await g()).tr);
      await scatto('07-guarda-trasparente');
      await page.tap('#guarda'); await page.waitForTimeout(ridotto ? 300 : 1800);
      const g2 = await g();
      v(tag + 'Guarda: chiusa, la telecamera torna dritta e la trasparenza si spegne', !g2.on && !g2.tr && g2.yaw === 0 && g2.pit === 0, JSON.stringify(g2));
      const L1 = GR3.carica(LIV[0]), S0b = GR3.iniziale(L1);
      const rot = GR3.DIREZIONI.find(d => { const q = GR3.applica(L1, S0b, 'g:' + d); return q && !q.morto; });
      await scorri(rot); v(tag + 'Guarda: chiusa, i comandi normali funzionano di nuovo', (await stato()).usate === 1);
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
    v(tag + 'errori pagina', err.length === 0, err.join(' | '));
    await ctx.close();
  }
  await browser.close(); console.log(ko ? ko + ' KO' : 'tutto ok'); process.exit(ko ? 1 : 0);
})();
