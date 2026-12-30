// The small world: walking, meeting animals, and starting fights. The battle itself lives in game.js.
(() => {
'use strict'; // keeps names such as arrive() apart from the engine's
const $ = id => document.getElementById(id), B = window.Battle, { load, store } = B, NAME = { ...B.NAMES, elder: 'Old Otter', pup: 'Otter pup' };
const canvas = $('world'), g = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const G80 = 80, SPEED = 4.6, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wait = ms => new Promise(r => setTimeout(r, ms));
const key = (r, c) => r + ',' + c, hash = (r, c) => { const x = Math.sin(r * 127.1 + c * 311.7) * 43758.5; return x - Math.floor(x); };

// ---- pictures -------------------------------------------------------------------------------------------------
// Size in tiles and where the foot is above the bottom edge. Each has a frosty (0) and a green (1) picture.
const THING = { oak: [2.4, 2.9, .1], pine: [2, 3.2, .09], bush: [1.4, 1.2, .16], rock: [1.2, 1.1, .14], wall: [1.06, 1.7, .06], pillar: [1.3, 2.6, .07], panel: [2, 1.6, .14], stove: [1.3, 1.7, .08], burrow: [2.3, 1.7, .1], dish: [4.6, 4, .07], bridge: [1.3, 2.3, 0], stump: [1.3, 2.3, 0], log: [1.1, 1, .16], post: [.5, 1.6, .06], relic: [1, 1, .1] };
const SIZE = { ferret: 1.6, armadillo: 1.6, eagle: 1.9, beaver: 1.65, gorilla: 2, tiger: 1.95, otter: 1.5, elder: 1.6, pup: 1.1 };
const pics = {}, waitFor = [];
const pic = src => { const i = new Image(); waitFor.push(new Promise(done => { i.onload = i.onerror = done; })); i.src = src; return i; };
for (const k in THING) pics[k] = [pic(`land/${k}0.webp`), pic(`land/${k}1.webp`)];
for (const k of [...TEAM, 'otter']) pics[k + '-walk'] = pic(`land/${k}-walk.webp`);
for (const k of ['beam', 'burst', 'ram', 'box', 'heater']) pics[k + '-art'] = pic(`art/${k}.webp`);
const land = [pic('land/ground0.webp'), pic('land/ground1.webp')];

// ---- what happens in the Dim Flats -----------------------------------------------------------------------------
const WHY = {
  ferret: 'The ferret is deaf, so the voice in the old signals cannot control it.',
  eagle: 'The eagle can no longer find warm air to soar on.',
  gorilla: 'The gorilla’s family gave their own heat away to others.',
};
const FRIENDS = { ferret: ['gorilla', 'eagle'], eagle: ['gorilla', 'ferret'], gorilla: ['eagle', 'ferret'] };
const HELLO = {
  gorilla: 'My family gave their heat away. I want to find more of it. I will walk with you.',
  eagle: 'There is no warm air left to soar on. I would rather walk with you than wait here.',
  ferret: 'I cannot hear you, but I can read a face. You could use some help.',
};
// Each fight: the goal, its usual level, who guards it, and what is said. The level also moves with how your fights go.
const FIGHTS = {
  net: { goal: 'rescue', level: 1, setup: { start: 2, cap: 2, every: 3, tough: 0, box: 8, heater: 9, otters: 1, net: 1 }, ask: ['pup', 'Help! It threw a net on me and it will not go away!'] },
  box: { goal: 'break', level: 2, ask: [null, 'The purple signal box keeps the gate locked. Two drones watch over it.'] },
  tiger: { goal: 'hold', level: 3, ask: ['tiger', 'The drones come for my stove every night. Stand with me and keep it burning.'] },
  patrol: { goal: 'rescue', level: 3, ask: ['pup', 'Two of us are stuck here! Please, before we freeze!'] },
  dish: { goal: 'hold', level: 3, ask: [null, 'A broken relic hums under the dish. If you touch it, the heater beside it will start, and the drones will hear.'] },
};

let G = null; // the saved game
const PARTY = { buddy: ['One friend beside you', 'The others wait in the bar at the top.'], solo: ['Only the leader', 'Everyone else is in the bar at the top.'], pack: ['A close group', 'Everyone walks right behind you, two by two.'], camp: ['Gather when you stop', 'You walk alone. Everyone comes out when you stand still.'] };
const fresh = leader => ({ v: 1, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), player: B.who, leader, friends: [leader], logs: [], coal: false, met: {}, done: {}, warm: ['home'], pos: [...SPOT.start], heat: 0, seconds: 0, steps: 0, hints: 0, events: [], at: new Date().toISOString() });
const saveKey = () => 'dim-save-' + B.who;
const save = () => { if (!G) return; store(saveKey(), G); share(); };
const event = what => { G.events.push(`${what} ${Math.round(G.seconds)}`); save(); };
let sending = 0;
function share() { // one record for each run, so Claude can see where people got stuck
  if (!B.db || !G) return; clearTimeout(sending);
  sending = setTimeout(() => { const { pos, v, ...run } = G; B.db.doc('runs/' + G.id).set({ ...run, updated: new Date().toISOString(), done: Object.keys(G.done).join(' '), met: Object.keys(G.met).join(' '), warm: G.warm.join(' '), logs: G.logs.length, friends: G.friends.join(' ') }).catch(() => {}); }, 800);
}

// ---- the map ---------------------------------------------------------------------------------------------------
const still = []; // scenery that never moves: { k, r, c, x, y, s }
function scenery() {
  const open = (r, c) => MAP[r] && MAP[r][c] && MAP[r][c] !== '#', seen = {};
  MAP.forEach((row, r) => [...row].forEach((t, c) => {
    const h = hash(r, c), x = c + .5, y = r + .82;
    if (t === '#') {
      // Low plants just below open ground, so nothing tall hides an animal.
      if (open(r - 1, c)) still.push({ k: 'bush', x: x + (h - .5) * .2, y, s: .95 + h * .15 });
      else if (open(r - 2, c)) { if (h < .9) still.push({ k: h < .4 ? 'pine' : 'oak', x, y, s: .56 }); }
      else if (h < (open(r + 1, c) || open(r, c - 1) || open(r, c + 1) ? .95 : .62)) still.push({ k: hash(c, r) < .5 ? 'pine' : 'oak', x: x + (h - .5) * .3, y: y + (hash(c, r + 9) - .5) * .2, s: .86 + h * .2 });
    }
    if (t === 'w') still.push({ k: 'wall', x, y: r + .98, s: 1 });
    if (t === 'r') still.push({ k: 'rock', x, y: r + .85, s: .85 + h * .2 });
    if (t === 'l') still.push({ k: 'pillar', x, y: r + .9, s: .9 });
    if (t === 'p') still.push({ k: 'panel', x, y: r + .9, s: .95 });
    if (t === 's') still.push({ k: 'stove', x, y: r + .92, s: 1 });
    if (t === 'b' && !seen.b) { seen.b = 1; still.push({ k: 'burrow', x: c + 1, y: r + .95, s: 1 }); }
    if (t === 'D' && !seen.D) { seen.D = 1; still.push({ k: 'dish', x: c + 2, y: r + 1.95, s: 1 }); }
    if (t === 'H' && !seen.H) { seen.H = 1; still.push({ k: 'home', x: c + 1, y: r + .98, s: 1 }); }
  }));
}
// Everything you can walk up to and use.
let things = [];
const at = (p, o) => ({ r: p[0], c: p[1], x: p[1] + .5, y: p[0] + .85, solid: true, ...o });
function place() {
  const d = G.done, has = k => G.friends.includes(k), [f1, f2] = FRIENDS[G.leader];
  const guard = (id, kind, r, c) => { if (!d[id]) things.push(at([r, c], { k: kind, drone: true, use: () => fight(id) })); };
  things = [
    at(SPOT.elder, { k: 'elder', use: elder }),
    at([34, 9], { use: heater, hidden: true }), at([34, 10], { use: heater, hidden: true }),
  ];
  const pups = [d.net && SPOT.pups[0], d.patrol && SPOT.pups[1], d.patrol && [35, 9]];
  pups.forEach((p, i) => p && things.push(at(p, { k: 'pup', use: () => talk([['pup', ['I am never leaving home again. Well, maybe tomorrow.', 'It is still cold, but I am warmer than I was.', 'Is there really a light past the river?'][i]]]) })));
  if (!has(f1)) things.push(at(SPOT.friend1, { k: f1, news: true, use: () => join(f1, HELLO[f1]) }));
  if (!d.net) {
    things.push(at(SPOT.net, { k: 'pup', net: true, news: true, use: () => fight('net') }));
    things.push(at([25, 9], { hidden: true, use: () => fight('net') }), at([25, 11], { hidden: true, use: () => fight('net') }));
    guard('net', 'beam', 24, 9); guard('net', 'burst', 24, 11);
  } else if (!has(f2)) things.push(at(SPOT.friend2, { k: f2, news: true, use: () => join(f2, 'I saw what you did for that pup. ' + HELLO[f2]) }));
  SPOT.logs.forEach((p, i) => { if (!G.logs.includes(i)) things.push(at(p, { k: 'log', solid: false, take: () => takeLog(i) })); });
  if (!d.bridge) { things.push(at(SPOT.beaver, { k: 'beaver', news: true, use: beaver })); things.push(at([18, 10], { hidden: true, use: () => G.met.beaver && G.logs.length < 3 ? talk([[null, 'The middle of the bridge is gone.']]) : beaver() })); }
  if (!d.burrow) things.push(at(SPOT.burrow, { k: 'armadillo', news: true, use: armadillo }));
  things.push(at([8, 9.55], { k: 'post', y: 8.98, solid: false }), at([8, 10.45], { k: 'post', y: 8.98, solid: false }));
  if (!d.box) {
    things.push(at([8, 10], { hidden: true, use: () => talk([[null, 'The gate is locked. A wire runs from it to the purple box.']]) }), at(SPOT.box, { k: 'box', news: true, use: () => fight('box') }));
    guard('box', 'ram', 9, 8); guard('box', 'burst', 9, 12);
  }
  if (!d.tiger) things.push(at(SPOT.tiger, { k: 'tiger', news: true, use: () => fight('tiger') }));
  if (!d.patrol) {
    things.push(at(SPOT.patrol, { k: 'pup', net: true, news: true, use: () => fight('patrol') }), at([13, 18], { k: 'pup', net: true, use: () => fight('patrol') }));
    guard('patrol', 'ram', 11, 18);
  }
  things.push(at(SPOT.relic, { k: 'relic', y: 4.7, news: !d.dish, use: () => d.dish ? ending() : fight('dish') }));
  things.push(at([4, 9], { hidden: true, use: () => d.dish ? talk([[null, 'The heater is roaring.']]) : fight('dish') }), at([12, 1], { hidden: true, use: () => talk([[null, d.tiger ? 'The stove burns hot now.' : 'A small stove, nearly out.']]) }), at([11, 20], { hidden: true, use: () => talk([[null, d.patrol ? 'The stove is lit again.' : 'A cold stove.']]) }));
  blocked = new Map(things.filter(t => t.solid).map(t => [key(t.r, t.c), t]));
}
let blocked = new Map();
const walkable = (r, c) => { const t = MAP[r]?.[c]; return Boolean(t) && ('.:G'.includes(t) || (t === '=' && G.done.bridge)) && !blocked.has(key(r, c)); };

// ---- talking ---------------------------------------------------------------------------------------------------
let busy = false, nextLine = null;
const face = who => who === 'elder' || who === 'pup' ? 'art/otter.webp' : `art/${who}-scene.webp`;
async function talk(lines, choices) {
  const own = !busy; busy = true; stick = null; route = [];
  const box = $('talk'); let picked = 0;
  for (const [i, [who, text]] of lines.entries()) {
    const ask = choices && i === lines.length - 1;
    box.className = 'panel' + (who ? '' : ' plain'); box.replaceChildren();
    if (who) { const im = document.createElement('img'), b = document.createElement('b'); im.src = face(who); im.alt = ''; b.textContent = NAME[who]; box.append(im, b); }
    const p = document.createElement('p'); p.textContent = text; box.append(p);
    const row = document.createElement('div'); row.className = 'row';
    const shown = performance.now();
    picked = await new Promise(done => {
      nextLine = ask ? null : () => { if (performance.now() - shown > 180) done(0); };
      (ask ? choices : [i < lines.length - 1 ? 'Next' : 'Close']).forEach((c, n) => { const b = document.createElement('button'); b.textContent = c; if (!n) b.className = 'main'; b.addEventListener('click', e => { e.stopPropagation(); done(n); }); row.append(b); });
      box.append(row); box.hidden = false;
      if (ask) row.firstChild.focus({ preventScroll: true });
    });
    nextLine = null;
  }
  box.hidden = true; canvas.focus({ preventScroll: true });
  if (own) busy = false;
  return picked;
}
$('talk').addEventListener('click', () => nextLine?.());

const elder = () => {
  G.hints++;
  const d = G.done, line = d.dish ? 'You woke it. I can feel the warmth from here.' : !d.net ? 'Follow the path north. That is the way my pup went.' : !d.bridge ? 'Past the meadow there is a river. The bridge was always the weak spot.' : !d.box ? 'The old ruins are on the far side of the river. Something in there keeps the gate shut.' : 'Something on the north hill hums at night. Nobody has gone to look.';
  return talk([['elder', line], ...(G.met.burrow && !G.coal && !d.burrow ? [['elder', 'The armadillo’s burrow? There is still a coal or two in our heater. Take one.']] : [])]);
};
async function heater() {
  if (G.met.burrow && !G.coal && !G.done.burrow) { G.coal = true; hud(); event('coal'); return talk([[null, 'You take a glowing coal from the heater.']]); }
  return talk([[null, G.done.dish ? 'The heater hums along with the dish.' : 'The home heater. It is barely warm.']]);
}
async function join(k, text, more = []) {
  busy = true;
  await talk([[k, text], ...more, [null, `${NAME[k]} joins you.`]]);
  G.friends.push(k); const t = things.find(t => t.k === k);
  walkers.push(walker(k, t ? t.x : me.x, t ? t.y : me.y)); G.buddy = k; hud(); place(); event('joined-' + k); busy = false;
}
async function takeLog(i) { G.logs.push(i); hud(); place(); event('log'); await talk([[null, G.logs.length < 3 ? (G.met.beaver ? `A good log. That makes ${G.logs.length} of 3.` : 'A good straight log. Someone could use this.') : 'The third log. That should be enough.']]); }
async function beaver() {
  busy = true;
  if (!G.met.beaver) { G.met.beaver = 1; hud(); event('met-beaver'); await talk([['beaver', 'The bridge broke last winter. Bring me three good logs and I can fix it.']]); if (G.logs.length < 3) { busy = false; return; } }
  if (G.logs.length < 3) { await talk([['beaver', G.logs.length ? `${G.logs.length} of 3 logs. The rest should be lying around this meadow.` : 'Three logs. They should be lying around this meadow.']]); busy = false; return; }
  await talk([['beaver', 'Good wood! Stand back.']]);
  G.done.bridge = 1; built = 0; hud(); await spread('bridge'); event('bridge');
  await join('beaver', 'I want to build something that lasts longer than a bridge. Let me come along.');
}
async function armadillo() {
  busy = true;
  if (!G.coal) { const first = !G.met.burrow; G.met.burrow = 1; if (first) event('met-armadillo'); await talk([['armadillo', first ? 'My burrow froze solid with my whole winter inside. I need something hot to melt the ice.' : 'Still frozen. Something hot would do it.']]); busy = false; return; }
  await talk([['armadillo', 'Is that a coal? Give it here, quick!']]);
  G.coal = false; G.done.burrow = 1; hud(); await spread('burrow'); event('burrow');
  await join('armadillo', 'It is open! I owe you for that. I am small, but I do not fall over easily.');
}

// ---- fights ----------------------------------------------------------------------------------------------------
const fade = async on => { $('fade').classList.toggle('on', on); await wait(calm ? 0 : 290); };
async function fight(id) {
  if (busy) return; busy = true;
  const f = FIGHTS[id], level = f.setup ? 1 : clamp(f.level + G.heat, 1, 5);
  G.met[id] = 1;
  if (G.friends.length < 2) { event('alone'); await talk([['pup', 'Help! There are two of them. You cannot do this alone!']]); busy = false; return; }
  const no = await talk([f.ask], [id === 'dish' ? 'Touch the relic' : 'Fight', 'Not now']);
  if (no) { event('not-now-' + id); busy = false; return; }
  const have = [...G.friends]; if (id === 'tiger' && !have.includes('tiger')) have.push('tiger');
  event('fight-' + id); await fade(true); $('battle').hidden = false;
  const over = B.begin({ goal: f.goal, level, setup: f.setup, have, place: id, lost: () => event('lost-' + id) }); await fade(false);
  const r = await over;
  await fade(true); $('battle').hidden = true; resize(); await fade(false);
  if (r.status !== 'won') { if (r.status === 'left') event('left-' + id); busy = false; return; } // a loss never changes the difficulty
  if (r.alive === r.team && !f.setup) G.heat = Math.min(2, G.heat + 1);
  event('won-' + id); await after[id]();
  busy = false;
}
const after = {
  async net() { G.done.net = 1; place(); await spread('pass'); await talk([['pup', 'You cut me loose! I followed a hum. It comes from the north, past the river. I am going home now.']]); },
  async box() { G.done.box = 1; place(); await spread('ruins'); await talk([[null, 'The box goes quiet and the gate falls open.']]); },
  async tiger() { G.done.tiger = 1; await spread('tiger'); place(); await join('tiger', 'You fought for a fire that is not yours. The Fiery Tiger would never do that. I am with you.'); },
  async patrol() { G.done.patrol = 1; place(); await spread('patrol'); await talk([['pup', 'Thank you! We are going straight home!']]); },
  async dish() { G.done.dish = 1; place(); await spread('dish'); await spread('all'); await ending(); },
};
const LANDS = ['Dim Flats', 'Burrow Cities', 'Frozen Coast', 'Furnace City', 'Broken Towers', 'Silent Array'];
async function ending() {
  busy = true;
  await talk([[null, 'The relic opens like a flower and draws a map in the air.']]);
  const n = G.friends.length, box = $('over').firstChild, dots = [[34, 128], [92, 104], [140, 128], [194, 96], [246, 116], [290, 76]];
  box.innerHTML = `<h2 tabindex="-1">The way to the Wellspring</h2><svg viewBox="0 0 360 160" role="img" aria-label="A map of six lands. The Dim Flats are lit. The Wellspring shines past the last one."><path d="M${dots.map(p => p.join(' ')).join('L')}L334 34" fill="none" stroke="#7fe0f0" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>${dots.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i ? 7 : 10}" fill="${i ? '#2b525a' : '#ffcf33'}" stroke="#fff6df" stroke-width="2"/><text x="${p[0]}" y="${p[1] + (i % 2 && i < 5 ? -14 : 24)}" fill="#fff6df" font-size="12" text-anchor="middle" font-family="Barlow,sans-serif">${LANDS[i]}</text>`).join('')}<circle cx="334" cy="34" r="20" fill="#ffcf33" opacity=".25"/><circle cx="334" cy="34" r="10" fill="#fff0b0"/><text x="334" y="12" fill="#ffcf33" font-size="12" text-anchor="end" font-family="Barlow,sans-serif">Wellspring</text></svg>
<p id="oText"></p>
<fieldset><legend>Did you know where to go?</legend><div class="row" data-q="knew"><button>Always</button><button>Mostly</button><button>No</button></div></fieldset>
<fieldset><legend>After a fight, did you want to find the next one?</legend><div class="row" data-q="next"><button>Yes</button><button>Sometimes</button><button>No</button></div></fieldset><button class="main">Keep walking</button>`;
  $('oText').textContent = `You crossed the Dim Flats in ${B.clock(G.seconds)} with ${n} of 6 animals.` + (n < 6 ? ' Someone out there still needs help.' : ' Nobody was left behind.');
  box.querySelectorAll('[data-q]').forEach(q => q.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; q.querySelectorAll('button').forEach(x => x.ariaPressed = String(x === b)); G[q.dataset.q] = b.textContent; save(); }));
  if (!G.finished) { G.finished = Math.round(G.seconds); event('finished'); }
  $('over').hidden = false; box.querySelector('h2').focus();
  await new Promise(done => { box.querySelector('.main:last-child').addEventListener('click', done); });
  $('over').hidden = true; busy = false; canvas.focus({ preventScroll: true });
}

// ---- warmth: frost turns to green around the places you help -----------------------------------------------------
const SPOTS = { ...WARM, all: [19, 11, 34] };
const grown = {}; // how far each place has spread, 0 to 1
const smooth = t => t * t * (3 - 2 * t);
function warmth(x, y) { let v = 0; for (const k in grown) { const [r, c, R] = SPOTS[k], q = R * grown[k]; if (q <= 0) continue; const d = Math.hypot(x - c - .5, y - r - .5); if (d < q) v = Math.max(v, clamp((q - d) / (q * .22), 0, 1)); } return v; }
const ground = document.createElement('canvas'), gg = ground.getContext('2d'), patch = document.createElement('canvas'), pg = patch.getContext('2d');
function paintWarm(k) {
  const [r, c, R0] = SPOTS[k], R = R0 * grown[k] * G80; if (R < 4) return;
  const cx = (c + .5) * G80, cy = (r + .5) * G80, x0 = Math.max(0, Math.floor(cx - R * 1.1)), y0 = Math.max(0, Math.floor(cy - R * 1.1)), w = Math.min(ground.width, Math.ceil(cx + R * 1.1)) - x0, h = Math.min(ground.height, Math.ceil(cy + R * 1.1)) - y0;
  if (patch.width < w || patch.height < h) { patch.width = Math.max(patch.width, w); patch.height = Math.max(patch.height, h); }
  pg.globalCompositeOperation = 'source-over'; pg.clearRect(0, 0, w, h);
  const dab = (x, y, q) => { const f = pg.createRadialGradient(x, y, q * .6, x, y, q); f.addColorStop(0, '#000'); f.addColorStop(1, '#0000'); pg.fillStyle = f; pg.fillRect(x - q, y - q, q * 2, q * 2); };
  dab(cx - x0, cy - y0, R * .9);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, q = R * (.2 + hash(i, R0) * .12); dab(cx - x0 + Math.cos(a) * R * .78, cy - y0 + Math.sin(a) * R * .78, q); }
  pg.globalCompositeOperation = 'source-in'; pg.drawImage(land[1], x0, y0, w, h, 0, 0, w, h);
  gg.drawImage(patch, 0, 0, w, h, x0, y0, w, h);
}
function paintGround() { ground.width = MW * G80; ground.height = MH * G80; gg.drawImage(land[0], 0, 0); for (const k in grown) paintWarm(k); }
let growing = null, look = null;
function spread(k) {
  if (!G.warm.includes(k)) G.warm.push(k);
  if (k !== 'all' && k !== 'home') look = SPOTS[k];
  grown[k] = grown[k] || .02;
  return new Promise(done => { growing = { k, t: 0, ms: calm ? 1 : k === 'all' ? 2600 : 1500, done: () => { look = null; done(); } }; });
}

// ---- walking ---------------------------------------------------------------------------------------------------
const walker = (k, x, y, dir = 'down') => ({ k, x, y, dir, step: 0, moving: false, a: 1, z: 1 });
let me = null, walkers = [], trail = [], route = [], goal = null, stick = null, held = [], bumped = '', built = 1;
const STEP = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
const cell = () => [me.r, me.c];
function path(from, to, near) { // shortest way on foot; with near, the closest tile next to a thing
  const done = p => near ? Math.abs(p[0] - to[0]) + Math.abs(p[1] - to[1]) === 1 : p[0] === to[0] && p[1] === to[1];
  const prev = { [key(...from)]: null }, q = [from]; let best = null, score = 1e9;
  for (let i = 0; i < q.length; i++) {
    const p = q[i]; if (done(p)) { best = p; score = 0; break; }
    const d = Math.hypot(p[0] - to[0], p[1] - to[1]); if (d < score) { score = d; best = p; }
    for (const s of Object.values(STEP)) { const n = [p[0] + s[0], p[1] + s[1]], k = key(...n); if (k in prev || !walkable(...n)) continue; prev[k] = p; q.push(n); }
  }
  if (score > 2.3) return null;
  const out = []; for (let p = best; p && key(...p) !== key(...from); p = prev[key(...p)]) out.unshift(p);
  return { steps: out, arrived: score === 0 };
}
const facing = () => { const s = STEP[me.dir]; return blocked.get(key(me.r + s[0], me.c + s[1])); };
function turn(to) { const dr = to[0] - me.r, dc = to[1] - me.c; me.dir = Math.abs(dc) > Math.abs(dr) ? (dc > 0 ? 'right' : 'left') : dr > 0 ? 'down' : 'up'; }
function begin(dir) { // start walking one tile, or use what is in the way
  me.dir = dir; const s = STEP[dir], n = [me.r + s[0], me.c + s[1]];
  if (walkable(...n)) { me.to = n; me.moving = true; bumped = ''; return true; }
  const t = blocked.get(key(...n)); me.moving = false;
  if (t && bumped !== key(...n)) { bumped = key(...n); t.use?.(); }
  return false;
}
function arrive() {
  me.r = me.to[0]; me.c = me.to[1]; me.to = null; G.pos = [me.r, me.c]; G.steps++;
  if (G.steps === 4) $('tip').hidden = true;
  const t = things.find(t => t.take && t.r === me.r && t.c === me.c); if (t) { route = []; goal = null; stick = null; return t.take(); }
  // The first friend calls out when you come near.
  const f = things.find(t => t.k === FRIENDS[G.leader][0] && !G.done.net && Math.abs(t.r - me.r) + Math.abs(t.c - me.c) <= 3);
  if (f && !G.friends.includes(f.k)) { route = []; goal = null; stick = null; turn([f.r, f.c]); f.use(); }
}
function move(dt) {
  if (busy) { me.moving = false; return; }
  let left = SPEED * dt;
  while (left > 0) {
    if (!me.to) {
      const dir = held[held.length - 1] || stick?.dir;
      if (dir) { route = []; goal = null; if (!begin(dir)) return; }
      else if (route.length) { const n = route.shift(); turn(n); if (!walkable(...n)) { route = []; me.moving = false; return; } me.to = n; me.moving = true; }
      else { me.moving = false; if (goal) { const t = goal; goal = null; turn([t.r, t.c]); bumped = key(t.r, t.c); t.use?.(); } return; }
    }
    const tx = me.to[1] + .5, ty = me.to[0] + .85, dx = tx - me.x, dy = ty - me.y, d = Math.hypot(dx, dy), go = Math.min(d, left);
    if (d > 0) { me.x += dx / d * go; me.y += dy / d * go; }
    me.step += go; left -= go; const last = trail[0]; if (Math.hypot(last[0] - me.x, last[1] - me.y) > .08) { trail.unshift([me.x, me.y]); if (trail.length > 160) trail.pop(); }
    if (d - go < 1e-6) { me.x = tx; me.y = ty; arrive(); if (busy) return; } else return;
  }
}
// The party on the walk. G.party picks how friends are shown; the bar at the top always shows everyone.
const lead = () => G.friends.includes(G.lead) ? G.lead : G.leader;
const free = (x, y) => walkable(Math.floor(y), Math.floor(x));
let still0 = 0, camp = null; // how long the leader has stood still, and where friends sit when it does
function behind(need) { // a point this far back on the leader's track, and the way the track runs there
  let p = trail[0], q = [me.x, me.y], u = null;
  for (const t of trail) {
    const d = Math.hypot(t[0] - q[0], t[1] - q[1]); if (d > 1e-6) u = [(q[0] - t[0]) / d, (q[1] - t[1]) / d];
    if (need <= d) return [q[0] + (t[0] - q[0]) * need / d, q[1] + (t[1] - q[1]) * need / d, ...u];
    need -= d; p = q = t;
  }
  return [p[0], p[1], ...(u || [0, -1])];
}
function seats() { // open tiles around the leader, nearest first, leaving the way ahead free
  const s = STEP[me.dir], ahead = key(me.r + s[0], me.c + s[1]), seen = new Set([key(me.r, me.c)]), q = [[me.r, me.c]], out = [];
  for (let i = 0; i < q.length && out.length < walkers.length - 1; i++) for (const d of Object.values(STEP)) {
    const n = [q[i][0] + d[0], q[i][1] + d[1]], k = key(...n); if (seen.has(k) || k === ahead || !walkable(...n)) continue;
    seen.add(k); q.push(n); out.push([n[1] + .5 + (hash(n[0], n[1]) - .5) * .2, n[0] + .85 + (hash(n[1], n[0]) - .5) * .16]);
  }
  return out;
}
const PACK = [[.85, -.44], [.95, .44], [1.6, -.44], [1.7, .44], [2.3, 0]];
function spot(w, i) { // where friend i belongs now, or null when it is only in the bar
  const how = PARTY[G.party] ? G.party : 'buddy';
  if (how === 'buddy') { const b = G.buddy !== me.k && G.friends.includes(G.buddy) ? G.buddy : walkers.at(-1).k; return w.k === b ? behind(1) : null; }
  if (how === 'camp') return camp?.[i - 1] || null;
  if (how === 'solo') return null;
  if (walkers.length === 2) return behind(.95);
  const [d, side] = PACK[i - 1], wide = 1 + Math.abs(behind(d)[2]) * .3, [x, y, ux, uy] = behind(d * wide); // side views are longer
  for (const q of [side, side * .4]) { const p = [x - uy * q, y + ux * q]; if (free(p[0] + Math.sign(-uy * q) * .2, p[1])) return p; }
  return [x, y];
}
function follow(dt) {
  still0 = me.moving || me.to ? 0 : still0 + dt; if (!still0) camp = null; else if (!camp && still0 > .5 && G.party === 'camp') camp = seats();
  walkers.forEach((w, i) => {
    if (!i) { w.a = w.z = 1; return; }
    const at = spot(w, i), p = at || [me.x, me.y], dx = p[0] - w.x, dy = p[1] - w.y, d = Math.hypot(dx, dy), go = Math.min(d, (SPEED + clamp(d - .3, 0, 4) * 2) * dt);
    // Friends that are not shown run to the leader and fade out there.
    const want = at || d > .7 ? 1 : 0; w.a = clamp(w.a + (want ? 1 : -1) * dt * 5, 0, 1);
    const z = (G.party === 'pack' && walkers.length > 2) || G.party === 'camp' ? .76 : 1; w.z += (z - w.z) * Math.min(1, dt * 6);
    w.moving = d > .03; if (!w.moving) { if (at && camp) { const lx = me.x - w.x; w.dir = Math.abs(lx) > .3 ? (lx > 0 ? 'right' : 'left') : 'down'; } return; }
    w.x += dx / d * go; w.y += dy / d * go; w.step += go;
    if (d > .06) w.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  });
}
function leadWith(k) { // tap a head in the bar: that animal walks in front
  if (busy || k === me.k || !G.friends.includes(k)) return; const w = walkers.find(w => w.k === k), old = me.k;
  me.k = k; w.k = old; G.lead = k; G.buddy = old; [w.a, w.z] = [Math.max(w.a, .02), w.z]; hud(); event('lead-' + k);
}
$('friends').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { leadWith(b.dataset.v); canvas.focus({ preventScroll: true }); } });
for (const [k, [name, what]] of Object.entries(PARTY)) {
  const b = document.createElement('button'), t = document.createElement('b'), d = document.createElement('small'); b.dataset.v = k; t.textContent = name; d.textContent = what; b.append(t, d);
  b.addEventListener('click', () => { G.party = k; camp = null; showParty(); event('party-' + k); $('dMenu').close(); }); $('party').append(b);
}
const showParty = () => { for (const b of $('party').children) b.ariaPressed = String(b.dataset.v === (PARTY[G.party] ? G.party : 'buddy')); };

// ---- touch, mouse and keys -------------------------------------------------------------------------------------
let down = null;
const tileAt = (x, y) => [Math.floor(y / T + cam.y), Math.floor(x / T + cam.x)];
canvas.addEventListener('pointerdown', e => { if (down) return; down = { id: e.pointerId, x: e.clientX, y: e.clientY, slid: false }; try { canvas.setPointerCapture(e.pointerId); } catch {} });
canvas.addEventListener('pointermove', e => {
  if (!down || e.pointerId !== down.id) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y, d = Math.hypot(dx, dy);
  if (!down.slid && d < 16) return;
  down.slid = true; if (busy) return;
  if (d > 60) { down.x += dx * (1 - 60 / d); down.y += dy * (1 - 60 / d); } // the stick follows the thumb
  if (d < 10) return;
  const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  if (stick?.dir !== dir) bumped = '';
  stick = { dir, x: down.x, y: down.y, px: e.clientX, py: e.clientY };
});
const release = e => {
  if (!down || e.pointerId !== down.id) return; const tap = !down.slid && e.type === 'pointerup'; stick = null; down = null; bumped = '';
  if (!tap || !G) return; if (busy) return nextLine?.();
  const [r, c] = tileAt(e.clientX, e.clientY);
  // Tall things can be tapped on their body as well as at their feet.
  const t = [blocked.get(key(r, c)), blocked.get(key(r + 1, c))].find(t => t && (t.r === r || (!t.hidden && t.k !== 'log')));
  const p = path(me.to || cell(), t ? [t.r, t.c] : [r, c], Boolean(t)); if (!p) return;
  route = p.steps; goal = t && p.arrived ? t : null; bumped = ''; mark = { x: (t ? t.c : p.arrived ? c : (route.at(-1) || cell())[1]) + .5, y: (t ? t.r : p.arrived ? r : (route.at(-1) || cell())[0]) + .6, t: 0 };
};
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
let mark = null;
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
const playing = () => G && $('battle').hidden && $('start').hidden && $('over').hidden && !document.querySelector('dialog[open]');
addEventListener('keydown', e => {
  if (!playing() || e.ctrlKey || e.metaKey || e.altKey) return; const dir = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (dir) { e.preventDefault(); if (!held.includes(dir)) { held.push(dir); bumped = ''; } }
  else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (busy) nextLine?.(); else if (!me.to) facing()?.use?.(); }
});
addEventListener('keyup', e => { const dir = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; held = held.filter(h => h !== dir); });
addEventListener('blur', () => { held = []; stick = null; down = null; });

// ---- drawing ---------------------------------------------------------------------------------------------------
let best = 2, T = 52, vw = 0, vh = 0, dpr = 1; const cam = { x: 0, y: 0 };
function resize() { vw = innerWidth; vh = innerHeight; dpr = Math.min(best, devicePixelRatio || 1); canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr); T = clamp(Math.min(vw / 7.4, vh / 9), 40, 84); if (me) aim(1); }
addEventListener('resize', resize);
function aim(t) { // keep the leader a little above the middle, so the talk box never covers it
  const [tx, ty] = look ? [look[1] + .5, look[0] + .5] : [me.x, me.y], w = vw / T, h = vh / T;
  const x = w >= MW ? (MW - w) / 2 : clamp(tx - w / 2, 0, MW - w), y = clamp(ty - h * .46, 0, MH - h);
  cam.x += (x - cam.x) * t; cam.y += (y - cam.y) * t;
}
function sprite(k, x, y, s = 1, v = 1, a = 1) { const [w, h, f] = THING[k]; g.globalAlpha = a; g.drawImage(pics[k][v], (x - cam.x - w * s / 2) * T, (y - cam.y - h * s * (1 - f)) * T, w * s * T, h * s * T); g.globalAlpha = 1; }
function thing(k, x, y, s, a = 1) { const w = warmth(x, y - .3); if (w < 1) sprite(k, x, y, s, 0, a); if (w > 0) sprite(k, x, y, s, 1, w * a); }
const shadow = (x, y, w, a = .3) => { g.fillStyle = `rgba(24,44,42,${a})`; g.beginPath(); g.ellipse((x - cam.x) * T, (y - cam.y) * T, w * T, w * .36 * T, 0, 0, 7); g.fill(); };
function animal(w, now) {
  const base = w.k === 'elder' || w.k === 'pup' ? 'otter' : w.k, fly = base === 'eagle', z = SIZE[w.k] * (w.z ?? 1), s = z * T;
  const beat = fly ? Math.floor(now / 150) % 4 : w.moving ? Math.floor(w.step / .3) % 4 : 0, col = [0, 1, 0, 2][beat], row = w.dir === 'down' ? 0 : w.dir === 'up' ? 2 : 1;
  const lift = fly ? .42 + Math.sin(now / 340) * .06 : 0, puff = w.moving || fly ? 1 : 1 + Math.sin(now / 520 + w.x) * .012;
  g.save(); g.globalAlpha = w.a ?? 1; shadow(w.x, w.y + .02, z * (fly ? .22 : .27), fly ? .22 : .3);
  const x = (w.x - cam.x) * T, y = (w.y - cam.y - lift) * T; g.translate(x, y); if (w.dir === 'left') g.scale(-1, 1); g.scale(2 - puff, puff);
  g.drawImage(pics[base + '-walk'], col * 200, row * 200, 200, 200, -s / 2, -s * .9, s, s); g.restore();
}
function net(x, y, s) { const w = s * T, X0 = (x - cam.x) * T, Y0 = (y - cam.y) * T; g.strokeStyle = '#1b2b30'; g.lineWidth = Math.max(1.5, T * .035); g.beginPath(); g.ellipse(X0, Y0 - w * .42, w * .5, w * .52, 0, 0, 7); g.stroke(); g.save(); g.clip(); g.beginPath(); for (let i = -6; i < 7; i++) { g.moveTo(X0 + i * w * .17 - w, Y0 - w * 1.4); g.lineTo(X0 + i * w * .17 + w, Y0 + w * .6); g.moveTo(X0 + i * w * .17 + w, Y0 - w * 1.4); g.lineTo(X0 + i * w * .17 - w, Y0 + w * .6); } g.lineWidth *= .7; g.stroke(); g.restore(); }
function art(k, x, y, s) { g.drawImage(pics[k + '-art'], (x - cam.x - s / 2) * T, (y - cam.y - s) * T, s * T, s * T); }
function news(x, y, now) { const b = calm ? 0 : Math.sin(now / 260) * .06, X0 = (x - cam.x) * T, Y0 = (y - cam.y + b) * T, q = T * .24; g.fillStyle = '#0b1a20'; g.beginPath(); g.arc(X0, Y0, q + 3, 0, 7); g.moveTo(X0 - q * .5, Y0 + q * .8); g.lineTo(X0, Y0 + q * 1.75); g.lineTo(X0 + q * .5, Y0 + q * .8); g.fill(); g.fillStyle = '#ffcf33'; g.beginPath(); g.arc(X0, Y0, q, 0, 7); g.fill(); g.fillStyle = '#1c1a10'; g.font = `700 ${T * .4}px "Barlow Condensed",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', X0, Y0 + T * .02); }
function glow(x, y, R, a, now) { const X0 = (x - cam.x) * T, Y0 = (y - cam.y) * T, q = R * T * (calm ? 1 : 1 + Math.sin(now / 170) * .025 + Math.sin(now / 67) * .015), f = g.createRadialGradient(X0, Y0, 0, X0, Y0, q); f.addColorStop(0, `rgba(255,176,74,${a})`); f.addColorStop(1, 'rgba(255,150,60,0)'); g.globalCompositeOperation = 'screen'; g.fillStyle = f; g.fillRect(X0 - q, Y0 - q, q * 2, q * 2); g.globalCompositeOperation = 'source-over'; }
const flakes = Array.from({ length: 46 }, (_, i) => ({ x: hash(i, 1), y: hash(i, 2), s: .6 + hash(i, 3) * .9, v: .5 + hash(i, 4) }));
function weather(now) {
  for (const f of flakes) { // snow over frost, drifting seeds over green
    const px = (((f.x + Math.sin(now / 2600 + f.v * 9) * .02 - cam.x * T / vw) % 1) + 1) % 1 * vw, py = (((f.y + (calm ? 0 : now / 21000 * f.v) - cam.y * T / vh) % 1) + 1) % 1 * vh, w = warmth(px / T + cam.x, py / T + cam.y);
    g.globalAlpha = .75; g.fillStyle = w > .5 ? '#fff2a8' : '#ffffff'; g.beginPath(); g.arc(px, py, f.s * T * (w > .5 ? .032 : .045), 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}
function render(now) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = grown.all > .5 ? '#3f7345' : '#4c6b67'; g.fillRect(0, 0, vw, vh);
  const x0 = Math.max(0, cam.x), y0 = Math.max(0, cam.y), x1 = Math.min(MW, cam.x + vw / T), y1 = Math.min(MH, cam.y + vh / T);
  g.imageSmoothingQuality = 'high';
  g.drawImage(ground, x0 * G80, y0 * G80, (x1 - x0) * G80, (y1 - y0) * G80, (x0 - cam.x) * T, (y0 - cam.y) * T, (x1 - x0) * T, (y1 - y0) * T);
  sprite('stump', 10.5, 19.15, 1);
  if (G.done.bridge) { const h = clamp(built, 0, 1), [w, H] = THING.bridge, im = pics.bridge[1]; g.drawImage(im, 0, im.height * (1 - h), im.width, im.height * h, (10.5 - w / 2 - cam.x) * T, (19.15 - H * h - cam.y) * T, w * T, H * h * T); }
  if (mark) { mark.t += .03; if (mark.t > 1) mark = null; else { g.strokeStyle = `rgba(255,246,223,${1 - mark.t})`; g.lineWidth = 3; g.beginPath(); g.ellipse((mark.x - cam.x) * T, (mark.y - cam.y) * T, T * (.2 + mark.t * .25), T * (.12 + mark.t * .15), 0, 0, 7); g.stroke(); } }
  const seen = o => o.x > x0 - 2.6 && o.x < x1 + 2.6 && o.y > y0 - .2 && o.y < y1 + 4, all = [];
  for (const o of still) if (seen(o)) all.push([o.y, () => {
    if (o.k === 'home') { art('heater', o.x, o.y + .08, 2.1); return; }
    const [w, h] = THING[o.k], hide = ['oak', 'pine', 'dish', 'pillar'].includes(o.k) && o.y > me.y + .1 && o.y - h * o.s * .8 < me.y && Math.abs(o.x - me.x) < w * o.s * .5;
    thing(o.k, o.x, o.y, o.s, hide ? .5 : 1);
  }]);
  for (const t of things) if (t.k && seen(t)) all.push([t.y, () => {
    if (THING[t.k]) sprite(t.k, t.x, t.y, t.k === 'relic' ? .8 : 1, 1);
    else if (t.drone) { const b = calm ? 0 : Math.sin(now / 300 + t.x) * .07; shadow(t.x, t.y, .32); art(t.k, t.x, t.y - .22 + b, 1.05); }
    else if (t.k === 'box') { shadow(t.x, t.y, .5); art('box', t.x, t.y + .1, 1.5); }
    else { animal({ k: t.k, x: t.x, y: t.y, dir: 'down', step: 0 }, now); if (t.net) net(t.x, t.y, SIZE[t.k] * .95); }
  }]);
  walkers.forEach((w, i) => w.a > .02 && all.push([w.y - i * .001, () => animal(w, now)]));
  if (!G.done.box) all.push([8.99, () => { const y = (8.55 - cam.y) * T, a = (9.95 - cam.x) * T, b = (11.05 - cam.x) * T; for (const [k, w, c] of [[0, .14, 'rgba(229,67,45,.45)'], [0, .05, '#fff0e0'], [.36, .14, 'rgba(229,67,45,.45)'], [.36, .05, '#fff0e0']]) { g.strokeStyle = c; g.lineWidth = w * T; g.beginPath(); g.moveTo(a, y - k * T); g.lineTo(b, y - k * T); g.stroke(); } }]);
  all.sort((a, b) => a[0] - b[0]).forEach(a => a[1]());
  glow(10, 33.6, G.done.dish ? 3.4 : 2.5, G.done.dish ? .42 : .3, now);
  if (G.done.tiger) glow(1.5, 12.3, 2, .35, now); if (G.done.patrol) glow(20.5, 11.3, 2, .35, now); if (G.done.dish) { glow(9.5, 4.3, 2.2, .4, now); glow(10.5, 4.3, 2, .3, now); }
  weather(now);
  for (const t of things) if (t.news && seen(t)) news(t.x, t.y - (t.drone ? 1.5 : t.k === 'box' ? 1.75 : t.k === 'relic' ? 1.1 : (SIZE[t.k] || 1) * (t.k === 'eagle' ? 1.05 : .88)) - .2, now);
  if (stick) { g.fillStyle = 'rgba(11,26,32,.35)'; g.beginPath(); g.arc(stick.x, stick.y, 56, 0, 7); g.fill(); g.fillStyle = 'rgba(255,246,223,.75)'; g.beginPath(); const dx = stick.px - stick.x, dy = stick.py - stick.y, d = Math.hypot(dx, dy) || 1, q = Math.min(d, 40); g.arc(stick.x + dx / d * q, stick.y + dy / d * q, 22, 0, 7); g.fill(); }
}
let last = 0, tick = 0, slow = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (!G || !$('battle').hidden) return;
  // A phone that cannot keep up gets a slightly softer picture instead of a jerky one.
  slow = clamp(slow + (dt > .026 ? 1 : -1.5), 0, 60); if (slow === 60 && best > 1) { best -= .25; slow = 0; resize(); }
  if (!document.hidden && !busy && playing()) { G.seconds += dt; if ((tick += dt) > 5) { tick = 0; store(saveKey(), G); } }
  if (growing) { const q = growing; q.t += dt * 1000 / q.ms; grown[q.k] = smooth(clamp(q.t, .02, 1)); paintWarm(q.k); if (built < 1) built = clamp(q.t * 1.2, 0, 1); if (q.t >= 1) { growing = null; built = 1; q.done(); } }
  if ($('start').hidden) { move(dt); follow(dt); }
  aim(clamp(dt * (look ? 3 : 7), 0, 1)); render(now);
}

// ---- screens ---------------------------------------------------------------------------------------------------
function hud() {
  $('friends').replaceChildren(...TEAM.map(k => {
    const b = document.createElement('button'), met = G.friends.includes(k); b.dataset.v = k; b.className = met ? '' : 'unmet'; b.disabled = !met;
    b.innerHTML = `<img src="art/${k}.webp" alt="">`; b.ariaLabel = met ? `${NAME[k]}${k === me.k ? ', leading' : '. Tap to lead'}` : 'Not met yet'; b.ariaPressed = String(k === me.k); return b;
  }));
  const logs = !G.done.bridge && (G.logs.length || G.met.beaver); $('bag').hidden = !logs && !G.coal; $('bag').innerHTML = (logs ? `<img src="land/log1.webp" alt="Logs">${G.logs.length} of 3` : '') + (G.coal ? '<svg width="24" height="24" viewBox="0 0 24 24" role="img" aria-label="A glowing coal"><path d="M4 13L8 5L16 4L21 11L18 20L7 20Z" fill="#e5432d" stroke="#3a2820" stroke-width="2"/><path d="M9 13L12 8L16 12L13 17Z" fill="#ffcf5a"/></svg>' : '');
}
function enter() { // put a saved or new game on the screen
  for (const k in grown) delete grown[k]; for (const k of G.warm) grown[k] = 1;
  if (!MAP[G.pos[0]]) G.pos = [...SPOT.start];
  me = { ...walker(lead(), G.pos[1] + .5, G.pos[0] + .85, 'up'), r: G.pos[0], c: G.pos[1], to: null };
  trail = [[me.x, me.y]]; walkers = [me, ...G.friends.filter(k => k !== me.k).map(k => ({ ...walker(k, me.x, me.y, 'up'), a: 0 }))];
  route = []; goal = stick = look = growing = null; held = []; built = 1; place(); paintGround(); resize();
}
let choice = 'ferret';
function startScreen() {
  busy = false; const old = load(saveKey(), null), ok = old?.v === 1;
  G = ok ? old : fresh(choice); enter(); $('hud').hidden = $('tip').hidden = true;
  $('keep').hidden = !ok; if (ok) $('keep').textContent = `Continue with the ${NAME[lead()].toLowerCase()}`; $('play').textContent = ok ? 'Start a new walk' : 'Start'; $('play').className = ok ? '' : 'main';
  $('player').textContent = B.who; $('start').hidden = false; choose(ok ? old.leader : choice);
}
function choose(k) { choice = k; for (const b of $('pick').children) b.ariaPressed = String(b.dataset.v === k); $('why').textContent = WHY[k]; }
for (const k in WHY) { const b = document.createElement('button'); b.dataset.v = k; b.innerHTML = `<img src="art/${k}-scene.webp" alt="" width="300" height="300"><b>${NAME[k]}</b>`; b.addEventListener('click', () => choose(k)); $('pick').append(b); }
function go() { $('start').hidden = true; $('hud').hidden = false; $('tip').hidden = G.steps >= 4; hud(); canvas.focus({ preventScroll: true }); }
$('keep').addEventListener('click', go);
$('play').addEventListener('click', async () => {
  G = fresh(choice); enter(); go(); me.dir = 'right'; event('start');
  $('tip').hidden = true;
  await talk([['elder', 'The heater ran all night and we are still cold. It is dying.'], ['elder', 'One of my pups went north to look for help and has not come back. Will you go after it?']]);
  $('tip').hidden = G.steps >= 4;
});
$('player').addEventListener('click', () => { B.setPlayer(B.who === 'Player 1' ? 'Player 2' : 'Player 1'); startScreen(); });
$('menu').addEventListener('click', () => {
  if (busy) return; const f = B.fights().filter(x => x.result !== 'restarted'), w = f.filter(x => x.result === 'won').length;
  $('mText').textContent = `${B.who} has walked for ${B.clock(G.seconds)} and found ${G.friends.length} of 6 animals.${f.length ? ` You won ${w} of ${f.length} fights.` : ''} The game saves by itself on this phone.`; showParty(); $('partyBox').hidden = G.friends.length < 2; $('dMenu').showModal();
});
$('mClose').addEventListener('click', () => $('dMenu').close());
$('mRules').addEventListener('click', () => { $('dMenu').close(); B.rules(); });
$('mNew').addEventListener('click', () => { $('dMenu').close(); save(); startScreen(); });
addEventListener('pagehide', () => G && $('start').hidden && store(saveKey(), G));

scenery();
Promise.all(waitFor).then(() => { startScreen(); $('load').remove(); requestAnimationFrame(frame); });
window.Dim = { get G() { return G; }, get me() { return me; }, get busy() { return busy; }, get things() { return things; }, get walkers() { return walkers; }, path, walkable, warmth, cam, get T() { return T; } };
})();
