// node play.js width height [dpr] [shots]: walks the whole map, wins every fight with the button and reports trouble
const { chromium } = require('playwright'); const [w, h, dpr = 1, shots] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +w, height: +h }, hasTouch: true, deviceScaleFactor: +dpr }), er = []; p.on('pageerror', e => er.push(e.message)); p.on('requestfailed', r => er.push('missing ' + r.url().split('/').pop())); const t0 = Date.now();
  await p.goto('file://' + __dirname + '/page/index.html'); await p.waitForTimeout(700); let n = 0; const shot = async t => { if (shots) await p.screenshot({ path: `w-${w}-${String(n++).padStart(2, '0')}${t}.png` }); };
  await shot('start'); await p.tap('#play'); await p.waitForTimeout(400); await shot('talk');
  const seen = []; const talkOn = () => p.evaluate(() => !document.getElementById('talk').hidden), said = [];
  const settle = async () => { // read every dialog, take the first button, wait until the walk goes on
    for (let i = 0; i < 200; i++) { if (await talkOn()) { const t = await p.textContent('#line'); if (said.at(-1) !== t) { said.push(t); if (shots && /skipped/.test(await p.textContent('#small'))) await shot('ask'); } await p.waitForTimeout(170); await p.evaluate(() => document.querySelector('#pair button')?.click()); await p.waitForTimeout(60); } else if (await p.evaluate(() => Walk.busy)) await p.waitForTimeout(80); else return; } er.push('stuck in a dialog'); };
  await settle(); await p.waitForTimeout(300); await shot('walk');
  const goto = async (id, xy) => { // walk like a tap does
    for (let tries = 0; tries < 6; tries++) {
      await p.evaluate(([id, xy]) => { const s = id ? MAP.spot[id] : xy, t = Walk.things.find(t => t.id === id && t.news) || (id === 'rock' && Walk.things.find(t => t.k === 'rock')); Walk.go(...(t ? [t.x, t.y - .1] : s)); }, [id, xy]);
      for (let i = 0; i < 700; i++) { await p.waitForTimeout(50); if (await p.evaluate(() => Walk.busy || !Walk.route.length)) break; }
      await settle(); if (!id || await p.evaluate(id => Walk.G.done[id], id)) return true;
    } er.push('could not finish ' + id + ' at ' + await p.evaluate(() => [Walk.me.x, Walk.me.y].map(v => v.toFixed(1)).join())); return false; };
  // touch: a tap and a drag must move the leader
  const at = () => p.evaluate(() => [Walk.me.x, Walk.me.y]); let a = await at(); await p.touchscreen.tap(+w * .5 + 70, +h * .5); await p.waitForTimeout(900); let c = await at(); if (Math.hypot(c[0] - a[0], c[1] - a[1]) < .4) er.push('tap did not move'); await settle();
  a = await at(); await p.mouse.move(+w / 2, +h * .75); await p.mouse.down(); await p.mouse.move(+w / 2 + 50, +h * .75, { steps: 4 }); await p.waitForTimeout(700); await shot('drag'); await p.mouse.up(); c = await at(); if (Math.hypot(c[0] - a[0], c[1] - a[1]) < .4) er.push('drag did not move'); await settle();
  for (const id of ['ram', 'stove', 'lost', 'pup', 'camp', 'mast', 'net', 'patrol', 'rock', 'mill', 'box', 'tower', 'last', 'boss']) { const ok = await goto(id); await p.waitForTimeout(500); await shot(id); if (!ok) break; if (id === 'stove') { await goto(null, [23.5, 5.3]); await shot('party'); } if (id === 'mast') { await goto(null, MAP_AT = await p.evaluate(() => MAP.bridge.at)); await p.waitForTimeout(400); await shot('bridge'); } }
  await p.tap('#map'); await p.waitForTimeout(500); await shot('map'); await p.tap('#mClose'); const G = await p.evaluate(() => Walk.G);
  await p.reload(); await p.waitForTimeout(500); if (await p.isHidden('#keep')) er.push('walk not kept');
  console.log(w, h, 'won', Object.keys(G.done).length, 'of 14, tiles', Math.round(G.dist), 'walk time', Math.round(G.seconds), 's, test took', Math.round((Date.now() - t0) / 1000), 's', er.length ? er : 'no problems'); await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 400)); process.exit(1); });
