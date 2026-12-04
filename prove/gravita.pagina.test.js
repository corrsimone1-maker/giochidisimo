// Prova nel browser di GRAVITÀ: ogni livello risolto dall'interfaccia col percorso del solver, ripresa, Ricomincia, tastiera.
// Serve: python3 -m http.server 8765 &   poi: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node prove/gravita.pagina.test.js
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const { risolvi } = require('../strumenti/gravita.js');
const fs = require('fs'); const self = {}; eval(fs.readFileSync(require('path').join(__dirname, '../giochi/gravita/livelli.js'), 'utf8'));
const LIV = self.GRAVITA_LIVELLI;
let ko = 0; const v = (n, c, x) => { console.log((c ? 'ok   ' : 'KO   ') + n + (x ? ' → ' + x : '')); if (!c) ko++; };
(async () => {
  const browser = await chromium.launch();
  for (const reduce of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: reduce ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage(); const err = [];
    page.on('pageerror', e => err.push(String(e)));
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await page.goto('http://localhost:8765/giochi/gravita/index.html'); await page.waitForSelector('.liv');
    for (let i = 0; i < LIV.length; i++) {
      const def = LIV[i], r = risolvi(def);
      await page.evaluate(h => { location.hash = h; }, def.id); await page.waitForSelector('#gioco:not([hidden]) svg'); await page.waitForTimeout(300);
      for (const a of r.percorso) { await page.tap(`#${a[0] === 'm' ? 'padPasso' : 'padGrav'} .${a.slice(2)}`); await page.waitForTimeout(reduce ? 30 : 900); }
      await page.waitForSelector('#fine:not([hidden])', { timeout: 4000 }).catch(() => {});
      const fin = await page.$eval('#fine', e => !e.hidden);
      const rec = await page.evaluate(id => { const s = JSON.parse(localStorage.getItem('gds-gravita-storico')); return s && s.t[id] && s.t[id].m; }, def.id);
      v((reduce ? '[ridotto] ' : '') + def.id + ': risolto col minimo del solver (' + r.minimo + ')', fin && rec === r.minimo, 'record ' + rec);
    }
    // livelli aperti in sequenza
    await page.evaluate(() => { location.hash = ''; }); await page.waitForTimeout(300);
    v('tutti i livelli aperti e con ✓', (await page.$$('.liv.fatto')).length === LIV.length && (await page.$$('.liv.chiuso')).length === 0);
    if (!reduce) {
      // ripresa: a metà livello 4, ricarico e ritrovo le azioni
      await page.evaluate(() => { location.hash = 'mondo-04'; }); await page.waitForTimeout(300);
      await page.tap('#padPasso .dx'); await page.waitForTimeout(300); await page.tap('#padPasso .dx'); await page.waitForTimeout(300);
      const prima = await page.$eval('.gp', e => e.style.transform);
      await page.reload(); await page.waitForSelector('#gioco:not([hidden]) svg'); await page.waitForTimeout(300);
      v('ricaricando si riprende dalle stesse azioni', (await page.$eval('.gp', e => e.style.transform)) === prima && /<b>2<\/b>/.test(await page.$eval('#conta', e => e.innerHTML)), prima);
      // Ricomincia: con meno di 5 azioni subito; con 5 o più servono due tocchi
      await page.tap('#ricomincia'); await page.waitForTimeout(200);
      v('ricomincia con 2 azioni: subito', /<b>0<\/b>/.test(await page.$eval('#conta', e => e.innerHTML)));
      for (let k = 0; k < 3; k++) { await page.tap('#padGrav .su'); await page.waitForTimeout(250); await page.tap('#padGrav .giu'); await page.waitForTimeout(250); }
      await page.tap('#ricomincia'); await page.waitForTimeout(150);
      v('con 6 azioni: il primo tocco chiede conferma', /Sicuro/.test(await page.$eval('#ricomincia', e => e.textContent)) && /<b>6<\/b>/.test(await page.$eval('#conta', e => e.innerHTML)));
      await page.tap('#ricomincia'); await page.waitForTimeout(150);
      v('il secondo tocco ricomincia', /<b>0<\/b>/.test(await page.$eval('#conta', e => e.innerHTML)));
      // un livello con la firma cambiata perde il record: simulo firma vecchia
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('gds-gravita-storico')); s.t['mondo-01'].f = 'vecchia'; localStorage.setItem('gds-gravita-storico', JSON.stringify(s)); location.hash = ''; });
      await page.waitForTimeout(400);
      v('mappa cambiata: il record vecchio non vale e il livello dopo si richiude', (await page.$$('.liv.fatto')).length === LIV.length - 1 && (await page.$$('.liv.chiuso')).length === LIV.length - 1 ? true : (await page.$$('.liv.chiuso')).length >= 1, (await page.$$('.liv.chiuso')).length + ' chiusi');
      // tastiera
      await page.evaluate(() => { location.hash = 'mondo-01'; }); await page.waitForTimeout(300);
      await page.keyboard.press('ArrowRight'); await page.waitForTimeout(250);
      v('tastiera: freccia destra = passo', (await page.$eval('.gp', e => e.style.transform)) === 'translate(2px, 1px)');
      await page.keyboard.press('z'); await page.waitForTimeout(250);
      v('tastiera: z = annulla', (await page.$eval('.gp', e => e.style.transform)) === 'translate(1px, 1px)');
    }
    v((reduce ? '[ridotto] ' : '') + 'errori pagina', err.length === 0, err.join('|'));
    await ctx.close();
  }
  await browser.close(); console.log(ko ? ko + ' KO' : 'tutto ok'); process.exit(ko ? 1 : 0);
})();
