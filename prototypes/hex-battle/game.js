{
const $ = id => document.getElementById(id);
// Ported from prototypes/battle-test/game.js: one goal and one team, on hexagons.
const KEY = 'hex-', GOAL = 'break', SQUAD = ['ferret', 'eagle', 'gorilla'], FIRST = [2, 131]; // level and board of the first fight
const NAMES = { ferret: 'Ferret', eagle: 'Eagle', gorilla: 'Gorilla', beam: 'Beam drone', burst: 'Burst drone', ram: 'Ram drone', box: 'Signal box' };
const AIM = `Break the box before turn ${RULES.turns.break} ends. More drones keep coming, so beating them does not win.`;
// Painted pictures in art/.
const ART = Object.fromEntries(Object.keys(NAMES).map(k => [k, `<image href="art/${k}.webp" y="-4" width="100" height="100"/>`]));
for (const k in NAMES) new Image().src = `art/${k}.webp`;
const clone = x => JSON.parse(JSON.stringify(x));
const wait = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion:reduce)').matches ? ms / 2 : ms));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

let els = {}, s, history, pick, mode, lifted, busy, log, shown, who = load(KEY + 'who', 'Player 1'), local = load(KEY + 'fights', []), remote = [], db = null, current = null;

function start(goal, level, seed, team) {
  s = newBattle(goal, level, seed, team); $('units').replaceChildren(); els = {}; history = []; pick = mode = lifted = null; busy = false; current = null;
  log = { ms: 0, wrong: 0, undos: 0, tunnel: 0, behind: 0, lift: 0, rubble: 0, strikes: 0 }; shown = 0;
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
const left = u => u.moved && u.acted ? ' done' : u.moved || u.acted ? ' half' : ' ready';
function draw() {
  const o = options(), danger = {};
  if (s.status === 'playing') drones(s).filter(d => d.hp > 1 || !burning(s, d.r, d.c)).forEach(d => threat(s, d).forEach(([r, c]) => {
    const u = unitAt(s, r, c);
    danger[r + ',' + c] = (danger[r + ',' + c] || 0) + (!u ? RULES[d.kind].hit : harms(d, u) ? blow(d, u) : 0);
  }));
  tiles.forEach((b, i) => {
    const [r, c] = CELLS[i], k = r + ',' + c, u = unitAt(s, r, c), aim = o.aim.some(p => p[0] === r && p[1] === c);
    const wall = isWall(s, r, c), rub = rubbleAt(s, r, c) >= 0, pad = s.pad && same(s.pad, r, c), hole = s.tunnels.some(t => t[0] === r && t[1] === c), hot = burning(s, r, c);
    b.className = 'tile' + ' s' + ((r - c + 30) % 3) + (wall ? ' wall' : '') + (rub ? ' rubble' : '') + (hole ? ' hole' : '') + (pad ? ' pad' : '') + (k in danger ? ' danger' : '') + (hot ? ' hot' : '') + (o.move[k] ? ' can' : '') + (aim ? ' aim' : '');
    b.innerHTML = `<svg viewBox="0 0 100 86.6" aria-hidden="true"><polygon points="${HEX}"/>${wall ? '<polygon class="lid" points="27,3 73,3 95,40 73,72 27,72 5,40"/>' : ''}</svg>` + (o.move[k] || aim ? '<i></i>' : '');
    b.ariaLabel = `Column ${c + 1}, tile ${Math.floor(height(r, c)) + 1} from the top: ${u ? NAMES[u.kind] + ', ' + u.hp + ' health' : wall ? 'wall' : rub ? 'rubble' : hole ? 'tunnel' : pad ? 'a drone lands here next' : 'open'}${k in danger ? ', will be hit' : ''}${hot ? ', in flames' : ''}${o.move[k] ? ', can move here' : ''}${aim ? ', skill target' : ''}`;
  });
  for (const u of s.units) {
    const d = element(u), t = o.hit.includes(u), n = t ? damage(byId(s, pick), u) : u.side === 'you' && u.hp > 0 ? danger[u.r + ',' + u.c] : u.side === 'foe' && u.hp > 0 && burning(s, u.r, u.c) ? 1 : 0;
    d.className = 'unit ' + u.side + (u.id === pick ? ' pick' : '') + (t ? ' target' : '') + (u.hp <= 0 ? ' down' : '') + (u.side === 'you' ? left(u) : '');
    d.style.transform = at([u.r, u.c]);
    d.querySelector('.hp').innerHTML = Array.from({ length: u.max }, (_, i) => `<s class="${i < u.hp ? 'on' : ''}"></s>`).join('');
    d.querySelectorAll('.tag,.face,.mesh,.ok').forEach(x => x.remove());
    if (n) d.insertAdjacentHTML('beforeend', `<span class="tag">−${n}</span>`);
    if (u.side === 'you' && u.moved && u.acted) d.insertAdjacentHTML('beforeend', '<span class="ok"></span>');
    if (u.side === 'foe') d.insertAdjacentHTML('beforeend', `<span class="face" style="transform:rotate(${u.dir * 60}deg)"></span>`);
  }
    $('turn').textContent = `Turn ${s.turn} of ${RULES.turns[s.goal]}` + `, level ${s.level}`;
  $('end').classList.toggle('glow', !busy && s.status === 'playing' && animals(s).every(a => a.moved && a.acted));
  const u = pick && byId(s, pick);
  popup(u);
  $('undo').disabled = busy || !history.length; $('end').disabled = $('again').disabled = busy;
  say(u);
}
// The skill button floats beside the chosen animal, level with it. The tiles beside a hexagon sit half a tile
// higher and lower, so the button lies on the line between them and both stay free to tap.
const SKILL = { // name, why it is grey, what to do next, icon
  eagle: ['Lift', 'Move next to a drone or the ferret to lift it.', 'Choose who to lift', '<path d="M50 4L88 46H64V74H36V46H12Z"/><path d="M12 84H88V96H12Z"/>'],
  gorilla: ['Rubble', 'There is no clear tile or drone in a straight line from here.', 'Choose a tile to block or a drone to hit', '<path d="M14 42L40 12L72 16L92 48L82 86L24 90L6 68Z"/>'],
};
function popup(u) {
  const b = $('skill'), on = u && SKILL[u.kind] && !busy && !mode && !lifted && !u.acted && s.status === 'playing';
  b.hidden = !on; if (!on) { b.dataset.for = ''; return; }
  // Prefer the side with fewer animals and drones on the three tiles the button touches.
  const ready = skillTargets(s, u).length > 0, touched = { 1: [[-1, 1], [0, 1], [-1, 2]], '-1': [[0, -1], [1, -1], [1, -2]] };
  const crowd = side => touched[side].filter(([r, c]) => unitAt(s, u.r + r, u.c + c)).length;
  const side = u.c < 2 ? 1 : u.c > COLS - 3 ? -1 : crowd(1) <= crowd(-1) ? 1 : -1;
  b.style.top = top100(height(u.r, u.c) + .5);
  b.style.left = side > 0 ? (across(u.c) + .96) * 100 / WIDE + '%' : 'auto';
  b.style.right = side > 0 ? 'auto' : (WIDE - across(u.c) - .04) * 100 / WIDE + '%';
  b.className = side > 0 ? 'right' : 'left';
  b.innerHTML = `<svg viewBox="0 0 100 100" fill="#1c1a10" aria-hidden="true">${SKILL[u.kind][3]}</svg><span>${SKILL[u.kind][0]}</span>`;
  b.ariaDisabled = String(!ready);
  if (b.dataset.for !== u.id + u.r + u.c) { b.dataset.for = u.id + u.r + u.c; if (!calm.matches) b.animate([{ scale: .4, opacity: 0 }, { scale: 1.08, opacity: 1, offset: .7 }, { scale: 1 }], 160); }
}
function say(u, text) {
  let name = '', t = text;
  if (!t) {
    if (busy) t = busy === 'intro' ? AIM : busy === 'you' ? '' : 'The drones are acting.';
    else if (!u) t = animals(s).every(a => a.moved && a.acted) ? 'Everyone has finished. End the turn.' : shown && s.turn > 1 ? 'Green rings still have a move and an action. Yellow rings have one left.' : AIM;
    else {
      name = NAMES[u.kind];
      if (lifted) t = `Choose where to drop the ${NAMES[byId(s, lifted).kind].toLowerCase()}.`;
      else if (mode === 'skill') t = `${SKILL[u.kind][2]}, or tap the ${NAMES[u.kind].toLowerCase()} to go back.`;
      else if (u.acted && u.moved) t = 'Done for this turn.';
      else t = [!u.moved ? 'Tap a blue tile to move.' : 'Moved.', u.acted ? 'Action used.' : strikes(s, u).length ? 'Tap a red target to attack.' : useful(u) ? 'Its skill is ready.' : 'Get next to an enemy to attack.'].filter(Boolean).join(' ');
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
    if (['lift', 'rubble'].includes(e.type)) log[e.type]++;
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
    const end = here;
    el.style.transform = at(end);
    await travel(u, e.route, e.tunnel ? TIME : Math.min(TIME, 130 * (e.route.length - 1)));
    draw();
  } else if (e.type === 'strike') {
    const t = byId(s, e.target), p = [t.r, t.c], hit = [here[0] + (p[0] - here[0]) * .55, here[1] + (p[1] - here[1]) * .55], back = [here[0] - (p[0] - here[0]) * .2, here[1] - (p[1] - here[1]) * .2];
    const large = RULES[u.kind].size === 3, big = large ? 1.2 : 1;
    el.classList.add('top');
    const lunge = run(el, [{ transform: at(here) }, { transform: at(back, `scale(${big})`), offset: .25 }, { transform: at(hit, `scale(${big})`), offset: .45 }, { transform: at(hit, `scale(${big})`), offset: .6 }, { transform: at(here) }]);
    const land = later(TIME * .43, () => Promise.all([impact(out), pop('', p, .5, large ? 1.35 : 1, { duration: 280 }, u.kind === 'gorilla' ? STAR('#ffcf33') : u.kind === 'ferret' ? BITE : CLAWS)]));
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
  } else if (e.type === 'fire') {
    await playShot(e, out, el);
  }
}
async function playShot(e, out, el) {
  const end = e.tiles.at(-1), from = e.from;
  el.classList.add('top');
  if (e.kind === 'burst') {
    await Promise.all([
      run(el, [{ transform: at(from) }, { transform: at(from, 'scale(.7)'), offset: .3 }, { transform: at(from, 'scale(1.35)'), offset: .5 }, { transform: at(from) }]),
      later(TIME * .35, () => Promise.all([impact(out), puff('ring', from, [{ transform: at(from, 'scale(.3)'), opacity: 1 }, { transform: at(from, 'scale(3)'), opacity: .9, offset: .6 }, { transform: at(from, 'scale(3.2)'), opacity: 0 }], { duration: TIME * .65, easing: 'ease-out' }), ...e.tiles.map((p, i) => pop('', p, .2, .85, { duration: TIME * .55, delay: i * 10 }, STAR(i % 2 ? '#ff8a1f' : '#e5432d')))])),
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
      return doAct({ type: 'rubble', id: pick, r, c });
    }
    mode = null; if (u?.id === pick) return draw(); if (!u) log.wrong++; if (!u || u.side !== 'you') return draw();
  }
  if (u && o.hit.includes(u)) return doAct({ type: 'strike', id: pick, target: u.id });
  if (u?.side === 'you') { pick = pick === u.id ? null : u.id; return draw(); }
  if (o.move[r + ',' + c]) return doAct({ type: 'move', id: pick, r, c });
  if (u) return say(null, `${NAMES[u.kind]}: ${u.hp} health. ` + ({ box: 'Break it to win.', beam: 'Shoots in a line and hits the first thing in the way.', burst: 'Hits all 6 tiles around it.', ram: 'Charges in a line and pushes what it hits.' })[u.kind]);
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
  if (s.status === 'playing') nextTurn(s);
  if (s.status === 'playing') { aimAll(s); draw(); await wait(300); if (s !== mine) return; }
  busy = false; draw();
  if (s.status !== 'playing') finish();
}
// Buttons and taps are off while an animation runs.
function lock() { $('skill').hidden = true; ['undo', 'again', 'end'].forEach(i => $(i).disabled = true); tiles.forEach(b => { b.classList.remove('can', 'aim'); b.replaceChildren(); }); }

// Records: kept on this phone, and shared through the page's database when it is available.
function record(result) {
  current = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), at: new Date().toISOString(), player: who, goal: s.goal, level: s.level, seed: s.seed, result, turns: s.turn, seconds: Math.round(log.ms / 1000), alive: animals(s).map(a => a.id).join(' '), wrong: log.wrong, undos: log.undos, tunnel: log.tunnel, behind: log.behind, team: s.team.join(' '), lift: log.lift, rubble: log.rubble, strikes: log.strikes, hard: '', grid: '', rules: RULES.version };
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
  const next = Math.min(5, Math.max(1, s.level + (won ? 1 : -1)));
  $('endP').textContent = ({ won: 'The signal box is broken.', 'lost-team': 'All your animals had to retreat.', 'lost-time': 'You ran out of turns.' })[s.status] + ` ${s.turn} turn${s.turn === 1 ? '' : 's'}, ${clock(current.seconds)}.` + ` The next fight is level ${next}, on a new board.`;
  document.querySelectorAll('#qHard button,#qGrid button').forEach(b => b.ariaPressed = 'false');
  setTimeout(() => { if (s.status !== 'playing' && !$('dEnd').open) $('dEnd').showModal(); }, 500);
}
const clock = n => `${Math.floor(n / 60)}:${String(Math.round(n % 60)).padStart(2, '0')}`;
const mine = () => all().filter(x => x.player === who && x.rules === RULES.version);
const all = () => { const m = new Map(remote.map(x => [x.id, x])); local.forEach(({ sent, ...x }) => m.set(x.id, x)); return [...m.values()].sort((a, b) => String(a.at).localeCompare(String(b.at))); };
function showRecords() {
  const rows = mine(), full = rows.filter(x => x.result !== 'restarted'), later = full.slice(3);
  const pct = (a, f) => a.length ? Math.round(a.filter(f).length / a.length * 100) + '%' : 'No data', mean = f => full.length ? full.reduce((n, x) => n + Number(f(x) || 0), 0) / full.length : null;
  const t = mean(x => x.seconds), w = mean(x => x.wrong);
  const data = [
    ['Finished fights', full.length, '5'],
    ['Average length', t === null ? 'No data' : clock(t), '3:00 to 5:00'],
    ['Wins after fight 3', pct(later, x => x.result === 'won'), '50% to 80%'],
    ['Average turns', full.length ? mean(x => x.turns).toFixed(1) : 'No data', '6 to 9'],
    ['Wrong taps per fight', w === null ? 'No data' : w.toFixed(1), 'Under 1'],
    ['Prefers hexagons', pct(full.filter(x => x.grid), x => x.grid === 'hexagons'), ''],
  ];
  const fill = (id, rows) => $(id).replaceChildren(...rows.map(r => { const tr = document.createElement('tr'); r.forEach(v => { const td = document.createElement('td'); td.textContent = v; tr.append(td); }); return tr; }));
  fill('stats', data);
  document.querySelectorAll('#qWho button').forEach(b => b.ariaPressed = String(b.dataset.v === who));
  $('sync').textContent = db ? 'Records are saved with this page, so Claude can read them.' : 'Records are only on this phone right now. Use Copy records to share them.';
}
const choose = (box, f) => $(box).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $(box).querySelectorAll('button').forEach(x => x.ariaPressed = String(x === b)); f(b.dataset.v); });
choose('qHard', v => { if (current) { current.hard = v; save(current); } });
choose('qGrid', v => { if (current) { current.grid = v; save(current); } });
choose('qWho', v => { setPlayer(v); showRecords(); });
function setPlayer(v) { who = v; store(KEY + 'who', v); if (!shown) startNext(); }

$('skill').addEventListener('click', () => {
  const u = byId(s, pick); if (!u || busy) return;
  shown = 1;
  if (!skillTargets(s, u).length) return say(null, SKILL[u.kind][1]);
  mode = 'skill'; draw();
});
$('undo').addEventListener('click', () => { const h = history.pop(); if (!h) return; const n = log.undos + 1, ms = log.ms, w = log.wrong; s = h.s; log = { ...h.log, undos: n, ms, wrong: w }; pick = mode = lifted = null; draw(); });
$('end').addEventListener('click', endTurn);
// The first fight is always the same board. After that the board is new each time. The level goes up after a win and down after a loss.
let waiting = false; // the opening scene waits until no dialog covers it
function startNext() {
  const done = mine().filter(x => x.result !== 'restarted'), prev = done.at(-1);
  const level = prev ? Math.min(5, Math.max(1, (Number(prev.level) || 2) + (prev.result === 'won' ? 1 : -1))) : 2;
  const [first, seed] = FIRST;
  start(GOAL, prev ? level : first, prev ? Math.floor(Math.random() * 1e9) : seed, SQUAD);
  if (!document.querySelector('dialog[open]')) intro(); else waiting = true;
}

// Shows the goal before a new fight.
const INTRO = 1300;
async function intro() {
  const box = $('intro'), mine = s;
  box.replaceChildren(); box.hidden = true;
  busy = 'intro'; draw();
  const pic = (k, cls = '') => `<div class="pic ${cls}"><svg viewBox="0 0 100 100">${ART[k]}</svg></div>`;
  box.innerHTML = `<div class="stage">${pic('box', 'half a') + pic('box', 'half b')}<div class="pic star">${STAR('#ffcf33')}</div></div><strong>Break the signal box</strong>`;
  box.hidden = false;
  if (!calm.matches) {
    const go = (q, frames, o) => box.querySelectorAll(q).forEach(e => e.animate(frames, { duration: INTRO, fill: 'both', easing: 'ease-out', ...o }));
    box.animate([{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .88 }, { opacity: 0 }], INTRO);
    go('strong', [{ transform: 'translateX(-110%) skewX(-14deg)' }, { transform: 'translateX(3%) skewX(-4deg)', offset: .18 }, { transform: 'none', offset: .26 }, { transform: 'none', offset: .86 }, { transform: 'translateX(110%) skewX(-14deg)' }]);
    for (const [q, x, a] of [['.a', -38, -22], ['.b', 38, 22]]) go(q, [{ transform: 'scale(.3)' }, { transform: 'scale(1)', offset: .2 }, { transform: 'translateX(-4%)', offset: .32 }, { transform: 'translateX(4%)', offset: .4 }, { transform: 'none', offset: .46 }, { transform: `translate(${x}%,6%) rotate(${a}deg)`, offset: .62 }, { transform: `translate(${x * 1.2}%,12%) rotate(${a * 1.2}deg)` }]);
    go('.star', [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(0)', offset: .42 }, { transform: 'scale(1.5)', opacity: 1, offset: .56 }, { transform: 'scale(1.7)', opacity: 0, offset: .75 }, { transform: 'scale(1.7)', opacity: 0 }]);
  }
  await pause(INTRO);
  if (s !== mine) return;
  box.hidden = true; box.replaceChildren(); busy = false; draw();
}
const pause = ms => new Promise(r => setTimeout(r, ms));
document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', () => { if (waiting) { waiting = false; intro(); } }));
$('again').addEventListener('click', () => { if (shown && s.status === 'playing') record('restarted'); start(s.goal, s.level, s.seed, s.team); });
$('next').addEventListener('click', () => $('dEnd').close());
$('dEnd').addEventListener('close', startNext);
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
$('recs').addEventListener('click', () => { showRecords(); openPages('dRec', 'Close'); });
$('copy').addEventListener('click', async () => { const b = $('copy'); try { await navigator.clipboard.writeText(JSON.stringify(all())); b.textContent = 'Copied'; } catch { b.textContent = 'Copy failed'; } setTimeout(() => b.textContent = 'Copy records', 1500); });

const hot = window.claude?.hot;
hot?.snapshot?.(() => busy || s.status !== 'playing' ? {} : { s, log, shown });
const boot = d => {
  if (d?.s?.status === 'playing' && d.s.team) { start(d.s.goal, d.s.level, d.s.seed, d.s.team); s = d.s; log = d.log; shown = d.shown; return draw(); }
  if (!mine().length) openPages('dHelp', 'Play');
  startNext();
};
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
window.claude?.use?.('db').then(x => {
  if (!x) return; db = x; push();
  db.collection('fights').onSnapshot(q => { remote = q.docs.map(d => ({ ...d.data(), id: d.id })); if ($('dRec').open) showRecords();  }, () => {});
}).catch(() => {});
}
