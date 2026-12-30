// node build.js [outdir] [battle]: puts the battle and the world together into one page. No copy of the battle is kept by hand.
// battle is hex-battle unless you name battle-test, the older square version.
const fs = require('fs'), path = require('path'), here = __dirname, battle = path.join(here, '..', process.argv[3] || 'hex-battle'), out = process.argv[2] || path.join(here, 'page');
const read = f => fs.readFileSync(f, 'utf8'), src = read(battle + '/index.html');
const style = src.match(/<style>([\s\S]*?)<\/style>/)[1], body = src.match(/<body>([\s\S]*?)<script src="engine.js">/)[1];
const title = process.argv[3] === 'battle-test' ? 'The Dim Flats' : 'The Dim Flats on hexagons';
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>${title}</title>
<meta name="claude:search" content="A small hand-painted world to walk around in, made for a phone held upright. The player leads a ferret, an eagle or a gorilla through a frozen valley, meets and recruits up to five more animals, repairs a bridge, and starts turn-based tactics battles against old drones. Places turn from frost to green as they are warmed. It saves on the device and records each run for playtesting.">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@500;600&display=swap">
<style>${style}${read(here + '/world.css')}</style></head><body data-world>
${read(here + '/world.html')}<div id="battle" hidden>${body.replace('<main id="app">', '<main id="app">').trim().split('</main>')[0]}</main></div>
${body.split('</main>').slice(1).join('</main>').trim()}
${['engine.js', 'game.js', 'map.js', 'world.js'].map(f => `<script src="${f}"></script>`).join('\n')}
</body></html>
`;
fs.mkdirSync(out + '/art', { recursive: true }); fs.mkdirSync(out + '/land', { recursive: true });
fs.writeFileSync(out + '/index.html', html);
for (const f of ['engine.js', 'game.js']) fs.copyFileSync(`${battle}/${f}`, `${out}/${f}`);
for (const f of ['map.js', 'world.js']) fs.copyFileSync(`${here}/${f}`, `${out}/${f}`);
for (const f of fs.readdirSync(battle + '/art')) fs.copyFileSync(`${battle}/art/${f}`, `${out}/art/${f}`);
for (const f of fs.readdirSync(here + '/land')) fs.copyFileSync(`${here}/land/${f}`, `${out}/land/${f}`);
console.log(out, fs.readdirSync(out + '/land').length, 'pictures');
