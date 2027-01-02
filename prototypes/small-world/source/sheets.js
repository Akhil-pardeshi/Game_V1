// node sheets.js <outdir>: one sheet per animal, 3 columns (stand, step, step) by 3 rows (down, right, up), 200 px cells.
const { chromium } = require('playwright'), fs = require('fs');
const src = ['../../battle-test/art-source/paint.js', '../../battle-test/art-source/cast.js', '../../hex-battle/art-source/flats.js', 'walk.js'].map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n');
const out = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 600, height: 600 } }); p.on('pageerror', e => console.log(e.message));
  await p.setContent('<style>*{margin:0}svg{display:block}body{background:transparent}</style><div id="a"></div>');
  await p.addScriptTag({ content: src + `;window.go=k=>{TILE=true;ids=0;let h='';['down','side','up'].forEach((v,r)=>[0,1,-1].forEach((q,c)=>{seed=11;h+='<svg x="'+c*200+'" y="'+r*200+'" width="200" height="200" viewBox="0 0 400 400">'+WALK[k][v](q)+'</svg>'}));document.getElementById('a').innerHTML='<svg width="600" height="600" viewBox="0 0 600 600">'+FILTERS+h+'</svg>'};window.keys=Object.keys(WALK)` });
  for (const k of process.argv.slice(3).length ? process.argv.slice(3) : await p.evaluate(() => keys)) { await p.evaluate(k => go(k), k); await p.screenshot({ path: `${out}/${k}-walk.png`, omitBackground: true }); }
  await b.close();
})();
