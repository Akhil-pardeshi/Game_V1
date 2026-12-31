// node render.js outdir [name...]: paints each picture on a clear background, 240 pixels wide, as webp (needs cwebp or Pillow afterwards).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), old = path.join(__dirname, '../../battle-test/art-source');
const src = [old + '/paint.js', old + '/cast.js', __dirname + '/burrow.js', __dirname + '/flats.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n'), out = process.argv[2] || '/tmp/art', names = process.argv.slice(3);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 800, height: 800 } }); p.on('pageerror', e => console.log(e.message));
  await p.setContent('<style>*{margin:0}svg{display:block}body{background:transparent}</style><div id="a"></div>');
  const frame = fs.readFileSync(old + '/render.js', 'utf8').match(/window\.go=[\s\S]*?(?=' \}\))/)[0];
  await p.addScriptTag({ content: src + ';' + frame });
  // A name ending in -scene paints the animal in its landscape, for the team screen.
  for (const n of names.length ? names : ['mole', 'rock', 'skunk', 'skunk-scene', 'beacon', 'beacon-scene']) { const k = n.replace('-scene', ''), scene = k === n ? 0 : 1; await p.evaluate(([k, s]) => go(k, s), [k, scene]); await p.screenshot({ path: `${out}/${n}.png`, omitBackground: !scene }); }
  await b.close();
})();
