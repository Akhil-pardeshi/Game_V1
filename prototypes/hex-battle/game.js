{
const $ = id => document.getElementById(id);
// The same battle also runs inside the small world (prototypes/small-world), which starts each fight itself.
const WORLD = 'world' in document.body.dataset, KEY = WORLD ? 'dim-' : 'hex-';
const NAMES = { ferret: 'Ferret', armadillo: 'Armadillo', skunk: 'Skunk', eagle: 'Eagle', beaver: 'Beaver', gorilla: 'Gorilla', tiger: 'Tiger', otter: 'Otter', beam: 'Beam drone', burst: 'Burst drone', ram: 'Ram drone', box: 'Signal box', heater: 'Heater', mole: 'Miner', rock: 'Fallen rock', beacon: 'Beacon' };
const GOAL = { break: 'Break the signal box', rescue: 'Rescue survivors', hold: 'Survival mode', escort: 'Escort the miner', clear: 'Beat the drones', boss: 'Beat the boss drone' };
const MODE = { easy: 'Easy', normal: 'Normal', hard: 'Hard', expert: 'Expert' };
// Used on the team screen and in the rules.
const ELEMENT = { ferret: 'Space', armadillo: 'Earth', skunk: 'Fire', eagle: 'Wind', beaver: 'Water', gorilla: 'Earth', tiger: 'Fire' };
const ABOUT = {
  ferret: 'moves the farthest, uses the two tunnels, and does the most damage from behind.',
  armadillo: 'takes 1 less damage from drones. A drone that hits it from the next tile is knocked back for 1 damage.',
  skunk: 'turns every drone it strikes to face away. The shot goes the other way, and its back is open.',
  eagle: 'flies over walls. Its Lift carries a drone, a small animal or a freed otter up to 2 tiles away.',
  beaver: 'opens any net in one bite. Its Wave pushes a drone or an ally 2 tiles, from up to 3 tiles away. Large allies stay put. A drone that hits something takes 1 damage.',
  gorilla: 'has the most health. Its Rubble makes a wall or does 1 damage, up to 3 tiles away.',
  tiger: 'burns up to 3 tiles in a line for 1 damage. Drones still in the flames when you end the turn lose 1 more, and none will walk into them.',
};
const last10 = g => s?.goal === g ? turnsOf(s) : RULES.turns[g];
const AIM = {
  break: () => `Break the box before turn ${last10('break')} ends. More drones keep coming, so beating them does not win.`,
  rescue: () => s?.setup?.captive ? `Cut the ${s.setup.captive} loose and bring it to the green tiles at the bottom before turn ${last10('rescue')} ends.` : `Cut every otter loose and get them all to the green tiles at the bottom before turn ${last10('rescue')} ends.`,
  hold: () => `Protect the heater until turn ${last10('hold')} ends. The drones will go for it.`,
  escort: () => `Get the miner to the gate at the top before turn ${last10('escort')} ends. It follows the dots by itself: 1 tile a turn, or 2 with a friend beside it.`,
  clear: () => `Beat every drone before turn ${last10('clear')} ends. No more will come.`,
  boss: () => `Beat the boss before turn ${last10('boss')} ends. Strikes on its front do only 1 damage.`,
};
// Painted pictures in art/: a head for the board, and a scene for each animal on the team screen.
const ART = Object.fromEntries(Object.keys(NAMES).map(k => [k, `<image href="art/${k}.webp" y="-4" width="100" height="100"/>`]));
for (const k in NAMES) new Image().src = `art/${k}.webp`;
const clone = x => JSON.parse(JSON.stringify(x));
const wait = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion:reduce)').matches ? ms / 2 : ms));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// Buttons with a picture instead of a word. The word stays as the label for screen readers and as a hint under the mouse.
const ICON = {
  undo: '<path d="M8 4L3.5 8.5L8 13"/><path d="M4 8.5H14.5A5.75 5.75 0 0 1 14.5 20H8"/>',
  again: '<path d="M19.8 14A8 8 0 1 1 18.2 6.9"/><path d="M19 2.5V7.5H14"/>',
  leave: '<path d="M13 3.5H5.5V20.5H13"/><path d="M10.5 12H21"/><path d="M17 8L21 12L17 16"/>',
  team: '<g class="fill"><ellipse cx="7.3" cy="7" rx="1.7" ry="2.3"/><ellipse cx="12" cy="4.9" rx="1.7" ry="2.400"/><ellipse cx="16.7" cy="7" rx="1.7" ry="2.3"/><path d="M12 8.6C14.7 8.6 16.8 11 16.8 13.1C16.8 15 14.6 14.9 12 14.9S7.2 15 7.2 13.1C7.2 11 9.3 8.6 12 8.6Z"/></g><path d="M3 19H21M18 16.5L21 19L18 21.5M6 16.5L3 19L6 21.5"/>',
  help: '<path d="M8 8.5A4 4 0 1 1 13.7 12C12.5 12.7 12 13.3 12 14.8"/><path d="M12 19.3V19.400" stroke-width="3.2"/>',
  records: '<path d="M5 20V12M12 20V5M19 20V9"/>',
};
const GATE = '<svg class="arch" viewBox="0 0 100 86.6" aria-hidden="true"><path d="M24 78V44Q24 12 50 12T76 44V78H64V46Q64 25 50 25T36 46V78Z" fill="#8a6a45" stroke="#0b1a20" stroke-width="4" stroke-linejoin="round"/><path d="M36 78V46Q36 25 50 25T64 46V78Z" fill="#fff0b8"/></svg>';
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
function setIcon(b, k, name) { b.innerHTML = icon(k); b.ariaLabel = b.title = name; }
document.querySelectorAll('[data-icon]').forEach(b => setIcon(b, b.dataset.icon, b.textContent));

let els = {}, s, history, pick, mode, lifted, busy, log, shown, who = load(KEY + 'who', 'Player 1'), local = load(KEY + 'fights', []), remote = [], db = null, current = null;

function start(goal, level, seed, team, setup) {
  s = newBattle(goal, level, seed, team, setup); $('board').dataset.goal = goal; $('units').replaceChildren(); els = {}; history = []; pick = mode = lifted = null; busy = false; current = null;
  coach = fight?.coach?.() || null; log = { ms: 0, wrong: 0, undos: 0, tunnel: 0, behind: 0, lift: 0, rubble: 0, flame: 0, wave: 0, knock: 0, strikes: 0 }; shown = 0;
  draw();
}
// Playing time counts from the first tap and stops while the page is hidden or a dialog is open.
let last = performance.now();
setInterval(() => { const now = performance.now(); if (shown && !document.hidden && s?.status === 'playing' && !document.querySelector('dialog[open]')) log.ms += Math.min(now - last, 1000); last = now; }, 250);

// The board is 5.5 tiles wide, because each column overlaps the next by a quarter of a tile.
const WIDE = 1 + (COLS - 1) * .75, across = c => c * .75, left100 = c => across(c) * 100 / WIDE + '%', top100 = h => h * 100 / ROWS + '%';
const HEX = '25,0 75,0 100,43.3 75,86.6 25,86.6 0,43.3';
const tiles = CELLS.map(([r, c]) => {
  const b = document.createElement('button');
  b.style.left = left100(c); b.style.top = top100(height(r, c));
  b.addEventListener('click', () => tap(r, c));
  $('tiles').append(b); return b;
});
function element(u) {
  if (els[u.id]) return els[u.id];
  const d = document.createElement('div');
  d.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${ART[u.kind]}</svg><div class="hp"></div>`;
  $('units').append(d); return els[u.id] = d;
}

function options() {
  const u = pick && byId(s, pick); if (!u || busy) return { move: {}, hit: [], aim: [] };
  if (lifted) return { move: {}, hit: [], aim: drops(s, u, byId(s, lifted)) };
  if (mode === 'skill') return { move: {}, hit: [], aim: skillTargets(s, u) };
  return { move: u.moved ? {} : reach(s, u), hit: u.acted ? [] : strikes(s, u), aim: [] };
}
// Ring colour: green has everything left, yellow has a move or an action left, grey is finished.
const useful = u => !u.acted && (strikes(s, u).length || skillTargets(s, u).length);
const left = u => u.moved && u.acted ? ' done' : u.moved || (u.acted && u.kind !== 'otter') ? ' half' : ' ready';
function draw() {
  const o = options(), danger = {}, way = {}, going = s.goal === 'escort' && s.status === 'playing' ? minerPlan(s) : null;
  // Dots show the miner's path. The big ones are the tiles it reaches this turn, and a pick marks a rock it digs instead.
  if (going) { going.way.slice(0, -1).forEach(p => way[p] = 'dot'); going.route.forEach(p => way[p] = 'dot now'); if (going.dig) way[going.dig] = 'dig'; }
  if (s.status === 'playing') drones(s).filter(d => d.hp > 1 || !burning(s, d.r, d.c)).forEach(d => threat(s, d).forEach(([r, c]) => {
    const u = unitAt(s, r, c);
    danger[r + ',' + c] = (danger[r + ',' + c] || 0) + (!u ? RULES[d.kind].hit + (d.power || 0) : harms(d, u) ? blow(d, u) : 0);
  }));
  tiles.forEach((b, i) => {
    const [r, c] = CELLS[i], k = r + ',' + c, u = unitAt(s, r, c), aim = o.aim.some(p => p[0] === r && p[1] === c);
    const wall = isWall(s, r, c), rub = rubbleAt(s, r, c) >= 0, pad = s.pad && same(s.pad, r, c), gate = isGate(s, r, c), exit = gate || (s.goal === 'rescue' && isExit(r, c)), hole = s.tunnels.some(t => t[0] === r && t[1] === c), hot = burning(s, r, c);
    b.className = 'tile' + ' s' + ((r - c + 30) % 3) + (wall ? ' wall' : '') + (rub ? ' rubble' : '') + (hole ? ' hole' : '') + (pad ? ' pad' : '') + (exit ? ' exit' : '') + (gate ? ' gate' : '') + (k in danger ? ' danger' : '') + (hot ? ' hot' : '') + (o.move[k] ? ' can' : '') + (aim ? ' aim' : '');
    b.innerHTML = `<svg viewBox="0 0 100 86.6" aria-hidden="true"><polygon points="${HEX}"/>${wall ? '<polygon class="lid" points="27,3 73,3 95,40 73,72 27,72 5,40"/>' : ''}</svg>` + (gate ? GATE : '') + (way[k] ? `<em class="${way[k]}"></em>` : '') + (o.move[k] || aim ? '<i></i>' : '');
    b.ariaLabel = `Column ${c + 1}, tile ${Math.floor(height(r, c)) + 1} from the top: ${u ? NAMES[u.kind] + ', ' + u.hp + ' health' : wall ? 'wall' : rub ? 'rubble' : hole ? 'tunnel' : pad ? 'a drone lands here next' : gate ? 'the gate' : exit ? 'exit' : 'open'}${k in way ? ", on the miner's path" : ''}${k in danger ? ', will be hit' : ''}${hot ? ', in flames' : ''}${o.move[k] ? ', can move here' : ''}${aim ? ', skill target' : ''}`;
  });
  for (const u of s.units) {
    const d = element(u), t = o.hit.includes(u), n = t ? (u.side === 'net' ? 0 : damage(byId(s, pick), u)) : ['you', 'home'].includes(u.side) && u.hp > 0 ? danger[u.r + ',' + u.c] : u.side === 'foe' && u.hp > 0 && burning(s, u.r, u.c) ? 1 : 0;
    d.className = 'unit ' + (u.side === 'net' ? 'trapped' : u.side) + (u.id === pick ? ' pick' : '') + (t ? ' target' : '') + (u.hp <= 0 || u.side === 'safe' ? ' down' : '') + (u.side === 'you' ? left(u) : '') + (u.kind === 'beacon' ? ' big' : '');
    d.style.transform = at(u.side === 'safe' ? u.exit : [u.r, u.c]);
    d.querySelector('.hp').innerHTML = u.max > 14 ? `<s style="flex:${u.hp}" class="on"></s><s style="flex:${u.max - u.hp}"></s>` : Array.from({ length: u.max }, (_, i) => `<s class="${i < u.hp ? 'on' : ''}"></s>`).join('');
    d.querySelectorAll('.tag,.face,.mesh,.ok').forEach(x => x.remove());
    if (n) d.insertAdjacentHTML('beforeend', `<span class="tag">−${n}</span>`);
    if (going?.dig && !n && same(going.dig, u.r, u.c)) d.insertAdjacentHTML('beforeend', '<span class="tag cuts">−1</span>'); // the miner digs here this turn
    if (u.side === 'net') d.insertAdjacentHTML('beforeend', `<span class="mesh"></span>${u.net > 1 ? `<span class="tag cuts">${u.net}</span>` : ''}`);
    if (u.side === 'you' && u.moved && u.acted) d.insertAdjacentHTML('beforeend', '<span class="ok"></span>');
    if (u.side === 'foe') d.insertAdjacentHTML('beforeend', `<span class="face" style="transform:rotate(${u.dir * 60}deg)"></span>`);
  }
  $('goal').textContent = GOAL[s.goal];
  $('turn').textContent = `Turn ${s.turn} of ${turnsOf(s)}` + (modeName() ? `, ${modeName()}` : '');
  $('end').classList.toggle('glow', !busy && s.status === 'playing' && animals(s).every(a => a.moved && a.acted));
  const u = pick && byId(s, pick);
  guide(o); popup(u);
  $('undo').disabled = busy || !history.length; $('end').disabled = $('again').disabled = $('swap').disabled = busy;
  say(u);
}
// Tips for a first fight. The small world hands over a coach: it looks at the fight and answers with one tip, or nothing.
let coach = null, tip = null; // { text, tiles: [[r, c]], button: an id }
function guide(o) {
  tip = coach && !busy && s.status === 'playing' ? coach({ s, pick, mode, lifted, log, options: o }) : null;
  CELLS.forEach(([r, c], i) => tiles[i].classList.toggle('hint', Boolean(tip?.tiles?.some(p => same(p, r, c)))));
  ['undo', 'end', 'skill'].forEach(i => $(i).classList.toggle('hint', tip?.button === i));
}
// The skill button floats beside the chosen animal, level with it. The tiles beside a hexagon sit half a tile
// higher and lower, so the button lies on the line between them and both stay free to tap.
const SKILL = { // name, why it is grey, what to do next, icon
  eagle: ['Lift', 'Move next to a drone, a small animal or a freed otter to lift it.', 'Choose who to lift', '<path d="M50 4L88 46H64V74H36V46H12Z"/><path d="M12 84H88V96H12Z"/>'],
  beaver: ['Wave', 'No drone or ally is in a straight line within 3 tiles.', 'Choose who to push 2 tiles', '<path d="M4 44Q20 12 50 18Q80 24 74 46Q60 34 52 48Q46 66 96 62V92H4Z"/>'],
  gorilla: ['Rubble', 'There is no clear tile or drone in a straight line from here.', 'Choose a tile to block or a drone to hit', '<path d="M14 42L40 12L72 16L92 48L82 86L24 90L6 68Z"/>'],
  tiger: ['Flame', 'There is no room for flames here.', 'Choose a direction to burn', '<path d="M54 2C60 26 88 36 86 64C84 86 68 98 50 98C30 98 14 84 16 62C18 48 28 42 30 28C40 34 42 42 42 50C54 40 58 22 54 2Z"/>'],
};
function popup(u) {
  const b = $('skill'), on = u && SKILL[u.kind] && !busy && !mode && !lifted && !u.acted && s.status === 'playing';
  const ready = on && skillTargets(s, u).length > 0;
  b.hidden = !on || (!ready && Boolean(tip?.tiles?.length)); // a grey button must not cover the tiles a tip points at
  if (b.hidden) { b.dataset.for = ''; return; }
  // Prefer the side with fewer animals and drones on the three tiles the button touches.
  const touched = { 1: [[-1, 1], [0, 1], [-1, 2]], '-1': [[0, -1], [1, -1], [1, -2]] };
  const crowd = side => touched[side].filter(([r, c]) => unitAt(s, u.r + r, u.c + c)).length;
  const side = u.c < 2 ? 1 : u.c > COLS - 3 ? -1 : crowd(1) <= crowd(-1) ? 1 : -1;
  b.style.top = top100(height(u.r, u.c) + .5);
  b.style.left = side > 0 ? (across(u.c) + .96) * 100 / WIDE + '%' : 'auto';
  b.style.right = side > 0 ? 'auto' : (WIDE - across(u.c) - .04) * 100 / WIDE + '%';
  b.className = (side > 0 ? 'right' : 'left') + (tip?.button === 'skill' ? ' hint' : '');
  b.innerHTML = `<svg viewBox="0 0 100 100" fill="#1c1a10" aria-hidden="true">${SKILL[u.kind][3]}</svg><span>${SKILL[u.kind][0]}</span>`;
  b.ariaDisabled = String(!ready);
  if (b.dataset.for !== u.id + u.r + u.c) { b.dataset.for = u.id + u.r + u.c; if (!calm.matches) b.animate([{ scale: .4, opacity: 0 }, { scale: 1.08, opacity: 1, offset: .7 }, { scale: 1 }], 160); }
}
function say(u, text) {
  let name = '', t = text;
  $('say').classList.toggle('tip', !t && Boolean(tip));
  if (!t && tip) return $('say').textContent = tip.text;
  if (!t) {
    if (busy) t = busy === 'intro' ? AIM[s.goal]() : busy === 'you' ? '' : 'The drones are acting.';
    else if (!u) t = animals(s).every(a => a.moved && a.acted) ? 'Everyone has finished. End the turn.' : shown && s.turn > 1 ? 'Green rings still have a move and an action. Yellow rings have one left.' : AIM[s.goal]();
    else {
      name = NAMES[u.kind];
      if (lifted) t = `Choose where to drop the ${NAMES[byId(s, lifted).kind].toLowerCase()}.`;
      else if (mode === 'skill') t = `${SKILL[u.kind][2]}, or tap the ${NAMES[u.kind].toLowerCase()} to go back.`;
      else if (u.acted && u.moved) t = 'Done for this turn.';
      else t = [!u.moved ? 'Tap a blue tile to move.' : 'Moved.', u.acted ? u.kind !== 'otter' && 'Action used.' : strikes(s, u).some(x => x.side === 'net') ? 'Tap the net to cut it.' : strikes(s, u).some(x => x.side !== 'rock') ? 'Tap a red target to attack.' : strikes(s, u).length ? 'Tap a fallen rock to break it.' : useful(u) ? 'Its skill is ready.' : 'Get next to an enemy to attack.'].filter(Boolean).join(' ');
    }
  }
  $('say').textContent = '';
  if (name) { const b = document.createElement('b'); b.textContent = name + '  '; $('say').append(b); }
  $('say').append(t);
}
async function doAct(a) {
  history.push(clone({ s, log }));
  const mine = s, u = byId(s, a.id), out = act(s, a);
  for (const e of out) {
    if (e.type === 'move' && e.tunnel) log.tunnel++;
    if (e.type === 'strike') { log.strikes++; if (e.angle === 'back' && u.id === 'ferret') log.behind++; }
    if (e.type === 'cut' && e.open) log.freed = s.turn;
    if (['lift', 'rubble', 'flame', 'wave'].includes(e.type)) log[e.type]++;
  }
  mode = lifted = null; if (u.moved && u.acted) pick = null;
  busy = 'you'; lock();
  await play(out);
  if (s !== mine) return;
  busy = false; draw();
  if (s.status !== 'playing') finish();
}

// Animations. The rules have already changed the state; these show how it got there.
// draw() runs at the moment of impact, so health and positions change when the hit lands.
const TIME = 500;
const calm = matchMedia('(prefers-reduced-motion:reduce)');
// A tile's place on screen is a straight sum of its r and c, so points between tiles work too.
const at = (p, more = '') => `translate(${p[1] * 75}%,${(p[0] + p[1] / 2) * 100}%) ${more}`;
const run = (el, frames, o = {}) => calm.matches ? Promise.resolve() : el.animate(frames, { duration: TIME, easing: 'ease-in-out', ...o }).finished.catch(() => {});
function puff(cls, p, frames, o = {}, html = '') { // a short-lived drawing on one tile
  if (calm.matches) return Promise.resolve();
  const d = document.createElement('div');
  d.className = 'fx ' + cls; d.innerHTML = html; d.style.transform = at(p);
  if (cls === 'tail') $('units').prepend(d); else $('fx').append(d);
  return run(d, frames, { fill: 'both', ...o }).then(() => d.remove());
}
const pop = (cls, p, from, to, o, html) => puff(cls, p, [{ transform: at(p, `scale(${from})`), opacity: 1 }, { transform: at(p, `scale(${to})`), opacity: 1, offset: .6 }, { transform: at(p, `scale(${to * 1.1})`), opacity: 0 }], o, html);
const dust = p => pop('dust', p, .3, 1.1, { duration: 300 }, '<svg viewBox="0 0 100 100"><path d="M20 66a16 16 0 1 1 12-28a20 20 0 0 1 38 2a16 16 0 1 1 8 30Z" fill="#f4efe2" stroke="#0b1a20" stroke-width="3"/></svg>');
const STAR = c => `<svg viewBox="0 0 100 100"><path d="M50 0L61 30L90 12L75 42L100 54L72 62L82 94L53 74L32 100L32 70L0 74L24 52L4 24L36 32Z" fill="${c}" stroke="#0b1a20" stroke-width="4" stroke-linejoin="round"/><path d="M50 26L56 44L74 46L58 56L62 74L48 62L32 70L38 54L24 42L43 43Z" fill="#fff6df"/></svg>`;
const CLAWS = '<svg viewBox="0 0 100 100"><path d="M14 8Q38 44 30 94Q24 50 14 8ZM42 4Q66 44 58 98Q52 50 42 4ZM70 8Q92 44 84 92Q80 50 70 8Z" fill="#fff" stroke="#0b1a20" stroke-width="3"/></svg>';
const BITE = '<svg viewBox="0 0 100 100"><path d="M6 10L20 40L32 14L44 44L56 14L68 44L80 14L94 40L94 6H6ZM6 90L20 62L32 86L44 58L56 86L68 58L80 86L94 62V94H6Z" fill="#fff" stroke="#0b1a20" stroke-width="3"/></svg>';
const ROCK = '<svg viewBox="0 0 100 100"><path d="M14 42L40 12L72 16L92 48L82 86L24 90L6 68Z" fill="#8a7a68" stroke="#0b1a20" stroke-width="5"/><path d="M72 16L92 48L82 86L58 88L66 50Z" fill="#6b5d4e"/></svg>';
const FLAME = '<svg viewBox="0 0 100 100"><path d="M54 2C60 26 88 36 86 64C84 86 68 98 50 98C30 98 14 84 16 62C18 48 28 42 30 28C40 34 42 42 42 50C54 40 58 22 54 2Z" fill="#ff8a1f" stroke="#0b1a20" stroke-width="4"/><path d="M52 44C56 58 68 62 66 76C64 88 58 92 50 92C40 92 34 86 35 76C36 66 46 60 52 44Z" fill="#ffe27a"/></svg>';
const WATER = '<svg viewBox="0 0 100 100"><path d="M4 52Q16 8 50 10Q84 12 84 42Q66 28 56 46Q50 64 96 66V94H4Z" fill="#38a9d6" stroke="#0b1a20" stroke-width="4" stroke-linejoin="round"/><path d="M14 60Q26 24 54 24" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/></svg>';
const STINK = '<svg viewBox="0 0 100 100"><path d="M22 74a18 18 0 1 1 8-34a22 22 0 0 1 42-2a18 18 0 1 1 8 36Z" fill="#b9d65a" fill-opacity=".85" stroke="#0b1a20" stroke-width="3"/><path d="M34 60Q40 50 48 58T62 56" fill="none" stroke="#5f7a24" stroke-width="5" stroke-linecap="round"/></svg>';
const later = (ms, f) => wait2(ms).then(f);
const wait2 = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms));

function impact(out) { // health drops, damage numbers rise, beaten units burst
  draw();
  const jobs = [];
  for (const e of out) if (e.type === 'hurt') {
    const u = byId(s, e.id), p = [u.r, u.c], d = els[e.id];
    d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake');
    puff('num', p, [{ transform: at(p), opacity: 1 }, { transform: at([p[0] - .7, p[1]]), opacity: 1, offset: .7 }, { transform: at([p[0] - .8, p[1]]), opacity: 0 }], { duration: 600 }, `−${e.n}`); // floats on without holding up play
    if (e.down) jobs.push(pop('', p, .4, 1.3, { duration: 280 }, STAR('#ffb52e')));
  }
  return Promise.all(jobs);
}
// Moves along a route. The ferret shrinks into one tunnel mouth and comes out of the other, with its body trailing behind.
function travel(u, route, ms) {
  const el = element(u), frames = [];
  route.forEach((p, i) => {
    const prev = route[i - 1], hop = prev && steps(p[0] - prev[0], p[1] - prev[1]) > 1;
    if (hop) frames.push({ transform: at(prev, 'scale(.1)') }, { transform: at(p, 'scale(.1)') });
    frames.push({ transform: at(p, 'scale(1)') });
  });
  const o = { duration: ms, easing: 'linear' }, jobs = [run(el, frames, o)];
  if (u.kind === 'ferret' && route.length > 1) for (let i = 1; i <= 4; i++) jobs.push(puff('tail', route[0], frames, { ...o, delay: i * 28, duration: ms - 28 * i }, `<i style="inset:${26 + i * 3}%"></i>`));
  return Promise.all(jobs);
}
async function play(out) {
  const e = out[0], u = byId(s, e.id), el = element(u), here = [u.r, u.c];
  if (e.type === 'move') {
    const end = u.side === 'safe' ? e.route.at(-1) : here;
    el.style.transform = at(end);
    await travel(u, e.route, e.tunnel ? TIME : Math.min(TIME, 130 * (e.route.length - 1)));
    draw();
  } else if (e.type === 'walk') {
    el.style.transform = at(here); await travel(u, e.route, 230 * (e.route.length - 1)); draw();
  } else if (e.type === 'dig') {
    const hit = [here[0] + (e.to[0] - here[0]) * .4, here[1] + (e.to[1] - here[1]) * .4];
    await Promise.all([run(el, [{ transform: at(here) }, { transform: at(hit, 'rotate(-12deg)'), offset: .3 }, { transform: at(here), offset: .5 }, { transform: at(hit, 'rotate(12deg)'), offset: .75 }, { transform: at(here) }]), later(TIME * .7, () => Promise.all([impact(out), dust(e.to)]))]);
  } else if (e.type === 'strike' || e.type === 'cut') {
    const t = byId(s, e.target), p = [t.r, t.c], hit = [here[0] + (p[0] - here[0]) * .55, here[1] + (p[1] - here[1]) * .55], back = [here[0] - (p[0] - here[0]) * .2, here[1] - (p[1] - here[1]) * .2];
    const large = RULES[u.kind].size === 3, big = large ? 1.2 : 1;
    el.classList.add('top');
    const lunge = run(el, [{ transform: at(here) }, { transform: at(back, `scale(${big})`), offset: .25 }, { transform: at(hit, `scale(${big})`), offset: .45 }, { transform: at(hit, `scale(${big})`), offset: .6 }, { transform: at(here) }]);
    const land = later(TIME * .43, () => Promise.all([impact(out), ...(out.some(x => x.type === 'turn') ? [pop('', p, .6, 1.5, { duration: 420 }, STINK)] : []), pop('', p, .5, large ? 1.35 : 1, { duration: 280 }, u.kind === 'gorilla' ? STAR('#ffcf33') : ['ferret', 'beaver'].includes(u.kind) ? BITE : CLAWS)]));
    await Promise.all([lunge, land]); el.classList.remove('top');
  } else if (e.type === 'lift') {
    const t = byId(s, e.target), te = element(t), over = p => [p[0] - .32, p[1]], mid = [(e.from[0] + e.to[0]) / 2 - .7, (e.from[1] + e.to[1]) / 2];
    el.classList.add('top');
    te.style.transform = at(e.to);
    await Promise.all([
      run(el, [{ transform: at(here) }, { transform: at(over(e.from), 'scale(1.25)'), offset: .25 }, { transform: at([mid[0] - .32, mid[1]], 'scale(1.4)'), offset: .5 }, { transform: at(over(e.to), 'scale(1.25)'), offset: .75 }, { transform: at(here) }], { easing: 'linear' }),
      run(te, [{ transform: at(e.from) }, { transform: at(e.from), offset: .25 }, { transform: at(mid, 'scale(1.12)'), offset: .5 }, { transform: at(e.to), offset: .75 }, { transform: at(e.to) }], { easing: 'linear' }),
      later(TIME * .75, () => dust(e.to)),
    ]);
    el.classList.remove('top'); draw();
  } else if (e.type === 'rubble') {
    const mid = [(here[0] + e.to[0]) / 2 - 1.1, (here[1] + e.to[1]) / 2];
    await Promise.all([
      run(el, [{ transform: at(here) }, { transform: at(here, 'scale(1.18) rotate(-10deg)'), offset: .25 }, { transform: at(here, 'scale(.95) rotate(8deg)'), offset: .45 }, { transform: at(here) }]),
      puff('', here, [{ transform: at([here[0] - .5, here[1]], 'scale(.4)') }, { transform: at([here[0] - .6, here[1]], 'scale(.8)'), offset: .25 }, { transform: at(mid, 'scale(1) rotate(200deg)'), offset: .6 }, { transform: at(e.to, 'scale(.8) rotate(360deg)') }], { easing: 'linear', duration: TIME * .85 }, ROCK),
      later(TIME * .85, () => Promise.all([impact(out), dust(e.to)])),
    ]);
  } else if (e.type === 'flame') {
    const [r, c] = e.tiles[0], dr = r - here[0], dc = c - here[1], step = TIME * .16;
    await Promise.all([
      run(el, [{ transform: at(here) }, { transform: at([here[0] - dr * .2, here[1] - dc * .2], 'scale(1.2)'), offset: .3 }, { transform: at([here[0] + dr * .15, here[1] + dc * .15], 'scale(1.15)'), offset: .45 }, { transform: at(here) }]),
      ...e.tiles.map((p, i) => puff('', p, [{ transform: at([p[0] - dr * .8, p[1] - dc * .8], 'scale(.3)'), opacity: 0 }, { transform: at(p, 'scale(1.25)'), opacity: 1, offset: .5 }, { transform: at(p, 'scale(.8)'), opacity: 1 }], { delay: TIME * .25 + i * step, duration: TIME * .75 - i * step, easing: 'ease-out' }, FLAME)),
      later(TIME * .7, () => impact(out)),
    ]);
  } else if (e.type === 'wave') {
    const te = element(byId(s, e.target)), dr = Math.sign(e.from[0] - here[0]), dc = Math.sign(e.from[1] - here[1]), bump = e.hit ? .3 : 0, last = [e.to[0] + dr * bump, e.to[1] + dc * bump];
    te.style.transform = at(e.to);
    await Promise.all([
      run(el, [{ transform: at(here) }, { transform: at(here, 'scale(1.2,.8)'), offset: .2 }, { transform: at([here[0] + dr * .2, here[1] + dc * .2], 'scale(.95,1.15)'), offset: .4 }, { transform: at(here) }]),
      puff('', here, [{ transform: at([here[0] + dr * .4, here[1] + dc * .4], 'scale(.3)'), opacity: 0 }, { transform: at([e.from[0] - dr * .5, e.from[1] - dc * .5], 'scale(1.1)'), opacity: 1, offset: .45 }, { transform: at([last[0] - dr * .6, last[1] - dc * .6], 'scale(1.1)'), opacity: 1, offset: .85 }, { transform: at([last[0] - dr * .4, last[1] - dc * .4], 'scale(1.2)'), opacity: 0 }], { easing: 'linear' }, WATER),
      run(te, [{ transform: at(e.from) }, { transform: at(e.from), offset: .45 }, { transform: at(last), offset: .85 }, { transform: at(e.to) }], { easing: 'linear' }),
      later(TIME * .85, () => impact(out)),
    ]);
  } else if (e.type === 'fire') {
    const i = out.findIndex(x => x.type === 'knock');
    await playShot(e, i < 0 ? out : out.slice(0, i), el);
    if (i > 0) await playKnock(out[i], out.slice(i));
  }
}
async function playKnock(e, out) { // the armadillo leaps and the drone flies back
  const a = [byId(s, e.id).r, byId(s, e.id).c], d = els[e.target], over = [e.to[0] + (e.from[0] - a[0]) * .3, e.to[1] + (e.from[1] - a[1]) * .3];
  log.knock++;
  await Promise.all([
    run(els[e.id], [{ transform: at(a) }, { transform: at([a[0] - .6, a[1]], 'scale(1.2)'), offset: .4 }, { transform: at(a) }], { duration: 300 }),
    run(d, [{ transform: at(e.from) }, { transform: at(e.from), offset: .3 }, { transform: at(over, 'scale(.9)'), offset: .8 }, { transform: at(e.to) }], { duration: 300 }),
    later(120, () => impact(out)),
  ]);
}
async function playShot(e, out, el) {
  const end = e.tiles.at(-1), from = e.from;
  el.classList.add('top');
  if (e.blast) {
    await Promise.all([
      run(el, [{ transform: at(from) }, { transform: at(from, 'scale(.7)'), offset: .3 }, { transform: at(from, 'scale(1.35)'), offset: .5 }, { transform: at(from) }]),
      later(TIME * .35, () => Promise.all([impact(out), puff('ring', from, [{ transform: at(from, 'scale(.3)'), opacity: 1 }, { transform: at(from, 'scale(3)'), opacity: .9, offset: .6 }, { transform: at(from, 'scale(3.2)'), opacity: 0 }], { duration: TIME * .65, easing: 'ease-out' }), ...e.tiles.map((p, i) => pop('', p, .2, .85, { duration: TIME * .55, delay: i * 10 }, STAR(i % 2 ? '#ff8a1f' : '#e5432d')))])),
    ]);
  } else if (e.kind === 'beacon') {
    const dir = byId(s, e.id).dir, bar = (k, d) => at([from[0] + DIRS[d][0] * (.5 + k / 2), from[1] + DIRS[d][1] * (.5 + k / 2)], `rotate(${d * 60}deg) scale(1,${k})`);
    await Promise.all([
      run(el, [{ transform: at(from) }, { transform: at(from, 'scale(1.2)'), offset: .35 }, { transform: at(from) }]),
      ...e.lines.map((l, i) => { const d = (dir + [0, 5, 1][i]) % 6, n = l.length; return n ? puff('beam', from, [{ transform: bar(.05, d), opacity: 0 }, { transform: bar(.05, d), opacity: 1, offset: .25 }, { transform: bar(n - .4, d), opacity: 1, offset: .5 }, { transform: bar(n - .4, d), opacity: 1, offset: .8 }, { transform: bar(n - .4, d), opacity: 0 }], { easing: 'linear' }, '<i></i>') : null; }),
      later(TIME * .5, () => impact(out)),
    ]);
  } else if (!end) await run(el, [{ transform: at(from) }, { transform: at(from, 'scale(1.2)') }, { transform: at(from) }]);
  else if (e.kind === 'beam') {
    const [dr, dc] = DIRS[byId(s, e.id).dir], n = steps(end[0] - from[0], end[1] - from[1]), turn = byId(s, e.id).dir * 60;
    // The beam is an upright bar of one tile, turned to the drone's direction and stretched along it.
    const bar = k => at([from[0] + dr * (.5 + k / 2), from[1] + dc * (.5 + k / 2)], `rotate(${turn}deg) scale(1,${k})`);
    await Promise.all([
      run(el, [{ transform: at(from) }, { transform: at([from[0] - dr * .15, from[1] - dc * .15], 'scale(1.15)'), offset: .35 }, { transform: at(from) }]),
      puff('beam', from, [{ transform: bar(.05), opacity: 0 }, { transform: bar(.05), opacity: 1, offset: .25 }, { transform: bar(n - .4), opacity: 1, offset: .5 }, { transform: bar(n - .4), opacity: 1, offset: .8 }, { transform: bar(n - .4), opacity: 0 }], { easing: 'linear' }, '<i></i>'),
      later(TIME * .5, () => Promise.all([impact(out), pop('', end, .3, .9, { duration: TIME * .5 }, STAR('#e5432d'))])),
    ]);
  } else {
    const stop = e.stop, dr = Math.sign(end[0] - from[0]), dc = Math.sign(end[1] - from[1]), hit = stop[0] === end[0] && stop[1] === end[1] ? stop : [end[0] - dr * .55, end[1] - dc * .55];
    await Promise.all([
      run(el, [{ transform: at(from) }, { transform: at([from[0] - dr * .3, from[1] - dc * .3]), offset: .25 }, { transform: at(hit, 'scale(1.1)'), offset: .55 }, { transform: at(stop) }], { easing: 'ease-in' }),
      later(TIME * .55, () => {
        const jobs = [impact(out)];
        if (e.push) jobs.push(run(els[e.push.id], [{ transform: at(e.push.from) }, { transform: at(e.push.to) }], { duration: 200, easing: 'ease-out' }));
        if (out.length > 1) jobs.push(pop('', end, .3, 1, { duration: 280 }, STAR('#ffcf33')));
        return Promise.all(jobs);
      }),
    ]);
  }
  el.classList.remove('top');
}
function tap(r, c) {
  if (busy || s.status !== 'playing') return;
  shown = 1;
  const o = options(), u = unitAt(s, r, c), at = p => p[0] === r && p[1] === c;
  if (lifted) {
    if (o.aim.some(at)) return doAct({ type: 'lift', id: pick, target: lifted, r, c });
    lifted = mode = null; if (!u) log.wrong++; return draw();
  }
  if (mode === 'skill') {
    if (o.aim.some(at)) {
      if (pick === 'eagle') { lifted = u.id; return draw(); }
      return doAct({ type: { gorilla: 'rubble', tiger: 'flame', beaver: 'wave' }[pick], id: pick, r, c });
    }
    mode = null; if (u?.id === pick) return draw(); if (!u) log.wrong++; if (!u || u.side !== 'you') return draw();
  }
  if (u && o.hit.includes(u)) return doAct({ type: 'strike', id: pick, target: u.id });
  if (u?.side === 'you') { pick = pick === u.id ? null : u.id; return draw(); }
  if (o.move[r + ',' + c]) return doAct({ type: 'move', id: pick, r, c });
  if (u?.side === 'net') return say(null, `${NAMES[u.kind]}: its net needs ${u.net} cut${u.net > 1 ? 's' : ''} from animals next to it.`);
  if (u) return say(null, `${NAMES[u.kind]}: ${u.hp} health. ` + ({ beacon: 'Strikes on its front do 1. On odd turns it fires 3 beams, and on even turns it hits all 6 tiles around it.', box: 'Break it to win.', heater: 'Keep it working.', mole: helped(s) ? 'With a friend beside it, it walks 2 tiles after the drones have acted.' : 'It walks 1 tile after the drones have acted, or 2 with a friend beside it.', rock: 'The miner digs away 1 a turn. Your animals can break it faster.', otter: 'Get it to the green tiles.', beam: 'Shoots in a line and hits the first thing in the way.', burst: 'Hits all 6 tiles around it.', ram: 'Charges in a line and pushes what it hits.' })[u.kind]);
  if (s.pad && same(s.pad, r, c) && !pick) return say(null, 'A drone lands here after this turn. Stand on it to stop it, for 1 damage, or cover it with rubble.');
  if (pick) { log.wrong++; draw(); }
}
async function endTurn() {
  if (busy || s.status !== 'playing') return;
  shown = 1; busy = true; pick = mode = lifted = null; history = []; draw();
  const mine = s, burnt = burn(s);
  if (burnt.length) {
    await Promise.all([impact(burnt), ...burnt.map(e => { const u = byId(s, e.id); return pop('', [u.r, u.c], .6, 1.2, { duration: 350 }, FLAME); })]);
    if (s !== mine) return;
  }
  for (const d of drones(s)) {
    if (d.hp <= 0 || s.status !== 'playing') continue;
    await play(fire(s, d)); await wait(80);
    if (s !== mine) return;
  }
  if (s.status === 'playing') { const out = arrive(s);
    if (out.length) {
      const e = out[0], u = byId(s, e.id), p = [u.r, u.c], hits = impact(out);
      if (e.type === 'arrive') await Promise.all([run(els[e.id], [{ transform: at([p[0] - 2, p[1]], 'scale(1.7)'), opacity: 0 }, { transform: at(p), opacity: 1, offset: .7 }, { transform: at(p) }]), later(TIME * .65, () => dust(p))]);
      await hits; if (s !== mine) return;
    }
   }
  if (s.goal === 'escort') { const out = minerWalk(s); if (out.length) { await play(out); await wait(80); if (s !== mine) return; } }
  if (s.status === 'playing') nextTurn(s);
  if (s.status === 'playing') { aimAll(s); draw(); await wait(300); if (s !== mine) return; }
  busy = false; draw();
  if (s.status !== 'playing') finish();
}
// Buttons and taps are off while an animation runs.
function lock() { $('skill').hidden = true; ['undo', 'again', 'swap', 'end'].forEach(i => $(i).disabled = true); tiles.forEach(b => { b.classList.remove('can', 'aim'); b.querySelector('i')?.remove(); }); }

// Records: kept on this phone, and shared through the page's database when it is available.
function record(result) {
  current = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), at: new Date().toISOString(), player: who, goal: s.goal, level: s.level, seed: s.seed, result, turns: s.turn, seconds: Math.round(log.ms / 1000), alive: animals(s).map(a => a.id).join(' '), wrong: log.wrong, undos: log.undos, tunnel: log.tunnel, behind: log.behind, team: s.team.join(' '), lift: log.lift, rubble: log.rubble, flame: log.flame, wave: log.wave, knock: log.knock, strikes: log.strikes, freed: log.freed || 0, hard: '', more: '', rules: RULES.version };
  if (fight) { current.place = fight.place; current.have = fight.have.join(' '); }
  if (s.setup) current.level = 0; if (modeName()) current.mode = modeName();
  save(current);
}
function save(rec) {
  const i = local.findIndex(x => x.id === rec.id), x = { ...rec, sent: false };
  if (i < 0) local.push(x); else local[i] = x;
  store(KEY + 'fights', local); push();
}
let pushing = false;
async function push() {
  if (!db || pushing) return; pushing = true;
  try {
    for (let x; x = local.find(f => !f.sent);) { const { sent, ...data } = x; await db.doc('fights/' + x.id).set(data); const now = local.find(f => f.id === x.id); if (now === x) x.sent = true; store(KEY + 'fights', local); }
  } catch {}
  pushing = false;
}
function finish() {
  record(s.status);
  const won = s.status === 'won';
  $('endT').textContent = won ? 'You won' : 'You lost';
  $('endP').textContent = ({ won: { break: 'The signal box is broken.', rescue: s.setup?.captive ? `The ${s.setup.captive} is free.` : 'Every otter is safe.', clear: 'Every drone is beaten.', boss: 'The boss drone powers down.', hold: 'The heater is still running.', escort: 'The miner is through the gate.' }[s.goal], 'lost-team': 'All your animals had to retreat.', 'lost-time': 'You ran out of turns.', 'lost-heater': 'The heater was destroyed.', 'lost-otter': s.setup?.captive ? `The ${s.setup.captive} had to retreat.` : 'An otter had to retreat.', 'lost-miner': 'The miner had to retreat.' })[s.status] + ` ${s.turn} turn${s.turn === 1 ? '' : 's'}, ${clock(current.seconds)}.`;
  if (WORLD) {
    $('goOn').hidden = !won; $('trio').hidden = won; $('swapEnd').hidden = !canSwap();
    if (!won) { $('endP').textContent += ' Try again gives you the same board at the same difficulty.'; fight.lost?.(); }
  }
  document.querySelectorAll('#qHard button,#qMore button').forEach(b => b.ariaPressed = 'false');
  setTimeout(() => { if (s.status !== 'playing' && !$('dEnd').open) $('dEnd').showModal(); }, 500);
}
const mineLocal = () => local.some(x => x.player === who && x.rules === RULES.version);
const clock = n => `${Math.floor(n / 60)}:${String(Math.round(n % 60)).padStart(2, '0')}`;
const mine = () => all().filter(x => x.player === who && x.rules === RULES.version);
const all = () => { const m = new Map(remote.map(x => [x.id, x])); local.forEach(({ sent, ...x }) => m.set(x.id, x)); return [...m.values()].sort((a, b) => String(a.at).localeCompare(String(b.at))); };
function showRecords() {
  const rows = mine(), full = rows.filter(x => x.result !== 'restarted'), later = full.slice(3);
  const pct = (a, f) => a.length ? Math.round(a.filter(f).length / a.length * 100) + '%' : 'No data', mean = f => full.length ? full.reduce((n, x) => n + Number(f(x) || 0), 0) / full.length : null;
  const rate = g => { const a = full.filter(x => x.goal === g); return a.length ? `${a.filter(x => x.result === 'won').length} of ${a.length}` : 'No data'; };
  const t = mean(x => x.seconds), w = mean(x => x.wrong);
  const data = [
    ['Finished fights', full.length, '10'],
    ['Average length', t === null ? 'No data' : clock(t), '3:00 to 5:00'],
    ['Wins after fight 3', pct(later, x => x.result === 'won'), '50% to 80%'],
    ['Box wins', rate('break'), ''], ['Survivor rescues', rate('rescue'), ''], ['Survival wins', rate('hold'), ''], ...(WORLD ? [] : [['Escorts won', rate('escort'), '']]),
    ['Different teams that won', new Set(full.filter(x => x.result === 'won').map(x => x.team)).size, '3 or more'],
    ['Wrong taps per fight', w === null ? 'No data' : w.toFixed(1), 'Under 1'],
    ['Wants another fight', pct(full.filter(x => x.more), x => x.more === 'yes'), 'Yes'],
  ];
  const fill = (id, rows) => $(id).replaceChildren(...rows.map(r => { const tr = document.createElement('tr'); r.forEach(v => { const td = document.createElement('td'); td.textContent = v; tr.append(td); }); return tr; }));
  fill('stats', data);
  fill('stats2', TEAM.map(k => { const a = full.filter(x => String(x.team).split(' ').includes(k)); return [NAMES[k], a.length ? `${a.filter(x => x.result === 'won').length} of ${a.length}` : 'No data']; }));
  document.querySelectorAll('#qWho button').forEach(b => b.ariaPressed = String(b.dataset.v === who));
  $('sync').textContent = db ? 'Records are saved with this page, so Claude can read them.' : 'Records are only on this phone right now. Use Copy records to share them.';
}
const choose = (box, f) => $(box).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $(box).querySelectorAll('button').forEach(x => x.ariaPressed = String(x === b)); f(b.dataset.v); });
choose('qHard', v => { if (current) { current.hard = v; save(current); } });
choose('qMore', v => { if (current) { current.more = v; save(current); } });
choose('qWho', v => { setPlayer(v); showRecords(); });
function setPlayer(v) { who = v; store(KEY + 'who', v); if (!shown && !WORLD) startNext(); }

$('skill').addEventListener('click', () => {
  const u = byId(s, pick); if (!u || busy) return;
  shown = 1;
  if (!skillTargets(s, u).length) return say(null, SKILL[u.kind][1]);
  mode = 'skill'; draw();
});
$('undo').addEventListener('click', () => { const h = history.pop(); if (!h) return; const n = log.undos + 1, ms = log.ms, w = log.wrong; s = h.s; log = { ...h.log, undos: n, ms, wrong: w }; pick = mode = lifted = null; draw(); });
$('end').addEventListener('click', endTurn);
// Outside the world you choose the goal and the difficulty of every fight yourself.
let mode0 = load(KEY + 'mode', 'normal'), picking = false; if (!(mode0 in MODES)) mode0 = 'normal';
const modeName = () => WORLD ? fight?.mode : MODE[mode0], setupNow = () => WORLD ? fight?.setup : MODES[mode0][plan[0]];
function startNext() {
  const goal = load(KEY + 'goal', 'escort');
  plan = [GOALS.includes(goal) ? goal : 'escort', 1, Math.floor(Math.random() * 1e9)]; picking = true;
  const saved = load(KEY + 'team-' + who, []);
  team = TEAM.filter(k => Array.isArray(saved) && saved.includes(k));
  if (!team.length || cost(team) > RULES.points) team = ['ferret', 'eagle', 'gorilla'];
  start(...plan, team, setupNow());
  askTeam();
}

// The team screen opens before every new fight, once no other dialog is open. Closing it starts the fight.
let plan, team = [], about = null, teamDue = false;
function askTeam() {
  about = null; drawTeam(); $('dTeam').querySelector('.body').scrollTop = 0;
  if ($('dTeam').open) return;
  teamDue = Boolean(document.querySelector('dialog[open]'));
  if (!teamDue) $('dTeam').showModal();
}
for (const k of TEAM) {
  const b = document.createElement('button'), n = RULES[k].size;
  b.dataset.v = k;
  b.innerHTML = `<img src="art/${k}-scene.webp" alt="" width="300" height="300"><b>${NAMES[k]}</b><small>${ELEMENT[k]}</small><span class="dots" role="img" aria-label="${n} point${n > 1 ? 's' : ''}">${'<i></i>'.repeat(n)}</span>`;
  b.addEventListener('click', () => {
    const room = RULES.points - cost(team);
    about = [k, ''];
    if (team.includes(k)) team = team.filter(x => x !== k);
    else if (n <= room) team = TEAM.filter(x => x === k || team.includes(x));
    else about[1] = `Needs ${n} points and you have ${room} left. Take someone out first. `;
    drawTeam();
  });
  $('cards').append(b);
  const li = document.createElement('li'), name = document.createElement('b');
  name.textContent = NAMES[k] + ': '; li.append(name, ABOUT[k]); if (!WORLD || !['beaver', 'tiger'].includes(k)) document.querySelector(`[data-animals="${n < 2 ? 0 : 1}"]`).append(li);
}
function drawTeam() {
  const used = cost(team);
  for (const i of ['cards', 'bar', 'points', 'tAbout']) $(i).hidden = picking;
  if (!WORLD) $('picks').hidden = !picking;
  if (picking) {
    $('tGoal').textContent = 'Choose a fight'; $('tLevel').textContent = 'Every fight gets a new board'; $('tWho').hidden = $('go').disabled = false; $('tWho').textContent = who; $('go').textContent = 'Choose team'; $('keepTeam').hidden = true;
    for (const b of $('goals').children) b.ariaPressed = String(b.dataset.v === plan[0]);
    for (const b of $('modes').children) b.ariaPressed = String(b.dataset.v === mode0);
    $('pAbout').textContent = AIM[plan[0]](); return;
  }
  $('tGoal').textContent = GOAL[plan[0]]; $('tLevel').textContent = swap ? 'Same fight and board, from turn 1' : WORLD ? 'Choose your team' : `Choose your team, ${modeName()}`;
  $('tWho').hidden = WORLD || Boolean(swap); $('go').textContent = swap ? 'Restart fight' : 'Start fight'; $('keepTeam').hidden = !swap && WORLD; $('keepTeam').textContent = !swap ? 'Back' : s.status === 'playing' ? 'Keep fighting' : 'Back'; $('tWho').textContent = who;
  for (const b of $('cards').children) {
    const met = !fight || fight.have.includes(b.dataset.v);
    b.classList.toggle('unmet', !met); b.disabled = !met; b.querySelector('b').textContent = met ? NAMES[b.dataset.v] : 'Not met yet';
    const im = `art/${b.dataset.v}${met ? '-scene' : ''}.webp`; if (b.querySelector('img').getAttribute('src') !== im) b.querySelector('img').src = im;
    b.ariaPressed = String(team.includes(b.dataset.v)); b.classList.toggle('no', !team.includes(b.dataset.v) && RULES[b.dataset.v].size > RULES.points - used); }
  $('points').textContent = `${used} of ${RULES.points} points used`;
  $('bar').innerHTML = Array.from({ length: RULES.points }, (_, i) => `<i class="${i < used ? 'on' : ''}"></i>`).join('');
  const p = $('tAbout'); p.replaceChildren();
  if (about) { const b = document.createElement('b'); b.textContent = NAMES[about[0]] + ': '; p.append(about[1], b, ABOUT[about[0]]); }
  else p.textContent = 'Tap an animal to add it or take it out, and to see what it does. Bigger animals cost more points.';
  $('go').disabled = !team.length;
}
$('tWho').addEventListener('click', () => setPlayer(who === 'Player 1' ? 'Player 2' : 'Player 1'));
$('go').addEventListener('click', () => { if (picking) { picking = false; return drawTeam(); } $('dTeam').close('go'); });
if (!WORLD) {
  for (const g of GOALS) { const b = document.createElement('button'); b.dataset.v = g; b.innerHTML = `<img src="art/${{ break: 'box', rescue: 'otter', hold: 'heater', escort: 'mole' }[g]}.webp" alt="" width="240" height="240"><b>${GOAL[g]}</b>`; b.addEventListener('click', () => { plan[0] = g; store(KEY + 'goal', g); drawTeam(); }); $('goals').append(b); }
  for (const m in MODE) { const b = document.createElement('button'); b.dataset.v = m; b.textContent = MODE[m]; b.addEventListener('click', () => { mode0 = m; store(KEY + 'mode', m); drawTeam(); }); $('modes').append(b); }
}
$('dTeam').addEventListener('cancel', e => { if (picking || (!team.length && !swap)) e.preventDefault(); });
$('dTeam').addEventListener('close', () => {
  const old = swap, go = $('dTeam').returnValue === 'go'; swap = null; $('dTeam').returnValue = '';
  if (old && !go) { team = old; if (s.status !== 'playing') $('dEnd').showModal(); return; }
  if (!team.length) return askTeam();
  if (old && shown && s.status === 'playing') record('restarted');
  store(KEY + 'team-' + who, team); start(...plan, team, setupNow()); intro();
});
// Change team: the same fight on the same board with other animals. swap holds the old team until the choice is made.
let swap = null, swapping = false;
const canSwap = () => !fight || cost(fight.have) > RULES.points;
function changeTeam() { plan = [s.goal, s.level, s.seed]; team = [...s.team]; swap = [...s.team]; askTeam(); }
$('swap').addEventListener('click', () => {
  if (busy) return;
  if (!canSwap()) return say(null, 'Every animal you have met is already in this fight.');
  changeTeam();
});
$('keepTeam').addEventListener('click', () => { if (!swap && !WORLD) { picking = true; return drawTeam(); } $('dTeam').close(); });
// Shows the goal before a new fight.
const INTRO = 1300;
async function intro() {
  const box = $('intro'), mine = s;
  box.replaceChildren(); box.hidden = true;
  busy = 'intro'; draw();
  const pic = (k, cls = '') => `<div class="pic ${cls}"><svg viewBox="0 0 100 100">${ART[k]}</svg></div>`;
  box.innerHTML = `<div class="stage">${{
    break: pic('box', 'half a') + pic('box', 'half b') + `<div class="pic star">${STAR('#ffcf33')}</div>`,
    rescue: pic('otter', 'hero') + '<div class="pic"><span class="mesh"></span></div>',
    hold: '<div class="pic shield"></div>' + pic('heater', 'hero') + pic('beam', 'd1') + pic('burst', 'd2') + pic('ram', 'd3'),
    escort: `<div class="pic gateway">${GATE}</div>` + pic('mole', 'hero') + pic('rock', 'fall'),
    clear: drones(s).slice(0, 3).map((d, i) => pic(d.kind, 'e' + i)).join('') + `<div class="pic star">${STAR('#ffcf33')}</div>`,
    boss: '<div class="pic shield"></div>' + pic('beacon', 'hero'),
  }[s.goal]}</div><strong></strong>`;
  box.querySelector('strong').textContent = GOAL[s.goal];
  box.hidden = false;
  if (!calm.matches) {
    const go = (q, frames, o) => box.querySelectorAll(q).forEach(e => e.animate(frames, { duration: INTRO, fill: 'both', easing: 'ease-out', ...o }));
    box.animate([{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .88 }, { opacity: 0 }], INTRO);
    go('strong', [{ transform: 'translateX(-110%) skewX(-14deg)' }, { transform: 'translateX(3%) skewX(-4deg)', offset: .18 }, { transform: 'none', offset: .26 }, { transform: 'none', offset: .86 }, { transform: 'translateX(110%) skewX(-14deg)' }]);
    if (s.goal === 'break') {
      for (const [q, x, a] of [['.a', -38, -22], ['.b', 38, 22]]) go(q, [{ transform: 'scale(.3)' }, { transform: 'scale(1)', offset: .2 }, { transform: 'translateX(-4%)', offset: .32 }, { transform: 'translateX(4%)', offset: .4 }, { transform: 'none', offset: .46 }, { transform: `translate(${x}%,6%) rotate(${a}deg)`, offset: .62 }, { transform: `translate(${x * 1.2}%,12%) rotate(${a * 1.2}deg)` }]);
      go('.star', [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(0)', offset: .42 }, { transform: 'scale(1.5)', opacity: 1, offset: .56 }, { transform: 'scale(1.7)', opacity: 0, offset: .75 }, { transform: 'scale(1.7)', opacity: 0 }]);
    } else if (s.goal === 'rescue') {
      go('.hero', [{ transform: 'scale(.4)' }, { transform: 'scale(.9)', offset: .2 }, { transform: 'scale(.9) rotate(-6deg)', offset: .32 }, { transform: 'scale(.9) rotate(6deg)', offset: .42 }, { transform: 'scale(1.1) translateY(-22%)', offset: .6 }, { transform: 'scale(1)', offset: .75 }, { transform: 'scale(1)' }]);
      go('.mesh', [{ transform: 'scale(.4)', opacity: 1 }, { transform: 'scale(1)', offset: .2 }, { transform: 'scale(.94)', opacity: 1, offset: .44 }, { transform: 'scale(1.9) rotate(12deg)', opacity: 0, offset: .66 }, { transform: 'scale(1.9)', opacity: 0 }]);
    } else if (s.goal === 'clear') {
      [0, 1, 2].forEach(i => { const x = box.querySelector('.e1') ? [-62, 62, 0][i] : 0, y = [0, 0, -58][i]; go('.e' + i, [{ transform: `translate(${x * 3}%,-160%) scale(.4)` }, { transform: `translate(${x}%,${y}%) scale(.8)`, offset: .25 }, { transform: `translate(${x}%,${y + 5}%) scale(.8) rotate(-6deg)`, offset: .4 }, { transform: `translate(${x}%,${y}%) scale(.8)`, opacity: 1, offset: .55 }, { transform: `translate(${x * 2.4}%,${y + 40}%) scale(.5) rotate(70deg)`, opacity: 0, offset: .78 }, { transform: 'scale(.5)', opacity: 0 }]); });
      go('.star', [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(0)', offset: .5 }, { transform: 'scale(1.6)', opacity: 1, offset: .64 }, { transform: 'scale(1.8)', opacity: 0, offset: .84 }, { transform: 'scale(1.8)', opacity: 0 }]);
    } else if (s.goal === 'boss') {
      go('.hero', [{ transform: 'translateY(-160%) scale(.8)' }, { transform: 'scale(1.25)', offset: .24, easing: 'ease-in' }, { transform: 'scale(1.3,1.1)', offset: .32 }, { transform: 'scale(1.2)', offset: .42 }, { transform: 'scale(1.2) rotate(-5deg)', offset: .56 }, { transform: 'scale(1.2) rotate(5deg)', offset: .68 }, { transform: 'scale(1.25)' }]);
      go('.shield', [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(.4)', opacity: 0, offset: .24 }, { transform: 'scale(2.6)', opacity: .9, offset: .5 }, { transform: 'scale(3)', opacity: 0, offset: .7 }, { transform: 'scale(3)', opacity: 0 }]);
    } else if (s.goal === 'escort') {
      go('.gateway', [{ transform: 'translate(70%,-24%) scale(.2)' }, { transform: 'translate(70%,-24%) scale(1)', offset: .2 }, { transform: 'translate(70%,-24%) scale(1)' }]);
      go('.hero', [{ transform: 'translate(-85%,18%) scale(.4)' }, { transform: 'translate(-85%,18%) scale(.85)', offset: .2 }, { transform: 'translate(-55%,10%) scale(.85) rotate(-8deg)', offset: .36 }, { transform: 'translate(-55%,10%) scale(.85) rotate(8deg)', offset: .5 }, { transform: 'translate(10%,0) scale(.85) rotate(-6deg)', offset: .68 }, { transform: 'translate(62%,-14%) scale(.8)', offset: .84 }, { transform: 'translate(62%,-14%) scale(.8)' }]);
      go('.fall', [{ transform: 'translate(0,-230%) scale(.6)' }, { transform: 'translate(0,-230%) scale(.6)', offset: .12 }, { transform: 'translate(0,14%) scale(.6)', offset: .3, easing: 'ease-in' }, { transform: 'translate(0,14%) scale(.6)', opacity: 1, offset: .5 }, { transform: 'translate(0,24%) scale(.9)', opacity: 0, offset: .6 }, { transform: 'translate(0,24%) scale(.9)', opacity: 0 }]);
    } else {
      go('.hero', [{ transform: 'scale(.4)' }, { transform: 'scale(1)', offset: .2 }, { transform: 'scale(.92)', offset: .5 }, { transform: 'scale(1.06)', offset: .6 }, { transform: 'scale(1)' }]);
      go('.shield', [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(.6)', opacity: 0, offset: .42 }, { transform: 'scale(1.75)', opacity: 1, offset: .58 }, { transform: 'scale(1.75)', opacity: .8 }]);
      for (const [q, x, y] of [['.d1', -1, -.35], ['.d2', 1, -.45], ['.d3', .8, .75]]) go(q, [{ transform: `translate(${x * 260}%,${y * 260}%) scale(.6)` }, { transform: `translate(${x * 78}%,${y * 78}%) scale(.6)`, offset: .52, easing: 'ease-out' }, { transform: `translate(${x * 125}%,${y * 125}%) scale(.6) rotate(${x * 40}deg)`, offset: .72 }, { transform: `translate(${x * 130}%,${y * 130}%) scale(.6) rotate(${x * 45}deg)` }]);
    }
  }
  await pause(INTRO);
  if (s !== mine) return;
  box.hidden = true; box.replaceChildren(); busy = false; draw();
}
const pause = ms => new Promise(r => setTimeout(r, ms));
document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', () => { if (teamDue) askTeam(); }));
// Restart and Leave throw the fight away, so they ask first once you have started playing.
async function sure(title, text, yes) {
  if (!shown || s.status !== 'playing') return true;
  $('sureT').textContent = title; $('sureP').textContent = text; $('sureYes').textContent = yes; $('dSure').returnValue = ''; $('dSure').showModal();
  await new Promise(done => $('dSure').addEventListener('close', done, { once: true }));
  return $('dSure').returnValue === 'yes';
}
$('sureNo').addEventListener('click', () => $('dSure').close());
$('sureYes').addEventListener('click', () => $('dSure').close('yes'));
$('again').addEventListener('click', async () => { if (!await sure('Restart this fight?', 'The same board and team start again from turn 1.', 'Restart')) return; if (shown && s.status === 'playing') record('restarted'); start(s.goal, s.level, s.seed, s.team, s.setup); });
$('next').addEventListener('click', () => $('dEnd').close());
$('dEnd').addEventListener('close', () => {
  if (!WORLD) return startNext();
  if (s.status === 'won' || leaving) return leave();
  if (swapping) { swapping = false; return changeTeam(); }
  start(s.goal, s.level, s.seed, s.team, s.setup); intro(); // Try again: the same board, level and team
});
// Long dialogs are split into pages, so nothing has to be scrolled to reach a button.
function openPages(id, last, page = 0) {
  const d = $(id), all = d.querySelectorAll('section'), back = d.querySelector('[data-back]'), next = d.querySelector('[data-next]');
  const show = n => {
    all.forEach((x, i) => { x.hidden = i !== n; });
    back.textContent = n ? 'Back' : 'Skip'; back.hidden = !n && !['Play', 'Fight'].includes(last);
    next.textContent = n < all.length - 1 ? `Next (${n + 1} of ${all.length})` : last;
    back.onclick = () => n ? show(n - 1) : d.close();
    next.onclick = () => n < all.length - 1 ? show(n + 1) : d.close();
    d.querySelector('.body').scrollTop = 0;
  };
  show(page); if (!d.open) d.showModal();
}
$('help').addEventListener('click', () => openPages('dHelp', 'Play'));
$('recs').addEventListener('click', async () => { if (WORLD) { if (busy && busy !== 'intro') return; if (!await sure('Leave this fight?', 'You go back to the map and can fight it again later.', 'Leave')) return; if (shown && s.status === 'playing') record('left'); return leave(); } showRecords(); openPages('dRec', 'Close'); });
$('copy').addEventListener('click', async () => { const b = $('copy'); try { await navigator.clipboard.writeText(JSON.stringify(all())); b.textContent = 'Copied'; } catch { b.textContent = 'Copy failed'; } setTimeout(() => b.textContent = 'Copy records', 1500); });

// In the small world a fight starts from the map, and its result goes back there.
let fight = null, leaving = false;
function begin() {
  plan = [fight.goal, fight.level, fight.seed ?? Math.floor(Math.random() * 1e9)];
  const saved = load(KEY + 'team-' + who, []);
  team = TEAM.filter(k => fight.have.includes(k) && Array.isArray(saved) && saved.includes(k));
  if (cost(fight.have) <= RULES.points) team = TEAM.filter(k => fight.have.includes(k));
  else if (!team.length || cost(team) > RULES.points) team = fight.have.reduce((t, k) => cost([...t, k]) <= RULES.points ? [...t, k] : t, []);
  start(...plan, team, fight.setup); $('swap').hidden = !canSwap();
  if (cost(fight.have) <= RULES.points) intro(); else askTeam();
}
function leave() { const done = fight.done, r = { status: s.status === 'playing' ? 'left' : s.status, alive: animals(s).filter(a => !captive(a)).length, team: s.team.length, turns: s.turn }; $('dEnd').close(); leaving = false; s.status = 'over'; fight = null; done(r); }
if (WORLD) {
  // After a win there is one button. After a loss there are three: change team, try again, back to the map.
  const next = $('next'), trio = document.createElement('div'); trio.className = 'trio'; trio.id = 'trio';
  const button = (id, k, name, f) => { const b = document.createElement('button'); b.id = id; b.innerHTML = `<i>${icon(k)}</i>`; b.append(name); b.addEventListener('click', f); trio.append(b); };
  next.id = 'goOn'; next.textContent = 'Go on';
  button('swapEnd', 'team', 'Change team', () => { swapping = true; $('dEnd').close(); });
  button('next', 'again', 'Try again', () => $('dEnd').close());
  button('backToMap', 'leave', 'Back to the map', () => { leaving = true; $('dEnd').close(); });
  next.after(trio); setIcon($('recs'), 'leave', 'Leave'); $('picks').remove(); $('escort').remove(); $('teamRule').remove(); $('qMore').parentElement.hidden = true; $('tWho').hidden = $('climb').hidden = true;
  window.Battle = {
    NAMES, clock, load, store, fights: () => all().filter(x => x.player === who),
    get who() { return who; }, setPlayer, rules: () => openPages('dHelp', 'Close'),
    begin: o => new Promise(done => {
      fight = { ...o, done };
      if (o.coach || all().length || load(KEY + 'rules-read', 0)) return begin(); // a fight with tips needs no rules first
      store(KEY + 'rules-read', 1);
      openPages('dHelp', 'Fight'); $('dHelp').addEventListener('close', begin, { once: true });
    }),
  };
}

$('key').innerHTML = [...(WORLD ? [] : [['team', 'Change team: the same board again with other animals']]), ['undo', 'Undo your last move or action'], ['again', 'Restart the fight'], WORLD ? ['leave', 'Leave and go back to the map'] : ['records', 'Fight records'], ['help', 'These rules']].map(([k, t]) => `<li>${icon(k)}${t}</li>`).join('');
const hot = WORLD ? null : window.claude?.hot;
hot?.snapshot?.(() => busy || teamDue || $('dTeam').open || s.status !== 'playing' ? {} : { s, log, shown, mode: mode0 });
const boot = d => {
  if (d?.s?.status === 'playing' && d.s.team) { mode0 = d.mode in MODES ? d.mode : mode0; start(d.s.goal, d.s.level, d.s.seed, d.s.team, d.s.setup); s = d.s; log = d.log; shown = d.shown; return draw(); }
  if (!mine().length) openPages('dHelp', 'Play');
  startNext();
};
if (!WORLD) hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
window.claude?.use?.('db').then(x => {
  if (!x) return; db = x; push(); if (WORLD) window.Battle.db = x;
  db.collection('fights').onSnapshot(q => { remote = q.docs.map(d => ({ ...d.data(), id: d.id })); if ($('dRec').open) showRecords(); if (!WORLD && !swap && (teamDue || $('dTeam').open) && !mineLocal() && mine().length) startNext(); }, () => {});
}).catch(() => {});
}
