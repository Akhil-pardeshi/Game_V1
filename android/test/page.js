// Opens the page the way the app does (same address, files from the APK, a stand-in for the Android side) and checks back, records and saving.
// node page.js <folder with the APK's page> <width> <height>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const [dir, w, h] = [process.argv[2], +process.argv[3], +process.argv[4]], b = await chromium.launch(), c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true }), er = [], out = {};
  const type = p => ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' })[path.extname(p)];
  await c.route('**/*', r => { const u = new URL(r.request().url()), f = path.join(dir, u.pathname); if (u.host === 'appassets.androidplatform.net' && fs.existsSync(f)) return r.fulfill({ path: f, contentType: type(f) }); er.push('missing ' + u); r.fulfill({ status: 404, body: '' }); });
  await c.addInitScript(() => { window.AndroidApp = { share: t => { window.shared = t; } }; });
  const open = async () => { const p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => er.push(e.message)); await p.goto('https://appassets.androidplatform.net/index.html'); await p.waitForTimeout(700); return p; };
  let p = await open(); const back = () => p.evaluate(() => App.back()), is = (n, v) => { out[n] = v; if (!v) er.push('FAIL ' + n); };
  const clicks = (sel, ms, last) => p.evaluate(async ([sel, ms, last]) => { // a press without its click, as Android sends it when it is slow
    const e = document.querySelector(sel), r = e.getBoundingClientRect(), o = { bubbles: true, pointerType: 'touch', isPrimary: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }, wait = t => new Promise(r => setTimeout(r, t)); let n = 0; const on = document.elementFromPoint(o.clientX, o.clientY), count = () => n++;
    e.addEventListener('click', count); on.dispatchEvent(new PointerEvent('pointerdown', o)); await wait(ms); on.dispatchEvent(new PointerEvent(last, o)); await wait(600); e.removeEventListener('click', count); return n; }, [sel, ms, last]);
  is('a slow press counts once', await clicks('#level button', 700, 'pointerup') === 1); is('a late tap counts once', await clicks('#level button', 50, 'pointerup') === 1); is('a scroll does not count', await clicks('#level button', 700, 'pointercancel') === 0);
  await p.evaluate(() => { window.n = 0; document.querySelector('#level button').addEventListener('click', () => n++); }); await p.tap('#level button'); await p.waitForTimeout(600); is('a normal tap counts once', await p.evaluate(() => n) === 1);
  is('back on the start screen leaves', await back() === false); await p.tap('#play'); await p.waitForTimeout(600);
  for (let i = 0; i < 2; i++) { await p.evaluate(() => document.querySelector('#talk').click()); await p.waitForTimeout(500); }
  await p.tap('#map'); await p.waitForTimeout(500); await p.screenshot({ path: `/tmp/app-map-${w}.png` });
  is('records button fits', await p.evaluate(() => { const r = document.querySelector('#records'), d = document.querySelector('#dMap'); r.scrollIntoView(); const q = r.getBoundingClientRect(); return q.height >= 44 && q.bottom <= innerHeight && q.right <= innerWidth && d.open; }));
  is('back closes the map', await back() === true && await p.evaluate(() => !document.querySelector('#dMap').open)); is('back on the walk leaves', await back() === false);
  await p.evaluate(() => { document.querySelector('#battle').hidden = false; const f = Battle.begin({ place: 'box', mode: 'normal', team: ['ferret', 'eagle', 'gorilla'], up: {}, player: 'Player 1', run: 't', done() {} }); f.ready(); }); await p.waitForTimeout(3500);
  is('back in a fight asks', await back() === true && await p.evaluate(() => document.querySelector('#b-dLeave').open)); is('back again keeps fighting', await back() === true && await p.evaluate(() => !document.querySelector('#b-dLeave').open));
  await p.evaluate(() => document.querySelector('#b-end').click()); await p.waitForTimeout(6000); await back(); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('#b-go').click()); await p.waitForTimeout(500); await p.waitForTimeout(600);
  const t = await p.evaluate(() => { document.querySelector('#records').click(); return window.shared; }); is('records have the fight', /,box,left,/.test(t)); is('records have the walk', /"events"/.test(t)); console.log(t.slice(0, 700));
  await p.close(); p = await open(); is('the walk is still there', await p.evaluate(() => !document.querySelector('#keep').hidden)); await p.screenshot({ path: `/tmp/app-start-${w}.png` });
  console.log(w, h, er.length ? er : 'no problems', Object.keys(out).length, 'checks'); await b.close(); process.exit(er.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.split('\n')[0]); process.exit(1); });
