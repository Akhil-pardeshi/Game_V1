// The small world: walking, meeting animals, and starting fights. The battle itself lives in game.js.
(() => {
'use strict'; // keeps names such as arrive() apart from the engine's
const $ = id => document.getElementById(id), B = window.Battle, { load, store } = B, NAME = { ...B.NAMES, elder: 'Old Otter', pup: 'Otter pup', miller: 'Miller', scout: 'Camp keeper' };
const canvas = $('world'), g = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const G80 = 80, SPEED = 4.6, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wait = ms => new Promise(r => setTimeout(r, ms));
const key = (r, c) => r + ',' + c, hash = (r, c) => { const x = Math.sin(r * 127.1 + c * 311.7) * 43758.5; return x - Math.floor(x); };

// ---- pictures -------------------------------------------------------------------------------------------------
// Size in tiles and where the foot is above the bottom edge. Each has a frosty (0) and a green (1) picture.
const THING = { oak: [2.4, 2.9, .1], pine: [2, 3.2, .09], bush: [1.4, 1.2, .16], rock: [1.2, 1.1, .14], wall: [1.06, 1.7, .06], pillar: [1.3, 2.6, .07], panel: [2, 1.6, .14], stove: [1.3, 1.7, .08], dish: [4.6, 4, .07], bridge: [1.3, 2.3, 0], stump: [1.3, 2.3, 0], post: [.5, 1.6, .06] };
const SIZE = { ferret: 1.6, armadillo: 1.6, skunk: 1.65, eagle: 1.9, gorilla: 2, otter: 1.5, elder: 1.6, miller: 1.5, scout: 1.5, pup: 1.1 };
const OTTERS = ['elder', 'miller', 'scout', 'pup'];
const pics = {}, waitFor = [];
const pic = src => { const i = new Image(); waitFor.push(new Promise(done => { i.onload = i.onerror = done; })); i.src = src; return i; };
for (const k in THING) pics[k] = [pic(`land/${k}0.webp`), pic(`land/${k}1.webp`)];
for (const k of ['ferret', 'armadillo', 'skunk', 'eagle', 'gorilla', 'otter']) pics[k + '-walk'] = pic(`land/${k}-walk.webp`);
for (const k of ['beam', 'burst', 'ram', 'box', 'heater', 'beacon']) pics[k + '-art'] = pic(`art/${k}.webp`);
const land = [pic('land/ground0.webp'), pic('land/ground1.webp')];

// ---- what happens in the Dim Flats -----------------------------------------------------------------------------
// The starter costs 1 point, and its skill works by itself. The eagle (2) and the gorilla (3) join on the way.
const WHY = {
  ferret: ['It is deaf, so the voice in the old signals cannot control it.', 'Runs the farthest, uses tunnels and hits hardest from behind.'],
  armadillo: ['Its burrow froze solid, with a whole winter’s food inside.', 'Its shell softens every hit, and it knocks back drones that touch it.'],
  skunk: ['Its own clan drove it out into the cold.', 'Every drone it strikes turns to face the other way.'],
};
const party = () => [G.leader, 'eagle', 'gorilla'];
// What is said before each fight. The goals and numbers are in fights.js.
const ASK = {
  ram: [null, 'A stray Ram drone stands in the path. There is no way around it.'],
  stove: ['eagle', 'You there! The drones want my stove. Help me keep it burning until they give up!'],
  pup: ['pup', 'Help! It threw a net on me and it will not go away!'],
  mast: [null, 'A purple signal box holds the bridge up. It hums, and it calls more drones as long as it works.'],
  net: ['gorilla', 'Stay back, it is a trap! Or be quick, and cut me loose.'],
  mill: ['miller', 'This stove warms the gate too. Without it, the gate stays frozen shut. Help me hold them off!'],
  box: [null, 'The big purple signal box locks the gate. Wires run from it to both posts.'],
  boss: ['beacon', 'STOP. THIS LAND IS CLOSED. NOBODY GOES NORTH.'],
  lost: ['pup', 'Two of us are stuck here! Please, before we freeze!'],
  camp: ['scout', 'This camp has warmed travelers for years. Tonight the drones want it dark. Will you hold it with me?'],
  patrol: [null, 'A drone patrol circles this meadow. No signal box calls new ones, so it can be beaten for good.'],
  tower: [null, 'A signal box hums in the ruined tower and calls drones to the whole valley.'],
  last: ['pup', 'I climbed up here to see the light, and they caught me! Please!'],
};
// Each optional fight gives a part. Beacon, the navigator, gets one more use for every part.
const PART = {
  lost: ['Lens', 'marks the fights you have not won on the map'],
  camp: ['Clock', 'shows your time and your fights'],
  patrol: ['Memory card', 'has notes on every drone'],
  tower: ['Antenna', 'tells you where to go next'],
  last: ['Speaker', 'has notes on your animals'],
};
const parts = () => EXTRA.filter(k => G.done[k]);

const LEVEL = {
  easy: ['Easy', 'Few drones, and time to learn the rules.'],
  normal: ['Normal', 'For players who know the rules.'],
  hard: ['Hard', 'More drones, and they do more damage.'],
  expert: ['Expert', 'The most drones. They are faster and tougher too.'],
};
let G = null; // the saved game
const fresh = (leader, mode = 'normal') => ({ v: 2, mode, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), player: B.who, leader, friends: [leader], met: {}, done: {}, warm: ['home'], pos: [...SPOT.start], seconds: 0, steps: 0, hints: 0, events: [], at: new Date().toISOString() });
const saveKey = () => 'dim-save-' + B.who;
const save = () => { if (!G) return; store(saveKey(), G); share(); };
const event = what => { G.events.push(`${what} ${Math.round(G.seconds)}`); save(); };
let sending = 0;
function share() { // one record for each run, so Claude can see where people got stuck
  if (!B.db || !G) return; clearTimeout(sending);
  sending = setTimeout(() => { const { pos, v, ...run } = G; B.db.doc('runs/' + G.id).set({ ...run, updated: new Date().toISOString(), done: Object.keys(G.done).join(' '), met: Object.keys(G.met).join(' '), warm: G.warm.join(' '), land: 2, friends: G.friends.join(' ') }).catch(() => {}); }, 800);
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
  const d = G.done, say = (...l) => () => talk(l), hide = (p, use) => things.push(at(p, { hidden: true, use }));
  things = [at(SPOT.elder, { k: 'elder', use: elder }), at([46, 9], { use: heater, hidden: true }), at([46, 10], { use: heater, hidden: true })];
  const home = [d.pup && SPOT.pups[0], d.lost && SPOT.pups[1], d.lost && SPOT.pups[2], d.last && SPOT.pups[3]], words = ['I am never leaving home again. Well, maybe tomorrow.', 'It is still cold, but I am warmer than I was.', 'Is there really a light past the river?', 'I saw it! The light in the north. It was as big as a mountain.'];
  home.forEach((p, i) => p && things.push(at(p, { k: 'pup', use: say(['pup', words[i]]) })));
  // One marker for each fight that is not won, and the drones around it.
  const mark = { ram: { k: 'ram', drone: true }, stove: { k: 'eagle' }, pup: { k: 'pup', net: true }, mast: { k: 'box' }, net: { k: 'gorilla', net: true }, mill: { k: 'miller' }, box: { k: 'box' }, boss: { k: 'beacon', boss: true }, lost: { k: 'pup', net: true }, camp: { k: 'scout' }, patrol: { k: 'ram', drone: true }, tower: { k: 'box' }, last: { k: 'pup', net: true } };
  for (const id in mark) if (!d[id]) {
    const spots = Array.isArray(SPOT[id][0]) ? SPOT[id] : [SPOT[id]], use = () => fight(id);
    spots.forEach((p, i) => things.push(at(p, { ...mark[id], id, news: !i, use })));
    for (const [k, r, c] of GUARDS[id] || []) if (!spots.some(p => p[0] === r && p[1] === c)) things.push(at([r, c], { k, id, drone: true, use }));
  }
  if (!d.pup) { hide([37, 9], () => fight('pup')); hide([37, 11], () => fight('pup')); }
  if (d.mill) things.push(at(SPOT.mill, { k: 'miller', use: say(['miller', 'It burns day and night now. Come and warm your paws any time.']) }));
  if (d.camp) things.push(at(SPOT.camp, { k: 'scout', use: say(['scout', 'The first quiet night in years. Thank you.']) }));
  if (d.boss) things.push(at(SPOT.boss, { k: 'beacon', boss: true, use: say(['beacon', 'My body stays here and watches the hill. My voice goes with you. Tap my picture at the top.']) }));
  if (!d.mast) hide([28, 10], say([null, 'The middle of the bridge is folded up. A wire runs from it to the purple box.']));
  if (!d.rock) things.push(at(SPOT.rock, { k: 'boulder', news: d.net, use: boulder }));
  things.push(at([10, 9.55], { k: 'post', y: 10.98, solid: false }), at([10, 10.45], { k: 'post', y: 10.98, solid: false }));
  if (!open()) hide([10, 10], say([null, d.box ? 'The lock is off, but the gate is still frozen shut. The miller’s stove in the west could warm it.' : d.mill ? 'The ice is gone, but the big purple box still locks the gate.' : 'The gate is locked by the big purple box, and frozen shut as well.']));
  for (const [id, r, c] of STOVES) hide([r, c], say([null, d[id] ? 'The stove burns hot now.' : 'A small stove, nearly out.']));
  blocked = new Map(things.filter(t => t.solid).map(t => [key(t.r, t.c), t]));
}
const open = () => Boolean(G.done.mill && G.done.box); // the gate
const STOVES = [['stove', 41, 6], ['mill', 15, 1], ['lost', 33, 2], ['camp', 33, 20]];
let blocked = new Map();
const walkable = (r, c) => { const t = MAP[r]?.[c]; return Boolean(t) && ('.:G'.includes(t) || (t === '=' && G.done.mast)) && !blocked.has(key(r, c)); };

// ---- talking ---------------------------------------------------------------------------------------------------
let busy = false, nextLine = null;
const face = who => OTTERS.includes(who) ? 'art/otter.webp' : `art/${who}-scene.webp`;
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

// Where to go next. The elder says it with words, and Beacon's antenna shows it as well.
function hint() {
  const d = G.done;
  return !d.ram ? 'Follow the path north. One of those drones is standing in the way.' : !d.stove ? 'In the hollow, west of the path, there is a stove. Somebody up there needs a hand.' : !d.pup ? 'Take the pass north of the hollow. That is the way the pup went.'
    : !d.mast ? 'Past the wood there is a river. A purple box holds the bridge up.' : !d.net ? 'Someone big is stuck in the meadow across the river, east of the path.' : !d.rock ? 'The gorilla could move the rock that blocks the path, north of the river.'
    : !open() ? `The gate in the ruins needs ${d.mill ? '' : 'the miller’s stove in the west'}${d.mill || d.box ? '' : ' and '}${d.box ? '' : 'the big purple box broken'}.` : !d.boss ? 'Something on the north hill hums at night. Nobody has gone to look.' : parts().length < EXTRA.length ? 'The way north is open. Some fights in this land are still waiting.' : 'Nothing is left to do here. The way north is open.';
}
const elder = () => { G.hints++; return talk([['elder', G.done.boss ? 'It went quiet on the hill. I can feel warmth from the north.' : hint()]]); };
const heater = () => talk([[null, G.done.boss ? 'The heater hums along with the dish on the hill.' : 'The home heater. It is barely warm.']]);
async function join(k, text) {
  busy = true;
  await talk([[k, text], [null, `${NAME[k]} joins you.`]]);
  G.friends.push(k); const [r, c] = SPOT[k === 'eagle' ? 'stove' : 'net'];
  walkers.push(walker(k, c + .5, r + .85)); G.buddy = k; hud(); place(); event('joined-' + k); busy = false;
}
async function boulder() {
  if (!G.friends.includes('gorilla')) { event('rock'); return talk([[null, 'A fallen rock blocks the way north. Only someone very strong could move it.']]); }
  busy = true; await talk([['gorilla', 'Stand back.']]);
  rolling = .01; await wait(calm ? 50 : 900); G.done.rock = 1; rolling = 0; place(); event('rolled'); busy = false;
  await talk([[null, 'The gorilla rolls the rock out of the way.']]);
}
let rolling = 0;

// ---- fights ----------------------------------------------------------------------------------------------------
const fade = async on => { $('fade').classList.toggle('on', on); await wait(calm ? 0 : 290); };
const seen = () => load('dim-tips-' + B.who, {}); // fights this player has won with tips
async function fight(id) {
  if (busy) return; busy = true;
  const f = LAND_FIGHTS[id], setup = fightSetup(id, G.mode);
  G.met[id] = 1;
  if (id === 'pup' && G.friends.length < 2) { event('alone'); await talk([['pup', 'Help! There are two of them. You cannot do this alone!'], [null, 'Someone in the hollow might help. A stove glows west of the path.']]); busy = false; return; }
  const no = await talk([ASK[id]], ['Fight', 'Not now']);
  if (no) { event('not-now-' + id); busy = false; return; }
  const have = [...G.friends]; if (id === 'stove') have.push('eagle');
  event('fight-' + id); await fade(true); $('battle').hidden = false;
  const tips = TIPS[id] && !seen().off && !seen()[id];
  const over = B.begin({ goal: f.goal, level: 1, seed: f.seed, setup, mode: LEVEL[G.mode][0], have, place: id, coach: tips ? () => newCoach(id) : null, lost: () => event('lost-' + id) }); await fade(false);
  const r = await over;
  await fade(true); $('battle').hidden = true; resize(); await fade(false);
  if (r.status !== 'won') { if (r.status === 'left') event('left-' + id); busy = false; return; }
  store('dim-tips-' + B.who, { ...seen(), [id]: 1 });
  event('won-' + id); G.done[id] = 1; if (id === 'mast') built = 0;
  // The eagle and the gorilla stay in sight until they join.
  if (id === 'stove' || id === 'net') { things = things.filter(t => t.id !== id || !t.drone); for (const t of things) if (t.id === id) t.net = t.news = false; } else place();
  await spread(id); await after[id]?.(); if (PART[id]) await part(id);
  busy = false; save();
}
const gateOpens = () => open() ? [[null, 'The gate falls open.']] : [];
const after = {
  ram: () => talk([[null, 'The drone falls over and goes quiet. The way north is free.']]),
  stove: () => join('eagle', 'You stood by a fire that is not yours. There is no warm air left to soar on, so I may as well fly with you.'),
  pup: () => talk([['pup', 'You cut me loose! I followed a hum. It comes from the north, past the river. I am going home now.']]),
  mast: () => talk([[null, 'The box goes quiet, and the bridge folds out over the river.']]),
  net: () => join('gorilla', 'My family gave their heat away to others. I want to find more of it. I will walk with you.'),
  mill: () => talk([['miller', 'It burns again! I can hear the ice on the gate crack.'], ...gateOpens()]),
  box: () => talk([[null, 'The box goes quiet.'], ...gateOpens()]),
  lost: () => talk([['pup', 'Thank you! We are going straight home!']]),
  camp: () => talk([['scout', 'They are gone. Sit down, the soup is almost warm.']]),
  patrol: () => talk([[null, 'The last drone drops into the grass. The meadow is quiet.']]),
  tower: () => talk([[null, 'The box in the tower goes quiet.']]),
  last: () => talk([['pup', 'Down! I want to go down! But you have to see it first. The light!']]),
  async boss() {
    await talk([['beacon', 'Stop. I can hear myself again. A voice told me to keep everyone out, and now it is gone.'], ['beacon', 'I know the lands in the north. My body is too heavy to walk with you, but my voice can come along. I will be your guide.'], [null, 'Beacon becomes your navigator. Tap its picture at the top to ask for the map.']]);
    hud(); event('navigator'); await spread('all'); await ending();
  },
};
async function part(id) {
  event('part-' + id); hud(); const [name, use] = PART[id];
  await talk(G.done.boss ? [[null, `You find a part: ${name}.`], ['beacon', `My ${name.toLowerCase()}! Now I have it back. It ${use}.`]] : [[null, `You find a machine part: ${name}. It must belong to something big.`]]);
}
const LANDS = ['Dim Flats', 'Burrow Cities', 'Frozen Coast', 'Furnace City', 'Broken Towers', 'Silent Array'];
async function ending() {
  busy = true;
  await talk([['beacon', 'Look. This is the way to the Wellspring.']]);
  const n = parts().length, box = $('over').firstChild, dots = [[34, 128], [92, 104], [140, 128], [194, 96], [246, 116], [290, 76]];
  box.innerHTML = `<h2 tabindex="-1">The way to the Wellspring</h2><svg viewBox="0 0 360 160" role="img" aria-label="A map of six lands. The Dim Flats are lit. The Wellspring shines past the last one."><path d="M${dots.map(p => p.join(' ')).join('L')}L334 34" fill="none" stroke="#7fe0f0" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>${dots.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i ? 7 : 10}" fill="${i ? '#2b525a' : '#ffcf33'}" stroke="#fff6df" stroke-width="2"/><text x="${p[0]}" y="${p[1] + (i % 2 && i < 5 ? -14 : 24)}" fill="#fff6df" font-size="12" text-anchor="middle" font-family="Barlow,sans-serif">${LANDS[i]}</text>`).join('')}<circle cx="334" cy="34" r="20" fill="#ffcf33" opacity=".25"/><circle cx="334" cy="34" r="10" fill="#fff0b0"/><text x="334" y="12" fill="#ffcf33" font-size="12" text-anchor="end" font-family="Barlow,sans-serif">Wellspring</text></svg>
<p id="oText"></p>
<fieldset><legend>Did you know where to go?</legend><div class="row" data-q="knew"><button>Always</button><button>Mostly</button><button>No</button></div></fieldset>
<fieldset><legend>After a fight, did you want to find the next one?</legend><div class="row" data-q="next"><button>Yes</button><button>Sometimes</button><button>No</button></div></fieldset><button class="main">Keep walking</button>`;
  $('oText').textContent = `You crossed the Dim Flats in ${B.clock(G.seconds)} on ${LEVEL[G.mode][0]}, and won ${n} of ${EXTRA.length} optional fights.` + (n < EXTRA.length ? ' Someone out there still needs help.' : ' Nobody was left behind.') + ' The next land is not built yet.';
  box.querySelectorAll('[data-q]').forEach(q => q.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; q.querySelectorAll('button').forEach(x => x.ariaPressed = String(x === b)); G[q.dataset.q] = b.textContent; save(); }));
  if (!G.finished) { G.finished = Math.round(G.seconds); event('finished'); }
  $('over').hidden = false; box.querySelector('h2').focus();
  await new Promise(done => { box.querySelector('.main:last-child').addEventListener('click', done); });
  $('over').hidden = true; busy = false; canvas.focus({ preventScroll: true });
}

// ---- warmth: frost turns to green around the places you help -----------------------------------------------------
const SPOTS = { ...WARM, all: [25, 10.5, 40] };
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
const walker = (k, x, y, dir = 'down') => ({ k, x, y, dir, step: 0, moving: false, a: 1 });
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
  // The eagle calls out when you come near its stove.
  if (!G.done.stove && !G.met.stove && Math.abs(SPOT.stove[0] - me.r) + Math.abs(SPOT.stove[1] - me.c) <= 3) { route = []; goal = null; stick = null; turn(SPOT.stove); fight('stove'); }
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
// The party on the walk: one friend walks with the leader, and the bar at the top shows everyone.
const lead = () => G.friends.includes(G.lead) ? G.lead : G.leader;
function behind(need) { // a point this far back on the leader's track
  let p = trail[0], q = [me.x, me.y];
  for (const t of trail) { const d = Math.hypot(t[0] - q[0], t[1] - q[1]); if (need <= d) return [q[0] + (t[0] - q[0]) * need / d, q[1] + (t[1] - q[1]) * need / d]; need -= d; p = q = t; }
  return p;
}
// The friend beside you is the newest one, or whoever led before you tapped another head.
const buddy = () => G.buddy !== me.k && G.friends.includes(G.buddy) ? G.buddy : walkers.at(-1).k;
function follow(dt) {
  walkers.forEach((w, i) => {
    if (!i) { w.a = 1; return; }
    const at = w.k === buddy() ? behind(1) : null, p = at || [me.x, me.y], dx = p[0] - w.x, dy = p[1] - w.y, d = Math.hypot(dx, dy), go = Math.min(d, (SPEED + clamp(d - .3, 0, 4) * 2) * dt);
    // Friends that are not shown run to the leader and fade out there.
    const want = at || d > .7 ? 1 : 0; w.a = clamp(w.a + (want ? 1 : -1) * dt * 5, 0, 1);
    w.moving = d > .03; if (!w.moving) return;
    w.x += dx / d * go; w.y += dy / d * go; w.step += go;
    if (d > .06) w.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  });
}
function leadWith(k) { // tap a head in the bar: that animal walks in front
  if (busy || k === me.k || !G.friends.includes(k)) return; const w = walkers.find(w => w.k === k), old = me.k;
  me.k = k; w.k = old; G.lead = k; G.buddy = old; hud(); event('lead-' + k);
}
$('friends').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { leadWith(b.dataset.v); canvas.focus({ preventScroll: true }); } });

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
  const t = [blocked.get(key(r, c)), blocked.get(key(r + 1, c))].find(t => t && (t.r === r || !t.hidden));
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
  const base = OTTERS.includes(w.k) ? 'otter' : w.k, fly = base === 'eagle', z = SIZE[w.k], s = z * T;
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
  sprite('stump', 10.5, 29.15, 1);
  if (G.done.mast) { const h = clamp(built, 0, 1), [w, H] = THING.bridge, im = pics.bridge[1]; g.drawImage(im, 0, im.height * (1 - h), im.width, im.height * h, (10.5 - w / 2 - cam.x) * T, (29.15 - H * h - cam.y) * T, w * T, H * h * T); }
  if (mark) { mark.t += .03; if (mark.t > 1) mark = null; else { g.strokeStyle = `rgba(255,246,223,${1 - mark.t})`; g.lineWidth = 3; g.beginPath(); g.ellipse((mark.x - cam.x) * T, (mark.y - cam.y) * T, T * (.2 + mark.t * .25), T * (.12 + mark.t * .15), 0, 0, 7); g.stroke(); } }
  const seen = o => o.x > x0 - 2.6 && o.x < x1 + 2.6 && o.y > y0 - .2 && o.y < y1 + 4, all = [];
  for (const o of still) if (seen(o)) all.push([o.y, () => {
    if (o.k === 'home') { art('heater', o.x, o.y + .08, 2.1); return; }
    const [w, h] = THING[o.k], hide = ['oak', 'pine', 'dish', 'pillar'].includes(o.k) && o.y > me.y + .1 && o.y - h * o.s * .8 < me.y && Math.abs(o.x - me.x) < w * o.s * .5;
    thing(o.k, o.x, o.y, o.s, hide ? .5 : 1);
  }]);
  for (const t of things) if (t.k && seen(t)) all.push([t.y, () => {
    if (t.k === 'boulder') { if (rolling) rolling = Math.min(1, rolling + .02); thing('rock', t.x + rolling * 2.4, t.y, 1.5, 1 - rolling * .8); }
    else if (THING[t.k]) sprite(t.k, t.x, t.y, 1, 1);
    else if (t.boss) { const b = calm || G.done.boss ? 0 : Math.sin(now / 420) * .05; shadow(t.x, t.y, .8); art('beacon', t.x, t.y + .05 + b, 2.3); }
    else if (t.drone) { const b = calm ? 0 : Math.sin(now / 300 + t.x) * .07; shadow(t.x, t.y, .32); art(t.k, t.x, t.y - .22 + b, 1.05); }
    else if (t.k === 'box') { shadow(t.x, t.y, .5); art('box', t.x, t.y + .1, 1.5); }
    else { animal({ k: t.k, x: t.x, y: t.y, dir: 'down', step: 0 }, now); if (t.net) net(t.x, t.y, SIZE[t.k] * .95); }
  }]);
  walkers.forEach((w, i) => w.a > .02 && all.push([w.y - i * .001, () => animal(w, now)]));
  if (!open()) all.push([10.99, () => { const y = (10.55 - cam.y) * T, a = (9.95 - cam.x) * T, b = (11.05 - cam.x) * T; for (const [k, w, c] of [[0, .14, 'rgba(229,67,45,.45)'], [0, .05, '#fff0e0'], [.36, .14, 'rgba(229,67,45,.45)'], [.36, .05, '#fff0e0']]) { g.strokeStyle = c; g.lineWidth = w * T; g.beginPath(); g.moveTo(a, y - k * T); g.lineTo(b, y - k * T); g.stroke(); } }]);
  all.sort((a, b) => a[0] - b[0]).forEach(a => a[1]());
  glow(10, 45.6, G.done.boss ? 3.4 : 2.5, G.done.boss ? .42 : .3, now);
  for (const [id, r, c] of STOVES) if (G.done[id]) glow(c + .5, r + .3, 2, .35, now);
  weather(now);
  for (const t of things) if (t.news && seen(t)) news(t.x, t.y - (t.boss ? 2.4 : t.drone ? 1.5 : t.k === 'box' ? 1.75 : t.k === 'boulder' ? 1.5 : (SIZE[t.k] || 1) * (t.k === 'eagle' ? 1.05 : .88)) - .2, now);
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
  $('friends').replaceChildren(...party().map(k => {
    const b = document.createElement('button'), met = G.friends.includes(k); b.dataset.v = k; b.className = met ? '' : 'unmet'; b.disabled = !met;
    b.innerHTML = `<img src="art/${k}.webp" alt="">`; b.ariaLabel = met ? `${NAME[k]}${k === me.k ? ', leading' : '. Tap to lead'}` : 'Not met yet'; b.ariaPressed = String(k === me.k); return b;
  }));
  const n = parts().length; $('bag').hidden = !n; $('bag').textContent = `${n} of ${EXTRA.length} parts`;
  $('nav').hidden = !G.done.boss;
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
  busy = false; const old = load(saveKey(), null), ok = old?.v === 2;
  G = ok ? old : fresh(choice); enter(); $('hud').hidden = $('tip').hidden = true;
  $('keep').hidden = !ok; if (ok) $('keep').textContent = `Continue with the ${NAME[lead()].toLowerCase()}`; $('play').textContent = ok ? 'Start a new walk' : 'Start'; $('play').className = ok ? '' : 'main';
  $('player').textContent = B.who; $('start').hidden = $('who').hidden = false; $('how').hidden = true; choose(ok ? old.leader : choice);
}
function choose(k) { choice = k; for (const b of $('pick').children) b.ariaPressed = String(b.dataset.v === k); $('why').replaceChildren(...WHY[k].map((t, i) => { const e = document.createElement(i ? 'b' : 'span'); e.textContent = t; return e; })); }
for (const k in WHY) { const b = document.createElement('button'); b.dataset.v = k; b.innerHTML = `<img src="art/${k}-scene.webp" alt="" width="300" height="300"><b>${NAME[k]}</b>`; b.addEventListener('click', () => choose(k)); $('pick').append(b); }
function go() { $('start').hidden = true; $('hud').hidden = false; $('tip').hidden = G.steps >= 4; hud(); canvas.focus({ preventScroll: true }); }
// The second page of the start screen: how hard this walk will be. It cannot be changed until the next walk.
let level = LEVEL[load('dim-level', '')] ? load('dim-level', '') : 'normal', then = null;
for (const k in LEVEL) { const b = document.createElement('button'), t = document.createElement('b'), d = document.createElement('small'); b.dataset.v = k; t.textContent = LEVEL[k][0]; d.textContent = LEVEL[k][1]; b.append(t, d); b.addEventListener('click', () => pickLevel(k)); $('levels').append(b); }
function pickLevel(k) { level = k; for (const b of $('levels').children) b.ariaPressed = String(b.dataset.v === k); }
function askLevel(f) { then = f; $('who').hidden = true; $('how').hidden = false; pickLevel(level); $('how').querySelector('h2').focus(); }
$('back').addEventListener('click', () => { $('who').hidden = false; $('how').hidden = true; });
$('ready').addEventListener('click', () => { store('dim-level', level); then(); });
$('keep').addEventListener('click', () => LEVEL[G.mode] ? go() : askLevel(() => { G.mode = level; event('level-' + level); go(); })); // walks saved before there was a choice
$('play').addEventListener('click', () => askLevel(async () => {
  G = fresh(choice, level); enter(); go(); me.dir = 'right'; event('start');
  $('tip').hidden = true;
  await talk([['elder', 'The heater ran all night and we are still cold. It is dying.'], ['elder', 'One of my pups went north to look for help and has not come back. Will you go after it?']]);
  $('tip').hidden = G.steps >= 4;
}));
$('player').addEventListener('click', () => { B.setPlayer(B.who === 'Player 1' ? 'Player 2' : 'Player 1'); startScreen(); });
$('menu').addEventListener('click', () => {
  if (busy) return;
  $('mText').textContent = `${B.who} has walked for ${B.clock(G.seconds)} and won ${NEEDED.filter(k => G.done[k]).length} of ${NEEDED.length} needed and ${parts().length} of ${EXTRA.length} optional fights. This walk is on ${LEVEL[G.mode][0]}. The game saves by itself on this phone.`; tipButton(); $('dMenu').showModal();
});
const tipButton = () => { $('mTips').textContent = seen().off ? 'Tips: off' : 'Tips: on'; };
$('mTips').addEventListener('click', () => { store('dim-tips-' + B.who, seen().off ? {} : { off: 1 }); tipButton(); }); // turning tips on shows them all again
// ---- the navigator ---------------------------------------------------------------------------------------------
$('nav').addEventListener('click', () => {
  if (busy) return; const d = G.done, c = $('nMap'), x = c.getContext('2d'), q = 8, rows = 50, box = $('nText'); event('nav');
  c.width = MW * q * 2; c.height = rows * q * 2; x.scale(2, 2); x.imageSmoothingQuality = 'high'; x.drawImage(ground, 0, 0, MW * G80, rows * G80, 0, 0, MW * q, rows * q);
  const dot = (r, k, fill, R, t) => { x.beginPath(); x.arc((k + .5) * q, (r + .5) * q, R, 0, 7); x.fillStyle = fill; x.fill(); x.lineWidth = 2; x.strokeStyle = '#0b1a20'; x.stroke(); if (t) { x.fillStyle = '#1c1a10'; x.font = '700 13px "Barlow Condensed",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, (k + .5) * q, (r + .55) * q); } };
  if (d.lost) for (const k of EXTRA) if (!d[k]) dot(...(Array.isArray(SPOT[k][0]) ? SPOT[k][0] : SPOT[k]), '#ffcf33', 8, '!');
  dot(me.r, me.c, '#fff6df', 6);
  const add = (title, text) => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = title; p.append(b, text); box.append(p); };
  box.replaceChildren(); add('You are the white dot. ', 'The land is green where you helped.');
  const f = B.fights().filter(y => y.result !== 'restarted'), won = f.filter(y => y.result === 'won').length;
  add('Lens: ', d.lost ? parts().length < EXTRA.length ? 'the yellow marks are fights you have not won.' : 'every fight here is won.' : 'missing.');
  add('Antenna: ', d.tower ? hint() : 'missing.');
  add('Clock: ', d.camp ? `you walked for ${B.clock(G.seconds)} and won ${won} of ${f.length} fights in all.` : 'missing.');
  add('Memory card: ', d.patrol ? 'Beam drones shoot 5 tiles and stop at the first thing. Ram drones charge 4 tiles and push. Burst drones hit all 6 tiles around them.' : 'missing.');
  add('Speaker: ', d.last ? `${NAME[G.leader]}: ${WHY[G.leader][1]} Eagle: flies over walls and lifts drones or small friends. Gorilla: strong but slow, and throws rubble.` : 'missing.');
  $('dNav').showModal();
});
$('nClose').addEventListener('click', () => $('dNav').close());
$('mClose').addEventListener('click', () => $('dMenu').close());
$('mRules').addEventListener('click', () => { $('dMenu').close(); B.rules(); });
$('mNew').addEventListener('click', () => { $('dMenu').close(); save(); startScreen(); });
addEventListener('pagehide', () => G && $('start').hidden && store(saveKey(), G));

scenery();
Promise.all(waitFor).then(() => { startScreen(); $('load').remove(); requestAnimationFrame(frame); });
window.Dim = { get G() { return G; }, get me() { return me; }, get busy() { return busy; }, get things() { return things; }, get walkers() { return walkers; }, path, walkable, warmth, cam, get T() { return T; } };
})();
