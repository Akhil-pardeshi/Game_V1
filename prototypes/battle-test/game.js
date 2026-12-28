{
const $ = id => document.getElementById(id);
const NAMES = { ferret: 'Ferret', armadillo: 'Armadillo', eagle: 'Eagle', beaver: 'Beaver', gorilla: 'Gorilla', tiger: 'Tiger', otter: 'Otter', beam: 'Beam drone', burst: 'Burst drone', ram: 'Ram drone', box: 'Signal box', heater: 'Heater' };
const GOAL = { break: 'Break the signal box', rescue: 'Rescue survivors', hold: 'Survival mode' };
// Used on the team screen and in the rules.
const ELEMENT = { ferret: 'Space', armadillo: 'Earth', eagle: 'Wind', beaver: 'Water', gorilla: 'Earth', tiger: 'Fire' };
const ABOUT = {
  ferret: 'moves the farthest, uses the two tunnels, and does the most damage from behind.',
  armadillo: 'takes 1 less damage from drones. A drone that hits it from the next tile is knocked back for 1 damage.',
  eagle: 'flies over walls. Its Lift carries a drone, a small animal or a freed otter up to 2 tiles away.',
  beaver: 'opens any net in one bite. Its Wave pushes a drone or an ally 2 tiles, from up to 3 tiles away. Large allies stay put. A drone that hits something takes 1 damage.',
  gorilla: 'has the most health. Its Rubble makes a wall or does 1 damage, up to 3 tiles away.',
  tiger: 'burns up to 3 tiles in a line for 1 damage. Drones still in the flames when you end the turn lose 1 more, and none will walk into them.',
};
const AIM = {
  break: () => `Break the box before turn ${RULES.turns.break} ends. More drones keep coming, so beating them does not win.`,
  rescue: () => `Cut every otter loose and get them all to the green row at the bottom before turn ${RULES.turns.rescue} ends.`,
  hold: () => `Protect the heater until turn ${RULES.turns.hold} ends. The drones will go for it.`,
};
const K = 'stroke="#0b1a20" stroke-width="3.5" stroke-linejoin="round"';
const eyes = (x, y, w) => `<path d="M${50 - x - w} ${y - 5}L${50 - x + w} ${y + 1}L${50 - x} ${y + 7}Z M${50 + x + w} ${y - 5}L${50 + x - w} ${y + 1}L${50 + x} ${y + 7}Z" fill="#ffcf33" stroke="#0b1a20" stroke-width="2"/>`;
const ART = {
  ferret: `<circle cx="24" cy="24" r="12" fill="#7a4526" ${K}/><circle cx="76" cy="24" r="12" fill="#7a4526" ${K}/><path d="M50 14C82 14 90 42 82 62C74 82 62 92 50 92C38 92 26 82 18 62C10 42 18 14 50 14Z" fill="#fff0d2" ${K}/><path d="M50 14C74 14 84 28 84 36L64 32L50 24L36 32L16 36C16 28 26 14 50 14Z" fill="#7a4526"/><path d="M16 42L46 48L42 64L22 62ZM84 42L54 48L58 64L78 62Z" fill="#35202a"/>${eyes(18, 53, 9)}<path d="M42 74H58L50 83Z" fill="#dc6470" ${K}/>`,
  eagle: `<path d="M8 40L2 78L28 70L50 94L72 70L98 78L92 40Z" fill="#5a3320" ${K}/><path d="M50 8C76 8 84 30 80 50L70 74H30L20 50C16 30 24 8 50 8Z" fill="#fffaf0" ${K}/><path d="M80 50L70 74H52L66 40Z" fill="#c9d3d6"/>${eyes(17, 40, 10)}<path d="M36 50H64L60 68L50 86L40 68Z" fill="#f2a51c" ${K}/><path d="M37 60H63" stroke="#0b1a20" stroke-width="3"/>`,
  gorilla: `<path d="M50 4C80 4 96 34 96 62C96 84 78 95 50 95C22 95 4 84 4 62C4 34 20 4 50 4Z" fill="#3b4654" ${K}/><path d="M50 4C80 4 96 34 96 62C96 84 78 95 50 95C72 80 78 40 50 4Z" fill="#273039"/><path d="M50 32C72 26 84 38 78 54C86 74 72 86 50 86C28 86 14 74 22 54C16 38 28 26 50 32Z" fill="#8c7a78" ${K}/>${eyes(16, 47, 10)}<path d="M40 63L46 60M60 63L54 60M34 75Q50 69 66 75" stroke="#0b1a20" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  armadillo: `<path d="M50 6C84 6 98 34 94 62C92 80 78 88 66 90H34C22 88 8 80 6 62C2 34 16 6 50 6Z" fill="#b98a5e" ${K}/><path d="M50 6C84 6 98 34 94 62C92 80 78 88 66 90C80 70 78 26 50 6Z" fill="#8c623f"/><path d="M16 30Q50 6 84 30M9 46Q50 18 91 46" stroke="#0b1a20" stroke-width="3.5" fill="none"/><path d="M34 40C26 24 26 12 32 4C42 12 46 26 44 38ZM66 40C74 24 74 12 68 4C58 12 54 26 56 38Z" fill="#e0a98a" ${K}/><path d="M50 32C66 32 76 44 72 58C68 70 60 78 57 92Q50 98 43 92C40 78 32 70 28 58C24 44 34 32 50 32Z" fill="#dcb98c" ${K}/>${eyes(13, 54, 8)}<path d="M43 88Q50 82 57 88Q55 96 50 96Q45 96 43 88Z" fill="#4a2f2a"/>`,
  beaver: `<circle cx="22" cy="22" r="11" fill="#4c210e" ${K}/><circle cx="78" cy="22" r="11" fill="#4c210e" ${K}/><path d="M50 10C82 10 94 34 92 58C90 80 72 90 50 90C28 90 10 80 8 58C6 34 18 10 50 10Z" fill="#6e3418" ${K}/><path d="M50 10C82 10 94 34 92 58C90 80 72 90 50 90C74 74 78 34 50 10Z" fill="#4c210e"/>${eyes(19, 40, 9)}<path d="M50 50C68 48 80 58 74 68C68 76 58 74 50 72C42 74 32 76 26 68C20 58 32 48 50 50Z" fill="#b57a4e" ${K}/><path d="M38 72H62V94Q56 98 50 94Q44 98 38 94Z" fill="#ff9d2e" ${K}/><path d="M50 72V94" stroke="#0b1a20" stroke-width="3"/><path d="M39 48H61L50 60Z" fill="#33242a" ${K}/>`,
  tiger: `<circle cx="19" cy="22" r="13" fill="#e27a1c" ${K}/><circle cx="81" cy="22" r="13" fill="#e27a1c" ${K}/><path d="M50 8C80 8 92 28 92 48L98 66L84 72C78 88 64 94 50 94C36 94 22 88 16 72L2 66L8 48C8 28 20 8 50 8Z" fill="#f08a24" ${K}/><path d="M50 8C80 8 92 28 92 48L98 66L84 72C78 88 64 94 50 94C74 76 78 34 50 8Z" fill="#c9661a"/><path d="M50 56C66 50 82 60 78 74C72 88 60 92 50 92C40 92 28 88 22 74C18 60 34 50 50 56Z" fill="#fff0d2" ${K}/><path d="M50 30L44 9H56ZM34 28L26 13L36 11ZM66 28L74 13L64 11ZM8 48L26 52L7 58ZM92 48L74 52L93 58ZM4 67L22 65L15 74ZM96 67L78 65L85 74Z" fill="#0b1a20"/>${eyes(18, 43, 10)}<path d="M40 60H60L50 71Z" fill="#dc6470" ${K}/><path d="M50 71V77M34 80Q43 84 50 77Q57 84 66 80" stroke="#0b1a20" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M38 82L42 92L45 82ZM62 82L58 92L55 82Z" fill="#fff" stroke="#0b1a20" stroke-width="2"/>`,
  beam: `<path d="M50 6L92 34V68L50 94L8 68V34Z" fill="#8c2a3a" ${K}/><path d="M50 6L92 34V68L50 94Z" fill="#651c30"/><circle cx="50" cy="50" r="21" fill="#f7ead0" ${K}/><circle cx="50" cy="50" r="10" fill="#e5432d" stroke="#0b1a20" stroke-width="3"/>`,
  burst: `<path d="M50 2L62 18L82 14L82 34L98 50L82 66L82 86L62 82L50 98L38 82L18 86L18 66L2 50L18 34L18 14L38 18Z" fill="#a5601c" ${K}/><circle cx="50" cy="50" r="27" fill="#5c2f1c" ${K}/><circle cx="39" cy="50" r="7" fill="#ffb52e"/><circle cx="61" cy="50" r="7" fill="#ffb52e"/>`,
  otter: `<circle cx="20" cy="32" r="10" fill="#5b4334" ${K}/><circle cx="80" cy="32" r="10" fill="#5b4334" ${K}/><path d="M50 12C80 12 92 36 90 60C88 82 70 92 50 92C30 92 12 82 10 60C8 36 20 12 50 12Z" fill="#8a6549" ${K}/><path d="M50 52C70 48 82 62 76 76C70 88 60 90 50 90C40 90 30 88 24 76C18 62 30 48 50 52Z" fill="#ead7bb" ${K}/>${eyes(18, 42, 8)}<path d="M40 54H60L50 65Z" fill="#33242a" ${K}/><path d="M22 68L6 64M22 75L8 78M78 68L94 64M78 75L92 78" stroke="#0b1a20" stroke-width="3"/>`,
  ram: `<path d="M50 4L88 30L80 90H20L12 30Z" fill="#3f7d4a" ${K}/><path d="M50 4L88 30L80 90H50Z" fill="#2b5a38"/><path d="M20 34L50 14L80 34L72 50H28Z" fill="#d9e0d4" ${K}/>${eyes(15, 66, 9)}`,
  heater: `<rect x="16" y="10" width="68" height="82" rx="12" fill="#a43b23" ${K}/><path d="M58 10H72Q84 10 84 22V80Q84 92 72 92H58Z" fill="#7a2819"/><circle cx="50" cy="52" r="25" fill="#2b1512" ${K}/><path d="M50 32C62 44 66 52 61 63C58 71 42 71 39 63C35 53 46 48 50 32Z" fill="#ffb52e"/><path d="M50 48C56 56 57 60 54 66H46C43 60 46 56 50 48Z" fill="#fff6df"/>`,
  box: `<path d="M50 20V2M34 8Q50 -8 66 8" fill="none" stroke="#0b1a20" stroke-width="5"/><rect x="12" y="20" width="76" height="74" rx="8" fill="#5d3b8a" ${K}/><path d="M56 20H80Q88 20 88 28V86Q88 94 80 94H56Z" fill="#432767"/><path d="M26 58H38L45 38L55 78L62 58H74" fill="none" stroke="#ffcf33" stroke-width="6" stroke-linejoin="round"/>`,
};
const clone = x => JSON.parse(JSON.stringify(x));
const wait = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion:reduce)').matches ? ms / 2 : ms));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

let els = {}, s, history, pick, mode, lifted, busy, log, shown, who = load('sbb-who', 'Player 1'), local = load('sbb-fights', []), remote = [], db = null, current = null;

function start(goal, level, seed, team) {
  s = newBattle(goal, level, seed, team); $('units').replaceChildren(); els = {}; history = []; pick = mode = lifted = null; busy = false; current = null;
  log = { ms: 0, wrong: 0, undos: 0, tunnel: 0, behind: 0, lift: 0, rubble: 0, flame: 0, wave: 0, knock: 0, strikes: 0 }; shown = 0;
  draw();
}
// Playing time counts from the first tap and stops while the page is hidden or a dialog is open.
let last = performance.now();
setInterval(() => { const now = performance.now(); if (shown && !document.hidden && s?.status === 'playing' && !document.querySelector('dialog[open]')) log.ms += Math.min(now - last, 1000); last = now; }, 250);

const tiles = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  const b = document.createElement('button');
  b.style.left = c * 100 / COLS + '%'; b.style.top = r * 100 / ROWS + '%';
  b.addEventListener('click', () => tap(r, c));
  $('tiles').append(b); tiles.push(b);
}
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
  const o = options(), danger = {};
  if (s.status === 'playing') drones(s).filter(d => d.hp > 1 || !burning(s, d.r, d.c)).forEach(d => threat(s, d).forEach(([r, c]) => {
    const u = unitAt(s, r, c);
    danger[r + ',' + c] = (danger[r + ',' + c] || 0) + (!u ? RULES[d.kind].hit : harms(d, u) ? blow(d, u) : 0);
  }));
  tiles.forEach((b, i) => {
    const r = Math.floor(i / COLS), c = i % COLS, k = r + ',' + c, u = unitAt(s, r, c), aim = o.aim.some(p => p[0] === r && p[1] === c);
    const wall = isWall(s, r, c), rub = rubbleAt(s, r, c) >= 0, pad = s.pad && same(s.pad, r, c), exit = s.goal === 'rescue' && r === ROWS - 1, hole = s.tunnels.some(t => t[0] === r && t[1] === c), hot = burning(s, r, c);
    b.className = 'tile' + ((r + c) % 2 ? ' odd' : '') + (wall ? ' wall' : '') + (rub ? ' rubble' : '') + (hole ? ' hole' : '') + (pad ? ' pad' : '') + (exit ? ' exit' : '') + (k in danger ? ' danger' : '') + (hot ? ' hot' : '') + (o.move[k] ? ' can' : '') + (aim ? ' aim' : '');
    b.innerHTML = o.move[k] || aim ? '<i></i>' : '';
    b.ariaLabel = `Row ${r + 1}, column ${c + 1}: ${u ? NAMES[u.kind] + ', ' + u.hp + ' health' : wall ? 'wall' : rub ? 'rubble' : hole ? 'tunnel' : pad ? 'a drone lands here next' : exit ? 'exit' : 'open'}${k in danger ? ', will be hit' : ''}${hot ? ', in flames' : ''}${o.move[k] ? ', can move here' : ''}${aim ? ', skill target' : ''}`;
  });
  for (const u of s.units) {
    const d = element(u), t = o.hit.includes(u), n = t ? (u.side === 'net' ? 0 : damage(byId(s, pick), u)) : ['you', 'home'].includes(u.side) && u.hp > 0 ? danger[u.r + ',' + u.c] : u.side === 'foe' && u.hp > 0 && burning(s, u.r, u.c) ? 1 : 0;
    d.className = 'unit ' + (u.side === 'net' ? 'trapped' : u.side) + (u.id === pick ? ' pick' : '') + (t ? ' target' : '') + (u.hp <= 0 || u.side === 'safe' ? ' down' : '') + (u.side === 'you' ? left(u) : '');
    d.style.transform = at(u.side === 'safe' ? [ROWS - 1, u.exit] : [u.r, u.c]);
    d.querySelector('.hp').innerHTML = Array.from({ length: u.max }, (_, i) => `<s class="${i < u.hp ? 'on' : ''}"></s>`).join('');
    d.querySelectorAll('.tag,.face,.mesh,.ok').forEach(x => x.remove());
    if (n) d.insertAdjacentHTML('beforeend', `<span class="tag">−${n}</span>`);
    if (u.side === 'net') d.insertAdjacentHTML('beforeend', `<span class="mesh"></span>${u.net > 1 ? `<span class="tag cuts">${u.net}</span>` : ''}`);
    if (u.side === 'you' && u.moved && u.acted) d.insertAdjacentHTML('beforeend', '<span class="ok"></span>');
    if (u.side === 'foe') d.insertAdjacentHTML('beforeend', `<span class="face" style="transform:rotate(${u.dir * 90}deg)"></span>`);
  }
  $('goal').textContent = GOAL[s.goal];
  $('turn').textContent = `Turn ${s.turn} of ${RULES.turns[s.goal]}, level ${s.level}`;
  $('end').classList.toggle('glow', !busy && s.status === 'playing' && animals(s).every(a => a.moved && a.acted));
  const u = pick && byId(s, pick);
  popup(u);
  $('undo').disabled = busy || !history.length; $('end').disabled = $('again').disabled = busy;
  say(u);
}
// The skill button floats beside the chosen animal. It sits on the line between two rows,
// so the middle of every tile under it stays free to tap.
const SKILL = { // name, why it is grey, what to do next, icon
  eagle: ['Lift', 'Move next to a drone, a small animal or a freed otter to lift it.', 'Choose who to lift', '<path d="M50 4L88 46H64V74H36V46H12Z"/><path d="M12 84H88V96H12Z"/>'],
  beaver: ['Wave', 'No drone or ally is in a straight line within 3 tiles.', 'Choose who to push 2 tiles', '<path d="M4 44Q20 12 50 18Q80 24 74 46Q60 34 52 48Q46 66 96 62V92H4Z"/>'],
  gorilla: ['Rubble', 'There is no clear tile or drone in a straight line from here.', 'Choose a tile to block or a drone to hit', '<path d="M14 42L40 12L72 16L92 48L82 86L24 90L6 68Z"/>'],
  tiger: ['Flame', 'There is no room for flames here.', 'Choose a direction to burn', '<path d="M54 2C60 26 88 36 86 64C84 86 68 98 50 98C30 98 14 84 16 62C18 48 28 42 30 28C40 34 42 42 42 50C54 40 58 22 54 2Z"/>'],
};
function popup(u) {
  const b = $('skill'), on = u && SKILL[u.kind] && !busy && !mode && !lifted && !u.acted && s.status === 'playing';
  b.hidden = !on; if (!on) { b.dataset.for = ''; return; }
  const ready = skillTargets(s, u).length > 0, spots = [];
  for (const side of [1, -1]) for (const line of [u.r, u.r + 1]) {
    if (side > 0 ? u.c > 3 : u.c < 2) continue;
    let cost = line === 0 || line === ROWS ? 2 : 0;
    for (const n of [1, 2]) for (const r of [line - 1, line]) { const x = unitAt(s, r, u.c + side * n); if (x) cost += x.side === 'foe' || x.side === 'box' ? 3 : 1; }
    spots.push({ side, line, cost });
  }
  const p = spots.reduce((m, x) => x.cost < m.cost ? x : m);
  b.style.top = p.line * 100 / ROWS + '%';
  b.style.left = p.side > 0 ? (u.c + 1.02) * 100 / COLS + '%' : 'auto';
  b.style.right = p.side > 0 ? 'auto' : (COLS - u.c + .02) * 100 / COLS + '%';
  b.className = p.side > 0 ? 'right' : 'left';
  b.innerHTML = `<svg viewBox="0 0 100 100" fill="#1c1a10" aria-hidden="true">${SKILL[u.kind][3]}</svg>${SKILL[u.kind][0]}`;
  b.ariaDisabled = String(!ready);
  if (b.dataset.for !== u.id + u.r + u.c) { b.dataset.for = u.id + u.r + u.c; if (!calm.matches) b.animate([{ scale: .4, opacity: 0 }, { scale: 1.08, opacity: 1, offset: .7 }, { scale: 1 }], 160); }
}
function say(u, text) {
  let name = '', t = text;
  if (!t) {
    if (busy) t = busy === 'intro' ? AIM[s.goal]() : busy === 'you' ? '' : 'The drones are acting.';
    else if (!u) t = animals(s).every(a => a.moved && a.acted) ? 'Everyone has finished. End the turn.' : shown && s.turn > 1 ? 'Green rings still have a move and an action. Yellow rings have one left.' : AIM[s.goal]();
    else {
      name = NAMES[u.kind];
      if (lifted) t = `Choose where to drop the ${NAMES[byId(s, lifted).kind].toLowerCase()}.`;
      else if (mode === 'skill') t = `${SKILL[u.kind][2]}, or tap the ${NAMES[u.kind].toLowerCase()} to go back.`;
      else if (u.acted && u.moved) t = 'Done for this turn.';
      else t = [!u.moved ? 'Tap a blue tile to move.' : 'Moved.', u.acted ? u.kind !== 'otter' && 'Action used.' : strikes(s, u).some(x => x.side === 'net') ? 'Tap the trapped otter to cut its net.' : strikes(s, u).length ? 'Tap a red target to attack.' : useful(u) ? 'Its skill is ready.' : 'Get next to an enemy to attack.'].filter(Boolean).join(' ');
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
const at = (p, more = '') => `translate(${p[1] * 100}%,${p[0] * 100}%) ${more}`;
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
    const prev = route[i - 1], hop = prev && Math.abs(p[0] - prev[0]) + Math.abs(p[1] - prev[1]) > 1;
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
  } else if (e.type === 'strike' || e.type === 'cut') {
    const t = byId(s, e.target), p = [t.r, t.c], hit = [here[0] + (p[0] - here[0]) * .55, here[1] + (p[1] - here[1]) * .55], back = [here[0] - (p[0] - here[0]) * .2, here[1] - (p[1] - here[1]) * .2];
    const large = RULES[u.kind].size === 3, big = large ? 1.2 : 1;
    el.classList.add('top');
    const lunge = run(el, [{ transform: at(here) }, { transform: at(back, `scale(${big})`), offset: .25 }, { transform: at(hit, `scale(${big})`), offset: .45 }, { transform: at(hit, `scale(${big})`), offset: .6 }, { transform: at(here) }]);
    const land = later(TIME * .43, () => Promise.all([impact(out), pop('', p, .5, large ? 1.35 : 1, { duration: 280 }, u.kind === 'gorilla' ? STAR('#ffcf33') : ['ferret', 'beaver'].includes(u.kind) ? BITE : CLAWS)]));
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
  if (e.kind === 'burst') {
    await Promise.all([
      run(el, [{ transform: at(from) }, { transform: at(from, 'scale(.7)'), offset: .3 }, { transform: at(from, 'scale(1.35)'), offset: .5 }, { transform: at(from) }]),
      later(TIME * .35, () => Promise.all([impact(out), puff('ring', from, [{ transform: at(from, 'scale(.3)'), opacity: 1 }, { transform: at(from, 'scale(3)'), opacity: .9, offset: .6 }, { transform: at(from, 'scale(3.2)'), opacity: 0 }], { duration: TIME * .65, easing: 'ease-out' }), ...e.tiles.map((p, i) => pop('', p, .2, .85, { duration: TIME * .55, delay: i * 10 }, STAR(i % 2 ? '#ff8a1f' : '#e5432d')))])),
    ]);
  } else if (!end) await run(el, [{ transform: at(from) }, { transform: at(from, 'scale(1.2)') }, { transform: at(from) }]);
  else if (e.kind === 'beam') {
    const dr = Math.sign(end[0] - from[0]), dc = Math.sign(end[1] - from[1]), n = Math.abs(end[0] - from[0]) + Math.abs(end[1] - from[1]);
    // The beam is a bar of one tile, stretched along its line from the drone.
    const bar = k => at([from[0] + dr * (.5 + k / 2), from[1] + dc * (.5 + k / 2)], dr ? `scale(1,${k})` : `scale(${k},1)`);
    await Promise.all([
      run(el, [{ transform: at(from) }, { transform: at([from[0] - dr * .15, from[1] - dc * .15], 'scale(1.15)'), offset: .35 }, { transform: at(from) }]),
      puff(dr ? 'beam up' : 'beam', from, [{ transform: bar(.05), opacity: 0 }, { transform: bar(.05), opacity: 1, offset: .25 }, { transform: bar(n - .4), opacity: 1, offset: .5 }, { transform: bar(n - .4), opacity: 1, offset: .8 }, { transform: bar(n - .4), opacity: 0 }], { easing: 'linear' }, '<i></i>'),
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
  if (u) return say(null, `${NAMES[u.kind]}: ${u.hp} health. ` + ({ box: 'Break it to win.', heater: 'Keep it working.', otter: u.side === 'net' ? `Its net needs ${u.net} cut${u.net > 1 ? 's' : ''} from animals next to it.` : 'Get it to the green row.', beam: 'Shoots in a line and hits the first thing in the way.', burst: 'Hits every tile around it.', ram: 'Charges in a line and pushes what it hits.' })[u.kind]);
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
  current = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), at: new Date().toISOString(), player: who, goal: s.goal, level: s.level, seed: s.seed, result, turns: s.turn, seconds: Math.round(log.ms / 1000), alive: animals(s).map(a => a.id).join(' '), wrong: log.wrong, undos: log.undos, tunnel: log.tunnel, behind: log.behind, team: s.team.join(' '), lift: log.lift, rubble: log.rubble, flame: log.flame, wave: log.wave, knock: log.knock, strikes: log.strikes, freed: log.freed || 0, hard: '', more: '', rules: RULES.version };
  save(current);
}
function save(rec) {
  const i = local.findIndex(x => x.id === rec.id), x = { ...rec, sent: false };
  if (i < 0) local.push(x); else local[i] = x;
  store('sbb-fights', local); push();
}
let pushing = false;
async function push() {
  if (!db || pushing) return; pushing = true;
  try {
    for (let x; x = local.find(f => !f.sent);) { const { sent, ...data } = x; await db.doc('fights/' + x.id).set(data); const now = local.find(f => f.id === x.id); if (now === x) x.sent = true; store('sbb-fights', local); }
  } catch {}
  pushing = false;
}
function finish() {
  record(s.status);
  const won = s.status === 'won';
  $('endT').textContent = won ? 'You won' : 'You lost';
  const next = Math.min(5, Math.max(1, s.level + (won ? 1 : -1)));
  $('endP').textContent = ({ won: { break: 'The signal box is broken.', rescue: 'Every otter is safe.', hold: 'The heater is still running.' }[s.goal], 'lost-team': 'All your animals had to retreat.', 'lost-time': 'You ran out of turns.', 'lost-heater': 'The heater was destroyed.', 'lost-otter': 'An otter had to retreat.' })[s.status] + ` ${s.turn} turn${s.turn === 1 ? '' : 's'}, ${clock(current.seconds)}. The next fight is level ${next}.`;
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
    ['Box wins', rate('break'), ''], ['Survivor rescues', rate('rescue'), ''], ['Survival wins', rate('hold'), ''],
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
function setPlayer(v) { who = v; store('sbb-who', v); if (!shown) startNext(); }

$('skill').addEventListener('click', () => {
  const u = byId(s, pick); if (!u || busy) return;
  shown = 1;
  if (!skillTargets(s, u).length) return say(null, SKILL[u.kind][1]);
  mode = 'skill'; draw();
});
$('undo').addEventListener('click', () => { const h = history.pop(); if (!h) return; const n = log.undos + 1, ms = log.ms, w = log.wrong; s = h.s; log = { ...h.log, undos: n, ms, wrong: w }; pick = mode = lifted = null; draw(); });
$('end').addEventListener('click', endTurn);
// The goal changes every fight. The level goes up after a win and down after a loss.
function startNext() {
  const done = mine().filter(x => x.result !== 'restarted'), prev = done.at(-1);
  const level = prev ? Math.min(5, Math.max(1, (Number(prev.level) || 2) + (prev.result === 'won' ? 1 : -1))) : 2;
  plan = [GOALS[done.length % GOALS.length], level, Math.floor(Math.random() * 1e9)];
  const saved = load('sbb-team-' + who, []);
  team = TEAM.filter(k => Array.isArray(saved) && saved.includes(k));
  if (!team.length || cost(team) > RULES.points) team = ['ferret', 'eagle', 'gorilla'];
  start(...plan, team);
  askTeam();
}

// The team screen opens before every new fight, once no other dialog is open. Closing it starts the fight.
let plan, team = [], about = null, teamDue = false;
function askTeam() {
  about = null; drawTeam();
  if ($('dTeam').open) return;
  teamDue = Boolean(document.querySelector('dialog[open]'));
  if (!teamDue) $('dTeam').showModal();
}
for (const k of TEAM) {
  const b = document.createElement('button'), n = RULES[k].size;
  b.dataset.v = k;
  b.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${ART[k]}</svg><b>${NAMES[k]}</b><small>${ELEMENT[k]}</small><span class="dots" role="img" aria-label="${n} point${n > 1 ? 's' : ''}">${'<i></i>'.repeat(n)}</span>`;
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
  name.textContent = NAMES[k] + ': '; li.append(name, ABOUT[k]); document.querySelector(`[data-animals="${TEAM.indexOf(k) < 3 ? 0 : 3}"]`).append(li);
}
function drawTeam() {
  const used = cost(team);
  $('tGoal').textContent = GOAL[plan[0]]; $('tLevel').textContent = 'Choose your team for level ' + plan[1]; $('tWho').textContent = who;
  for (const b of $('cards').children) { b.ariaPressed = String(team.includes(b.dataset.v)); b.classList.toggle('no', !team.includes(b.dataset.v) && RULES[b.dataset.v].size > RULES.points - used); }
  $('points').textContent = `${used} of ${RULES.points} points used`;
  $('bar').innerHTML = Array.from({ length: RULES.points }, (_, i) => `<i class="${i < used ? 'on' : ''}"></i>`).join('');
  const p = $('tAbout'); p.replaceChildren();
  if (about) { const b = document.createElement('b'); b.textContent = NAMES[about[0]] + ': '; p.append(about[1], b, ABOUT[about[0]]); }
  else p.textContent = 'Tap an animal to add it or take it out, and to see what it does. Bigger animals cost more points.';
  $('go').disabled = !team.length;
}
$('tWho').addEventListener('click', () => setPlayer(who === 'Player 1' ? 'Player 2' : 'Player 1'));
$('go').addEventListener('click', () => $('dTeam').close());
$('dTeam').addEventListener('cancel', e => { if (!team.length) e.preventDefault(); });
$('dTeam').addEventListener('close', () => {
  if (!team.length) return askTeam();
  store('sbb-team-' + who, team); start(...plan, team); intro();
});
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
$('again').addEventListener('click', () => { if (shown && s.status === 'playing') record('restarted'); start(s.goal, s.level, s.seed, s.team); });
$('next').addEventListener('click', () => $('dEnd').close());
$('dEnd').addEventListener('close', () => startNext());
// Long dialogs are split into pages, so nothing has to be scrolled to reach a button.
function openPages(id, last, page = 0) {
  const d = $(id), all = d.querySelectorAll('section'), back = d.querySelector('[data-back]'), next = d.querySelector('[data-next]');
  const show = n => {
    all.forEach((x, i) => { x.hidden = i !== n; });
    back.textContent = n ? 'Back' : 'Skip'; back.hidden = !n && last !== 'Play';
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
hot?.snapshot?.(() => busy || teamDue || $('dTeam').open || s.status !== 'playing' ? {} : { s, log, shown });
const boot = d => {
  if (d?.s?.status === 'playing' && d.s.team) { start(d.s.goal, d.s.level, d.s.seed, d.s.team); s = d.s; log = d.log; shown = d.shown; return draw(); }
  if (!mine().length) openPages('dHelp', 'Play');
  startNext();
};
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
window.claude?.use?.('db').then(x => {
  if (!x) return; db = x; push();
  db.collection('fights').onSnapshot(q => { remote = q.docs.map(d => ({ ...d.data(), id: d.id })); if ($('dRec').open) showRecords(); if ((teamDue || $('dTeam').open) && !mineLocal() && mine().length) startNext(); }, () => {});
}).catch(() => {});
}
