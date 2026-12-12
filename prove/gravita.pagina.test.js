// Prova nel browser di GRAVITÀ: ogni livello risolto dall'interfaccia col percorso del solver, poi i gesti veri
// (joystick flottante, scorrimento, due dita, secondo pollice), morte nel vuoto e sulle punte, budget, Annulla,
// ripresa, Ricomincia, record, tastiera, schermate. Con SCATTI=cartella salva gli screenshot.
// Serve: python3 -m http.server 8765 &   poi: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node prove/gravita.pagina.test.js
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const { risolvi } = require('../strumenti/gravita.js');
const fs = require('fs'), path = require('path');
const self = {}; eval(fs.readFileSync(path.join(__dirname, '../giochi/gravita/livelli.js'), 'utf8'));
const LIV = self.GRAVITA_LIVELLI;
const SCATTI = process.env.SCATTI; if (SCATTI) fs.mkdirSync(SCATTI, { recursive: true });
let ko = 0; const v = (n, c, x) => { console.log((c ? 'ok   ' : 'KO   ') + n + (x != null && x !== '' ? ' → ' + x : '')); if (!c) ko++; };
const URL = 'http://localhost:8765/giochi/gravita/index.html';

(async () => {
  const browser = await chromium.launch();
  for (const ridotto of [false, true]) {
    const tag = ridotto ? '[ridotto] ' : '';
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: ridotto ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage(); const err = [];
    page.on('pageerror', e => err.push(String(e)));
    page.on('console', m => { if (m.type() === 'error' && !/fonts|Failed to load resource/.test(m.text())) err.push(m.text()); });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    const cdp = await ctx.newCDPSession(page);
    const libera = () => page.waitForFunction(() => G && !G.occ, null, { timeout: 8000 });
    const foto = async nome => { if (SCATTI && !ridotto) await page.screenshot({ path: path.join(SCATTI, nome + '.png') }); };
    const apri = async id => { await page.evaluate(h => { location.hash = h; }, id); await page.waitForSelector('#gioco:not([hidden]) svg'); await page.waitForTimeout(ridotto ? 60 : 350); };
    const stato = () => page.evaluate(() => ({ g: G.S.g, p: G.S.p, r: G.S.r, c: G.S.c, b: G.S.b, vinto: G.vinto, az: G.az.length, ang: G.ang }));
    /* tocchi veri tramite CDP: ogni dito è { id, x, y } */
    const tocca = async (tipo, dita) => cdp.send('Input.dispatchTouchEvent', { type: tipo, touchPoints: dita.map(d => ({ x: d.x, y: d.y, id: d.id })) });
    const centri = async () => page.evaluate(() => { const r = id => { const b = document.getElementById(id).getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }; return { scena: r('scena'), zona: r('zona') }; });

    await page.goto(URL); await page.waitForSelector('.liv');
    v(tag + 'elenco: ' + LIV.length + ' livelli in 3 capitoli, aperto solo il primo di ogni capitolo', (await page.$$('.liv')).length === LIV.length && (await page.$$('.liv.chiuso')).length === LIV.length - 3 && (await page.$$('.cap')).length === 3);
    await page.tap('#tab3d'); await page.waitForTimeout(250);
    v(tag + 'scheda 3D: i livelli 3D con le miniature, e si torna al piano', (await page.$$('.liv')).length === await page.evaluate(() => GRAVITA3D_LIVELLI.length) && (await page.$$('.liv svg path')).length > 100 && page.url().endsWith('#3d'));
    if (!ridotto) await foto('01b-elenco-3d');
    await page.tap('#tab2d'); await page.waitForTimeout(250);
    v(tag + 'scheda Piano: di nuovo i livelli piani', (await page.$$('.liv')).length === LIV.length);
    if (!ridotto) await foto('01-elenco');

    /* ---- ogni livello, risolto dall'interfaccia col percorso del solver ---- */
    for (let i = 0; i < LIV.length; i++) {
      const def = LIV[i], r = risolvi(def);
      await apri(def.id);
      let n = 0;
      for (const a of r.percorso) {
        await libera();
        if (a === 'm:+') await page.keyboard.press('ArrowRight');
        else if (a === 'm:-') await page.keyboard.press('ArrowLeft');
        else if (a === 'r:+') await (n++ % 2 ? page.keyboard.press('e') : page.tap('#rotDx'));
        else await (n++ % 2 ? page.keyboard.press('q') : page.tap('#rotSx'));
        if (i === 0 && a === 'r:+') { await page.waitForTimeout(150); await foto('02-rotazione-a-meta'); }
      }
      await page.waitForSelector('#fine:not([hidden])', { timeout: 6000 }).catch(() => {});
      const fin = await page.$eval('#fine', e => !e.hidden);
      const rec = await page.evaluate(id => { const s = JSON.parse(localStorage.getItem('gds-gravita-storico')); return s && s.t[id] && s.t[id].m; }, def.id);
      v(tag + def.id + ': la finestra dice con quante rotazioni', new RegExp('In ' + r.minimo + ' rotazion').test(await page.$eval('#fineTesto', e => e.textContent)));
      v(tag + def.id + ' «' + def.nome + '» risolto in ' + r.minimo + ' rotazioni (budget ' + def.rotazioni + ')', fin && rec === r.minimo, 'record ' + rec);
      if (def.id === 'mondo-01') await foto('03-risolto');
      if (i === LIV.length - 1) v(tag + 'finito il piano ma non il 3D: il tasto porta al 3D, niente diamante', (await page.$eval('#avanti', e => !e.hidden && e.textContent === 'Passa al 3D')) && (await page.$eval('#fineTitolo', e => e.textContent === 'Risolto')) && (await page.$eval('#cento', e => e.hidden)));
      if (def.id === 'materia-04') await foto('04-blocchi-risolto');
    }
    await page.evaluate(() => { location.hash = ''; }); await page.waitForTimeout(300);
    v(tag + 'dopo tutti: ogni livello con ✓ e niente di chiuso', (await page.$$('.liv.fatto')).length === LIV.length && (await page.$$('.liv.chiuso')).length === 0);
    if (!ridotto) await foto('05-elenco-finito');

    if (!ridotto) {
      /* ---- gesti veri ---- */
      await apri('mondo-01'); await page.evaluate(() => document.getElementById('ricomincia').click());
      const c = await centri();
      const xm = c.scena.x + c.scena.w / 2, ym = c.scena.y + c.scena.h / 2;
      // scorrimento a destra sulla stanza = senso orario: la gravità diventa «destra»
      await tocca('touchStart', [{ id: 1, x: xm - 60, y: ym }]); await tocca('touchMove', [{ id: 1, x: xm - 10, y: ym }]); await tocca('touchMove', [{ id: 1, x: xm + 40, y: ym }]); await tocca('touchEnd', []);
      await libera(); let s = await stato();
      v('scorrere a destra sulla stanza ruota in senso orario', s.g === 'dx' && s.r === 1 && s.ang === 90, JSON.stringify([s.g, s.r, s.ang]));
      await tocca('touchStart', [{ id: 1, x: xm + 60, y: ym }]); await tocca('touchMove', [{ id: 1, x: xm + 10, y: ym }]); await tocca('touchMove', [{ id: 1, x: xm - 40, y: ym }]); await tocca('touchEnd', []);
      await libera(); s = await stato();
      v('scorrere a sinistra ruota in senso antiorario (si torna alla gravità giù)', s.g === 'giu' && s.r === 2 && s.ang === 0, JSON.stringify([s.g, s.r, s.ang]));
      await page.evaluate(() => document.getElementById('ricomincia').click()); await page.waitForTimeout(250);
      // due dita che ruotano: senso orario
      await tocca('touchStart', [{ id: 1, x: xm - 60, y: ym }, { id: 2, x: xm + 60, y: ym }]);
      for (let k = 1; k <= 6; k++) { const a = k * .13, dx = Math.cos(a) * 60, dy = Math.sin(a) * 60; await tocca('touchMove', [{ id: 1, x: xm - dx, y: ym - dy }, { id: 2, x: xm + dx, y: ym + dy }]); }
      await tocca('touchEnd', []); await libera(); s = await stato();
      v('due dita che ruotano in senso orario girano il mondo (una volta sola)', s.g === 'dx' && s.r === 1, JSON.stringify([s.g, s.r]));
      await page.evaluate(() => document.getElementById('ricomincia').click()); await page.waitForTimeout(250);
      // joystick flottante: trascinare a destra nella zona cammina fino al muro
      const z = c.zona, zx = z.x + z.w / 2 - 20, zy = z.y + z.h / 2;
      await tocca('touchStart', [{ id: 1, x: zx, y: zy }]);
      v('il joystick compare dove si tocca', await page.$eval('#stick', e => e.classList.contains('su')) && Math.abs(await page.$eval('#stick', e => e.getBoundingClientRect().x + e.getBoundingClientRect().width / 2) - zx) < 3);
      await foto('06-joystick');
      await tocca('touchMove', [{ id: 1, x: zx + 30, y: zy }]); await tocca('touchMove', [{ id: 1, x: zx + 60, y: zy }]);
      await page.waitForTimeout(900); s = await stato();
      v('joystick a destra: cammina fino al muro e si ferma', s.p[0] === 3 && s.p[1] === 3, JSON.stringify(s.p));
      // secondo pollice: toccando il lato destro della scena col joystick tenuto si ruota in senso orario
      await tocca('touchStart', [{ id: 1, x: zx + 60, y: zy }, { id: 2, x: c.scena.x + c.scena.w - 40, y: c.scena.y + 120 }]);
      await tocca('touchEnd', [{ id: 1, x: zx + 60, y: zy }]); await libera(); s = await stato();
      v('con il joystick tenuto, un tocco sul lato destro ruota in senso orario', s.g === 'dx' && s.r === 1, JSON.stringify([s.g, s.r]));
      await tocca('touchEnd', []); await page.waitForTimeout(200);
      v('il joystick sparisce quando si alza il dito', !(await page.$eval('#stick', e => e.classList.contains('su'))));
      await page.evaluate(() => document.getElementById('ricomincia').click()); await page.waitForTimeout(250);

      /* ---- vuoto, punte, budget, annulla ---- */
      await apri('mondo-03');
      await page.tap('#rotDx'); await page.waitForTimeout(300); await libera(); s = await stato();
      v('mondo-03: una rotazione che butta fuori dalla mappa non vale (stato uguale, budget intatto)', s.r === 0 && s.g === 'giu' && s.ang === 0 && s.p[0] === 1, JSON.stringify([s.g, s.r, s.ang, s.p]));
      v('…e lo dice', /vuoto/i.test(await page.$eval('#stato', e => e.textContent)));
      await foto('07-vuoto');
      for (let k = 0; k < 4; k++) { await libera(); await page.keyboard.press('ArrowRight'); }
      await libera(); s = await stato();
      v('camminare fino alla cella del bordo (aperta sul vuoto) si può', s.p[0] === 5 && s.p[1] === 3, JSON.stringify(s.p));
      await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300); await libera(); s = await stato();
      v('un passo nel vuoto uccide e si torna dov\'eri', s.p[0] === 5 && s.az === 4, JSON.stringify([s.p, s.az]));
      await apri('mondo-05');
      for (let k = 0; k < 1; k++) { await libera(); await page.keyboard.press('ArrowRight'); }
      await libera(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300); await libera(); s = await stato();
      v('mondo-05: camminare sulla punta uccide, lo stato non cambia', s.p[0] === 2 && s.az === 1, JSON.stringify([s.p, s.az]));
      await foto('08-punta');
      await apri('mondo-04');
      await page.evaluate(() => document.getElementById('ricomincia').click()); await page.waitForTimeout(150);
      for (let k = 0; k < 4; k++) { await page.tap('#rotDx'); await libera(); } s = await stato();
      v('mondo-04: alla quarta rotazione (budget 3) quella in più è rifiutata', s.r === 3 && !s.vinto, JSON.stringify([s.r, s.g]));
      v('…con il messaggio', /finite/i.test(await page.$eval('#stato', e => e.textContent)));
      await page.evaluate(() => document.getElementById('ricomincia').click()); await page.waitForTimeout(150);
      await apri('mondo-01'); await page.evaluate(() => document.getElementById('ricomincia').click()); await page.waitForTimeout(150);
      await page.keyboard.press('ArrowRight'); await libera(); await page.keyboard.press('ArrowRight'); await libera(); await page.tap('#rotSx'); await libera();
      s = await stato();
      await page.tap('#annulla'); await page.waitForTimeout(500); let t = await stato();
      v('Annulla toglie l\'ultima rotazione', t.r === 0 && t.g === 'giu' && t.ang === 0 && t.az === 2, JSON.stringify([t.r, t.g, t.p, t.az]));
      await page.tap('#annulla'); await page.waitForTimeout(400); t = await stato();
      v('Annulla toglie poi tutta la camminata in una volta (due passi di fila contano come uno)', t.p.join() === '1,3' && t.az === 0, JSON.stringify([t.p, t.az]));
      v('con la storia vuota Annulla è spento', await page.$eval('#annulla', e => e.disabled));

      /* ---- ripresa, ricomincia, record ---- */
      await apri('mondo-04');
      await page.evaluate(() => document.getElementById('ricomincia').click()); await page.waitForTimeout(150);
      await page.keyboard.press('ArrowRight'); await libera(); await page.keyboard.press('ArrowRight'); await libera();
      const prima = await page.$eval('.gp', e => e.style.transform);
      await page.reload(); await page.waitForSelector('#gioco:not([hidden]) svg'); await page.waitForTimeout(400);
      v('ricaricando si riprende dalle stesse azioni', (await page.$eval('.gp', e => e.style.transform)) === prima && (await stato()).az === 2, prima);
      for (let k = 0; k < 6; k++) { await libera(); await page.keyboard.press(k % 2 ? 'ArrowLeft' : 'ArrowRight'); }
      await libera(); await page.tap('#ricomincia'); await page.waitForTimeout(150);
      v('con 6 azioni il primo tocco su Ricomincia chiede conferma', /Sicuro/.test(await page.$eval('#ricomincia', e => e.textContent)) && (await stato()).az >= 6);
      await page.tap('#ricomincia'); await page.waitForTimeout(250);
      v('il secondo tocco ricomincia', (await stato()).az === 0);
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('gds-gravita-storico')); s.t['mondo-01'].f = 'vecchia'; localStorage.setItem('gds-gravita-storico', JSON.stringify(s)); location.hash = ''; });
      await page.waitForTimeout(400);
      v('mappa cambiata: il record vecchio non vale, ma i livelli già risolti restano aperti', (await page.$$('.liv.fatto')).length === LIV.length - 1 && (await page.$$('.liv.chiuso')).length === 0, (await page.$$('.liv.chiuso')).length + ' chiusi');
      await apri('mondo-01');
      await page.keyboard.press('ArrowRight'); await libera();
      v('tastiera: freccia destra = passo', (await stato()).p.join() === '2,3');
      await page.keyboard.press('z'); await page.waitForTimeout(250);
      v('tastiera: z = annulla', (await stato()).p.join() === '1,3');
      const sovra = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight);
      v('la pagina non scorre in nessuna direzione', sovra);
      const sz = await page.$eval('#mondo', e => { const b = e.getBoundingClientRect(); return [b.width, b.height]; });
      v('la stanza sta nella scena', sz[0] <= 390 && sz[1] <= 700 && sz[0] > 200, sz.join('×'));
      await apri('materia-05'); await foto('09-blocchi');
      await apri('mondo-13'); await foto('10-livello-lungo');
    }
    /* ---- perfetto: il record uguale al minimo è oro nell'elenco; a fine livello «Perfetto» oppure «Si può fare con meno» ---- */
    {
      const GRn = require('../giochi/gravita/motore.js'), SOLn = require('../giochi/gravita/solver.js');
      const minimo = def => { const { L, S } = GRn.carica(def); return SOLn.aiuto(L, GRn.assesta(L, S).S).minimo; };
      // un percorso che vince con esattamente k rotazioni (ricerca in ampiezza sugli stati con il numero di rotazioni)
      const conRot = (def, k) => {
        const { L, S } = GRn.carica(def), S0 = GRn.assesta(L, S).S, vis = new Map([[GRn.chiave(S0) + '|0', null]]);
        let coda = [[S0, 0, []]];
        while (coda.length) {
          const nuova = [];
          for (const [A, r, via] of coda) {
            if (GRn.vinto(L, A) && r === k) return via;
            for (const az of GRn.AZIONI) {
              const u = GRn.applica(L, A, az); if (!u || u.morte) continue;
              const rr = r + (az[0] === 'r' ? 1 : 0); if (rr > k) continue;
              const key = GRn.chiave(u.S) + '|' + rr; if (vis.has(key)) continue;
              vis.set(key, 1); nuova.push([u.S, rr, via.concat(az)]);
            }
          }
          coda = nuova;
        }
        return null;
      };
      const tasti = { 'm:+': 'ArrowRight', 'm:-': 'ArrowLeft', 'r:+': 'e', 'r:-': 'q' };
      const gioca = async via => { for (const z of via) { await libera(); await page.keyboard.press(tasti[z]); } await page.waitForSelector('#fine:not([hidden])', { timeout: 6000 }).catch(() => {}); };
      const D = id => LIV.find(d => d.id === id);
      const m1 = minimo(D('mondo-01')), m3 = minimo(D('mondo-03'));
      const storicoPrima = await page.evaluate(() => localStorage.getItem('gds-gravita-storico'));
      await page.evaluate(([a, b, ma, mb]) => { localStorage.setItem('gds-gravita-storico', JSON.stringify({ v: 1, t: { [a]: { m: ma, f: GRPROG.firma(GRAVITA_LIVELLI.find(d => d.id === a)) }, [b]: { m: mb, f: GRPROG.firma(GRAVITA_LIVELLI.find(d => d.id === b)) } } })); localStorage.removeItem('gds-gravita'); }, ['mondo-01', 'mondo-03', m1, m3 + 1]);
      await page.goto(URL); await page.waitForSelector('.liv.fatto'); await page.waitForTimeout(400);
      const cl = id => page.$eval('.liv[data-id="' + id + '"]', e => e.className);
      v(tag + 'perfetto: record = minimo → oro nell’elenco', /perfetto/.test(await cl('mondo-01')), await cl('mondo-01'));
      v(tag + 'perfetto: record sopra il minimo → niente oro', !/perfetto/.test(await cl('mondo-03')), await cl('mondo-03'));
      await page.goto(URL + '#3d'); await page.waitForSelector('.liv'); await page.waitForTimeout(400);
      v(tag + 'perfetto: nessun errore calcolando i minimi del 3D', (await page.$$('.liv.perfetto')).length === 0);
      await page.goto(URL); await page.waitForSelector('.liv');
      const scelto = ['mondo-01', 'mondo-04', 'mondo-05', 'mondo-03'].find(id => conRot(D(id), minimo(D(id)) + 1));
      v(tag + 'perfetto: c’è un livello con una soluzione a una rotazione in più (ok per la prova)', !!scelto, scelto);
      await apri(scelto);
      const via = conRot(D(scelto), minimo(D(scelto)) + 1);
      await gioca(via);
      const t1 = await page.$eval('#fineTesto', e => e.textContent);
      v(tag + 'fine livello con una rotazione in più: «Si può fare con meno», senza dire quante', /Si può fare con meno rotazioni/.test(t1) && !/Perfetto/.test(t1), t1);
      await page.goto(URL); await page.waitForSelector('.liv'); await apri(scelto);
      await gioca(risolvi(D(scelto)).percorso);
      const t2 = await page.$eval('#fineTesto', e => e.textContent);
      v(tag + 'fine livello col minimo: «Perfetto»', /Perfetto: meglio di così non si può/.test(t2), t2);
      await page.evaluate(sp => { if (sp) localStorage.setItem('gds-gravita-storico', sp); else localStorage.removeItem('gds-gravita-storico'); localStorage.removeItem('gds-gravita'); }, storicoPrima);
    }
    /* ---- indizio: si tiene premuto, mostra la cella e il verso, sparisce all'azione dopo ---- */
    {
      const tieni = async ms => { const b = await page.$eval('#indizio', e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await page.mouse.move(b[0], b[1]); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); await page.waitForTimeout(60); };
      const mira = () => page.evaluate(() => { const c = document.querySelector('.mira .anello'); return c ? [+c.getAttribute('cx') - .5, +c.getAttribute('cy') - .5] : null; });
      const sugg = () => page.evaluate(() => ['rotSx', 'rotDx'].filter(i => document.getElementById(i).classList.contains('suggerito')));
      await apri('mondo-05');
      await tieni(150);
      v(tag + 'indizio: un tocco breve non lo mostra, dice di tenere premuto', (await mira()) === null && /Tieni premuto/.test(await page.$eval('#stato', e => e.textContent)));
      await page.waitForTimeout(1800);
      await tieni(900);
      const h = await page.evaluate(() => { const a = GRSOL.aiuto(G.L, G.S); return { qui: a.qui, rot: a.rot, ora: a.ora, minimo: a.minimo }; });
      const m = await mira();
      v(tag + 'indizio: tenendo premuto compare la cella da raggiungere', m && m[0] === h.qui[0] && m[1] === h.qui[1], JSON.stringify(m) + ' ' + JSON.stringify(h));
      const t = await page.$eval('#stato', e => [e.className, e.textContent]);
      v(tag + 'indizio: il testo dice cosa fare e quante rotazioni mancano', /indizio/.test(t[0]) && t[1].includes('ancora ' + h.minimo), t.join(' | '));
      v(tag + 'indizio: lampeggia il tasto di rotazione giusto', (await sugg()).join() === (h.rot === 'r:+' ? 'rotDx' : 'rotSx'), (await sugg()).join());
      await foto('13-indizio');
      await page.keyboard.press('ArrowRight'); await libera(); await page.waitForTimeout(150);
      v(tag + 'indizio: dopo un’azione sparisce (cella, tasto e testo)', (await mira()) === null && (await sugg()).length === 0 && !(await page.$eval('#stato', e => e.classList.contains('indizio'))));
      // dopo una mossa che non è quella suggerita l'indizio si rifà da lì e il minimo non scende sotto quello vero
      const prima = await page.evaluate(() => GRSOL.aiuto(G.L, G.S).minimo);
      await tieni(900);
      v(tag + 'indizio: si può richiedere di nuovo', (await mira()) !== null && prima > 0);
      await page.tap('#annulla'); await page.waitForTimeout(200);
      v(tag + 'indizio: Annulla lo toglie', (await mira()) === null && (await sugg()).length === 0);
      // senza rotazioni rimaste, e quando non si vince più (il solver finto dice «nessuna via»)
      await page.evaluate(() => { G.S = Object.assign({}, G.S, { r: G.L.budget }); });
      await tieni(900);
      v(tag + 'indizio: con le rotazioni finite dice di annullare', /Ne servono \d+, ne restano 0.*annulla/.test(await page.$eval('#stato', e => e.textContent)) && (await mira()) === null, await page.$eval('#stato', e => e.textContent));
      await apri('mondo-05');
      await page.evaluate(() => { self.__aiuto = GRSOL.aiuto; GRSOL.aiuto = () => null; });
      await tieni(900);
      v(tag + 'indizio: stato senza uscita → «Da qui non si vince più»', /non si vince più/.test(await page.$eval('#stato', e => e.textContent)) && (await mira()) === null);
      await page.evaluate(() => { GRSOL.aiuto = self.__aiuto; });
      // seguendo solo gli indizi (camminata fino alla cella + rotazione) si vince col minimo di rotazioni, su più livelli
      for (const id of ['mondo-03', 'materia-05', 'limite-02']) {
        await apri(id);
        const min = (await page.evaluate(() => GRSOL.aiuto(G.L, G.S))).minimo;
        for (let k = 0; k < 400 && !(await stato()).vinto; k++) {
          const a = await page.evaluate(() => { const a = GRSOL.aiuto(G.L, G.S); return a.percorso[0]; });
          await page.keyboard.press({ 'm:+': 'ArrowRight', 'm:-': 'ArrowLeft', 'r:+': 'e', 'r:-': 'q' }[a]); await libera();
        }
        const f = await stato();
        v(tag + 'indizio: seguendolo passo passo ' + id + ' si vince in ' + min + ' rotazioni', f.vinto && f.r === min, f.r + ' rotazioni');
      }
      await page.evaluate(() => localStorage.removeItem('gds-gravita'));
    }
    /* ---- diamante: manca un solo livello, lo si risolve, e la home diventa di diamante ---- */
    await page.evaluate(() => {
      const t = {}; for (const d of [...GRAVITA_LIVELLI, ...GRAVITA3D_LIVELLI]) if (d.id !== 'mondo-01') t[d.id] = { m: 99, f: GRPROG.firma(d) };
      localStorage.setItem('gds-gravita-storico', JSON.stringify({ v: 1, t })); localStorage.removeItem('gds-gravita'); location.hash = '';
    });
    await page.waitForTimeout(150);
    const home = () => page.evaluate(() => document.querySelector('li[data-gravita] a').className);
    await page.goto('http://localhost:8765/#giochi'); await page.waitForSelector('li[data-gravita]'); await page.waitForTimeout(500);
    v(tag + 'home: con un livello mancante il rettangolo è normale', (await home()) === 'game', await home());
    await page.goto(URL + '#mondo-01'); await page.waitForSelector('#gioco:not([hidden]) svg'); await page.waitForTimeout(ridotto ? 60 : 350);
    for (const a of risolvi(LIV[0]).percorso) { await libera(); await page.keyboard.press({ 'm:+': 'ArrowRight', 'm:-': 'ArrowLeft', 'r:+': 'e', 'r:-': 'q' }[a]); }
    await page.waitForSelector('#fine:not([hidden])', { timeout: 6000 }).catch(() => {});
    v(tag + 'l’ultimo livello che mancava: «Diamante!» con la gemma', (await page.$eval('#fineTitolo', e => e.textContent === 'Diamante!')) && (await page.$$('#fineGemma svg')).length === 1 && /39 livelli/.test(await page.$eval('#fineTesto', e => e.textContent)));
    await foto('11-diamante');
    await page.tap('#avanti'); await page.waitForSelector('li[data-gravita] a.diam', { timeout: 6000 }).catch(() => {});
    v(tag + '«Vai a vederlo» porta alla home, col rettangolo di diamante', (await home()) === 'game diam' && (await page.$$('li[data-gravita] a .scintilla')).length > 0, await home());
    if (SCATTI && !ridotto) { await page.$eval('li[data-gravita]', e => e.scrollIntoView({ block: 'center' })); await foto('12-home-diamante'); }
    await page.goto(URL); await page.waitForSelector('.liv');
    v(tag + 'nell’elenco di Gravità c’è «Completato al 100%»', await page.$eval('#cento', e => !e.hidden && /100%/.test(e.textContent)));
    v(tag + 'diamante ma non tutti al minimo: nell’elenco niente dark matter', await page.$eval('#cento', e => !/Dark matter/.test(e.textContent)));
    /* ---- dark matter: tutti i livelli al minimo; l'ultimo mancante si risolve col minimo ---- */
    await page.evaluate(() => {
      const t = {}; for (const d of [...GRAVITA_LIVELLI, ...GRAVITA3D_LIVELLI]) if (d.id !== 'mondo-01') t[d.id] = { m: GRAVITA_MINIMI[d.id].m, f: GRPROG.firma(d) };
      localStorage.setItem('gds-gravita-storico', JSON.stringify({ v: 1, t })); localStorage.removeItem('gds-gravita'); localStorage.removeItem('gds-gravita-sigillo');
    });
    await page.goto(URL + '#mondo-01'); await page.waitForSelector('#gioco:not([hidden]) svg'); await page.waitForTimeout(ridotto ? 60 : 350);
    for (const a of risolvi(LIV[0]).percorso) { await libera(); await page.keyboard.press({ 'm:+': 'ArrowRight', 'm:-': 'ArrowLeft', 'r:+': 'e', 'r:-': 'q' }[a]); }
    await page.waitForSelector('#fine:not([hidden])', { timeout: 6000 }).catch(() => {});
    v(tag + 'ultimo livello col minimo e tutti gli altri al minimo: «Dark matter!»', (await page.$eval('#fineTitolo', e => e.textContent === 'Dark matter!')) && /dark matter/.test(await page.$eval('#fineTesto', e => e.textContent)));
    await page.tap('#avanti'); await page.waitForSelector('li[data-gravita] a.dm', { timeout: 6000 }).catch(() => {});
    v(tag + 'home: rettangolo di dark matter con il suo canvas e senza scintille', (await home()) === 'game dm' && (await page.$$('li[data-gravita] a canvas.dm-gl')).length === 1 && (await page.$$('li[data-gravita] a .scintilla')).length === 0, await home());
    await page.waitForTimeout(400);
    if (SCATTI && !ridotto) { await page.$eval('li[data-gravita]', e => e.scrollIntoView({ block: 'center' })); await foto('13-home-dark-matter'); }
    await page.goto(URL); await page.waitForSelector('.liv');
    v(tag + 'nell’elenco di Gravità c’è «Dark matter: tutto al minimo»', await page.$eval('#cento', e => !e.hidden && /Dark matter/.test(e.textContent)));
    // un livello solo con una rotazione in più del minimo: torna il diamante
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('gds-gravita-storico')); s.t['mondo-01'].m += 1; localStorage.setItem('gds-gravita-storico', JSON.stringify(s)); });
    await page.goto('http://localhost:8765/#giochi'); await page.waitForSelector('li[data-gravita]'); await page.waitForTimeout(600);
    v(tag + 'un livello sopra il minimo: torna il diamante', (await home()) === 'game diam', await home());
    // un minimo non più valido (livello cambiato): niente dark matter, anche con record = vecchio minimo
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('gds-gravita-storico')); s.t['mondo-01'].m -= 1; localStorage.setItem('gds-gravita-storico', JSON.stringify(s)); });
    await page.route('**/giochi/gravita/minimi.js', r => r.fulfill({ contentType: 'text/javascript', body: 'self.GRAVITA_MINIMI = {};' }));
    await page.goto('http://localhost:8765/#giochi'); await page.waitForSelector('li[data-gravita]'); await page.waitForTimeout(600);
    v(tag + 'senza minimi validi (livello cambiato): diamante, mai dark matter', (await home()) === 'game diam', await home());
    await page.unroute('**/giochi/gravita/minimi.js');
    await page.goto(URL); await page.waitForSelector('.liv');
    await page.tap('#reset'); await page.tap('#reset'); await page.waitForTimeout(200);
    await page.goto('http://localhost:8765/#giochi'); await page.waitForSelector('li[data-gravita]'); await page.waitForTimeout(500);
    v(tag + 'dopo Reset il diamante non c’è più', (await home()) === 'game', await home());

    v(tag + 'nessun errore in pagina', err.length === 0, err.join(' | '));
    await ctx.close();
  }
  await browser.close();
  console.log(ko ? '\n' + ko + ' KO' : '\ntutto ok'); process.exit(ko ? 1 : 0);
})();
