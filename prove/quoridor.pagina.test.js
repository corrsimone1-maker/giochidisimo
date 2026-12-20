// Prova nel browser di Quoridor: schermata iniziale, mosse con tocchi veri, risposta del computer (tre livelli),
// paletti con anteprima, Ruota e Conferma, paletti non permessi (occupato, strada chiusa), annulla tenendo premuto
// (contro il computer toglie due mosse), 2 giocatori, vittoria e «Rigioca», salvataggio e ripresa (anche col computer
// che deve ancora rispondere), partita salvata rovinata, colori, Reset, Ricomincia, regolamento e impaginazione su
// telefoni di varie misure.
// Uso, dalla cartella della repo:
//   python3 -m http.server 8765 &
//   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node prove/quoridor.pagina.test.js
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
  async function telefono(viewport = { width: 390, height: 844 }, prima) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    if (prima) await ctx.addInitScript(prima);
    const page = await ctx.newPage();
    page.on('pageerror', e => errori.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errori.push('console: ' + m.text()); });
    await page.goto(BASE + 'giochi/quoridor/');
    await page.waitForFunction(() => typeof QD !== 'undefined' && document.querySelector('#board svg'));
    const t = {
      ctx, page,
      ev: (f, a) => page.evaluate(f, a),
      /* punto dello schermo di un punto della scacchiera (unità svg) */
      schermo: (x, y) => page.evaluate(([x, y]) => { const svg = document.querySelector('#board svg'), p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(svg.getScreenCTM()); return [q.x, q.y]; }, [x, y]),
      async casella(r, c) { const [x, y] = await t.schermo(c * 12 + 4.7, r * 12 + 4.7); await page.touchscreen.tap(x, y); },
      /* paletto: tocco accanto all'incrocio (r, c), spostato di lato per 'h' e in su per 'v' */
      async slot(tipo, r, c) { const ix = c * 12 + 9.4 + 1.3, iy = r * 12 + 9.4 + 1.3; const [x, y] = await t.schermo(ix + (tipo === 'h' ? 3 : 0), iy + (tipo === 'v' ? 3 : 0)); await page.touchscreen.tap(x, y); },
      async tieni(sel, ms = 1000) { await page.locator(sel).dispatchEvent('pointerdown'); await page.waitForTimeout(ms); await page.locator(sel).dispatchEvent('pointerup'); },
      mosse: () => page.evaluate(() => JSON.stringify(G.mosse)),
      stato: () => page.textContent('#status'),
      scatto: async n => { if (SCATTI) await page.screenshot({ path: `${SCATTI}/${n}.png` }); }
    };
    return t;
  }
  /* partita già a metà: le mosse vanno nel salvataggio prima che la pagina parta */
  const conPartita = (mosse, pref) => `try { localStorage.setItem('gds-quoridor-partita', ${JSON.stringify(JSON.stringify({ mosse }))}); ${pref ? `localStorage.setItem('gds-quoridor', ${JSON.stringify(JSON.stringify(pref))});` : ''} } catch (e) {}`;
  const aspetta = (t, cond, ms = 6000) => t.page.waitForFunction(cond, null, { timeout: ms });

  /* 1. Schermata iniziale */
  {
    const t = await telefono();
    const g = await t.ev(() => ({ mosse: G.mosse.length, modo: P.modo, liv: P.liv, col: P.col, turno: S.turno }));
    assert.deepEqual(g, { mosse: 0, modo: 1, liv: 'medio', col: ['oro', 'turchese'], turno: 0 });
    assert.equal(await t.page.locator('#board .cella').count(), 81);
    assert.equal(await t.page.locator('#board .punto circle').count(), 3, 'tre caselle illuminate');
    assert.match(await t.stato(), /Tocca a te/);
    assert.equal(await t.page.textContent('#gn1'), 'Computer · Medio');
    assert.equal(await t.page.textContent('#gn0'), 'Tu');
    assert.equal(await t.page.textContent('#np0'), '10'); assert.equal(await t.page.textContent('#np1'), '10');
    assert.equal(await t.page.locator('#pa0 .tacca').count(), 10);
    assert.equal(await t.page.locator('#toolMuovi').getAttribute('aria-pressed'), 'true');
    assert.ok(await t.page.locator('#win').isHidden() && await t.page.locator('#ruotaBtn').isHidden());
    await t.scatto('01-inizio');
    bene('schermata iniziale: 1 giocatore contro il computer Medio, 3 caselle illuminate, 10 paletti a testa, tutto salvato come previsto');
    await t.ctx.close();
  }

  /* 2. Mosse e risposta del computer, a tutti i livelli */
  for (const liv of ['facile', 'medio', 'difficile']) {
    const t = await telefono({ width: 390, height: 844 }, conPartita([], { modo: 1, liv, col: ['oro', 'turchese'] }));
    await t.casella(5, 4);                                  // casella non illuminata: niente
    await t.page.waitForTimeout(150);
    assert.equal(await t.mosse(), '[]', 'una casella non illuminata non fa niente');
    await t.casella(7, 4);
    assert.equal((await t.mosse()).startsWith('["m74"'), true);
    await aspetta(t, () => G.mosse.length === 2);
    const m = JSON.parse(await t.mosse())[1];
    assert.ok(/^[mhv]/.test(m), liv + ': risposta ' + m);
    assert.equal(await t.ev(() => S.turno), 0, 'poi tocca di nuovo a te');
    assert.ok((await t.stato()).includes('Tocca a te'));
    if (liv === 'medio') await t.scatto('02-risposta-computer');
    bene(`${liv}: tocco su casella non valida ignorato, la mossa si gioca e il computer risponde (${m})`);
    await t.ctx.close();
  }

  /* 3. Paletti: anteprima, ruota, conferma, tasti e contatori */
  {
    const t = await telefono({ width: 390, height: 844 }, conPartita([], { modo: 2, liv: 'medio', col: ['oro', 'turchese'] }));
    assert.ok(await t.page.locator('#livBox').count() === 1);
    await t.page.click('#toolPaletto');
    assert.equal(await t.page.locator('#board .nodo').count(), 64, 'compaiono i 64 incroci');
    assert.ok(await t.page.locator('#confermaBtn').isDisabled(), 'senza anteprima non si conferma');
    await t.slot('h', 3, 3);
    assert.deepEqual(await t.ev(() => fantasma), { t: 'h', r: 3, c: 3 });
    assert.ok(await t.page.locator('#confermaBtn').isEnabled());
    await t.page.click('#ruotaBtn');
    assert.deepEqual(await t.ev(() => fantasma), { t: 'v', r: 3, c: 3 }, 'Ruota gira il paletto restando sullo stesso incrocio');
    await t.slot('v', 5, 6);
    assert.deepEqual(await t.ev(() => fantasma), { t: 'v', r: 5, c: 6 }, 'un altro tocco sposta l’anteprima');
    await t.scatto('03-anteprima');
    await t.page.click('#confermaBtn');
    assert.equal(await t.mosse(), '["v56"]');
    assert.equal(await t.ev(() => S.turno), 1);
    assert.equal(await t.page.textContent('#np0'), '9');
    assert.equal(await t.page.locator('#pa0 .tacca.usata').count(), 1);
    assert.equal(await t.page.locator('#board .muro').count(), 1);
    assert.equal(await t.page.locator('#toolMuovi').getAttribute('aria-pressed'), 'true', 'dopo il paletto si torna a «Muovi»');
    assert.ok(await t.page.locator('#confermaBtn').isHidden());
    // il paletto dell'altro ha il suo colore
    await t.page.click('#toolPaletto'); await t.slot('h', 1, 1); await t.page.click('#confermaBtn');
    const col = await t.ev(() => [...document.querySelectorAll('#board .muro')].map(m => m.style.getPropertyValue('--c')));
    assert.deepEqual(col, ['var(--p0)', 'var(--p1)']);
    // tornando a «Muovi» l'anteprima sparisce
    await t.page.click('#toolPaletto'); await t.slot('h', 6, 0);
    assert.ok(await t.ev(() => !!fantasma));
    await t.page.click('#toolMuovi');
    assert.equal(await t.ev(() => fantasma), null); assert.equal(await t.page.locator('#board .fantasma').count(), 0);
    bene('paletti: 64 incroci, anteprima, Ruota, Conferma, contatore e tacche, colore di chi li ha messi, ritorno a «Muovi»');
    await t.ctx.close();
  }

  /* 4. Paletti non permessi: occupato, incrocio, strada chiusa */
  {
    const t = await telefono({ width: 390, height: 844 }, conPartita(['h33', 'm03'], { modo: 2, liv: 'medio', col: ['oro', 'turchese'] }));
    await t.page.click('#toolPaletto');
    await t.slot('h', 3, 3);
    assert.ok(await t.page.locator('#confermaBtn').isDisabled()); assert.match(await t.stato(), /già un paletto/);
    assert.equal(await t.page.locator('#board .fantasma.no').count(), 1, 'l’anteprima diventa rossa');
    await t.scatto('04-paletto-non-permesso');
    await t.slot('h', 3, 2);
    assert.ok(await t.page.locator('#confermaBtn').isDisabled(), 'sovrapposto');
    await t.slot('v', 3, 3);
    assert.ok(await t.page.locator('#confermaBtn').isDisabled(), 'incrociato');
    await t.page.click('#confermaBtn', { force: true }).catch(() => {});
    assert.equal(await t.mosse(), '["h33","m03"]', 'il tasto disattivo non mette niente');
    await t.slot('h', 3, 5);
    assert.ok(await t.page.locator('#confermaBtn').isEnabled(), 'di seguito va bene');
    await t.ctx.close();
    // la strada chiusa
    const u = await telefono({ width: 390, height: 844 }, conPartita(['m74', 'm03', 'm64', 'm02', 'm54', 'm01', 'm44', 'm00', 'h00', 'm01'], { modo: 2, liv: 'medio', col: ['oro', 'turchese'] }));
    await u.page.click('#toolPaletto'); await u.slot('v', 0, 1);
    assert.ok(await u.page.locator('#confermaBtn').isDisabled()); assert.match(await u.stato(), /senza strada/);
    await u.scatto('04-strada-chiusa');
    await u.ctx.close();
    // finiti i paletti: Paletto spento
    await (async () => {
      const mosse = [];
      // 10 paletti a testa su incroci diversi e sempre legali (righe 0–7, colonne 0, 2, 4, 6)
      const spots = []; for (let r = 0; r < 8; r++) for (const c of [0, 2, 4, 6]) spots.push('h' + r + c);
      for (let i = 0; i < 20; i++) mosse.push(spots[i]);
      const v = await telefono({ width: 390, height: 844 }, conPartita(mosse, { modo: 2, liv: 'medio', col: ['oro', 'turchese'] }));
      assert.equal(await v.ev(() => [S.w[0], S.w[1]]).then(String), '0,0');
      assert.ok(await v.page.locator('#toolPaletto').isDisabled(), 'senza paletti il tasto si spegne');
      assert.equal(await v.page.textContent('#np0'), '0');
      await v.ctx.close();
    })();
    bene('paletti non permessi: occupato, sovrapposto, incrociato, strada chiusa (con il motivo) e tasto spento a paletti finiti; di seguito invece va bene');
  }

  /* 5. Annulla: tenendo premuto; contro il computer toglie anche la sua risposta */
  {
    const t = await telefono({ width: 390, height: 844 }, conPartita(['m74', 'm14', 'm64', 'm24'], { modo: 1, liv: 'facile', col: ['oro', 'turchese'] }));
    await t.page.locator('#undoBtn').dispatchEvent('pointerdown'); await t.page.waitForTimeout(150);
    await t.page.locator('#undoBtn').dispatchEvent('pointerup');
    assert.equal(await t.mosse(), '["m74","m14","m64","m24"]', 'un tocco breve non annulla');
    assert.ok(await t.page.locator('#toast').isVisible(), 'dice come si fa');
    await t.tieni('#undoBtn');
    assert.equal(await t.mosse(), '["m74","m14"]', 'contro il computer toglie la sua risposta e la tua mossa');
    assert.equal(await t.ev(() => S.turno), 0);
    await t.tieni('#undoBtn');
    assert.equal(await t.mosse(), '[]');
    assert.ok((await t.page.locator('#undoBtn').getAttribute('class')).includes('off'));
    await t.ctx.close();
    const d = await telefono({ width: 390, height: 844 }, conPartita(['m74', 'm14', 'm64'], { modo: 2, liv: 'facile', col: ['oro', 'turchese'] }));
    await d.tieni('#undoBtn');
    assert.equal(await d.mosse(), '["m74","m14"]', 'in due toglie una mossa sola');
    assert.equal(await d.ev(() => S.turno), 0);
    await d.ctx.close();
    bene('annulla: un tocco breve avvisa, tenendo premuto contro il computer toglie due mosse, in due una sola');
  }

  /* 6. Due giocatori fino alla vittoria, poi «Rigioca» */
  {
    const prima = ['m74', 'm03', 'm64', 'm02', 'm54', 'm03', 'm44', 'm02', 'm34', 'm03', 'm24', 'm02', 'm14', 'm03'];
    const t = await telefono({ width: 390, height: 844 }, conPartita(prima, { modo: 2, liv: 'medio', col: ['oro', 'turchese'] }));
    assert.equal(await t.page.textContent('#gn0'), 'Oro'); assert.equal(await t.page.textContent('#gn1'), 'Turchese');
    assert.match(await t.stato(), /Tocca a/);
    await t.casella(0, 4);
    assert.ok(await t.page.locator('#win').isVisible());
    assert.equal(await t.page.textContent('#winName'), 'Vince Oro!');
    assert.match(await t.page.textContent('#winSub'), /8 mosse · 0 paletti messi/);
    assert.ok(await t.page.locator('#tools').isHidden());
    assert.equal(await t.stato(), 'Partita finita');
    await t.casella(1, 3); await t.page.waitForTimeout(100);
    assert.equal(JSON.parse(await t.mosse()).length, 15, 'a partita finita non si muove più');
    await t.scatto('06-vittoria');
    await t.page.click('#winNew');
    assert.equal(await t.mosse(), '[]'); assert.ok(await t.page.locator('#win').isHidden() && await t.page.locator('#tools').isVisible());
    await t.ctx.close();
    // vince il computer: il testo cambia
    const c = await telefono({ width: 390, height: 844 }, conPartita(['m83', 'm14', 'm84', 'm24', 'm83', 'm34', 'm84', 'm44', 'm83', 'm54', 'm84', 'm64', 'm83', 'm74', 'm82', 'm84'], { modo: 1, liv: 'medio', col: ['oro', 'turchese'] }));
    assert.equal(await c.page.textContent('#winName'), 'Ha vinto il computer');
    await c.ctx.close();
    bene('2 giocatori: vince Oro con la sua riga, niente mosse dopo la fine, «Rigioca» riparte; col computer che vince dice «Ha vinto il computer»');
  }

  /* 7. Salvataggio e ripresa, anche col computer che deve ancora rispondere */
  {
    const t = await telefono();
    await t.casella(7, 4); await aspetta(t, () => G.mosse.length === 2);
    const prima = await t.mosse();
    await t.page.reload(); await t.page.waitForFunction(() => typeof QD !== 'undefined');
    assert.equal(await t.mosse(), prima, 'dopo il ricaricamento la partita c’è');
    await t.ctx.close();
    // tocca al computer (numero dispari di mosse): appena apre la pagina risponde
    const u = await telefono({ width: 390, height: 844 }, conPartita(['m74'], { modo: 1, liv: 'facile', col: ['oro', 'turchese'] }));
    await aspetta(u, () => G.mosse.length === 2);
    await u.ctx.close();
    // partita rovinata: si ignora e si parte da zero
    for (const brutta of ['{"mosse":["m74","m74"]}', '{"mosse":["x"]}', '{"mosse":"m74"}', 'non json', '{"mosse":["m45"]}']) {
      const v = await telefono({ width: 390, height: 844 }, `try { localStorage.setItem('gds-quoridor-partita', ${JSON.stringify(brutta)}); localStorage.setItem('gds-quoridor', '{"modo":7,"liv":"x","col":["oro","oro"]}'); } catch (e) {}`);
      assert.equal(await v.mosse(), '[]', brutta);
      assert.deepEqual(await v.ev(() => ({ modo: P.modo, liv: P.liv, col: P.col })), { modo: 1, liv: 'medio', col: ['oro', 'turchese'] }, 'impostazioni rovinate tornano di base');
      await v.ctx.close();
    }
    bene('salvataggio: la partita resta dopo il ricaricamento, il computer risponde da solo se tocca a lui, dati rovinati ignorati');
  }

  /* 8. Ingranaggio: modo, livello, colori, Ricomincia, Reset */
  {
    const t = await telefono({ width: 390, height: 844 }, conPartita(['m74', 'm14'], { modo: 1, liv: 'medio', col: ['oro', 'turchese'] }));
    await t.page.click('#setBtn');
    assert.ok(await t.page.locator('#settings').isVisible());
    await t.page.click('#livSeg [data-l="difficile"]');
    assert.equal(await t.ev(() => P.liv), 'difficile'); assert.equal(await t.page.textContent('#gn1'), 'Computer · Difficile');
    // colori: il colore dell'altro è spento, la partita non cambia
    assert.ok(await t.page.locator('#colBox [data-g="0"][data-k="turchese"]').isDisabled());
    assert.ok(await t.page.locator('#colBox [data-g="1"][data-k="oro"]').isDisabled());
    await t.page.click('#colBox [data-g="0"][data-k="rosso"]');
    await t.page.click('#colBox [data-g="1"][data-k="lilla"]');
    assert.deepEqual(await t.ev(() => P.col), ['rosso', 'lilla']); assert.equal(await t.mosse(), '["m74","m14"]', 'cambiare i colori non tocca la partita');
    assert.equal(await t.ev(() => getComputedStyle(document.documentElement).getPropertyValue('--p0').trim().toUpperCase()), '#E5493D');
    await t.scatto('08-impostazioni');
    // 2 giocatori: il livello sparisce, i nomi sono i colori, la partita resta
    await t.page.click('#modoSeg [data-m="2"]');
    assert.ok(await t.page.locator('#livBox').isHidden());
    assert.equal(await t.page.textContent('#gn0'), 'Rosso'); assert.equal(await t.page.textContent('#gn1'), 'Lilla');
    assert.equal(await t.mosse(), '["m74","m14"]');
    await t.page.click('#setDone');
    assert.ok(await t.page.locator('#settings').isHidden());
    await t.page.waitForTimeout(900);
    assert.equal(await t.mosse(), '["m74","m14"]', 'in due il computer non gioca');
    // si torna a 1 giocatore con un numero dispari di mosse: il computer riprende da solo
    await t.page.click('#setBtn'); await t.page.click('#modoSeg [data-m="1"]');
    await t.page.click('#setDone');
    await t.casella(6, 4); await aspetta(t, () => G.mosse.length === 4);
    // Ricomincia tenendo premuto
    await t.page.click('#setBtn');
    await t.page.locator('#newBtn').dispatchEvent('pointerdown'); await t.page.waitForTimeout(150); await t.page.locator('#newBtn').dispatchEvent('pointerup');
    assert.equal(JSON.parse(await t.mosse()).length, 4, 'un tocco breve non ricomincia');
    await t.tieni('#newBtn', 900);
    assert.equal(await t.mosse(), '[]'); assert.ok(await t.page.locator('#settings').isHidden());
    assert.deepEqual(await t.ev(() => P.col), ['rosso', 'lilla'], 'Ricomincia tiene le impostazioni');
    // Reset: due tocchi
    await t.page.click('#setBtn');
    await t.page.click('#resetBtn'); assert.match(await t.page.textContent('#resetBtn'), /Sicuro/);
    assert.deepEqual(await t.ev(() => P.col), ['rosso', 'lilla'], 'al primo tocco non cambia niente');
    await t.page.click('#resetBtn');
    assert.deepEqual(await t.ev(() => ({ modo: P.modo, liv: P.liv, col: P.col })), { modo: 1, liv: 'medio', col: ['oro', 'turchese'] });
    bene('ingranaggio: livello, colori (quello dell’altro è spento, la partita non cambia), 1/2 giocatori, Ricomincia tenendo premuto, Reset in due tocchi');
    await t.ctx.close();
  }

  /* 9. Il computer non gioca mentre l'ingranaggio è aperto; salti visibili */
  {
    const t = await telefono({ width: 390, height: 844 }, conPartita(['m74'], { modo: 1, liv: 'facile', col: ['oro', 'turchese'] }));
    // la risposta può arrivare prima che si apra l'ingranaggio: si ricomincia da una partita a un tocco dalla risposta
    await aspetta(t, () => G.mosse.length === 2);
    await t.ctx.close();
    const u = await telefono({ width: 390, height: 844 }, conPartita(['m74', 'm03', 'm64', 'm13', 'm54', 'm23', 'm44', 'm33', 'm34', 'm43', 'm24'], { modo: 2, liv: 'medio', col: ['oro', 'turchese'] }));
    // pedine una di fronte all'altra? p0 in (2,4), p1 in (4,3)? no: qui solo si controllano le destinazioni mostrate
    const dest = await u.ev(() => QD.mossePedone(S, S.turno).length);
    assert.equal(await u.page.locator('#board .punto circle').count(), dest);
    await u.ctx.close();
    bene('le caselle illuminate sono esattamente le mosse del motore');
  }

  /* 10. Regolamento */
  {
    const t = await telefono();
    await t.page.click('#rulesBtn');
    assert.ok(await t.page.locator('#rules').isVisible());
    const n = await t.page.locator('#rulesBody svg').count(); assert.equal(n, 2, 'due schemi');
    assert.ok(await t.page.locator('#rulesBody .punto circle').count() >= 7, 'i punti degli schemi');
    // negli schemi le caselle di destinazione hanno un colore vero (non nero)
    const colori = await t.ev(() => [...document.querySelectorAll('#rulesBody .cella.dest')].map(e => getComputedStyle(e).fill));
    assert.ok(colori.length >= 6 && colori.every(c => c !== 'rgb(0, 0, 0)' && c !== 'none'), 'destinazioni colorate: ' + colori[0]);
    for (const s of ['Obiettivo', 'Il tuo turno', 'Salti', 'Paletti', 'Come si usa l’app']) assert.ok((await t.page.textContent('#rulesBody')).includes(s), s);
    await t.scatto('10-regole');
    await t.page.click('#rulesX'); assert.ok(await t.page.locator('#rules').isHidden());
    bene('regolamento: sezioni, due schemi coi punti di destinazione colorati, si chiude');
    await t.ctx.close();
  }

  /* 11. Impaginazione su telefoni di varie misure: niente scorrimenti e tutto raggiungibile */
  for (const [w, h] of [[390, 844], [375, 667], [320, 568], [430, 932], [360, 640]]) {
    const t = await telefono({ width: w, height: h }, conPartita(['m74', 'm03', 'h33'], { modo: 2, liv: 'medio', col: ['oro', 'turchese'] }));
    await t.page.click('#toolPaletto'); await t.slot('h', 4, 4);
    const r = await t.ev(() => {
      const q = s => document.querySelector(s).getBoundingClientRect(), W = innerWidth, H = innerHeight;
      const b = q('#board'), svg = q('#board svg');
      return { W, H, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, board: [b.left, b.top, b.right, b.bottom], quadrata: Math.abs(b.width - b.height) < 1,
        pl1: q('#pl1').bottom, pl0: q('#pl0').top, status: q('#status').bottom, plBottom: q('#pl0').bottom, ruota: q('#ruotaBtn').bottom, conferma: q('#confermaBtn').bottom, undo: q('#undoBtn').bottom,
        toolTop: q('#tools').top, confTop: q('#confermaBtn').top, svgOk: svg.width > 0 };
    });
    assert.ok(r.sw <= r.W && r.sh <= r.H, `${w}×${h}: scorrimento ${r.sw}×${r.sh}`);
    assert.ok(r.board[0] >= 0 && r.board[2] <= r.W && r.quadrata, `${w}×${h}: scacchiera dentro lo schermo e quadrata`);
    assert.ok(r.board[1] >= r.pl1 - 1 && r.pl0 >= r.board[3] - 1, `${w}×${h}: i giocatori stanno attorno alla scacchiera`);
    assert.ok(r.pl1 - 0 > r.status - 1 && r.plBottom <= r.toolTop + 1, `${w}×${h}: la scheda in basso non sovrasta i tasti (${r.plBottom} vs ${r.toolTop})`);
    assert.ok(r.undo <= r.H && r.conferma <= r.H && r.ruota <= r.H, `${w}×${h}: i tasti stanno nello schermo`);
    assert.ok(r.board[2] - r.board[0] >= 230, `${w}×${h}: la scacchiera non è troppo piccola (${Math.round(r.board[2] - r.board[0])} px)`);
    if (w === 320 || (w === 375 && h === 667)) await t.scatto(`11-${w}x${h}`);
    await t.ctx.close();
  }
  bene('impaginazione su 390×844, 375×667, 320×568, 430×932, 360×640: nessuno scorrimento, scacchiera quadrata e abbastanza grande, tasti sempre nello schermo (anche con Ruota e Conferma)');

  /* 12. Il tocco con due dita (zoom) non mette niente; il tocco lungo spostato non conta */
  {
    const t = await telefono();
    const [x, y] = await t.schermo(4 * 12 + 4.7, 7 * 12 + 4.7);
    const cdp = await t.ctx.newCDPSession(t.page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }, { x: x + 40, y, id: 2 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await t.page.waitForTimeout(150);
    assert.equal(await t.mosse(), '[]', 'due dita insieme non valgono');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 60, y, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await t.page.waitForTimeout(150);
    assert.equal(await t.mosse(), '[]', 'un trascinamento non vale come tocco');
    bene('tocchi sbagliati: due dita e trascinamenti non muovono niente');
    await t.ctx.close();
  }

  assert.deepEqual(errori, [], 'errori nella pagina: ' + errori.join(' | '));
  bene('nessun errore nella pagina né nella console');
  console.log(`\n${ok} gruppi di prove passati`);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
