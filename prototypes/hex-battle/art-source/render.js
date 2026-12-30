// node render.js outdir [name...]: paints each picture on a clear background, 240 pixels wide, as webp (needs cwebp or Pillow afterwards).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), old = path.join(__dirname, '../../battle-test/art-source');
const src = [old + '/paint.js', old + '/cast.js', __dirname + '/burrow.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n'), out = process.argv[2] || '/tmp/art', names = process.argv.slice(3);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 800, height: 800 } }); p.on('pageerror', e => console.log(e.message));
  await p.setContent('<style>*{margin:0}svg{display:block}body{background:transparent}</style><div id="a"></div>');
  const frame = fs.readFileSync(old + '/render.js', 'utf8').match(/window\.go=[\s\S]*?(?=' \}\))/)[0];
  await p.addScriptTag({ content: src + ';' + frame });
  for (const k of names.length ? names : ['mole', 'rock']) { await p.evaluate(k => go(k, 0), k); await p.screenshot({ path: `${out}/${k}.png`, omitBackground: true }); }
  await b.close();
})();
