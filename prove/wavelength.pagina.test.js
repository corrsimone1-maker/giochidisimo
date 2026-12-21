// Prova nel browser di Wavelength, con tocchi veri: ruota col tasto e col dito, sbirciare tenendo premuto
// (il bersaglio non è mai nella pagina a coperchio chiuso), lancetta trascinata, sinistra/destra, scoperta,
// salvataggio, cooperativa, vittoria, impostazioni, Reset, regolamento e impaginazione.
//   python3 -m http.server 8765 &
//   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node prove/wavelength.pagina.test.js
// Con SCATTI=cartella salva gli screenshot.
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node-tools/node_modules/playwright');
const assert = require('assert');
const fs = require('fs');
const BASE = process.env.ROOT || 'http://localhost:8765/';
const SCATTI = process.env.SCATTI || '';
if (SCATTI) fs.mkdirSync(SCATTI, { recursive: true });
let ok = 0; const bene = m => { ok++; console.log('ok  ', m); };

(async () => {
  const browser = await chromium.launch();
  const errori = [];
  async function telefono(viewport = { width: 390, height: 844 }) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    const page = await ctx.newPage();
    page.on('pageerror', e => errori.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errori.push('console: ' + m.text()); });
    await page.goto(BASE + 'giochi/wavelength/');
    await page.waitForFunction(() => typeof WL !== 'undefined' && document.querySelector('#sx').textContent);
    const cdp = await ctx.newCDPSession(page);
    const tocco = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const t = {
      ctx, page,
      ev: (f, a) => page.evaluate(f, a),
      S: () => page.evaluate(() => JSON.parse(JSON.stringify(S))),
      settori: () => page.evaluate(() => document.querySelectorAll('#settori path').length),
      coperchio: () => page.evaluate(() => apertura),
      tap: sel => page.tap(sel),
      attesa: (f, ms = 6000) => page.waitForFunction(f, null, { timeout: ms }),
      pausa: (ms = 400) => page.waitForTimeout(ms),
      /* punto dello schermo di un punto della ruota: angolo (0 sinistra, 180 destra) e raggio */
      punto: (a, r) => page.evaluate(([a, r]) => { const svg = document.querySelector('#ruota'); const p = new DOMPoint(-Math.cos(a * Math.PI / 180) * r, -Math.sin(a * Math.PI / 180) * r).matrixTransform(svg.getScreenCTM()); return [p.x, p.y]; }, [a, r]),
      async trascina(da, a, r = 120, passi = 8) {
        let [x, y] = await t.punto(da, r); await tocco('touchStart', x, y);
        for (let i = 1; i <= passi; i++) { [x, y] = await t.punto(da + (a - da) * i / passi, r); await tocco('touchMove', x, y); await page.waitForTimeout(16); }
        /* il dito si ferma prima di alzarsi: senza, Chrome vede uno «slancio» e mangia il tocco dopo */
        await page.waitForTimeout(120); await tocco('touchMove', x, y);
        await tocco('touchEnd');
      },
      async premi(sel) { const b = await page.locator(sel).boundingBox(); await tocco('touchStart', b.x + b.width / 2, b.y + b.height / 2); },
      lascia: () => tocco('touchEnd'),
      async tieni(sel, ms = 900) { await t.premi(sel); await page.waitForTimeout(ms); await t.lascia(); },
      scatto: async n => { if (SCATTI) await page.screenshot({ path: `${SCATTI}/${n}.png` }); }
    };
    return t;
  }

  const t = await telefono();
  {
    const S = await t.S();
    assert.equal(S.fase, 'gira'); assert.equal(S.modo, 'squadre'); assert.equal(S.punti[S.turno], 0); assert.equal(S.punti[1 - S.turno], 1);
    assert.equal(await t.settori(), 0); assert.equal(await t.coperchio(), 0);
    assert.ok(await t.page.locator('#ago').isHidden());
    const prima = S.carta.join();
    await t.tap('#cambia'); assert.notEqual((await t.S()).carta.join(), prima);
    await t.scatto('01-inizio');
    bene('apertura: coperchio chiuso, nessun bersaglio nella pagina, «Cambia carta» funziona');
  }
  {
    await t.tap('#giraBtn');
    await t.attesa(() => !girando && S.fase === 'indizio');
    assert.equal(await t.settori(), 0, 'a coperchio chiuso il bersaglio non è nella pagina');
    assert.ok(await t.page.locator('#datoBtn').isDisabled(), 'prima bisogna guardare');
    assert.ok(await t.page.locator('#rigiraBtn').isVisible());
    await t.premi('#sbirciaBtn'); await t.pausa(500);
    assert.equal(await t.coperchio(), 180); assert.ok(await t.settori() >= 3);
    await t.scatto('02-sbircio');
    await t.lascia(); await t.pausa(500);
    assert.equal(await t.coperchio(), 0); assert.equal(await t.settori(), 0);
    assert.ok(await t.page.locator('#rigiraBtn').isHidden()); assert.ok(await t.page.locator('#cambia').isDisabled());
    bene('gira col tasto; il bersaglio si vede solo tenendo premuto, poi non si rigira più');
  }
  {
    await t.tap('#datoBtn'); await t.pausa();
    assert.equal((await t.S()).fase, 'mira');
    await t.trascina(90, 40);
    let S = await t.S(); assert.ok(Math.abs(S.ago - 40) < 3, 'lancetta a ' + S.ago);
    await t.trascina(40, 150); assert.ok(Math.abs((await t.S()).ago - 150) < 3);
    await t.scatto('03-mira');
    await t.tap('#confermaBtn'); await t.pausa();
    assert.equal((await t.S()).fase, 'lato'); assert.ok(await t.page.locator('#scopriBtn').isDisabled());
    await t.tap('#indietroBtn'); await t.pausa(); assert.equal((await t.S()).fase, 'mira');
    await t.tap('#confermaBtn'); await t.pausa(); await t.tap('#latoSx');
    assert.equal(await t.settori(), 0);
    await t.scatto('04-sinistra-destra');
    await t.tieni('#scopriBtn', 120); await t.pausa(200);
    assert.equal((await t.S()).fase, 'lato', 'un tocco breve non scopre');
    S = await t.S();
    await t.tieni('#scopriBtn', 1600); await t.attesa(() => apertura === 180);   // alzando il dito tardi non si preme «Prossimo turno»
    const D = await t.S(), presi = await t.ev(([a, c]) => WL.punti(a, c), [S.ago, S.centro]);
    assert.equal(D.fase, 'esito'); assert.equal(D.punti[S.turno], S.punti[S.turno] + presi);
    assert.equal(D.punti[1 - S.turno], S.punti[1 - S.turno] + (presi < 4 && S.centro < S.ago ? 1 : 0));
    assert.ok(await t.settori() >= 3);
    await t.scatto('05-esito');
    await t.page.reload(); await t.attesa(() => typeof S !== 'undefined' && apertura === 180);
    assert.equal((await t.S()).fase, 'esito');
    bene('lancetta trascinata, sinistra/destra, scoperta tenendo premuto, punti giusti, ripresa dopo il ricaricamento');
  }
  {
    await t.tap('#prossimoBtn'); await t.pausa();
    assert.equal((await t.S()).fase, 'gira'); assert.equal(await t.coperchio(), 0);
    await t.tap('#ruota'); await t.pausa(200); assert.equal((await t.S()).fase, 'gira', 'un tocco non gira');
    const prima = await t.ev(() => angolo);
    await t.trascina(30, 130, 150, 6);
    await t.attesa(() => !girando && S.fase === 'indizio');
    assert.notEqual(await t.ev(() => angolo), prima);
    assert.equal(await t.settori(), 0);
    await t.premi('#sbirciaBtn'); await t.pausa(400);
    await t.page.reload(); await t.lascia(); await t.attesa(() => typeof S !== 'undefined' && document.querySelector('#sx').textContent);
    assert.equal(await t.coperchio(), 0); assert.equal(await t.settori(), 0);
    bene('la ruota si gira col dito; ricaricando mentre si sbircia il coperchio torna chiuso');
  }
  {
    await t.tap('#setBtn'); await t.pausa(); await t.scatto('06-impostazioni');
    await t.tap('#modoSeg [data-m="coop"]'); assert.equal((await t.S()).modo, 'squadre', 'partita in corso: serve il secondo tocco');
    await t.tap('#modoSeg [data-m="coop"]'); assert.equal((await t.S()).modo, 'coop');
    await t.tap('#setDone'); await t.pausa();
    let turni = 0;
    for (;;) {
      await t.tap('#giraBtn'); await t.attesa(() => !girando && S.fase === 'indizio');
      await t.tieni('#sbirciaBtn', 250); await t.pausa(100);
      await t.tap('#datoBtn'); await t.pausa();
      const c = (await t.S()).centro;
      if (turni === 0) await t.trascina(90, c); else await t.trascina(90, c < 90 ? 178 : 2);
      await t.tieni('#scopriBtn'); await t.pausa(450);
      const S = await t.S(); turni++;
      if (turni === 1) { assert.deepEqual(S.coop, { restanti: 7, punti: 3 }, 'centro pieno: carta in più'); await t.scatto('07-cooperativa'); }
      if (S.finita) break;
      await t.tap('#prossimoBtn'); await t.pausa();
      assert.ok(turni < 20);
    }
    assert.equal(turni, 8);
    assert.equal(await t.page.textContent('#prossimoBtn'), 'Nuova partita');
    await t.scatto('08-fine-cooperativa');
    await t.tap('#prossimoBtn'); await t.pausa();
    assert.deepEqual((await t.S()).coop, { restanti: 7, punti: 0 });
    bene('cooperativa intera: 7 carte più quella del centro pieno, giudizio finale, nuova partita');
  }
  {
    await t.tap('#setBtn'); await t.pausa();
    await t.tap('#resetBtn'); assert.equal((await t.S()).modo, 'coop'); await t.tap('#resetBtn');
    assert.equal((await t.S()).modo, 'squadre');
    await t.tap('#setDone'); await t.pausa();
    await t.ev(() => { S.turno = 0; S.punti = [7, 3]; aggiorna(); });
    await t.tap('#giraBtn'); await t.attesa(() => !girando && S.fase === 'indizio');
    await t.tieni('#sbirciaBtn', 250); await t.pausa(100); await t.tap('#datoBtn'); await t.pausa();
    await t.trascina(90, (await t.S()).centro);
    await t.tap('#confermaBtn'); await t.pausa(); await t.tap('#latoDx'); await t.tieni('#scopriBtn'); await t.pausa(900);
    assert.match(await t.page.textContent('#status'), /Vince la squadra Lilla/);
    await t.scatto('09-vittoria');
    await t.tap('#setBtn'); await t.pausa(); await t.tieni('#newBtn', 1100); await t.pausa();
    assert.equal((await t.S()).fase, 'gira'); assert.ok(await t.page.locator('#settings').isHidden());
    await t.tap('#rulesBtn'); await t.pausa(); await t.scatto('10-regole');
    await t.tap('#rulesDone'); assert.ok(await t.page.locator('#rules').isHidden());
    bene('Reset in due tocchi, vittoria a 10, Nuova partita tenendo premuto, regolamento');
  }
  {
    for (const [width, height] of [[390, 844], [375, 667], [320, 568], [430, 932], [360, 640]]) {
      const u = await telefono({ width, height });
      const controlla = async fase => {
        const r = await u.ev(() => {
          const visibili = [...document.querySelectorAll('.ctrl button, .top a, .top button, #cambia')].filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden');
          const svg = document.querySelector('#ruota').getBoundingClientRect(), st = document.querySelector('#status').getBoundingClientRect(), c = document.querySelector('#cambia').getBoundingClientRect();
          const fuori = visibili.filter(b => { const q = b.getBoundingClientRect(); return q.left < -0.5 || q.right > innerWidth + .5 || q.top < -0.5 || q.bottom > innerHeight + .5; }).map(b => b.id);
          return { fuori, ruota: [svg.width, svg.height], sopra: svg.top - c.bottom, sotto: st.top - svg.bottom, scorre: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight,
            testo: [...document.querySelectorAll('.status, .estremo')].filter(e => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).length };
        });
        assert.deepEqual(r.fuori, [], `${width}×${height} ${fase}`);
        assert.ok(!r.scorre && r.ruota[0] > width * .8 && r.ruota[1] >= 120, `${width}×${height} ${fase}: ${JSON.stringify(r)}`);
        assert.ok(r.sopra >= -1 && r.sotto >= -1 && !r.testo, `${width}×${height} ${fase}: ${JSON.stringify(r)}`);
      };
      await u.ev(() => { S.carta = WAVELENGTH_CARTE.reduce((m, c) => (c[0] + c[1]).length > (m[0] + m[1]).length ? c : m); aggiorna(); });
      await controlla('gira');
      await u.ev(() => { WL.gira(S, randInt); aggiorna(); }); await controlla('indizio');
      await u.ev(() => { WL.guarda(S); WL.indizioDato(S); aggiorna(); }); await controlla('mira');
      await u.ev(() => { WL.conferma(S); aggiorna(); }); await controlla('lato');
      await u.ev(() => { WL.scegliLato(S, 1); S.centro = 90; S.ago = 90; S.punti = [9, 9]; WL.scopri(S); aggiorna(); }); await u.pausa(800); await controlla('esito');
      await u.scatto(`11-${width}x${height}`);
      await u.ctx.close();
    }
    bene('impaginazione su 5 misure in tutte le fasi: niente scorre, tasti e testi dentro lo schermo');
  }
  assert.deepEqual(errori, []);
  bene('nessun errore nella pagina né nella console');
  await browser.close();
  console.log(`\n${ok} gruppi di prove passati`);
})().catch(e => { console.error(e); process.exit(1); });
