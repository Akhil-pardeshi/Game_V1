// node land-render.js <outdir> [ground]: paints the ground (80 px a tile) and every object (128 px a tile).
const { chromium } = require('playwright'), fs = require('fs'), T = 80;
const src = ['../../battle-test/art-source/paint.js', '../../battle-test/art-source/cast.js', '../../hex-battle/art-source/flats.js', '../map.js', 'walk.js', 'land.js'].map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n');
const out = process.argv[2] || '.', what = process.argv[3];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1760, height: 760 } }); p.on('pageerror', e => console.log(e.message));
  await p.setContent('<style>*{margin:0}svg{display:block}body{background:transparent}</style><div id="a"></div>');
  await p.addScriptTag({ content: src + `;window.land=(w,T)=>{TILE=false;ids=0;document.getElementById('a').innerHTML=ground(w,T,0,0,MW*T,MH*T)};window.thing=(k,w)=>{TILE=false;ids=0;seed=13;const [a,b,f,d]=THINGS[k];document.getElementById('a').innerHTML='<svg width="'+Math.round(a*128)+'" height="'+Math.round(b*128)+'" viewBox="0 0 '+a*100+' '+b*100+'">'+FILTERS+d(w)+'</svg>';return [Math.round(a*128),Math.round(b*128)]};window.keys=Object.keys(THINGS);window.dims=[MW,MH]` });
  if (what === 'ground') { const [w, h] = await p.evaluate(() => dims); await p.setViewportSize({ width: w * T, height: h * T }); for (const v of [0, 1]) { await p.evaluate(([v, T]) => land(v, T), [v, T]); await p.screenshot({ path: `${out}/ground${v}.png`, timeout: 90000 }); } }
  else for (const k of await p.evaluate(() => keys)) for (const v of [0, 1]) { const [w, h] = await p.evaluate(([k, v]) => thing(k, v), [k, v]); await p.screenshot({ path: `${out}/${k}${v}.png`, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } }); }
  await b.close();
})();
