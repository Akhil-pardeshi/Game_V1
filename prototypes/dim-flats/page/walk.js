// The Dim Flats walk map in the new look. MAP (from data.js) holds the ground, the places and the outlines of the ruins. Units are tiles of the approved sketch.
(() => {
'use strict';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('dim3-' + k)) ?? d; } catch { return d; } }, store = (k, v) => { try { localStorage.setItem('dim3-' + k, JSON.stringify(v)); } catch {} };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms)), mix = (a, b, k) => a + (b - a) * k, smooth = t => t * t * (3 - 2 * t), hyp = Math.hypot;
const LEVEL = { easy: 'Easy', normal: 'Normal', hard: 'Hard', expert: 'Expert' }, INK = '#1a0f0e', SPEED = 3.7, canvas = $('c'), g = canvas.getContext('2d');
const { W, TOP, U, PW, PH, COLS, ROWS, K, spot: SPOT, warm: WARM, gates: GATE, line: LINE_, meta: META, occ: OCC, cut: CUT, look: LOOK } = MAP, H = ROWS * PH / U - TOP;

// ---- pictures
const pics = {}, pic = n => pics[n] ||= Object.assign(new Image(), { src: `art/${n}.webp`, decoding: 'async' });
const ready = i => i.complete && i.naturalWidth;
const OTTERS = ['elder', 'pup', 'miller', 'scout'], boss = () => G?.done.boss ? 'beacon-friend' : 'beacon'; // red lights until it is beaten, blue ones after
const NAME = { ferret: 'Ferret', armadillo: 'Armadillo', skunk: 'Skunk', eagle: 'Eagle', gorilla: 'Gorilla', elder: 'Old Otter', pup: 'Otter pup', miller: 'Miller', scout: 'Camp keeper', beacon: 'Beacon' };

// ---- story. The words are the ones from the current walk, without compass directions.
const TRAIT = { ferret: 'Runs the farthest and hits hardest from behind.', armadillo: 'Its shell softens every hit.', skunk: 'Drones it strikes turn their back to it.' };
const NEEDED = ['ram', 'stove', 'pup', 'mast', 'net', 'mill', 'box', 'boss'], EXTRA = ['lost', 'camp', 'patrol', 'tower', 'last'];
// Every side fight pays upgrade chips once, and so does the boss (upgrades.js). What you have is counted from what you won and bought.
const STARTERS = ['ferret', 'armadillo', 'skunk'], low = k => NAME[k].toLowerCase(), lead = () => G.walk || G.leader, chips = n => `${n} upgrade chip${n === 1 ? '' : 's'}`;
const level = k => G.up[k] || 0, earned = () => Object.keys(PAY).filter(k => G.done[k]).reduce((n, k) => n + PAY[k], 0), spent = () => Object.values(G.up).reduce((n, l) => n + PRICE.slice(0, l).reduce((a, b) => a + b, 0), 0), have = () => earned() - spent();
const missed = () => EXTRA.filter(k => !G.done[k]), reward = id => EXTRA.includes(id) ? `Reward: ${chips(PAY[id])}.` : '';
const ASK = {
  ram: [null, 'A stray Ram drone stands on the old road. There is no way around it.'],
  stove: ['eagle', 'You there! The drones want my stove. Help me keep it burning until they give up!'],
  pup: ['pup', 'Help! It threw a net on me and it will not go away!'],
  mast: [null, 'A purple signal box holds the bridge up. It hums, and it calls more drones as long as it works.'],
  net: ['gorilla', 'Stay back, it is a trap! Or be quick, and cut me loose.'],
  mill: ['miller', 'This stove warms the gate too. Without it, the gate stays frozen shut. Help me hold them off!'],
  box: [null, 'The big purple signal box locks the gate. Wires run from it to both posts.'],
  boss: ['beacon', 'STOP. THIS LAND IS CLOSED. NOBODY GOES PAST THE DISH.'],
  lost: ['pup', 'Two of us are stuck here! Please, before we freeze!'],
  camp: ['scout', 'This camp has warmed travelers for years. Tonight the drones want it dark. Will you hold it with me?'],
  patrol: [null, 'A drone patrol circles this clearing. No signal box calls new ones, so it can be beaten for good.'],
  tower: [null, 'A signal box hums below the ruined tower and calls drones to the whole valley.'],
  last: ['pup', 'I climbed up here to see the light, and they caught me! Please!'],
};
const AFTER = {
  ram: [[null, 'The drone falls over and goes quiet. The road is free.']],
  pup: [['pup', 'You cut me loose! I followed a hum down the old road, past the river. I am going home now.']],
  mast: [[null, 'The box goes quiet, and the bridge folds out over the river.']],
  mill: [['miller', 'It burns again! I can hear the ice on the gate crack.']],
  box: [[null, 'The box goes quiet.']],
  boss: [['beacon', 'Stop. I can hear myself again. A voice told me to keep everyone out, and now it is gone.'], ['beacon', 'My body is too heavy to walk with you, but my voice can come along. I will be your guide.']],
  lost: [['pup', 'Thank you! We are going straight home! Here, these fell out of a drone.']], camp: [['scout', 'They are gone. Take this, it fell out of the last one. It still glows.']], patrol: [[null, 'The last drone drops into the grass. A small chip in its chest still glows.']], tower: [[null, 'The box below the tower goes quiet. A small chip inside it still glows.']], last: [['pup', 'Down! I want to go down! Oh, and I pulled these out of a broken drone. You can have them.']],
};
const NEXT = [['ram', 'Clear the road'], ['stove', 'Reach the stove by the tower'], ['pup', 'Find the otter pup'], ['mast', 'Get the bridge down'], ['net', 'Look across the river'], ['rock', 'Move the fallen wall'], ['mill', 'Light the mill stove'], ['box', 'Break the box at the gate'], ['boss', 'Go to the big dish']];

// ---- the saved walk
let G = null, me = null, walkers = [], trail = [], things = [], busy = true, route = [], goal = null, stick = null, held = new Set(), look = null, mark = null, note = 0;
const fresh = (leader, mode, player) => ({ v: 2, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: new Date().toISOString(), mode, player, leader, friends: [leader], walk: null, up: {}, found: {}, done: {}, waves: {}, tries: {}, events: [], warm: ['home'], x: SPOT.start[0], y: SPOT.start[1], seconds: 0, dist: 0 });
const save = () => { if (G) { G.x = me.x; G.y = me.y; store('walk', G); } };
const event = what => { G.events.push([Math.round(G.seconds), what]); if (G.events.length > 300) G.events.shift(); share(); };

// ---- where you can walk. One bit for each tenth of a tile.
const bits = Uint8Array.from(atob(MAP.walk), c => c.charCodeAt(0)), CW = MAP.cw, CH = MAP.ch;
const ground = (x, y) => { const i = Math.round(x * 10), j = Math.round((y + TOP) * 10); if (i < 0 || j < 0 || i >= CW || j >= CH) return false; const n = j * CW + i; return Boolean(bits[n >> 3] >> (7 - (n & 7)) & 1); };
const near = (x, y, [ax, ay, bx, by]) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); return hyp(x - ax - dx * t, y - ay - dy * t); };
const open = id => id === 'gate' ? G.done.mill && G.done.box : G.done[id];
function wall(x, y) { // the closed gate or the thing that stands here
  for (const id in GATE) if (!open(id) && near(x, y, GATE[id]) < (id === 'rock' ? .8 : .3)) return id;
  for (const t of things) if (t.solid && hyp(x - t.x, (y - t.y) * 1.5) < t.solid) return t;
  return null;
}
const free = (x, y) => (ground(x, y) || (G.done.mast && near(x, y, MAP.bridge.way) < .4)) && !wall(x, y);
const Z = 5; // the route finder looks at every fifth of a tile
function path(x0, y0, x1, y1, reach = 0) {
  const w = W * Z + 1, id = (i, j) => (j + TOP * Z) * w + i, si = Math.round(x0 * Z), sj = Math.round(y0 * Z), cost = new Map([[id(si, sj), 0]]), from = new Map(), heap = [[0, si, sj]]; let best = [1e9, si, sj], count = 0;
  const push = n => { let i = heap.push(n) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return top; };
  while (heap.length && count++ < 60000) {
    const [, i, j] = pop(), q = id(i, j), h = hyp(i / Z - x1, j / Z - y1), c0 = cost.get(q); if (h < best[0]) best = [h, i, j]; if (h <= Math.max(.15, reach)) break;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      if (!a && !b) continue; const x = i + a, y = j + b; if (!free(x / Z, y / Z) || (a && b && (!free(x / Z, j / Z) || !free(i / Z, y / Z)))) continue;
      const c = c0 + hyp(a, b), k = id(x, y); if (c >= (cost.get(k) ?? 1e9)) continue; cost.set(k, c); from.set(k, [i, j]); push([c + hyp(x - x1 * Z, y - y1 * Z), x, y]);
    }
  }
  const out = []; for (let p = [best[1], best[2]]; p; p = from.get(id(...p))) out.unshift([p[0] / Z, p[1] / Z]); out[0] = [x0, y0];
  const see = (a, b) => { const d = hyp(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d * 12); for (let i = 1; i <= n; i++) if (!free(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n))) return false; return true; };
  const s = []; for (let i = 0; i < out.length - 1;) { let k = out.length - 1; while (k > i + 1 && !see(out[i], out[k])) k--; s.push(out[k]); i = k; }
  return { steps: s, left: best[0] };
}

// ---- everything that stands on the map
const thing = (p, o) => ({ x: p[0], y: p[1], solid: .5, born: Math.random() * 6, ...o });
const SAY = { home: 'The home stove. It is barely warm.', off: 'A small stove, nearly out.', on: 'The stove burns hot now.' };
let hiddenSpots = [];
function place() {
  const d = G.done, fight = id => () => ask(id); things = []; hiddenSpots = [];
  const add = (p, o) => things.push(thing(p, o)), say = (...l) => () => talk(l);
  add(SPOT.heater, { k: 'stove', lit: 1, solid: .55, use: say([null, SAY.home]) });
  add(SPOT.elder, { k: 'elder', use: () => talk([['elder', d.boss ? 'It went quiet by the dish. I can feel warmth from the road.' : hint()], ...(missed().length ? [['elder', 'There is trouble beside the road too, not only on it. Whoever you help out there may have something useful for you.']] : [])]) });
  for (const id of ['stove', 'mill', 'camp']) if (id !== 'camp' || d.camp || G.found.camp) add(SPOT[id + 'S'], { k: 'stove', lit: d[id], solid: .55, use: d[id] ? say([null, SAY.on]) : fight(id) });
  const mark = { ram: { k: 'ram' }, stove: { k: 'eagle' }, pup: { k: 'pup', net: 1 }, mast: { k: 'signal' }, net: { k: 'gorilla', net: 1, solid: .7 }, mill: { k: 'miller' }, box: { k: 'signal' }, boss: { k: 'beacon', solid: 1 }, lost: { k: 'pup', net: 1 }, camp: { k: 'scout' }, patrol: { k: 'ram' }, tower: { k: 'signal' }, last: { k: 'pup', net: 1 } };
  for (const id in mark) {
    const m = mark[id]; if (d[id]) { if (['mill', 'camp', 'boss'].includes(id)) add(SPOT[id], { ...m, use: say([m.k, { mill: 'It burns day and night now. Come and warm your paws any time.', camp: 'The first quiet night in years. Thank you.', boss: 'My body stays here and watches the dish. My voice goes with you, and the store is always open.' }[id]]) }); continue; }
    const side = EXTRA.includes(id) && !G.found[id]; if (side) hiddenSpots.push(id);
    if (side) continue; // nothing tells you about a side fight before you come across it
    add(SPOT[id], { ...m, id, news: 1, use: fight(id) });
    (MAP.guard[id] || []).forEach(([k, x, y]) => add([x, y], { k, id, use: fight(id) }));
  }
  if (d.pup) add([SPOT.elder[0] - 1.1, SPOT.elder[1] + .9], { k: 'pup', use: say(['pup', 'I am never leaving home again. Well, maybe tomorrow.']) });
  if (!d.rock) MAP.slabs.forEach((p, i) => add(p, { k: 'wall', part: i, solid: 0, news: d.net && i === 1, use: roll }));
  for (const p of MAP.posts) add(p, { k: open('gate') ? 'post1' : 'post0', solid: .4, post: 1 });
}
const hint = () => ({ ram: 'Follow the old road. One of those drones is standing in the way.', stove: 'Somebody by the tall ruin needs a hand with a stove.', pup: 'My pup ran on along the road, past the blue container.', mast: 'Down the road there is a river. A purple box holds the bridge up.', net: 'Someone big is stuck on the far side of the river.', rock: 'The gorilla could move the wall that fell across the road.', mill: 'The miller’s stove stands under the old wind turbine.', box: 'The big purple box still locks the gate.', boss: 'Something below the big dish hums at night. Nobody has gone to look.' })[NEXT.find(n => !G.done[n[0]])?.[0]];

// ---- talking
let next = null;
async function talk(lines, choices, small = '') {
  const own = !busy; busy = true; stick = null; route = []; let picked = 0; const box = $('talk');
  for (const [i, [who, text]] of lines.entries()) {
    const askNow = choices && i === lines.length - 1; box.className = who ? 'who-on' : 'plain'; if (who) { box.querySelector('img').src = `art/face-${who === 'beacon' ? boss() : who}.webp`; box.dataset.face = who; $('name').textContent = NAME[who]; }
    $('line').textContent = text; $('small').textContent = askNow ? small : ''; const row = $('pair'); row.replaceChildren(); const shown = performance.now(); box.hidden = false; void box.offsetWidth; box.classList.add('in');
    picked = await new Promise(done => {
      next = askNow ? null : () => { if (performance.now() - shown > 150) done(0); };
      (askNow ? choices : [i < lines.length - 1 ? 'Next' : 'Close']).forEach((c, n) => { const b = document.createElement('button'); b.textContent = c; b.className = n ? 'grey' : 'hot'; b.addEventListener('click', e => { e.stopPropagation(); done(n); }); row.append(b); });
      row.firstChild.focus({ preventScroll: true }); box.style.removeProperty('--box'); const tall = box.querySelector('.box').offsetHeight; box.style.setProperty('--box', tall + 4 + 'px'); // the portrait stands on the box, however tall the text makes it
    }); next = null;
  }
  box.hidden = true; if (own) busy = false; return picked;
}
$('talk').addEventListener('click', () => next?.());
const B = window.Battle, fade = async on => { $('fade').classList.toggle('on', on); await new Promise(r => setTimeout(r, calm ? 0 : 290)); };
let fresh_ = false; // the small map has something new
async function ask(id, forced = false) {
  if (busy) return; busy = true;
  if (id === 'pup' && !G.done.stove) { await talk([['pup', 'Help! There are two of them. You cannot do this alone!'], [null, 'Somebody by the tall ruin might help. A stove glows there.']]); return void (busy = false); }
  if (id === 'mill' || id === 'box' || id === 'boss') { /* the road itself keeps the order */ }
  if (!forced) { const no = await talk([ASK[id]], ['Fight', 'Not now'], reward(id)); if (no) { event('not-now-' + id); bump(id); busy = false; return; } }
  let team = [...G.friends]; if (id === 'stove') team.push('eagle');
  G.waves[id] ||= 1 + Math.floor(Math.random() * 4e9); G.tries[id] = (G.tries[id] || 0) + 1; event('fight-' + id); save();
  const seen = load('tips', {}), tips = TIPS[id] && !seen[G.player + id]; B.warm(id); await fade(true); $('battle').hidden = false;
  const f = B.begin({ place: id, mode: G.mode, team, up: G.up, wave: G.waves[id], tips, player: G.player, run: G.id, done: status => { if (status !== 'won') { event(status + '-' + id); G.tries[id]++; } } }); await fade(false); f.ready(); const r = await f.over;
  await fade(true); B.end(); $('battle').hidden = true; resize(); await fade(false);
  if (r.status !== 'won') { if (r.status === 'left') event('left-' + id); bump(id); save(); busy = false; return; }
  store('tips', { ...seen, [G.player + id]: 1 }); event('won-' + id); fresh_ = true;
  await win(id);
}
async function win(id) { // what a won fight changes on the map
  busy = true;
  const was = open('gate'); G.done[id] = 1; const at = SPOT[id]; hud();
  things.filter(t => t.id === id && ['ram', 'beam', 'burst', 'signal'].includes(t.k)).forEach(t => puff(t.x, t.y - .5));
  if (id === 'stove' || id === 'net') { things = things.filter(t => t.id !== id || !['ram', 'beam', 'burst'].includes(t.k)); things.forEach(t => { if (t.id === id) t.net = t.news = 0; }); } else place();
  if (id === 'mast') { built = 0; look = MAP.bridge.at; } else look = WARM[id];
  await spread(id); look = null;
  if (id === 'stove') await join('eagle', at, 'You stood by a fire that is not yours. Call me when the drones come, and I will be there.');
  else if (id === 'net') await join('gorilla', at, 'My family gave their heat away to others. I want to find more of it. Call me when there is trouble, and I will come.');
  else await talk(AFTER[id]);
  if (EXTRA.includes(id)) await gain(id);
  if (!was && open('gate')) { look = GATE.gate; place(); await wait(700); await talk([[null, 'The gate falls open.']]); look = null; }
  if (id === 'boss') { G.warm.push('all'); await spread('all'); event('finished'); await lesson(); }
  place(); hud(); save(); busy = false;
}
function bump(id) { const p = SPOT[id], d = hyp(me.x - p[0], me.y - p[1]) || 1, x = me.x + (me.x - p[0]) / d * .25, y = me.y + (me.y - p[1]) / d * .25; if (free(x, y)) { me.x = x; me.y = y; } quiet = id; }
let quiet = null; // a fight you turned down does not ask again until you step away
async function join(k, at, text) { await talk([[k, text], [null, `${NAME[k]} joins your team and will meet you at every fight.`]]); G.friends.push(k); place(); hud(); }
// ---- upgrade chips, the backpack and the store
const CHIP = '<svg class="chip" viewBox="0 0 24 24" aria-hidden="true"><use href="#chip"/></svg>', shut = d => new Promise(done => { d.addEventListener('close', () => done(), { once: true }); });
async function gain(id) { // a side fight or the boss pays
  const n = PAY[id], first = earned() === n && id !== 'boss'; event(`chips-${n}-${id}`); hud(); save(); const d = $('dChip'); $('hPay').innerHTML = CHIP.repeat(n); $('hHead').textContent = `${n} upgrade chip${n > 1 ? 's' : ''}`;
  $('hText').textContent = first ? 'They go into your backpack, at the top right. A store has appeared next to it, but it is locked.' : `They go into your backpack. You have ${have()} now.`; if (n === 1) $('hText').textContent = $('hText').textContent.replace('They go', 'It goes'); d.showModal(); await shut(d);
  for (const b of ['bag', 'shop']) if (!calm && (b === 'bag' || first)) $(b).animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
}
function bagList() {
  const row = (a, b) => `<li><span>${a}</span><b>${b}</b></li>`, got = Object.keys(PAY).filter(k => G.done[k]), paid = G.friends.flatMap(k => PRICE.slice(0, level(k)).map((n, i) => row(`${NAME[k]}: ${UPGRADES[k][i][0]}`, '−' + n)));
  $('gHave').innerHTML = CHIP + `<b>${have()}</b><span>upgrade chip${have() === 1 ? '' : 's'}</span>`; $('gList').innerHTML = got.map(k => row(FROM[k], '+' + PAY[k])).join('') + paid.join('');
  $('gText').textContent = !got.length ? 'Empty so far. Some of the animals you help out here may have something for you.' : !G.store ? 'Chips make your animals stronger. Somewhere there must be a way to use them.' : 'Spend them in the store, next to the backpack.';
}
$('bag').addEventListener('click', () => { if (busy) return; event('backpack'); bagList(); $('dBag').showModal(); });
// A small picture of each skill, with the real characters on a few tiles.
function picture(kind, l) {
  const X = c => c * 33.3, Y = (r, c) => (r + c / 2) * 31.88, hex = (r, c, fill, line = '#1a0f0e') => `<polygon points="${[0, 1, 2, 3, 4, 5].map(i => `${(X(c) + Math.cos(i * Math.PI / 3) * 20.6).toFixed(1)},${(Y(r, c) + Math.sin(i * Math.PI / 3) * 17.1).toFixed(1)}`)}" fill="${fill}" stroke="${line}" stroke-width="1.6"/>`;
  const who = (n, dir, r, c, k = 1.02, up = 0) => { const m = BATTLE_META[n], w = m.w / m.k * k, h = m.h / m.k * k, x = X(c) - m.x / m.k * k, y = Y(r, c) + 7 - up - m.y / m.k * k; return `<ellipse cx="${X(c)}" cy="${Y(r, c) + 4}" rx="11" ry="5.5" fill="#1a0f0e66"/><svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 ${dir % m.rows * m.h} ${m.w} ${m.h}"><image href="art/b-${n}.webp" width="${m.w * m.n}" height="${m.h * m.rows}"/></svg>`; };
  const go = (a, b, bend = 16, color = '#fff') => { const x = X(a[1]), y = Y(...a) - 4, u = X(b[1]), v = Y(...b) - 4, mx = (x + u) / 2, my = (y + v) / 2 - bend, q = Math.atan2(v - my, u - mx), h = s => `${(u + Math.cos(q + s) * -9).toFixed(1)},${(v + Math.sin(q + s) * -9).toFixed(1)}`, d = `M${x} ${y}Q${mx} ${my} ${u} ${v}M${h(.6)}L${u} ${v}L${h(-.6)}`; return `<path d="${d}" fill="none" stroke="#1a0f0e" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`; };
  const S = '#a98f6b', F = '#3f8fe0', G_ = '#8fbf3a', ROCK = '#5d5650', at = i => [-i, i], tiles = (list, f) => list.map(i => hex(...at(i), typeof f === 'function' ? f(i) : f)).join(''), puff = (r, c) => [0, 1, 2, 3, 4].map(i => `<ellipse cx="${X(c) + Math.cos(i * 1.26) * 10}" cy="${Y(r, c) - 7 + Math.sin(i * 1.26) * 7}" rx="7" ry="6" fill="#b6d94a99" stroke="#3c5410aa" stroke-width="1"/>`).join(''), burst = (r, c) => `<polygon points="${Array.from({ length: 14 }, (_, i) => `${X(c) + Math.cos(i * .449) * (i % 2 ? 7 : 13)},${Y(r, c) - 5 + Math.sin(i * .449) * (i % 2 ? 6 : 11)}`)}" fill="#ffcf33" stroke="#1a0f0e" stroke-width="1.5"/>`;
  const L = [0, 1, 2, 3, 4], A = {
    ferret: [() => tiles(L, i => i && i !== 2 ? F : S) + who('ferret-idle', 1, ...at(0)) + who('beam', 4, ...at(2)) + go(at(.45), at(3.8), 20), () => tiles(L, i => i === 2 || i === 1 ? ROCK : i === 3 ? F : S) + who('rubble', 0, ...at(1)) + who('rubble', 1, ...at(2)) + who('ferret-idle', 1, ...at(0)) + go(at(.4), at(3), 26, '#ffc83d')],
    armadillo: [() => [[-1, 1], [0, 1], [-1, 2], [-2, 3], [-1, 3]].map(p => hex(...p, S)).join('') + who('eagle', 1, 0, 1, .74) + who('skunk-idle', 1, -2, 3, .74) + who('armadillo-idle', 1, -1, 2, .9) + [[0, 1], [-2, 3]].map(([a, b]) => `<text x="${X(b) + 12}" y="${Y(a, b) - 9}" class="n">−1</text>`).join(''), () => tiles(L, i => i && i < 3 ? F : S) + who('armadillo-idle', 1, ...at(0)) + who('ram', 4, ...at(3)) + go(at(.45), at(2.6), 4) + go(at(3.3), at(4.2), 0, '#ffc83d')],
    skunk: [() => tiles(L, i => i === 2 ? G_ : S) + who('skunk-idle', 1, ...at(0)) + who('beam', 4, ...at(2)) + puff(...at(2)) + go(at(.45), at(1.5), 4, '#d8f26a'), () => [[0, 1], [-1, 2], [-2, 2], [0, 2]].map(p => hex(...p, S)).join('') + [[-2, 3], [-1, 3], [-2, 2]].slice(0, 2).map(p => hex(...p, G_)).join('') + hex(0, 3, G_) + who('skunk-idle', 1, 0, 1) + [['beam', -2, 3], ['ram', -1, 3], ['burst', 0, 3]].map(([n, a, b]) => who(n, 4, a, b, .9) + puff(a, b)).join('')],
    eagle: [() => tiles(L, i => i ? F : S) + who('beam', 2, ...at(0), .95, 2) + who('eagle', 1, ...at(0), .95, 27) + go(at(.5), at(4), 24), () => tiles(L, i => i ? F : S) + who('gorilla-idle', 1, ...at(0), .95) + who('eagle', 1, ...at(0), .95, 27) + go(at(.6), at(3), 26)],
    gorilla: [() => tiles(L, i => i ? F : S) + who('gorilla-idle', 1, ...at(0), .95) + who('beam', 4, ...at(4)) + go(at(.5), at(3.7), 30), () => tiles(L, S) + who('gorilla-idle', 1, ...at(0), .95) + go(at(.5), at(1.8), 24) + who('ram', 4, ...at(2)) + burst(-1.55, 1.55) + go(at(2.5), at(3.3), 0, '#ffc83d')],
  }[kind][l - 1]();
  const three = kind === 'skunk' && l === 2 || kind === 'armadillo' && l === 1; return `<svg viewBox="${three ? l === 2 ? '-4 -54 152 122' : '-4 -56 142 100' : '-22 -96 178 124'}" role="img" aria-label="">${A}</svg>`;
}
let tab = null, sure = null, teach = false, told = '';
function shelf() { // the store. Before it opens you can look, but not buy.
  const k = tab, open = G.store, done = () => G.friends.every(f => level(f) === 2); $('sHave').innerHTML = CHIP + `<b>${have()}</b>`; $('sHave').ariaLabel = `You have ${chips(have())}`; $('dStore').classList.toggle('shut', !open);
  $('sTabs').replaceChildren(...G.friends.map(f => { const b = document.createElement('button'); b.className = 'grey'; b.ariaPressed = String(f === k); b.innerHTML = `<i class="f-${f}"></i><span>${NAME[f]}</span><em>${[1, 2].map(n => `<u class="${level(f) >= n ? 'on' : ''}"></u>`).join('')}</em>`; b.ariaLabel = `${NAME[f]}, upgrade level ${level(f)}`; b.addEventListener('click', () => { tab = f; sure = null; told = ''; shelf(); }); return b; }));
  $('sCards').replaceChildren(...[1, 2].map(l => {
    const [name, text] = UPGRADES[k][l - 1], own = level(k) >= l, next = level(k) === l - 1, n = PRICE[l - 1], poor = have() < n, c = document.createElement('div'), b = document.createElement('button'); c.className = 'up' + (own ? ' own' : '') + (open && !own && next && !poor ? ' can' : ''); c.innerHTML = `${picture(k, l)}<h3>${name}</h3><p>${text}</p>`; b.dataset.l = l;
    b.className = own || !open || !next || poor ? 'grey' : 'hot'; b.innerHTML = own ? 'Owned' : sure === l ? `Tap again to buy` : `${open && next ? 'Buy' : 'Level ' + l} <span>${CHIP}${n}</span>`; b.disabled = own || !open; if (teach && l === 1 && !own && open) b.classList.add('tipped');
    b.addEventListener('click', () => { if (!next) { told = `${NAME[k]} needs ${UPGRADES[k][0][0]} first.`; sure = null; } else if (poor) { told = `That costs ${n} chips and you have ${have()}.${missed().length ? ' Help more animals beside the road to earn more.' : ''}`; sure = null; } else if (sure !== l) { sure = l; told = ''; } else { G.up[k] = l; sure = null; event(`buy-${k}-${l}`); told = `${NAME[k]} learned ${name}.${have() ? ` You have ${chips(have())} left.` : ''}`; teach = false; hud(); save(); $('sCards').animate(calm ? [] : [{ filter: 'brightness(1.8)' }, { filter: 'none' }], 450); } shelf(); }); c.append(b); return c;
  }));
  $('sSay').firstElementChild.hidden = !open; $('sSay').lastElementChild.textContent = !open ? 'Locked. Something out here can open this.' : told || (teach ? 'Choose a friend. The first upgrade of each costs 2 chips, the second costs 5.' : done() ? 'Your friends know everything I can teach them here.' : have() < 2 ? missed().length ? `You need more chips. I can still hear ${missed().length === 1 ? 'one call' : missed().length + ' calls'} for help in this land, they are on your map.` : 'You have earned every chip in this land.' : 'What should they learn next?');
  $('sClose').disabled = teach; $('sTrain').hidden = !open || teach || !spent();
}
async function store_() { tab = tab && G.friends.includes(tab) ? tab : lead(); sure = null; told = ''; G.seen = earned(); shelf(); hud(); $('dStore').showModal(); await shut($('dStore')); hud(); save(); }
$('shop').addEventListener('click', () => { if (busy) return; event(G.store ? 'store' : 'store-locked'); store_(); });
$('dStore').addEventListener('cancel', e => { if (teach) e.preventDefault(); });
// The boss drone opens the store, gives 3 chips and explains the rest. A walk that was finished before the store existed gets this too.
async function lesson() {
  busy = true; if (!G.store) {
  await talk([['beacon', 'I have burned chips like these for years, to get stronger. Your friends can use them too. Take mine.']]); await gain('boss');
  await talk([['beacon', 'Chips are no good without a store, and that one is ours. I know its lock.']]); hud(); if (!calm) { $('shop').classList.add('break'); await wait(1000); $('shop').classList.remove('break'); } G.store = 1; event('store-open'); hud(); save();
  }
  teach = !spent(); while (teach) await store_(); // the back button of a phone can close it too early
  const m = missed(), now = have(); await talk([['beacon', 'You earn chips by helping animals. The more of them you help, the more your friends can learn.'], ['beacon', m.length ? `I can still hear ${m.length === 1 ? 'one call' : m.length + ' calls'} for help in this land. I have put ${m.length === 1 ? 'it' : 'them'} on your map.` : `You have helped everybody in this land. ${now ? `That is why you still have ${chips(now)} to spend.` : 'Every chip here was yours.'}`]]);
  for (const k of m) if (!G.found[k]) { G.found[k] = 1; fresh_ = true; } G.lesson = 1; place(); hud(); save(); await talk([[null, `You crossed the Dim Flats on ${LEVEL[G.mode]}. The next land is not built yet. Open the store for a training fight, to try out what your friends have learned.`]]); busy = false;
}
// Training: a fight you have won before, with new drones. It pays nothing and changes nothing on the map.
const DRILL = ['patrol', 'mill', 'box', 'camp', 'tower', 'last', 'lost', 'mast'];
async function train(again) {
  if (busy) return; busy = true; const list = DRILL.filter(k => G.done[k]), id = again || list[(G.drill = (G.drill ?? -1) + 1) % list.length]; if (!again) G.drillWave = 1 + Math.floor(Math.random() * 4e9); event('train-' + id); G.training = id; save(); await fade(true); $('battle').hidden = false; B.warm(id);
  const f = B.begin({ place: id, mode: G.mode, team: [...G.friends], up: G.up, wave: G.drillWave, training: true, player: G.player, run: G.id, done: status => event(`train-${status}-${id}`) }); await fade(false); f.ready(); await f.over; await fade(true); B.end(); $('battle').hidden = true; G.training = null; resize(); await fade(false); save(); busy = false;
}
$('sTrain').addEventListener('click', () => { $('dStore').close(); train(); }); $('sClose').addEventListener('click', () => $('dStore').close()); $('gClose').addEventListener('click', () => $('dBag').close()); $('hClose').addEventListener('click', () => $('dChip').close());
let helper = null; // the gorilla, while it moves the wall
async function roll() {
  if (busy) return; busy = true; route = []; if (!G.done.net) { await talk([[null, 'A wall has fallen across the road. Only someone very strong could move it.']]); return void (busy = false); }
  const c = SPOT.rock, d = hyp(me.x - c[0], me.y - c[1]) || 1, from = [me.x + (me.x - c[0]) / d * .9, me.y + (me.y - c[1]) / d * .9], to = [c[0] + (me.x - c[0]) / d * .75, c[1] + (me.y - c[1]) / d * .75];
  const self = me.k === 'gorilla'; helper = { ...walker('gorilla', ...(self ? [me.x, me.y] : from)), a: self ? 1 : 0, row: face8(c[0] - me.x, c[1] - me.y) }; if (self) me.a = 0; await wait(250);
  await talk([['gorilla', self ? 'This is a job for me.' : 'Stand back. This is a job for me.']]); helper.to = to; await wait(700); rolling = .01; helper.push = 1; await wait(1500); G.done.rock = 1; rolling = 0; event('wall'); place(); hud(); save();
  await talk([[null, 'The gorilla shoves the wall off the road.']]); if (self) { if (free(helper.x, helper.y)) { me.x = helper.x; me.y = helper.y; } me.a = 1; me.row = helper.row; helper = null; } else helper.bye = 1; busy = false;
}
let rolling = 0, built = 1;

// ---- frost turns to green around the places you help
const grown = {}; let growing = null;
function spread(id) { if (!G.warm.includes(id)) G.warm.push(id); grown[id] = .02; return new Promise(done => { growing = { id, t: 0, ms: calm ? 1 : id === 'all' ? 2600 : 1500, done }; }); }
const warmth = (x, y) => { let v = grown.all || 0; for (const k in grown) { if (k === 'all') continue; const [a, b, R] = WARM[k], q = R * grown[k], d = hyp(x - a, (y - b) * 1.25); if (d < q) v = Math.max(v, clamp((q - d) / (q * .3), 0, 1)); } return v; };

// ---- walking
const walker = (k, x, y) => ({ k, x, y, row: 0, step: 0, moving: false, a: 1 });
const face8 = (dx, dy) => [1, 2, 3, 4, 5, 6, 7, 0][(Math.round(Math.atan2(-dy * 1.7, dx) / (Math.PI / 4)) + 8) % 8]; // rows of the sheets: 1 right, 3 up, 5 left, 7 down
function touch(t) { // walked into something
  if (t === 'rock' || t?.k === 'wall') return roll(); if (t === 'pup' || t === 'ram') { if (quiet !== t) ask(t); return; }
  if (t === 'gate') { if (note < performance.now()) { note = performance.now() + 2500; talk([[null, G.done.box ? 'The lock is off, but the gate is frozen shut. The miller’s stove could warm it.' : G.done.mill ? 'The ice is gone, but the big purple box still locks the gate.' : 'The gate is locked by the big purple box, and frozen shut as well.']]); } return; }
  if (t?.use && !(t.id && quiet === t.id)) t.use();
}
function stepBy(dx, dy) { // move, and slide along edges
  const d = hyp(dx, dy); if (free(me.x + dx, me.y + dy)) { me.x += dx; me.y += dy; return d; }
  for (const a of [.5, -.5, 1, -1, 1.4, -1.4]) { const c = Math.cos(a), s = Math.sin(a), x = dx * c - dy * s, y = dx * s + dy * c; if (free(me.x + x * c, me.y + y * c)) { me.x += x * c; me.y += y * c; return d * c; } }
  return 0;
}
const DIR = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
function move(dt) {
  me.moving = false; if (busy) return; if (quiet && hyp(me.x - SPOT[quiet][0], me.y - SPOT[quiet][1]) > 2.6) quiet = null;
  let dx = 0, dy = 0, far = SPEED * dt; for (const k of held) { dx += DIR[k][0]; dy += DIR[k][1]; } if (stick) { dx = stick.dx; dy = stick.dy; }
  const own = dx || dy; if (own) { route = []; goal = null; const l = hyp(dx, dy); dx = dx / l * far; dy = dy / l * far; }
  else if (route.length) { const [x, y] = route[0], l = hyp(x - me.x, y - me.y); if (l <= far) { route.shift(); if (free(x, y)) { me.moving = true; me.step += l; G.dist += l; me.x = x; me.y = y; track(); } if (!route.length) arrive(); return; } dx = (x - me.x) / l * far; dy = (y - me.y) / l * far; }
  else return;
  me.row = face8(dx, dy); const went = stepBy(dx, dy), l = hyp(dx, dy);
  if (went > l * .12) { me.moving = true; me.step += went; G.dist += went; track(); } else if (!own) { route = []; arrive(); }
  if (went < l * .8) { const k = .32 / l, hit = wall(me.x + dx * k, me.y + dy * k); if (hit) { stick && (stick.dx = stick.dy = 0); touch(hit); } }
  for (const t of things) if (t.id && t.news && t.id === 'stove' && !G.done.stove && quiet !== 'stove' && hyp(t.x - me.x, t.y - me.y) < 2.2) return ask('stove');
}
function arrive() { const t = goal; goal = null; if (!t) return; if (t.say) return talk([[null, t.say]]); if (hyp(t.x - me.x, t.y - me.y) < (t.solid || 1) + 1.6) { me.row = face8(t.x - me.x, t.y - me.y); quiet = null; t.use?.(); } }
function track() { const l = trail[0]; if (hyp(l[0] - me.x, l[1] - me.y) > .08) { trail.unshift([me.x, me.y]); if (trail.length > 120) trail.pop(); } }
function follow(dt) { // only the main animal walks. The gorilla comes along for a moment to move the wall.
  const h = helper; if (!h) return; h.a = clamp(h.a + (h.bye ? -2.5 : 4) * dt, 0, 1); if (h.bye && h.a === 0) return void (helper = null); h.moving = false; const t = h.push && rolling ? [h.x + PUSH[0] * dt * .9, h.y + PUSH[1] * dt * .9] : h.to; if (!t) return;
  const dx = t[0] - h.x, dy = t[1] - h.y, d = hyp(dx, dy); if (d > .01) { const go = Math.min(d, 2 * dt); h.x += dx / d * go; h.y += dy / d * go; h.step += go; h.moving = true; }
}
const PUSH = MAP.push;
function find() { // side places show up once you are close to them
  for (const id of hiddenSpots) if (hyp(me.x - SPOT[id][0], (me.y - SPOT[id][1]) * 1.15) < 2.5) { G.found[id] = 1; fresh_ = true; event('found-' + id); place(); for (const t of things) if (t.id === id) t.in = 0; hud(); save(); break; }
}

// ---- touch, mouse and keys
let down = null; const spotAt = (x, y) => [x / T + cam.x, y / T + cam.y];
canvas.addEventListener('pointerdown', e => { if (down) return; down = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch {} });
canvas.addEventListener('pointermove', e => { if (!down || e.pointerId !== down.id) return; let dx = e.clientX - down.x, dy = e.clientY - down.y, d = hyp(dx, dy); if (!down.slid && d < 14) return; down.slid = 1; if (busy) return; if (d > 60) { down.x += dx * (1 - 60 / d); down.y += dy * (1 - 60 / d); } if (d < 8) return; stick = { dx, dy, x: down.x, y: down.y, px: e.clientX, py: e.clientY }; $('tip').hidden = true; });
const release = e => { if (!down || e.pointerId !== down.id) return; const tap = !down.slid && e.type === 'pointerup'; stick = down = null; if (!tap) return; if (busy) return next?.(); go(...spotAt(e.clientX, e.clientY)); };
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
const TALL = { wall: 1.4, ram: 1.3, beam: 1.3, burst: 1.3, gorilla: 1.6, beacon: 2.4, signal: 1.9, stove: 1.8, eagle: 1.5 };
function go(x, y) {
  $('tip').hidden = true; let t = things.filter(t => t.use && Math.abs(x - t.x) < Math.max(.6, t.solid) && y < t.y + .35 && y > t.y - (TALL[t.k] || 1.1)).sort((a, b) => b.y - a.y)[0], say = null;
  if (!t) say = LOOK.filter(o => x > o[0] && x < o[2] && y > o[1] && y < o[3]).at(-1);
  if (!t && say && !ground(x, y)) { t = { x: (say[0] + say[2]) / 2, y: say[3], say: say[4] }; }
  const p = path(me.x, me.y, t ? t.x : x, t ? t.y : y, t ? (t.solid || .5) + .35 : 0); if (!t && p.left > 3) return; route = p.steps; goal = t || null; mark = { x: t ? t.x : route.at(-1)?.[0] ?? x, y: t ? t.y : route.at(-1)?.[1] ?? y, t: 0 }; if (!route.length) arrive();
}
addEventListener('keydown', e => { if (e.key in DIR && !e.ctrlKey && !e.metaKey && !document.querySelector('dialog[open]')) { held.add(e.key); if (!busy) e.preventDefault(); $('tip').hidden = true; } }); addEventListener('keyup', e => held.delete(e.key)); addEventListener('blur', () => { held.clear(); stick = null; });

// ---- drawing
let T = 54, vw = 0, vh = 0, dpr = 1, best = 3; const cam = { x: 0, y: 0 };
const layer = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; }, [back, bg] = layer(), [warm, wg] = layer(), [scrap, sg] = layer();
function resize() { vw = canvas.clientWidth; vh = canvas.clientHeight; dpr = Math.min(best, devicePixelRatio || 1); T = clamp(Math.min(vw / 7.2, vh / 8.6), 40, 92); T = Math.max(T, vw / W, vh / (H + TOP)); for (const c of [canvas, back, warm]) { c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr); } if (me) aim(1); }
addEventListener('resize', resize);
function aim(k) { const [tx, ty] = look || [me.x, me.y], w = vw / T, h = vh / T, x = clamp(tx - w / 2, 0, W - w), y = clamp(ty - h * .5, -TOP, H - h); cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k; }
const sx = x => (x - cam.x) * T, sy = y => (y - cam.y) * T;
function pieces(c, green) { // the painted ground, in squares, so only what is near gets loaded
  const w = PW / U, h = PH / U, a = Math.floor(cam.x / w), b = Math.floor((cam.y + TOP) / h), e = Math.floor((cam.x + vw / T) / w), f = Math.floor((cam.y + TOP + vh / T) / h);
  for (let r = b; r <= f; r++) for (let q = a; q <= e; q++) if (q >= 0 && r >= 0 && q < COLS && r < ROWS) { const i = pic(`g${green}-${q}-${r}`), x0 = Math.round(sx(q * w) * dpr), y0 = Math.round(sy(r * h - TOP) * dpr), x1 = Math.round(sx((q + 1) * w) * dpr), y1 = Math.round(sy((r + 1) * h - TOP) * dpr); if (ready(i)) c.drawImage(i, x0, y0, x1 - x0, y1 - y0); }
}
function early() { const w = PW / U, h = PH / U, q = Math.floor(me.x / w), r = Math.floor((me.y + TOP) / h); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (q + a >= 0 && r + b >= 0 && q + a < COLS && r + b < ROWS) { pic(`g0-${q + a}-${r + b}`); pic(`g1-${q + a}-${r + b}`); } }
function paintBack() {
  bg.setTransform(1, 0, 0, 1, 0, 0); bg.imageSmoothingQuality = 'high'; if (grown.all >= 1) return pieces(bg, 1); bg.fillStyle = '#c9dbe6'; bg.fillRect(0, 0, back.width, back.height); pieces(bg, 0);
  wg.setTransform(1, 0, 0, 1, 0, 0); wg.globalCompositeOperation = 'source-over'; wg.clearRect(0, 0, warm.width, warm.height); let any = false;
  const dab = (x, y, q) => { const f = wg.createRadialGradient(0, 0, q * .72, 0, 0, q); f.addColorStop(0, '#000'); f.addColorStop(1, '#0000'); wg.setTransform(dpr, 0, 0, dpr * .8, x * dpr, y * dpr); wg.fillStyle = f; wg.fillRect(-q, -q, q * 2, q * 2); };
  for (const k in grown) { const [x, y, R] = k === 'all' ? [me.x, me.y, 34] : WARM[k], q = R * grown[k] * T, a = sx(x), b = sy(y); if (a < -q * 1.2 || b < -q * 1.2 || a > vw + q * 1.2 || b > vh + q * 1.2) continue; any = true; dab(a, b, q * .92); for (let i = 0; i < 9; i++) { const u = i / 9 * 6.283 + R; dab(a + Math.cos(u) * q * .78, b + Math.sin(u) * q * .62, q * (.24 + (i * 37 % 10) / 70)); } }
  if (!any) return; wg.setTransform(1, 0, 0, 1, 0, 0); wg.globalCompositeOperation = 'source-in'; 
  // everything green goes through one layer, because source-in would clear the other squares
  if (scrapSize(warm.width, warm.height)) sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, warm.width, warm.height); sg.imageSmoothingQuality = 'high'; pieces(sg, 1); wg.drawImage(scrap, 0, 0, warm.width, warm.height, 0, 0, warm.width, warm.height); bg.drawImage(warm, 0, 0);
}
const scrapSize = (w, h) => { if (scrap.width < w || scrap.height < h) { scrap.width = Math.max(scrap.width, w); scrap.height = Math.max(scrap.height, h); } return true; };
function sheet(n, row, frame, x, y, s = 1, a = 1) { const m = META[n], im = pic(n); if (!ready(im)) return; const k = T / U * s / m.k; g.globalAlpha = a; g.drawImage(im, (Math.floor(frame) % m.n) * m.w, (row % m.rows) * m.h, m.w, m.h, x - m.x * k, y - m.y * k, m.w * k, m.h * k); g.globalAlpha = 1; }
const shade = (x, y, r, a = .34) => { g.fillStyle = `rgba(24,14,30,${a})`; g.beginPath(); g.ellipse(x, y, r * T, r * T * .5, 0, 0, 7); g.fill(); };
const WIDE = { ferret: .42, armadillo: .42, skunk: .4, eagle: .34, gorilla: .56 };
function animal(w, now) {
  const x = sx(w.x), y = sy(w.y), fly = w.k === 'eagle', t = calm ? 0 : now, a = w.a ?? 1; if (a < .03) return; if (a === 1) shade(x, y, WIDE[w.k] || .3); const bob = w.moving || fly || calm ? 0 : Math.sin(t * 2.6 + (w.born || 0)) * .012 * T;
  if (OTTERS.includes(w.k)) return sheet(w.k, w.row ?? 7, t * 4, x, y, w.k === 'pup' ? .78 : w.k === 'elder' ? 1.12 : 1, a);
  sheet(w.k, w.row ?? 7, fly ? t * 10 : w.moving ? w.step * 6.4 : 2, x, y - (fly ? T * .1 : 0) + bob, 1, a);
}
function net(x, y, s) { g.save(); g.lineCap = 'round'; const w = s * T, c = y - w * .55, p = new Path2D(); p.ellipse(x, c, w * .72, w * .74, 0, 0, 7); g.save(); g.clip(p); for (const [q, l] of [[INK, .06], ['#e9ddbd', .028]]) { g.strokeStyle = q; g.lineWidth = Math.max(1, l * T); g.beginPath(); for (let i = -4; i < 5; i++) { const u = x + i * w * .46; g.moveTo(u - w, c - w); g.lineTo(u + w, c + w); g.moveTo(u + w, c - w); g.lineTo(u - w, c + w); } g.stroke(); } g.restore(); for (const [q, l] of [[INK, .12], ['#e9ddbd', .055]]) { g.strokeStyle = q; g.lineWidth = l * T; g.stroke(p); } g.restore(); }
function word(t, x, y, z, fill) { g.font = `italic 700 ${z}px Petch, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = z * .34; g.strokeStyle = INK; g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y); }
function glow(x, y, R, a, now) { const q = R * T * (calm ? 1 : 1 + Math.sin(now * 6) * .03 + Math.sin(now * 15) * .015), f = g.createRadialGradient(x, y, 0, x, y, q); f.addColorStop(0, `rgba(255,176,74,${a})`); f.addColorStop(1, 'rgba(255,150,60,0)'); g.globalCompositeOperation = 'screen'; g.fillStyle = f; g.fillRect(x - q, y - q, q * 2, q * 2); g.globalCompositeOperation = 'source-over'; }
let puffs = []; const puff = (x, y) => puffs.push({ x, y, t: 0 });
const flakes = Array.from({ length: 48 }, (_, i) => ({ x: i * .6180339 % 1, y: i * .4142135 % 1, s: .5 + (i * 7 % 10) / 10, v: .5 + (i * 3 % 10) / 10 }));
function draw(now, dt) {
  paintBack(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingQuality = 'high'; const all = [], vis = (x, y, m = 4) => sx(x) > -m * T && sx(x) < vw + m * T && sy(y) > -m * T && sy(y) < vh + m * T;
  const B = MAP.bridge, bx = sx(B.at[0]), by = sy(B.at[1]); // the bridge lies under everybody, only its front rail is above them
  if (vis(...B.at, 6)) { if (!G.done.mast || built < 1) for (const e of [0, 1]) sheet('stub', 0, 0, sx(B.ends[e][0]), sy(B.ends[e][1])); if (G.done.mast) { g.save(); g.beginPath(); const l = 3.2 * T, q = built * 2; g.rect(bx + l - l * q, by - l, l * q, l * 2); g.clip(); sheet('bridge', 0, 0, bx, by); g.restore(); if (built >= 1) all.push([B.at[1] + 1.2, () => { const m = near(me.x, me.y, B.way) < .9; if (m) sheet('rail', 0, 0, bx, by); }]); } }
  if (mark) { mark.t += dt * 1.8; if (mark.t > 1) mark = null; else { g.strokeStyle = `rgba(255,246,223,${1 - mark.t})`; g.lineWidth = 3; g.beginPath(); g.ellipse(sx(mark.x), sy(mark.y), T * (.18 + mark.t * .25), T * (.1 + mark.t * .13), 0, 0, 7); g.stroke(); } }
  const live = [];
  for (const t of things) if (vis(t.x, t.y)) { live.push(t); all.push([t.y, () => {
    const x = sx(t.x), y = sy(t.y), hop = calm ? 0 : Math.sin(now * 3.2 + t.born) * .06 * T;
    if (t.k === 'wall') { if (rolling && t.part === 0) rolling = Math.min(1, rolling + dt * .75); const q = rolling * rolling * (3 - 2 * rolling), m = q * 2.6; if (rolling && Math.random() < dt * 9) puffs.push({ x: t.x + PUSH[0] * m, y: t.y + PUSH[1] * m, t: 0 }); sheet('wall', t.part, 0, x + PUSH[0] * m * T, y + PUSH[1] * m * T, 1, 1 - clamp((rolling - .75) * 4, 0, 1)); }
    else if (t.k === 'signal') { shade(x, y, .6); glow(x, y - T * 1.6, .8 + .2 * Math.sin(now * 4), .35, now); sheet('signal', 0, 0, x, y); }
    else if (['ram', 'beam', 'burst'].includes(t.k)) { shade(x, y, .32); sheet(t.k, face8(me.x - t.x, me.y - t.y), calm ? 0 : now * 6, x, y - T * .08 + hop); }
    else if (t.k === 'beacon') { shade(x, y, .8); sheet(boss(), G.done.boss ? 0 : face8(me.x - t.x, me.y - t.y), calm ? 0 : now * 5, x, y + (G.done.boss ? 0 : hop)); }
    else if (t.k === 'stove') { shade(x, y, .5); sheet('stove', 0, 0, x, y); if (t.lit) { glow(x, y - T * .3, 1.9, .34, now); for (let i = 0; i < 4; i++) { const u = (now * .3 + i / 4) % 1; g.globalAlpha = .8 * (1 - u); g.fillStyle = '#efe6d3'; g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.arc(x - .1 * T + Math.sin(u * 7 + i) * .1 * T + u * .3 * T, y - T * (1.75 + u * 1.2), T * (.05 + u * .14), 0, 7); g.fill(); g.stroke(); } g.globalAlpha = 1; } }
    else if (t.post) { shade(x, y, .34); sheet(t.k, 0, 0, x, y); }
    else { animal({ ...t, row: t.net ? 7 : face8(me.x - t.x, me.y - t.y) }, now); if (t.net) net(x, y, t.k === 'gorilla' ? 1.35 : .82); }
  }]); }
  if (helper) all.push([helper.y, () => animal(helper, now)]);
  walkers.forEach((w, i) => { if (w.a > .03) { live.push(w); all.push([w.y - i * .001, () => animal(w, now)]); } });
  if (!open('gate') && vis(...GATE.gate)) { const [a, b, c, d] = GATE.gate; all.push([(b + d) / 2, () => { g.lineCap = 'round'; for (const z of [.35, .75, 1.15]) for (const [q, l] of [['rgba(255,80,30,.35)', .22], ['#ff5a26', .09], ['#fff0c8', .035]]) { g.strokeStyle = q; g.lineWidth = l * T * (calm ? 1 : 1 + Math.sin(now * 9 + z * 5) * .15); g.beginPath(); g.moveTo(sx(MAP.posts[0][0]), sy(MAP.posts[0][1] - z)); g.lineTo(sx(MAP.posts[1][0]), sy(MAP.posts[1][1] - z)); g.stroke(); } }]); }
  // ruins and trees again, over whoever stands behind them
  for (const o of OCC) { const [n, x, y, fy] = o, m = CUT[n], w = m[2] / m[4] / U, h = m[3] / m[4] / U; if (sx(x + w) < 0 || sy(y + h) < 0 || sx(x) > vw || sy(y) > vh) continue; if (!live.some(t => t.y < fy && t.x > x - .7 && t.x < x + w + .7 && t.y > y - .1 && t.y - 2.2 < y + h)) continue; all.push([fy, () => cover(m, x, y, w, h)]); }
  all.sort((a, b) => a[0] - b[0]).forEach(a => a[1]());
  puffs = puffs.filter(p => { p.t += dt * 1.6; if (p.t > 1) return false; const x = sx(p.x), y = sy(p.y); for (let i = 0; i < 8; i++) { const a = i * .785, q = p.t * T * .9; g.globalAlpha = 1 - p.t; g.fillStyle = i % 2 ? '#ff8a1f' : '#f1dfb8'; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q * .7, T * .2 * (1 - p.t * .6), 0, 7); g.fill(); g.stroke(); } g.globalAlpha = 1; return true; });
  for (const t of live) if (t.news) word('!', sx(t.x), sy(t.y - (TALL[t.k] || 1.1) - .25) + (calm ? 0 : Math.sin(now * 4) * 3), T * .62, '#ffc83d');
  for (const f of flakes) { const px = (((f.x + (calm ? 0 : Math.sin(now * .4 + f.v * 9) * .02) - cam.x * T / vw) % 1) + 1) % 1 * vw, py = (((f.y + (calm ? 0 : now / 21 * f.v) - cam.y * T / vh) % 1) + 1) % 1 * vh, w = warmth(px / T + cam.x, py / T + cam.y) > .5; g.globalAlpha = .85; g.fillStyle = w ? '#fff2a8' : '#fff'; g.beginPath(); g.arc(px, py, f.s * T * (w ? .028 : .045), 0, 7); g.fill(); } g.globalAlpha = 1;
  if (stick) { g.fillStyle = 'rgba(26,15,14,.4)'; g.strokeStyle = 'rgba(255,238,203,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(stick.x, stick.y, 54, 0, 7); g.fill(); g.stroke(); const dx = stick.px - stick.x, dy = stick.py - stick.y, d = hyp(dx, dy) || 1, q = Math.min(d, 38); g.fillStyle = '#f07a22'; g.beginPath(); g.arc(stick.x + dx / d * q, stick.y + dy / d * q, 21, 0, 7); g.fill(); g.stroke(); }
}
function cover([mx, my, mw, mh], x, y, w, h) { // cut the shape of one thing out of the finished ground and lay it on top
  const im = pic('cut'); if (!ready(im)) return; const X = Math.floor(sx(x) * dpr), Y = Math.floor(sy(y) * dpr), a = Math.ceil(w * T * dpr), b = Math.ceil(h * T * dpr); scrapSize(a, b); sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, a, b); sg.drawImage(im, mx, my, mw, mh, 0, 0, a, b); sg.globalCompositeOperation = 'source-in'; sg.drawImage(back, X, Y, a, b, 0, 0, a, b); sg.globalCompositeOperation = 'source-over'; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(scrap, 0, 0, a, b, X, Y, a, b); g.restore();
}
let last = 0, tick = 0, slow = 0;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; if (!G || document.hidden || !$('battle').hidden) return; const now = ms / 1000;
  slow = clamp(slow + (dt > .03 ? 1 : -1.5), 0, 60); if (slow === 60 && best > 1.5) { best -= .5; slow = 0; resize(); } // a slower phone gets a slightly softer picture
  if (!busy) { G.seconds += dt; if ((tick += dt) > 4) { tick = 0; save(); early(); } }
  if (growing) { const q = growing; q.t += dt * 1000 / q.ms; grown[q.id] = smooth(clamp(q.t, .02, 1)); if (built < 1) built = clamp(q.t * 1.1, 0, 1); if (q.t >= 1) { growing = null; built = 1; q.done(); } }
  move(dt); follow(dt); if (!busy) find(); aim(clamp(dt * (look ? 3 : 7), 0, 1)); draw(now, dt);
}

// ---- screens
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function hud() {
  const first = lead(); $('cards').replaceChildren(...[first, ...G.friends.filter(k => k !== first)].map((k, i) => { const b = document.createElement('button'); b.className = i ? 'mini' : 'lead'; b.innerHTML = `<span class="card plate"><i class="f-${k}"></i></span>`; b.ariaLabel = i ? `Walk as the ${low(k)}` : `${NAME[k]}, your main character`; if (i) b.addEventListener('click', () => swap(k)); return b; }));
  $('map').classList.toggle('new', fresh_); $('bagN').textContent = have(); $('bag').ariaLabel = `Backpack, ${chips(have())}`; $('shop').hidden = !earned(); $('shop').classList.toggle('locked', !G.store); $('shop').ariaLabel = G.store ? 'Upgrade store' : 'Upgrade store, locked'; $('shop').classList.toggle('new', Boolean(G.store) && earned() > (G.seen || 0));
  const n = NEXT.find(n => !G.done[n[0]]); $('goal').textContent = n ? n[1] : missed().length ? 'Help the others on the map' : 'Look around the Flats';
}
function swap(k) { if (busy) return; G.walk = k; me.k = k; if (me.row === undefined) me.row = 1; puff(me.x, me.y - .3); event('walk-' + k); hud(); save(); } // only the looks change: every animal walks the same way
function enter() { // walks from before the store: the two hidden rescues are gone, and the chips of every win count
  G.up ||= {}; G.friends = G.friends.filter(k => k === G.leader || !STARTERS.includes(k)); for (const k of ['den1', 'den2']) { delete G.done[k]; delete G.waves[k]; delete G.tries[k]; } G.warm = G.warm.filter(k => k === 'all' || WARM[k]); if (!G.friends.includes(G.walk)) G.walk = null;
  for (const k in grown) delete grown[k]; for (const k of G.warm) grown[k] = 1; me = walker(lead(), G.x, G.y); me.row = 1; walkers = [me]; helper = null; trail = [[me.x, me.y]]; route = []; goal = stick = look = growing = null; built = 1; place(); if (!free(me.x, me.y)) [me.x, me.y] = SPOT.start; hud(); resize(); early(); }
let pickd = 'ferret', mode = LEVEL[load('mode', '')] ? load('mode', '') : 'normal', who = load('who', 'Player 1');
const press = (box, v) => { for (const b of $(box).children) b.ariaPressed = String(b.dataset.v === v); };
function choice(box, list, now, set) { for (const [v, html] of list) { const b = document.createElement('button'); b.className = 'grey'; b.dataset.v = v; b.innerHTML = html; b.addEventListener('click', () => { set(v); press(box, v); }); $(box).append(b); } press(box, now); }
choice('pick', ['ferret', 'armadillo', 'skunk'].map(k => [k, `<i class="f-${k}"></i>${NAME[k]}`]), pickd, v => { pickd = v; $('trait').textContent = TRAIT[v]; });
choice('level', Object.entries(LEVEL), mode, v => { mode = v; }); choice('who', ['Player 1', 'Player 2'].map(v => [v, v]), who, v => { who = v; });
function begin() {
  const old = load('walk', null), ok = old?.v === 2; G = ok ? old : fresh(pickd, mode, who); enter(); busy = true; $('start').hidden = false; $('keep').hidden = !ok; if (ok) { $('keep').innerHTML = `Go on where you were<small>${NAME[old.leader]}, ${LEVEL[old.mode]}, ${old.player}</small>`; }
  $('trait').textContent = TRAIT[pickd];
}
const goNow = () => { $('start').hidden = true; busy = false; $('tip').hidden = G.dist > 3; };
$('keep').addEventListener('click', () => { goNow(); const id = B.saved(); if (id && G.training === id) return train(id); if (id && LAND_FIGHTS[id] && !G.done[id]) { event('back-in-fight'); return ask(id, true); } if (G.done.boss && !G.lesson) lesson(); });
$('play').addEventListener('click', async () => { store('battle', null); store('mode', mode); store('who', who); G = fresh(pickd, mode, who); event('start'); enter(); goNow(); save(); $('tip').hidden = true; await talk([['elder', 'The stove ran all night and we are still cold. It is dying.'], ['elder', 'One of my pups went down the old road to look for help and has not come back. Will you go after it?']]); $('tip').hidden = false; });
// One record for each walk, so Claude can see where a player got stuck.
let db = null, sending = 0;
function share() { if (!db || !G) return; clearTimeout(sending); sending = setTimeout(() => { const { x, y, v, waves, team, opened, seen, drillWave, ...run } = G; db.doc('runs/' + G.id).set({ ...run, dist: Math.round(G.dist), seconds: Math.round(G.seconds), x: Math.round(x), y: Math.round(y), updated: new Date().toISOString(), done: Object.keys(G.done).join(' '), found: Object.keys(G.found).join(' '), tries: JSON.stringify(G.tries), events: JSON.stringify(G.events), friends: G.friends.join(' '), walk: lead(), up: Object.entries(G.up).map(x => x.join('')).join(' '), chips: have(), earned: earned(), warm: G.warm.join(' ') }).catch(() => {}); }, 800); }
B.db(x => { db = x; if (G.events.length) share(); });

// ---- the small map. It starts covered. Every needed win uncovers the road to the next place, and a side place shows up once it is found.
const along = id => { let b = 0, n = 1e9; LINE_.forEach((p, i) => { const d = hyp(p[0] - SPOT[id][0], p[1] - SPOT[id][1]); if (d < n) { n = d; b = i; } }); return b; };
const upTo = () => G.done.boss ? LINE_.length - 1 : along(NEXT.find(n => !G.done[n[0]])[0]);
function chart(shown, now, grow) { // shown: how much was uncovered before. grow: 0 to 1, how far the new part has faded in
  const c = $('mCan'), x = c.getContext('2d'), q = 20, Y = y => (y + TOP) * q, fog = chart.fog ||= document.createElement('canvas'), f = fog.getContext('2d'); if (c.width !== W * q) { c.width = fog.width = W * q; c.height = fog.height = Math.round((H + TOP) * q); }
  x.drawImage(pic(G.done.boss ? 'small1' : 'small'), 0, 0, c.width, c.height);
  f.globalCompositeOperation = 'source-over'; f.fillStyle = '#2a2425'; f.fillRect(0, 0, c.width, c.height); f.strokeStyle = '#3b3334'; f.lineWidth = 2; f.beginPath(); for (let i = 40; i < c.width; i += 40) { f.moveTo(i, 0); f.lineTo(i, c.height); } for (let i = 40; i < c.height; i += 40) { f.moveTo(0, i); f.lineTo(c.width, i); } f.stroke();
  f.globalCompositeOperation = 'destination-out'; const hole = (a, b, r, k = 1) => { if (k <= 0) return; const g = f.createRadialGradient(a * q, Y(b), 0, a * q, Y(b), r * q); g.addColorStop(0, '#000'); g.addColorStop(.72, '#000'); g.addColorStop(1, '#0000'); f.globalAlpha = k; f.fillStyle = g; f.fillRect((a - r) * q, Y(b - r), r * 2 * q, r * 2 * q); };
  const end = mix(shown, now, grow); for (let i = 0; i <= end; i += 2) hole(...LINE_[i], 3.6); hole(...LINE_[Math.floor(end)], 3.6); hole(3.6, 5.6, 4); hole(me.x, me.y, 3); for (const k of EXTRA) if (G.found[k] || G.done[k]) hole(...SPOT[k], 3); if (G.done.boss) hole(W / 2, H / 2, 60, grow); f.globalAlpha = 1;
  x.drawImage(fog, 0, 0);
  const pin = ([a, b], won) => { const X = a * q, y = Y(b); x.lineWidth = 4; x.strokeStyle = INK; x.fillStyle = won ? '#5f9a35' : '#f07a22'; x.beginPath(); x.arc(X, y, 17, 0, 7); x.fill(); x.stroke(); if (won) { x.beginPath(); x.moveTo(X - 8, y); x.lineTo(X - 2, y + 7); x.lineTo(X + 9, y - 7); x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineCap = x.lineJoin = 'round'; x.stroke(); } else { x.fillStyle = '#fff'; x.font = 'italic 700 28px Petch, sans-serif'; x.textAlign = 'center'; x.fillText('!', X, y + 10); } };
  for (const k of [...NEEDED, ...EXTRA]) if (G.done[k]) pin(SPOT[k], true); const n = NEXT.find(n => !G.done[n[0]])?.[0]; if (n && grow > .8) pin(SPOT[n], false); for (const k of EXTRA) if (G.found[k] && !G.done[k]) pin(SPOT[k], false);
  x.beginPath(); x.arc(me.x * q, Y(me.y), 12, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
}
$('map').addEventListener('click', () => {
  if (busy) return; fresh_ = false; $('map').classList.remove('new'); const i = pic(G.done.boss ? 'small1' : 'small'), now = upTo(), old = Math.min(G.charted ?? 0, now); G.charted = now; save(); $('mText').textContent = `The white dot is you. ${!G.done.boss ? 'Win fights to uncover more of the map.' : missed().length ? 'The orange marks are animals you can still help.' : 'You have helped everybody here.'}`; $('dMap').showModal(); if (old === now) chart(now, now, 1); else chart(old, now, 0);
  const t0 = performance.now(), step = () => { if (!$('dMap').open) return; const k = calm ? 1 : clamp((performance.now() - t0 - 250) / 1100, 0, 1); chart(old, now, old === now ? 1 : smooth(k)); if (k < 1 || !ready(i)) requestAnimationFrame(step); }; document.fonts.load('italic 700 28px Petch').catch(() => {}).then(step);
});
$('mClose').addEventListener('click', () => $('dMap').close());
$('again').addEventListener('click', () => { $('dMap').close(); $('dSure').showModal(); }); $('stay').addEventListener('click', () => $('dSure').close()); $('sure').addEventListener('click', () => { $('dSure').close(); try { localStorage.removeItem('dim3-walk'); } catch {} begin(); });
const leave = () => { if (G && $('start').hidden) save(); }; addEventListener('pagehide', leave); document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); }); // an app in the background can be closed without a pagehide
['cut', 'stove', 'stub', 'bridge', 'rail', 'signal', 'wall', 'post0', 'post1', ...OTTERS, 'ram', 'beam', 'burst', 'ferret', 'armadillo', 'skunk', 'eagle', 'gorilla'].forEach(pic);
if (!navigator.connection?.saveData) addEventListener('load', () => setTimeout(() => ['elder', 'pup', 'miller', 'scout', 'ferret', 'armadillo', 'skunk', 'eagle', 'gorilla', 'beacon', 'beacon-friend', 'ram', 'beam', 'burst'].forEach(k => { new Image().src = `art/face-${k}.webp`; }), 1200)); // so that nobody appears late
begin(); requestAnimationFrame(frame);
window.Walk = { get G() { return G; }, get me() { return me; }, get busy() { return busy; }, get things() { return things; }, get T() { return T; }, get route() { return route; }, cam, free, path, go, wall, get fps() { return best; }, win: id => win(id), swap, have, earned, lesson };
})();
