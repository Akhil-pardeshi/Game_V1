{
const $ = id => document.getElementById(id);
const NAMES = { ferret: 'Ferret', eagle: 'Eagle', gorilla: 'Gorilla', beam: 'Beam drone', burst: 'Burst drone', box: 'Signal box' };
const K = 'stroke="#0b1a20" stroke-width="3.5" stroke-linejoin="round"';
const eyes = (x, y, w) => `<path d="M${50 - x - w} ${y - 5}L${50 - x + w} ${y + 1}L${50 - x} ${y + 7}Z M${50 + x + w} ${y - 5}L${50 + x - w} ${y + 1}L${50 + x} ${y + 7}Z" fill="#ffcf33" stroke="#0b1a20" stroke-width="2"/>`;
const ART = {
  ferret: `<circle cx="24" cy="24" r="12" fill="#7a4526" ${K}/><circle cx="76" cy="24" r="12" fill="#7a4526" ${K}/><path d="M50 14C82 14 90 42 82 62C74 82 62 92 50 92C38 92 26 82 18 62C10 42 18 14 50 14Z" fill="#fff0d2" ${K}/><path d="M50 14C74 14 84 28 84 36L64 32L50 24L36 32L16 36C16 28 26 14 50 14Z" fill="#7a4526"/><path d="M16 42L46 48L42 64L22 62ZM84 42L54 48L58 64L78 62Z" fill="#35202a"/>${eyes(18, 53, 9)}<path d="M42 74H58L50 83Z" fill="#dc6470" ${K}/>`,
  eagle: `<path d="M8 40L2 78L28 70L50 94L72 70L98 78L92 40Z" fill="#5a3320" ${K}/><path d="M50 8C76 8 84 30 80 50L70 74H30L20 50C16 30 24 8 50 8Z" fill="#fffaf0" ${K}/><path d="M80 50L70 74H52L66 40Z" fill="#c9d3d6"/>${eyes(17, 40, 10)}<path d="M36 50H64L60 68L50 86L40 68Z" fill="#f2a51c" ${K}/><path d="M37 60H63" stroke="#0b1a20" stroke-width="3"/>`,
  gorilla: `<path d="M50 4C80 4 96 34 96 62C96 84 78 95 50 95C22 95 4 84 4 62C4 34 20 4 50 4Z" fill="#3b4654" ${K}/><path d="M50 4C80 4 96 34 96 62C96 84 78 95 50 95C72 80 78 40 50 4Z" fill="#273039"/><path d="M50 32C72 26 84 38 78 54C86 74 72 86 50 86C28 86 14 74 22 54C16 38 28 26 50 32Z" fill="#8c7a78" ${K}/>${eyes(16, 47, 10)}<path d="M40 63L46 60M60 63L54 60M34 75Q50 69 66 75" stroke="#0b1a20" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  beam: `<path d="M50 6L92 34V68L50 94L8 68V34Z" fill="#8c2a3a" ${K}/><path d="M50 6L92 34V68L50 94Z" fill="#651c30"/><circle cx="50" cy="50" r="21" fill="#f7ead0" ${K}/><circle cx="50" cy="50" r="10" fill="#e5432d" stroke="#0b1a20" stroke-width="3"/>`,
  burst: `<path d="M50 2L62 18L82 14L82 34L98 50L82 66L82 86L62 82L50 98L38 82L18 86L18 66L2 50L18 34L18 14L38 18Z" fill="#a5601c" ${K}/><circle cx="50" cy="50" r="27" fill="#5c2f1c" ${K}/><circle cx="39" cy="50" r="7" fill="#ffb52e"/><circle cx="61" cy="50" r="7" fill="#ffb52e"/>`,
  box: `<path d="M50 20V2M34 8Q50 -8 66 8" fill="none" stroke="#0b1a20" stroke-width="5"/><rect x="12" y="20" width="76" height="74" rx="8" fill="#5d3b8a" ${K}/><path d="M56 20H80Q88 20 88 28V86Q88 94 80 94H56Z" fill="#432767"/><path d="M26 58H38L45 38L55 78L62 58H74" fill="none" stroke="#ffcf33" stroke-width="6" stroke-linejoin="round"/>`,
};
const clone = x => JSON.parse(JSON.stringify(x));
const wait = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion:reduce)').matches ? ms / 2 : ms));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

let s, history, pick, mode, lifted, busy, log, shown, who = load('sbb-who', 'Player 1'), local = load('sbb-fights', []), remote = [], db = null, current = null;

function start(n) {
  s = newBattle(n); history = []; pick = mode = lifted = null; busy = false; current = null;
  log = { ms: 0, wrong: 0, undos: 0, tunnel: 0, behind: 0, lift: 0, rubble: 0, strikes: 0 }; shown = 0;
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
const els = {};
for (const id in ART) {
  const d = document.createElement('div');
  d.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${ART[id]}</svg><div class="hp"></div>`;
  $('units').append(d); els[id] = d;
}

function options() {
  const u = pick && byId(s, pick); if (!u || busy) return { move: {}, hit: [], aim: [] };
  if (lifted) return { move: {}, hit: [], aim: drops(s, u, byId(s, lifted)) };
  if (mode === 'skill') return { move: {}, hit: [], aim: skillTargets(s, u) };
  return { move: u.moved ? {} : reach(s, u), hit: u.acted ? [] : strikes(s, u), aim: [] };
}
function draw() {
  const o = options(), danger = {};
  if (s.status === 'playing') drones(s).forEach(d => threat(s, d).forEach(([r, c]) => {
    const u = unitAt(s, r, c), hit = !(d.id === 'burst' && u?.side === 'box');
    danger[r + ',' + c] = (danger[r + ',' + c] || 0) + (hit ? RULES[d.id].hit : 0);
  }));
  tiles.forEach((b, i) => {
    const r = Math.floor(i / COLS), c = i % COLS, k = r + ',' + c, u = unitAt(s, r, c), aim = o.aim.some(p => p[0] === r && p[1] === c);
    const wall = isWall(r, c), rub = rubbleAt(s, r, c) >= 0, hole = TUNNELS.some(t => t[0] === r && t[1] === c);
    b.className = 'tile' + ((r + c) % 2 ? ' odd' : '') + (wall ? ' wall' : '') + (rub ? ' rubble' : '') + (hole ? ' hole' : '') + (k in danger ? ' danger' : '') + (o.move[k] ? ' can' : '') + (aim ? ' aim' : '');
    b.innerHTML = o.move[k] || aim ? '<i></i>' : '';
    b.ariaLabel = `Row ${r + 1}, column ${c + 1}: ${u ? NAMES[u.id] + ', ' + u.hp + ' health' : wall ? 'wall' : rub ? 'rubble' : hole ? 'tunnel' : 'open'}${k in danger ? ', will be hit' : ''}${o.move[k] ? ', can move here' : ''}${aim ? ', skill target' : ''}`;
  });
  for (const u of s.units) {
    const d = els[u.id], t = o.hit.includes(u), n = t ? damage(byId(s, pick), u) : u.side !== 'foe' && u.hp > 0 ? danger[u.r + ',' + u.c] : 0;
    d.className = 'unit ' + u.side + (u.id === pick ? ' pick' : '') + (t ? ' target' : '') + (u.hp <= 0 ? ' down' : '') + (u.side === 'you' && u.moved && u.acted ? ' done' : '');
    d.style.transform = `translate(${u.c * 100}%,${u.r * 100}%)`;
    d.querySelector('.hp').innerHTML = Array.from({ length: u.id === 'box' ? RULES.boxHp : RULES[u.id].hp }, (_, i) => `<s class="${i < u.hp ? 'on' : ''}"></s>`).join('');
    d.querySelectorAll('.tag,.face').forEach(x => x.remove());
    if (n) d.insertAdjacentHTML('beforeend', `<span class="tag">−${n}</span>`);
    if (u.side === 'foe') d.insertAdjacentHTML('beforeend', `<span class="face" style="transform:rotate(${u.dir * 90}deg)"></span>`);
  }
  $('turn').textContent = `Turn ${s.turn} of ${RULES.turnLimit}`;
  const u = pick && byId(s, pick), names = { eagle: 'Lift', gorilla: 'Rubble' };
  $('skill').textContent = names[pick] || 'No skill';
  $('skill').disabled = busy || !u || u.acted || !names[pick] || (!mode && !skillTargets(s, u).length);
  $('skill').ariaPressed = String(mode === 'skill');
  $('undo').disabled = busy || !history.length; $('end').disabled = $('again').disabled = busy;
  say(u);
}
function say(u, text) {
  let name = '', t = text;
  if (!t) {
    if (busy) t = 'The drones are acting.';
    else if (!u) t = animals(s).every(a => a.moved && a.acted) ? 'Everyone has acted. End the turn.' : 'Tap one of your animals to see where it can go.';
    else {
      name = NAMES[u.id];
      if (lifted) t = `Choose where to drop the ${NAMES[lifted].toLowerCase()}.`;
      else if (mode === 'skill') t = u.id === 'eagle' ? 'Choose who to lift.' : 'Choose an empty tile to block, or a drone to hit.';
      else if (u.acted && u.moved) t = 'Done for this turn.';
      else t = [!u.moved && 'Tap a blue tile to move.', !u.acted && (strikes(s, u).length ? 'Tap a red target to attack.' : 'Get next to an enemy to attack.')].filter(Boolean).join(' ');
    }
  }
  $('say').textContent = '';
  if (name) { const b = document.createElement('b'); b.textContent = name + '  '; $('say').append(b); }
  $('say').append(t);
}
function doAct(a) {
  history.push(clone({ s, log }));
  const u = byId(s, a.id), out = act(s, a);
  for (const e of out) {
    if (e.type === 'move' && e.tunnel) log.tunnel++;
    if (e.type === 'strike') { log.strikes++; if (e.angle === 'back' && u.id === 'ferret') log.behind++; }
    if (e.type === 'lift') log.lift++;
    if (e.type === 'rubble') log.rubble++;
  }
  mode = lifted = null; if (u.moved && u.acted) pick = null;
  draw(); shake(out);
  if (s.status !== 'playing') finish();
}
function shake(out) {
  for (const e of out) if (e.type === 'hurt') { const d = els[e.id]; d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); }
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
    mode = null; if (!u) log.wrong++; if (!u || u.side !== 'you') return draw();
  }
  if (u && o.hit.includes(u)) return doAct({ type: 'strike', id: pick, target: u.id });
  if (u?.side === 'you') { pick = pick === u.id ? null : u.id; return draw(); }
  if (o.move[r + ',' + c]) return doAct({ type: 'move', id: pick, r, c });
  if (u) return say(null, u.id === 'box' ? `Signal box: ${u.hp} health. Break it to win.` : u.id === 'beam' ? `Beam drone: ${u.hp} health. Shoots in a line and hits the first thing in the way.` : `Burst drone: ${u.hp} health. Hits every tile around it.`);
  if (pick) { log.wrong++; draw(); }
}
async function endTurn() {
  if (busy || s.status !== 'playing') return;
  shown = 1; busy = true; pick = mode = lifted = null; history = []; draw();
  const mine = s;
  for (const d of drones(s)) {
    if (d.hp <= 0 || s.status !== 'playing') continue;
    const out = fire(s, d); draw(); shake(out); await wait(550);
    if (s !== mine) return;
  }
  if (s.status === 'playing') nextTurn(s);
  if (s.status === 'playing') for (const d of drones(s)) { droneMove(s, d); draw(); await wait(300); if (s !== mine) return; }
  busy = false; draw();
  if (s.status !== 'playing') finish();
}

// Records: kept on this phone, and shared through the page's database when it is available.
function record(result) {
  current = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), at: new Date().toISOString(), player: who, start: s.start, result, turns: s.turn, seconds: Math.round(log.ms / 1000), alive: animals(s).map(a => a.id).join(' '), wrong: log.wrong, undos: log.undos, tunnel: log.tunnel, behind: log.behind, lift: log.lift, rubble: log.rubble, strikes: log.strikes, hard: '', more: '', rules: 1 };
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
  const won = s.status.startsWith('won');
  $('endT').textContent = won ? 'You won' : 'You lost';
  $('endP').textContent = ({ 'won-box': 'The signal box is broken.', 'won-drones': 'Both drones are down.', 'lost-team': 'All three animals had to retreat.', 'lost-time': `The signal took over your team at the end of turn ${RULES.turnLimit}.` })[s.status] + ` ${s.turn} turn${s.turn === 1 ? '' : 's'}, ${clock(current.seconds)}.`;
  document.querySelectorAll('#qHard button,#qMore button').forEach(b => b.ariaPressed = 'false');
  setTimeout(() => { if (s.status !== 'playing' && !$('dEnd').open) $('dEnd').showModal(); }, 500);
}
const clock = n => `${Math.floor(n / 60)}:${String(Math.round(n % 60)).padStart(2, '0')}`;
const all = () => { const m = new Map(remote.map(x => [x.id, x])); local.forEach(({ sent, ...x }) => m.set(x.id, x)); return [...m.values()].sort((a, b) => String(a.at).localeCompare(String(b.at))); };
function showRecords() {
  const rows = all().filter(x => x.player === who), full = rows.filter(x => x.result !== 'restarted'), later = full.slice(3);
  const pct = (a, f) => a.length ? Math.round(a.filter(f).length / a.length * 100) + '%' : 'No data', mean = f => full.length ? full.reduce((n, x) => n + Number(f(x) || 0), 0) / full.length : null;
  const t = mean(x => x.seconds), w = mean(x => x.wrong);
  const data = [
    ['Finished fights', full.length, '10'],
    ['Average length', t === null ? 'No data' : clock(t), '3:00 to 5:00'],
    ['Wins after fight 3', pct(later, x => String(x.result).startsWith('won')), '50% to 80%'],
    ['Ferret tunnel or back hit', pct(full, x => x.tunnel || x.behind), 'Over 50%'],
    ['Eagle lift', pct(full, x => x.lift), 'Over 50%'],
    ['Gorilla rubble', pct(full, x => x.rubble), 'Over 50%'],
    ['Wrong taps per fight', w === null ? 'No data' : w.toFixed(1), 'Under 1'],
    ['Wants another fight', pct(full.filter(x => x.more), x => x.more === 'yes'), 'Yes'],
  ];
  $('stats').replaceChildren(...data.map(r => { const tr = document.createElement('tr'); r.forEach(v => { const td = document.createElement('td'); td.textContent = v; tr.append(td); }); return tr; }));
  document.querySelectorAll('#qWho button').forEach(b => b.ariaPressed = String(b.dataset.v === who));
  $('sync').textContent = db ? 'Records are saved with this page, so Claude can read them.' : 'Records are only on this phone right now. Use Copy records to share them.';
}
const choose = (box, f) => $(box).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $(box).querySelectorAll('button').forEach(x => x.ariaPressed = String(x === b)); f(b.dataset.v); });
choose('qHard', v => { if (current) { current.hard = v; save(current); } });
choose('qMore', v => { if (current) { current.more = v; save(current); } });
choose('qWho', v => { who = v; store('sbb-who', v); showRecords(); });

$('skill').addEventListener('click', () => { shown = 1; mode = mode ? null : 'skill'; lifted = null; draw(); });
$('undo').addEventListener('click', () => { const h = history.pop(); if (!h) return; const n = log.undos + 1, ms = log.ms, w = log.wrong; s = h.s; log = { ...h.log, undos: n, ms, wrong: w }; pick = mode = lifted = null; draw(); });
$('end').addEventListener('click', endTurn);
const nextStart = () => (all().filter(x => x.player === who).length) % STARTS.length;
$('again').addEventListener('click', () => { if (shown && s.status === 'playing') record('restarted'); start(s.start); });
$('next').addEventListener('click', () => $('dEnd').close());
$('dEnd').addEventListener('close', () => start(nextStart()));
$('help').addEventListener('click', () => $('dHelp').showModal());
$('recs').addEventListener('click', () => { showRecords(); $('dRec').showModal(); });
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
$('copy').addEventListener('click', async () => { const b = $('copy'); try { await navigator.clipboard.writeText(JSON.stringify(all())); b.textContent = 'Copied'; } catch { b.textContent = 'Copy failed'; } setTimeout(() => b.textContent = 'Copy records', 1500); });

const hot = window.claude?.hot;
hot?.snapshot?.(() => busy || s.status !== 'playing' ? {} : { s, log, shown });
const boot = d => { start(nextStart()); if (d?.s?.status === 'playing') { s = d.s; log = d.log; shown = d.shown; draw(); } else if (!local.length) $('dHelp').showModal(); };
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
window.claude?.use?.('db').then(x => {
  if (!x) return; db = x; push();
  db.collection('fights').onSnapshot(q => { remote = q.docs.map(d => ({ ...d.data(), id: d.id })); if ($('dRec').open) showRecords(); }, () => {});
}).catch(() => {});
}
