// The battle screen in the new style. engine.js holds the rules and is the same file as in hex-battle. This file only shows them.
// Battle.begin({ place, mode, team, wave, tips }) opens a fight of fights.js and resolves with { status } when the player goes on.
window.Battle = (() => {
const $ = id => document.getElementById('b-' + id), calm = matchMedia('(prefers-reduced-motion:reduce)');
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('dim3-' + k)) ?? d; } catch { return d; } }, store = (k, v) => { try { localStorage.setItem('dim3-' + k, JSON.stringify(v)); } catch {} };
const clone = x => JSON.parse(JSON.stringify(x));
const NAMES = { ferret: 'Ferret', eagle: 'Eagle', gorilla: 'Gorilla', armadillo: 'Armadillo', skunk: 'Skunk', otter: 'Otter', beam: 'Beam drone', burst: 'Burst drone', ram: 'Ram drone', heater: 'Stove', box: 'Signal box', beacon: 'Beacon' };
const LEVEL = { easy: 'Easy', normal: 'Normal', hard: 'Hard', expert: 'Expert' };
// The painted board of each fight. seed 14 and 124 also fix the drones, so the tips of the first two fights always fit.
const SEED = {ram:14,stove:124,pup:638,mast:1293,net:10058,mill:2774,box:3348,boss:4127,lost:5062,camp:5528,patrol:6181,tower:7030,last:7559};
const GOAL = { break: 'Break the signal box', rescue: 'Rescue survivors', clear: 'Beat the drones', boss: 'Beat the boss drone', hold: () => `Survive ${turnsOf(s)} rounds` }, goalName = () => s.setup.captive ? `Free the ${s.setup.captive}` : s.goal === 'clear' && turnsOf(s) === 12 ? 'Beat the drone' : typeof GOAL[s.goal] === 'string' ? GOAL[s.goal] : GOAL[s.goal]();
const AIM = {
  break: () => `Break the purple box before round ${turnsOf(s)} ends. More drones keep coming, so beating them does not win.`,
  rescue: () => s.setup.captive ? `Cut the ${s.setup.captive}${s.setup.otters > 1 ? ' and the otter' : ''} loose and bring ${s.setup.otters > 1 ? 'both' : 'it'} to the green tiles at the bottom before round ${turnsOf(s)} ends.` : `Cut ${s.setup.otters > 1 ? 'both otters' : 'the otter'} loose and get ${s.setup.otters > 1 ? 'them' : 'it'} to the green tiles at the bottom before round ${turnsOf(s)} ends.`,
  hold: () => `Keep the stove running until round ${turnsOf(s)} ends. The drones will go for it.`,
  clear: () => s.setup.start > 1 ? `Beat every drone before round ${turnsOf(s)} ends. No more will come.` : `Beat the drone before round ${turnsOf(s)} ends.`,
  boss: () => `Beat the boss before round ${turnsOf(s)} ends. Strikes on its front do only 1 damage.`,
};
const SIZE = .7; // characters are drawn at 70%, so the arrow, the health bar and the damage number each have their own place in a tile
const INK = '#1a0f0e';
let s, V = new Map(), history = [], pick = null, mode = null, lifted = null, busy = true, log, shown = 0, who = load('who', 'Player 1'), current = null, note = '', game = 0, job = null, coach = null, tip = null, open_ = false;

// ---- pictures
const pics = {}, pic = n => pics[n] ||= Object.assign(new Image(), { src: `art/${n}.webp` }), META = BATTLE_META, HERO = n => META[n] ? 'b-' + n : n;
const g = $('c').getContext('2d');
let S = 1, OX = 0, OY = 0, DPR = 1, wide = 0, tall = 0;
function size() {
  const css = getComputedStyle(document.documentElement), top = parseFloat(css.getPropertyValue('--top')), bot = parseFloat(css.getPropertyValue('--bot')), h = $('stage').clientHeight, w = innerWidth, side = w > h && h <= 560;
  const from = 122, to = 414; // the rows of the scene that hold tiles
  S = Math.min(w / 260, (h - top - bot) / (to - from)); const room = h - top - bot - (to - from) * S;
  wide = side ? w : Math.min(w, Math.max(260 * S, Math.min(w, 420))); tall = h; $('stage').style.width = wide + 'px'; if (!h) return;
  OX = side ? (w - 260 * S) / 2 - 60 : (wide - 260 * S) / 2; OY = top - from * S + room / 2;
  DPR = Math.min(devicePixelRatio || 1, 4 / S, 3); $('c').width = Math.round(wide * DPR); $('c').height = Math.round(h * DPR); $('c').dataset.view = [S, OX, OY].join(' '); if (s) skillButton();
}
// ---- places. A tile's centre in scene units, for any point between tiles too.
const spot = (r, c) => [130 + (c - 3) * 33.3, 267.6 + (r + c / 2 - 3.5) * 31.88], R = 22.2, FLAT = .829;
const near = (x, y) => CELLS.map(k => { const [a, b] = spot(...k), dx = Math.abs(x - a), dy = Math.abs(y - b) / FLAT; return [Math.max(dy, dx * .866 + dy * .5), k]; }).sort((a, b) => a[0] - b[0])[0];
const facing = (a, b) => { const x = b[1] - a[1], y = (b[0] + b[1] / 2) - (a[0] + a[1] / 2); let best = 0, v = -9; DIRS.forEach((d, i) => { const n = (x * d[1] * .75 + y * (d[0] + d[1] / 2)); if (n > v + 1e-9) { v = n; best = i; } }); return best; };

// ---- what each unit looks like right now. Animations change this, and sync() sets it back to the rules' state.
function sync(only) {
  for (const u of s.units) {
    if (only && u.id !== only) continue;
    let v = V.get(u.id); if (!v) V.set(u.id, v = { id: u.id, kind: u.kind, side: u.side, dir: 0, z: 0, big: 1, alpha: 1, shake: 0, born: Math.random() * 9 });
    [v.x, v.y] = spot(u.r, u.c); v.hp = u.hp; v.max = u.max; v.side = u.side; v.net = u.side === 'net' ? u.net : 0; v.gone = u.hp <= 0 || u.side === 'safe'; v.z = 0; v.big = 1; v.alpha = 1; v.walk = false; if (u.side === 'foe') v.dir = u.dir;
  }
}

// ---- drawing
function sheet(name, row, frame, x, y, k = 1) { const m = META[name], im = pic(HERO(name)); if (im.complete && im.naturalWidth) g.drawImage(im, (Math.floor(frame) % m.n) * m.w, (row % m.rows) * m.h, m.w, m.h, x - m.x / m.k * k, y - m.y / m.k * k, m.w / m.k * k, m.h / m.k * k); }
function oval(x, y, r, fill, line, w = 1, q = .62) { g.beginPath(); g.ellipse(x, y, Math.max(0, r), Math.max(0, r * q), 0, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } }
function word(t, x, y, size, fill, line = INK) { g.font = `italic 700 ${size}px Petch, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = size * .34; g.strokeStyle = line; g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y); }
function hex(p, k) { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.lineTo(p[0] + Math.cos(a) * R * k, p[1] + Math.sin(a) * R * k * FLAT); } g.closePath(); }
function edge(p, k, color, w) { hex(p, k); g.strokeStyle = INK; g.lineWidth = w + 1.4; g.stroke(); g.strokeStyle = color; g.lineWidth = w; g.stroke(); }
function star(x, y, r, a, b, n = 9, turn = 0) { for (const [k, c] of [[1, a], [.58, b]]) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const q = turn + i * Math.PI / n, l = r * k * (i % 2 ? .56 : 1); g.lineTo(x + Math.cos(q) * l, y + Math.sin(q) * l * .9); } g.closePath(); g.fillStyle = c; g.fill(); if (k === 1) { g.strokeStyle = INK; g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke(); } } }
function bar(x, y, hp, max, foe) {
  if (max > 8) { g.fillStyle = INK; g.beginPath(); g.roundRect(x - 15, y, 30, 5.4, 1.2); g.fill(); g.fillStyle = '#5a504b'; g.fillRect(x - 13.7, y + 1.2, 27.4, 3); g.fillStyle = foe ? '#f0441c' : '#b98cff'; g.fillRect(x - 13.7, y + 1.2, 27.4 * hp / max, 3); return; }
  const c = Math.min(4.4, 23 / max), w = max * c + 1.4; x -= w / 2; g.fillStyle = INK; g.beginPath(); g.roundRect(x, y, w, 4.8, 1.2); g.fill();
  for (let i = 0; i < max; i++) { g.fillStyle = i < hp ? (foe ? '#f0441c' : '#8bd645') : '#5a504b'; g.fillRect(x + 1.1 + i * c, y + 1.1, c - .7, 2.6); }
}
// Which way a drone faces: an arrow inside its own tile, at the edge it points to. Drawn on top of everybody.
function arrow(v) {
  const d = DIRS[v.dir], a = d[1] * 33.3, b = (d[0] + d[1] / 2) * 31.88;
  g.save(); g.translate(v.x + a * .43, v.y - v.z + b * .47); g.rotate(Math.atan2(b, a)); g.beginPath(); g.moveTo(5, 0); g.lineTo(-4.4, -5); g.lineTo(-1.8, 0); g.lineTo(-4.4, 5); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 3.4; g.stroke(); g.strokeStyle = '#fff3d6'; g.lineWidth = 1.4; g.stroke(); g.fillStyle = '#ff3d1a'; g.fill(); g.restore();
}
let hint = null; // what can be tapped now, worked out once per change
function refresh() { // call after every change of the state or the choice
  const o = options(), danger = {};
  if (s.status === 'playing') drones(s).forEach(d => threat(s, d).forEach(([r, c]) => { const u = unitAt(s, r, c); danger[r + ',' + c] = (danger[r + ',' + c] || 0) + (!u ? RULES[d.kind].hit + (d.power || 0) : harms(d, u) ? blow(s, d, u) : 0); }));
  hint = { o, danger }; tip = coach && !busy && s.status === 'playing' ? coach({ s, pick, mode, lifted, log }) : null; panel();
}
const tileOf = k => k.split(',').map(Number);
const useful = u => !u.acted && (strikes(s, u).length || skillTargets(s, u).length), ring = u => u.moved && u.acted ? 'done' : u.moved || (u.acted && u.kind !== 'otter') ? 'half' : 'ready';
const RING = { ready: '#8bea3f', half: '#ffc83d', done: '#8f8a86' };
let fx = [], tweens = [];
const BLUE = '#1e9bff', liftable = u => !busy && pick && byId(s, pick).kind === 'eagle' && (u.id === lifted || mode === 'skill' && !lifted && hint.o.aim.some(k => same(k, u.r, u.c))); // who gets a blue outline while Lift is on
function draw(now) {
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#6f6152'; g.fillRect(0, 0, wide, tall); g.translate(OX, OY); g.scale(S, S); g.imageSmoothingQuality = 'high';
  const img = n => { const i = pic(n); if (i.complete && i.naturalWidth) g.drawImage(i, 0, 0, 260, 560); };
  img('board-' + job.place);
  // A wide screen shows ground beside the painted board: mirror its top strip there, so no edge is visible.
  const ground = pic('board-' + job.place); if (OX > 0 && ground.complete && ground.naturalWidth) for (const side of [-1, 1]) for (let n = Math.floor(-OY / S / 132); n * 132 < (tall - OY) / S; n++) for (let m = 1; (m - 1) * 260 * S < OX; m++) {
    g.save(); g.translate(side < 0 ? (1 - m) * 260 : m * 260, n & 1 ? (n + 1) * 132 : n * 132); if (m & 1) { g.scale(-1, n & 1 ? -1 : 1); g.drawImage(ground, 0, 0, ground.naturalWidth, 132 / 560 * ground.naturalHeight, side < 0 ? 0 : -260, 0, 260, 132.3); } else { g.scale(1, n & 1 ? -1 : 1); g.drawImage(ground, 0, 0, ground.naturalWidth, 132 / 560 * ground.naturalHeight, side < 0 ? -260 : 0, 0, 260, 132.3); } g.restore(); }
  const { o, danger } = hint, me = pick && byId(s, pick);
  // marks on the ground
  // Transparent blue is every free tile you can choose: to move to, to drop a unit with Lift, or to block with Rubble.
  const open = busy ? new Set() : new Set([...Object.keys(o.move), ...o.aim.filter(k => !unitAt(s, ...k)).map(k => k.join())]);
  if (s.goal === 'rescue') for (const [r, c] of CELLS) if (isExit(r, c)) { const p = spot(r, c), y = p[1] + (calm.matches ? 0 : Math.sin(now * 4) * 1.5); hex(p, .9); g.fillStyle = 'rgba(60,200,60,.3)'; g.fill(); edge(p, .9, '#a6f26a', 1.6); if (!unitAt(s, r, c)) { g.beginPath(); g.moveTo(p[0] - 5, y - 3); g.lineTo(p[0], y + 3); g.lineTo(p[0] + 5, y - 3); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#eaffd0'; g.lineWidth = 2.4; g.stroke(); } }
  const green = mode === 'skill' && me?.kind === 'skunk', blue = p => { hex(p, .9); g.fillStyle = green ? 'rgba(110,190,30,.55)' : 'rgba(16,118,255,.6)'; g.fill(); edge(p, .9, '#d9fbff', 1.8); };
  for (const k of open) blue(spot(...tileOf(k)));
  for (const k in danger) {
    const p = spot(...tileOf(k)); const on = open.has(k); hex(p, on ? .8 : .9); if (!on) { g.fillStyle = 'rgba(214,34,18,.3)'; g.fill(); } g.save(); g.clip(); g.strokeStyle = on ? 'rgba(255,120,50,.85)' : 'rgba(255,214,80,.5)'; g.lineWidth = on ? 1.5 : 1.6; const slide = calm.matches ? 0 : now * 5 % 8;
    for (let i = -40; i < 40; i += 8) { g.beginPath(); g.moveTo(p[0] + i - 14 + slide, p[1] + 14); g.lineTo(p[0] + i + 14 + slide, p[1] - 14); g.stroke(); } g.restore();
    if (!on) { hex(p, .87); g.strokeStyle = '#ffe04a'; g.lineWidth = 1.5; g.stroke(); } // no dark outline: that belongs to the painted ground
  }
  if (!busy) for (const k of o.aim) { const p = spot(...k); const u = unitAt(s, ...k); if (u) edge(p, .86, liftable(u) ? BLUE : '#ffe48c', 2.4); }
  if (s.pad) { const p = spot(...s.pad), q = calm.matches ? 0 : now * 9 % 8; g.setLineDash([5, 3]); g.lineDashOffset = -q; oval(...p, 14, 'rgba(120,12,8,.35)', INK, 3.6); oval(...p, 14, 0, '#ff4a26', 2); g.setLineDash([]); const y = p[1] - 6 + (calm.matches ? 0 : Math.sin(now * 5) * 2); for (const d of [0, 6]) { g.beginPath(); g.moveTo(p[0] - 5, y + d - 3); g.lineTo(p[0], y + d + 2); g.lineTo(p[0] + 5, y + d - 3); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#ffd35c'; g.lineWidth = 2; g.stroke(); } }
  if (tip?.tiles && !busy) for (const k of tip.tiles) { const p = spot(...k), q = calm.matches ? 1 : 1 + Math.sin(now * 6) * .05; edge(p, .84 * q, '#ffffff', 2.6); }
  img('rock-' + job.place); if (s.dug) for (const k of s.dug) hole(spot(...k));
  const list = [...V.values()].filter(v => !v.gone || v.alpha < 1);
  // plates and facing arrows
  for (const v of list) {
    if (v.gone) continue; const u = byId(s, v.id); if (me && o.hit.includes(u)) edge(spot(u.r, u.c), .88, '#ffe04a', 2.4); if (['home', 'box', 'net'].includes(v.side)) continue; const chosen = v.id === pick, col = v.side === 'foe' ? '#ff4a26' : RING[ring(u)];

    if (chosen) edge([v.x, v.y], .88, '#ffffff', 2.4);
    oval(v.x, v.y + 3, 12, v.side === 'foe' ? 'rgba(130,16,10,.6)' : 'rgba(10,60,70,.55)', INK, chosen ? 4.6 : 3.2); oval(v.x, v.y + 3, 12, 0, col, chosen ? 2.8 : 1.8);
    if (chosen && !calm.matches) oval(v.x, v.y + 3, 14.4 + Math.sin(now * 5), 0, '#ffffff', 1.2);
  }
  for (const [r, c] of s.rubble) list.push({ rub: 1, x: spot(r, c)[0], y: spot(r, c)[1], row: (r + c) & 1 });
  list.sort((a, b) => (a.front || 0) - (b.front || 0) || a.y - b.y);
  for (const v of list) {
    if (v.rub) { sheet('rubble', v.row, 0, v.x, v.y + 7); continue; }
    const t = calm.matches ? 0 : now + v.born, sh = v.shake > 0 ? Math.sin(now * 70) * 2.4 * v.shake : 0, x = v.x + sh, y = v.y, k = v.big * SIZE; if (v.id === lifted) v.z = 6 + (calm.matches ? 0 : Math.sin(now * 5) * 1.5); g.globalAlpha = Math.max(0, v.alpha);
    g.fillStyle = 'rgba(24,14,30,.4)'; g.beginPath(); g.ellipse(v.x, v.y + 3, Math.max(3, 8 - v.z / 7), Math.max(1.5, 4 - v.z / 14), 0, 0, 7); g.fill();
    const body = () => {
      if (v.kind === 'heater') sheet('stove', 0, 0, x, y + 6, k);
      else if (v.kind === 'box') sheet('signal', 0, 0, x, y + 6, k);
      else if (v.kind === 'eagle') sheet('eagle', v.dir, t * 10, x, y + 12 - v.z, k);
      else if (v.kind === 'beacon') sheet('beacon', v.dir, t * 5, x, y + 8 - v.z, k);
      else if (v.side === 'foe') sheet(v.kind, v.dir, t * 5, x, y + 6 - v.z, k);
      else sheet(v.kind + (v.walk ? '-walk' : '-idle'), v.dir, t * (v.walk ? 16 : 4), x, y + 6 - v.z, k);
    };
    if (liftable(byId(s, v.id))) { g.save(); g.shadowColor = BLUE; for (let i = 0; i < 8; i++) { g.shadowOffsetX = Math.cos(i * Math.PI / 4) * 1.5 * S * DPR; g.shadowOffsetY = Math.sin(i * Math.PI / 4) * 1.5 * S * DPR; body(); } g.restore(); }
    if (v.ball !== undefined) ball(x, y - 5, 9.5, v.ball); else body(); if (byId(s, v.id).dazed && !v.quiet) fumes(x, y - 9, now + v.born); if (v.net) mesh(x, y - (v.kind === 'gorilla' ? 5 : 3), v.kind === 'gorilla' ? 15 : 12);
    g.globalAlpha = 1;
  }
  // Labels go over everybody: health across the feet, the arrow at the tile's edge, damage in the upper right corner.
  for (const v of list) {
    if (v.rub || v.gone || v.quiet) continue; const u = byId(s, v.id); if (v.net) { word(v.net, v.x + 11, v.y + 9, 12, '#ffffff'); if (!busy && me && o.hit.includes(u)) word('cut', v.x, v.y - 15, 10, '#ffc83d'); continue; } bar(v.x, v.y + (v.kind === 'beacon' ? 9 : 6.6) - v.z, v.hp, v.max, v.side === 'foe');
    if (v.side === 'foe') arrow(v);
    if (busy) continue;
    const label = (n, ...c) => word('−' + n, v.x + (v.side === 'foe' && v.dir === 1 ? -11 : 11), v.y - 6, 12, ...c);
    if (me && o.hit.includes(u)) label(damage(me, u), '#ffc83d');
    else if (['you', 'home'].includes(v.side)) { const n = danger[u.r + ',' + u.c]; if (n) label(n, '#d3200a', '#fff3d6'); }
  }
  if (tip?.tiles && !busy) for (const k of tip.tiles) { const p = spot(...k), y = p[1] - (unitAt(s, ...k) ? 27 : 13) + (calm.matches ? 0 : Math.abs(Math.sin(now * 4)) * -5); g.beginPath(); g.moveTo(p[0] - 6, y - 7); g.lineTo(p[0] + 6, y - 7); g.lineTo(p[0], y + 2); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.fillStyle = '#ffffff'; g.fill(); }
  fx = fx.filter(f => { const k = (now - f.at) / f.ms; if (k >= 1) return false; if (k >= 0) { g.save(); f.draw(Math.max(0, k)); g.restore(); } return true; });
}
function mesh(x, y, q) { // the net over somebody who is caught
  const p = new Path2D(); p.ellipse(x, y, q, q * 1.02, 0, 0, 7); g.save(); g.clip(p);
  for (const [c, l] of [[INK, 1.5], ['#e9ddbd', .8]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); for (let i = -2; i < 3; i++) { const u = x + i * q * .78; g.moveTo(u - q, y - q); g.lineTo(u + q, y + q); g.moveTo(u + q, y - q); g.lineTo(u - q, y + q); } g.stroke(); } g.restore();
  for (const [c, l] of [[INK, 3.4], ['#e9ddbd', 1.6]]) { g.strokeStyle = c; g.lineWidth = l; g.stroke(p); }
}
function hole(p) { oval(p[0], p[1] + 3, 13.5, '#8b6a47', INK, 1.6); oval(p[0], p[1] + 3.6, 9.6, '#22140f', INK, 1); } // one end of the ferret's tunnel
function ball(x, y, q, turn) { oval(x, y, q, '#b98a5a', INK, 2, 1); g.save(); g.translate(x, y); g.rotate(turn); for (const a of [-.55, 0, .55]) { g.beginPath(); g.ellipse(0, 0, q * Math.abs(a) + 1, q * .94, 0, a < 0 ? Math.PI / 2 : -Math.PI / 2, a < 0 ? Math.PI * 1.5 : Math.PI / 2); g.strokeStyle = '#6d4a2c'; g.lineWidth = 1.7; g.stroke(); } oval(-q * .35, -q * .4, q * .24, '#e8c79a', 0, 1, 1); g.restore(); }
function fumes(x, y, t) { for (let i = 0; i < 5; i++) { const a = i * 1.26 + (calm.matches ? 0 : t * .9), q = 1 + Math.sin(a * 2 + i) * .15; oval(x + Math.cos(a) * 10, y + Math.sin(a) * 6.5, 4.8 * q, 'rgba(182,217,74,.5)', 'rgba(60,84,16,.6)', 1, .86); } }
const clockNow = () => performance.now() / 1000; let lastDraw = 0;
function loop() {
  const now = clockNow(); tweens = tweens.filter(t => { const k = Math.min(1, (now - t.at) / t.ms); t.f(k); if (k < 1) return true; t.done(); return false; });
  for (const v of V.values()) v.shake = Math.max(0, v.shake - (now - lastDraw) * 3.4); // fades in about 0.3 s
  if (open_ && !document.hidden && hint) draw(now); lastDraw = now; requestAnimationFrame(loop);
}
// ---- small animation tools
const tween = (ms, f) => calm.matches ? (f(1), Promise.resolve()) : new Promise(done => tweens.push({ at: clockNow(), ms: ms / 1000, f, done }));
const wait = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms));
const effect = (ms, draw, delay = 0) => { if (!calm.matches) fx.push({ at: clockNow() + delay / 1000, ms: ms / 1000, draw }); };
const mix = (a, b, k) => a + (b - a) * k, ease = k => k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2, part = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a)));
const place = (v, a, b, k) => { v.x = mix(a[0], b[0], k); v.y = mix(a[1], b[1], k); };
const boom = (p, r = 17, a = '#ff8a1f', delay = 0, z = 6) => effect(340, k => { g.globalAlpha = 1 - part(k, .6, 1); star(p[0], p[1] - z, r * (.4 + .7 * Math.sqrt(k)), a, '#fff0b0', 9, k); }, delay);
const dust = p => effect(420, k => { g.globalAlpha = 1 - k; for (let i = 0; i < 6; i++) { const a = i * 1.05; oval(p[0] + Math.cos(a) * (6 + k * 16), p[1] + 4 + Math.sin(a) * (4 + k * 8) - k * 5, 5.5 * (1 - k * .4), '#f1dfb8', INK, 1, 1); } });
const slash = (p, color) => effect(280, k => { g.translate(p[0], p[1] - 6); g.rotate(-.5); g.scale(.8, .8); g.globalAlpha = 1 - part(k, .55, 1); for (const x of [-9, 0, 9]) { const l = 20 * part(k, 0, .4); g.beginPath(); g.moveTo(x - 2, -18); g.quadraticCurveTo(x + 7, -18 + l, x, -18 + l * 1.9); g.quadraticCurveTo(x + 1, -18 + l * .8, x - 2, -18); g.fillStyle = color; g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(); g.fill(); } });
const TIME = 500; // every attack takes half a second

const rise = (p, t, c = '#ffc83d') => effect(800, k => { g.globalAlpha = 1 - part(k, .7, 1); word(t, p[0], p[1] - 16 - 16 * Math.sqrt(k), 14, c); });
function impact(out) { // the moment a hit lands: health drops and numbers rise
  for (const e of out) if (e.type === 'turn') { const u = byId(s, e.id), p = spot(u.r, u.c); V.get(e.id).dir = u.dir; effect(520, k => { g.globalAlpha = .75 * (1 - k); for (let i = 0; i < 6; i++) { const a = i * 1.05 + k; oval(p[0] + Math.cos(a) * (5 + k * 12), p[1] - 8 + Math.sin(a) * (4 + k * 8), 6, '#b6d94a', INK, 1, 1); } }); }
    else if (e.type === 'cut') { const v = V.get(e.target), u = byId(s, e.target), p = spot(u.r, u.c); v.shake = 1; v.net = e.open ? 0 : u.net; if (e.open) { boom(p, 20, '#e9ddbd'); rise(p, 'Free!'); } }
    else if (e.type === 'hurt') {
    const u = byId(s, e.id), v = V.get(e.id), p = spot(u.r, u.c); v.hp = u.hp; v.shake = 1;
    effect(800, k => { g.globalAlpha = 1 - part(k, .7, 1); word('−' + e.n, p[0], p[1] - 16 - 16 * Math.sqrt(k), 17, u.side === 'foe' ? '#ffc83d' : '#ff4a26', u.side === 'foe' ? INK : '#fff3d6'); });
    if (e.down) { boom(p, 24, '#ff5a1f'); dust(p); v.alpha = .99; tween(260, k => { v.alpha = 1 - k; v.big = 1 + k * .3; }).then(() => { v.gone = true; v.alpha = 1; }); }
  }
  refresh();
}
async function play(out) {
  const e = out[0], u = byId(s, e.id), v = V.get(e.id), here = spot(u.r, u.c);
  if (e.type === 'move') {
    const way = e.route, n = way.length - 1, fly = u.kind === 'eagle'; v.walk = true;
    await tween(Math.max(260, 135 * n), k => {
      const i = Math.min(n - 1, Math.floor(k * n)), q = k * n - i, a = way[i], b = way[i + 1]; v.dir = facing(a, b);
      if (steps(b[0] - a[0], b[1] - a[1]) > 1) { [v.x, v.y] = q < .5 ? spot(...a) : spot(...b); v.big = q < .5 ? 1 - q * 1.9 : (q - .5) * 1.9 + .05; } // in at one tunnel, out at the other
      else { place(v, spot(...a), spot(...b), q); v.big = 1; v.z = fly ? Math.sin(k * Math.PI) * 17 : Math.abs(Math.sin(q * Math.PI)) * 2; }
    });
  if (u.side === 'safe') { const p = spot(...u.exit); v.gone = true; boom(p, 18, '#8bd645'); rise(p, 'Safe!', '#a6f26a'); await wait(350); }
  } else if (e.type === 'strike' || e.type === 'cut') {
    const t = byId(s, e.target), p = spot(t.r, t.c), heavy_ = u.kind === 'gorilla'; v.dir = facing([u.r, u.c], [t.r, t.c]); v.front = 1; let done = false;
    await tween(TIME, k => {
      const q = k < .28 ? -.2 * ease(part(k, 0, .28)) : k < .45 ? mix(-.2, .55, part(k, .28, .45)) : k < .6 ? .55 : .55 * (1 - ease(part(k, .6, 1))); place(v, here, p, q); v.z = Math.sin(part(k, .2, .6) * Math.PI) * 7; v.big = 1 + (heavy_ ? .16 : .08) * Math.sin(k * Math.PI);
      if (k >= .45 && !done) { done = true; impact(out); heavy_ ? boom(p, 22, '#ffcf33') : slash(p, '#ffffff'); if (heavy_) jolt(4); }
    }); v.front = 0;
  } else if (e.type === 'lift') {
    const t = V.get(e.target), a = spot(...e.from), b = spot(...e.to); v.front = 1; t.front = 1; t.quiet = true; v.dir = facing([u.r, u.c], e.from); let turned = false;
    await tween(TIME * 1.5, k => {
      if (k < .25) { place(v, here, a, ease(k / .25)); v.z = 20 * (k / .25); }
      else if (k < .7) { if (!turned) { turned = true; v.dir = facing(e.from, e.to[0] === e.from[0] && e.to[1] === e.from[1] ? [u.r, u.c] : e.to); } const q = ease(part(k, .25, .7)), h = Math.sin(part(k, .25, .7) * Math.PI) * 16; place(v, a, b, q); place(t, a, b, q); v.z = 20 + h; t.z = h; }
      else { place(v, b, here, ease(part(k, .7, 1))); place(t, b, b, 1); t.z = 0; v.z = 20 * (1 - part(k, .7, 1)); if (t.quiet) { t.quiet = false; dust(b); } }
    }); t.quiet = false; v.front = t.front = 0; { const q = byId(s, e.target); if (q.side === 'safe') { t.gone = true; boom(b, 18, '#8bd645'); rise(b, 'Safe!', '#a6f26a'); await wait(300); } }
  } else if (e.type === 'rubble') {
    const b = spot(...e.to), hit = out.length > 1; v.dir = facing([u.r, u.c], e.to); if (!hit) s.rubble.pop(); // hold the pile back until it lands
    await tween(TIME * .4, k => { v.big = 1 + .14 * Math.sin(k * Math.PI); v.z = Math.sin(k * Math.PI) * 5; });
    effect(TIME * .6, k => { const x = mix(here[0], b[0], k), y = mix(here[1] - 30, b[1], k) - Math.sin(k * Math.PI) * 34; g.translate(x, y); g.rotate(k * 6); star(0, 0, 9, '#b9936c', '#e6c79a', 4); });
    await wait(TIME * .6); if (!hit) s.rubble.push(e.to); impact(out); dust(b); if (hit) boom(b, 18, '#ffcf33');
    await pushed(out); await wait(120);
  } else if (e.type === 'dig') {
    const a = spot(...e.from), b = spot(...e.to); v.dir = facing(e.from, e.to); const two = s.dug; s.dug = [e.from]; dust(a);
    await tween(330, k => { v.big = 1 - .95 * ease(k); v.z = Math.sin(k * 20) * 1.2; }); dust(a); v.alpha = 0;
    const mid = [0, 1, 2].map(i => [mix(a[0], b[0], (i + 1) / 4), mix(a[1], b[1], (i + 1) / 4)]); mid.forEach((p, i) => effect(260, k => { g.globalAlpha = 1 - k; oval(p[0], p[1] - 8, 5 + 6 * k, '#d9bd92', INK, 1, .8); }, i * 110)); await wait(360);
    s.dug = two; dust(b); [v.x, v.y] = b; v.alpha = 1; await tween(260, k => { v.big = .05 + .95 * ease(k); v.z = Math.sin(k * Math.PI) * 8; });
  } else if (e.type === 'roll') {
    const a = spot(...e.from), b = spot(...e.to), t = e.target && byId(s, e.target), n = steps(e.to[0] - e.from[0], e.to[1] - e.from[1]), hit = t && V.get(t.id), h = hit && [mix(b[0], hit.x, .45), mix(b[1], hit.y, .45)]; v.front = 1; v.dir = facing(e.from, t ? [e.to[0] * 2 - e.from[0], e.to[1] * 2 - e.from[1]] : e.to); if (t && !n) v.dir = facing(e.to, [t.r, t.c]);
    const way = b[0] < a[0] || (b[0] === a[0] && hit && hit.x < a[0]) ? -1 : 1; v.ball = 0; await tween(140 + 110 * n, k => { place(v, a, h || b, k); v.ball = way * k * (3 + n * 2.6); v.z = 0; });
    if (t) { impact(out); boom([hit.x, hit.y], 18, '#ffcf33'); jolt(3); await Promise.all([pushed(out), tween(190, k => { place(v, h, b, ease(k)); v.ball -= way * .1; })]); } dust(b); delete v.ball; v.front = 0; await wait(80);
  } else if (e.type === 'spray') {
    const mid = spot(...e.tiles[0]); v.dir = (facing([u.r, u.c], e.tiles[0]) + 3) % 6; const hit = e.hit.map(id => byId(s, id)); hit.forEach(x => delete x.dazed); // it turns its back first
    await tween(170, k => { v.z = Math.sin(k * Math.PI) * 5; });
    for (const k_ of e.tiles) { const b = spot(...k_); for (let i = 0; i < 7; i++) effect(620, k => { const q = Math.min(1, k * 2.2), a = i * .9; g.globalAlpha = .85 * (1 - part(k, .6, 1)); oval(mix(here[0], b[0], ease(q)) + Math.cos(a) * 12 * k, mix(here[1], b[1], ease(q)) - 8 + Math.sin(a) * 9 * k, 4 + 6 * k, '#b6d94a', INK, 1, .86); }, i * 22); }
    await wait(330); hit.forEach(x => { x.dazed = true; V.get(x.id).shake = 1; rise(spot(x.r, x.c), 'No attack', '#d8f26a'); }); refresh(); await wait(360); v.dir = facing([u.r, u.c], e.tiles[0]);
  } else if (e.type === 'idle') {
    const b = spot(u.r, u.c); v.shake = 1; for (let i = 0; i < 4; i++) effect(420, k => { g.globalAlpha = 1 - k; oval(b[0] - 9 + i * 6, b[1] - 12 - k * 16, 4 + 3 * k, '#b6d94a', INK, 1, .86); }, i * 60); await wait(380);
  } else if (e.type === 'fire') {
    await shot(e, out, v); const n = out.find(x => x.type === 'knock');
    if (n) { const a = V.get(n.id), b = V.get(n.target); log.knock++; dust(spot(...n.from)); await tween(280, k => { a.z = Math.sin(k * Math.PI) * 14; place(b, spot(...n.from), spot(...n.to), ease(k)); }); }
  }
  sync(); refresh();
}
async function pushed(out) { const n = out.find(x => x.type === 'push'); if (!n) return; dust(spot(...n.from)); await tween(240, k => place(V.get(n.id), spot(...n.from), spot(...n.to), ease(k))); }
let shook = 0; const jolt = n => { if (calm.matches || clockNow() - shook < .1) return; shook = clockNow(); $('c').animate([{ transform: 'none' }, { transform: `translate(${n}px,${-n / 2}px)` }, { transform: `translate(${-n}px,${n / 2}px)` }, { transform: 'none' }], 180); };
const ray = (a, to) => effect(TIME * .55, k => { const q = part(k, 0, .3), b = [mix(a[0], to[0], q), mix(a[1], to[1] - 6, q)], w = k > .65 ? 1 - part(k, .65, 1) : 1; g.lineCap = 'round'; for (const [c, t] of [[INK, 9], ['#f0441c', 7], ['#ff9a2e', 4.6], ['#fff6d0', 2]]) { g.strokeStyle = c; g.lineWidth = t * w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } }, TIME * .42);
async function shot(e, out, v) {
  const from = spot(...e.from), end = e.tiles.at(-1), d = byId(s, e.id); v.front = 1; [v.x, v.y] = from;
  if (e.blast) {
    let done = false;
    await tween(TIME, k => { v.big = k < .35 ? 1 - .3 * ease(k / .35) : k < .5 ? mix(.7, 1.35, part(k, .35, .5)) : mix(1.35, 1, part(k, .5, 1));
      if (k >= .4 && !done) { done = true; impact(out); jolt(4); effect(330, q => { g.globalAlpha = 1 - part(q, .5, 1); oval(from[0], from[1], 14 + 34 * Math.sqrt(q), 'rgba(255,150,40,.35)', '#fff0b0', 4 * (1 - q) + 1, FLAT); }); e.tiles.forEach((t, i) => boom(spot(...t), 14, i % 2 ? '#ff8a1f' : '#f0441c', i * 12, 4)); } });
  } else if (e.kind === 'beacon') {
    let done = false;
    for (const l of e.lines) if (l.length) { const to = spot(...l.at(-1)), n = Math.hypot(to[0] - from[0], to[1] - from[1]), a = [from[0] + (to[0] - from[0]) / n * 12, from[1] - 8 + (to[1] - from[1]) / n * 9]; ray(a, to); effect(TIME * .4, k => star(a[0], a[1], 3 + 8 * k, '#ff8a1f', '#fff0b0', 7, k * 3)); }
    await tween(TIME, k => { v.big = 1 + .12 * Math.sin(k * Math.PI); if (k >= .55 && !done) { done = true; impact(out); e.lines.forEach(l => l.length && boom(spot(...l.at(-1)), 14, '#f0441c')); jolt(4); } });
  } else if (!end) await tween(TIME * .6, k => { v.big = 1 + .15 * Math.sin(k * Math.PI); });
  else if (e.kind === 'beam') {
    const to = spot(...end), dir = DIRS[d.dir], back = [from[0] - dir[1] * 5, from[1] - (dir[0] + dir[1] / 2) * 5], l = Math.hypot(to[0] - from[0], to[1] - from[1]), ux = (to[0] - from[0]) / l, uy = (to[1] - from[1]) / l, a = [from[0] + ux * 9, from[1] - 8 + uy * 7]; let done = false;
    effect(TIME * .45, k => { const r = 3 + 8 * k; star(a[0], a[1], r, '#ff8a1f', '#fff0b0', 7, k * 3); });
    ray(a, to);
    await tween(TIME, k => { place(v, from, back, Math.sin(part(k, .38, .8) * Math.PI)); if (k >= .55 && !done) { done = true; impact(out); boom(to, 15, '#f0441c'); if (out.length > 1) jolt(3); } });
  } else {
    const stop = spot(...e.stop), to = spot(...end), full = e.stop[0] === end[0] && e.stop[1] === end[1], hit = full ? stop : [mix(from[0], to[0], 1) - Math.sign(to[0] - from[0]) * 14, to[1] - Math.sign(to[1] - from[1]) * 14], l = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1, back = [from[0] - (to[0] - from[0]) / l * 9, from[1] - (to[1] - from[1]) / l * 9]; let done = false;
    await tween(TIME, k => {
      if (k < .28) place(v, from, back, ease(k / .28)); else if (k < .55) place(v, back, hit, part(k, .28, .55) ** 2); else place(v, hit, stop, ease(part(k, .55, 1)));
      if (k >= .55 && !done) { done = true; const push = e.push && V.get(e.push.id); impact(out); if (out.length > 1) { boom(to, 18, '#ffcf33'); jolt(4); } dust(hit); if (push) tween(200, q => place(push, spot(...e.push.from), spot(...e.push.to), ease(q))); }
    });
  }
  v.front = 0;
}

// ---- what the player can do. The same steps as in hex-battle/game.js.
function options() {
  const u = pick && byId(s, pick); if (!u || busy) return { move: {}, hit: [], aim: [] };
  if (lifted) return { move: {}, hit: [], aim: drops(s, u, byId(s, lifted)) };
  if (mode === 'skill') return { move: {}, hit: [], aim: skillTargets(s, u) };
  return { move: u.moved ? {} : reach(s, u), hit: u.acted ? [] : strikes(s, u), aim: [] };
}
// Button, what it says when nobody is in reach, and what to tap after it. Some depend on the upgrades.
const SKILL = {
  eagle: u => ['Lift', level(s, u) > 1 ? 'Move next to a drone or a friend to lift it.' : 'Move next to a drone or a small friend to lift it.', 'Tap someone outlined in blue to lift them'],
  gorilla: () => ['Rubble', 'There is no clear tile or drone in a straight line from here.', 'Choose a tile to block or a drone to hit'],
  ferret: () => ['Dig', 'Move next to a wall with free ground behind it to dig.', 'Choose where to come out'],
  armadillo: () => ['Roll', 'There is no room to roll from here.', 'Choose a tile to roll to or a drone to hit'],
  skunk: u => [level(s, u) > 1 ? 'Cloud' : 'Spray', s.turn < (u.ready || 0) ? `The spray rests until round ${u.ready}.` : 'No drone is within 2 tiles.', level(s, u) > 1 ? 'Choose the middle of the cloud. It also covers the tile on each side' : 'Choose a drone to stop'],
}, skill = u => SKILL[u.kind](u);
const ABOUT = { heater: 'Keep it running.', box: 'Break it to win.', beacon: 'Strikes on its front do 1. On odd rounds it fires 3 beams, and on even rounds it hits all 6 tiles around it.', otter: 'Get it to the green tiles.', gorilla: 'Get it to the green tiles.', beam: 'Shoots in a line and hits the first thing in the way.', burst: 'Hits all 6 tiles around it.', ram: 'Charges in a line and pushes what it hits.' };
function panel() {
  const L = s.units.filter(u => ['you', 'net', 'safe', 'home', 'box'].includes(u.side) || u.kind === 'beacon');
  L.forEach((u, i) => { let b = $('cards').children[i]; if (!b) { b = document.createElement('button'); b.innerHTML = `<i class="f-${{ heater: 'stove', box: 'signal' }[u.kind] || u.kind}"></i><b></b>`; b.addEventListener('click', () => { const x = byId(s, u.id); if (busy || s.status !== 'playing' || x.side === 'safe') return; x.side === 'you' ? choose(x.id) : tap(x.r, x.c); }); $('cards').append(b); }
    b.className = 'card ' + (u.side === 'safe' ? 'safe' : u.side === 'net' ? 'net' : u.side !== 'you' ? 'goal ' + u.kind : u.hp <= 0 ? 'out' : ring(u) + (u.id === pick ? ' pick' : '')); b.lastChild.innerHTML = u.max > 8 ? `<s style="background:linear-gradient(90deg,var(--bar,#8bd645) ${u.hp / u.max * 100}%,#4a4340 0)"></s>` : Array.from({ length: u.max }, (_, k) => `<s class="${k < u.hp ? 'on' : ''}"></s>`).join(''); b.dataset.up = level(s, u) || ''; b.ariaLabel = `${NAMES[u.kind]}, ${level(s, u) ? `upgrade level ${level(s, u)}, ` : ''}${u.side === 'safe' ? 'safe' : u.side === 'net' ? 'in a net' : `${u.hp} of ${u.max} health`}`; });
  $('round').textContent = `Round ${s.turn} of ${turnsOf(s)}, ${LEVEL[job.mode]}`; for (const k of ['undo', 'end']) $(k).classList.toggle('tipped', tip?.button === k);
  $('undo').disabled = Boolean(busy) || !history.length; $('end').disabled = $('again').disabled = $('leave').disabled = Boolean(busy);
  $('end').classList.toggle('glow', !busy && animals(s).every(a => a.moved && a.acted)); say(); skillButton();
}
function say() {
  const u = pick && byId(s, pick), p = $('say').firstChild; let name = '', t = note; $('say').classList.toggle('tip', !t && Boolean(tip)); if (!t && tip) t = tip.text;
  if (!t) {
    if (busy) t = busy === 'foe' ? 'The drones are acting.' : busy === 'intro' ? AIM[s.goal]() : '';
    else if (!u) t = animals(s).every(a => a.moved && a.acted) ? 'Everyone has finished. End the turn.' : s.turn > 1 ? 'Green rings have a move and an action left. Yellow rings have one left.' : AIM[s.goal]();
    else { name = NAMES[u.kind] + ' ';
      if (lifted) t = `Choose where to drop the ${NAMES[byId(s, lifted).kind].toLowerCase()}.`; else if (mode === 'skill') t = `${skill(u)[2]}, or tap the ${NAMES[u.kind].toLowerCase()} to go back.`; else if (u.moved && u.acted) t = 'Done for this turn.';
      else t = [!u.moved ? 'Tap a blue tile to move.' : 'Moved.', u.kind === 'otter' ? 'Bring it to the green tiles.' : u.acted ? 'Action used.' : strikes(s, u).some(x => x.side === 'net') ? 'Tap the net to cut it.' : strikes(s, u).length ? 'Tap a gold edged target to attack.' : useful(u) ? 'Its skill is ready.' : 'Get next to an enemy to attack.'].join(' '); }
  }
  p.textContent = ''; if (name) { const b = document.createElement('b'); b.textContent = name; p.append(b); } p.append(t);
}
function skillButton() {
  const b = $('skill'), u = pick && byId(s, pick), on = u && skillOf(s, u) && !u.dug && !busy && !mode && !lifted && !u.acted && s.status === 'playing'; b.hidden = !on || (!skillTargets(s, u).length && Boolean(tip?.tiles?.length)); if (b.hidden) return;
  // On the side with fewer animals and drones, on the line between the two tiles there, so both stay free to tap.
  const near_ = { 1: [[-1, 1], [0, 1]], '-1': [[0, -1], [1, -1]] }, crowd = q => near_[q].filter(([r, c]) => unitAt(s, u.r + r, u.c + c)).length, side = u.c < 1 ? 1 : u.c > 5 ? -1 : crowd(1) <= crowd(-1) ? 1 : -1, [x, y] = spot(u.r, u.c);
  b.style.left = OX + (x + side * 13) * S + 'px'; // it ends before the middle of the tile two columns away, which may be a choice too
  b.style.top = OY + y * S + 'px'; b.style.height = Math.min(42, 24 * S) + 'px'; b.textContent = skill(u)[0]; b.className = (side < 0 ? 'left' : '') + (skillTargets(s, u).length ? '' : ' off') + (tip?.button === 'skill' ? ' tipped' : '');
}
const choose = id => { shown = 1; note = ''; const u = byId(s, id); if (u.hp <= 0) return; pick = pick === id && !mode ? null : id; mode = lifted = null; refresh(); };
function tap(r, c) {
  if (busy || s.status !== 'playing') return; shown = 1; note = '';
  const o = options(), u = unitAt(s, r, c), at = p => p[0] === r && p[1] === c;
  if (lifted) { if (o.aim.some(at)) return doAct({ type: 'lift', id: pick, target: lifted, r, c }); lifted = mode = null; if (!u) log.wrong++; return refresh(); }
  if (mode === 'skill') {
    if (o.aim.some(at)) { if (pick === 'eagle') { lifted = u.id; return refresh(); } return doAct({ type: skillOf(s, byId(s, pick)), id: pick, r, c }); }
    mode = null; if (u?.id === pick) return refresh(); if (!u) log.wrong++; if (!u || u.side !== 'you') return refresh();
  }
  if (u && o.hit.includes(u)) return doAct({ type: 'strike', id: pick, target: u.id });
  if (u?.side === 'you') return choose(u.id);
  if (o.move[r + ',' + c]) return doAct({ type: 'move', id: pick, r, c });
  if (u?.side === 'net') note = `${NAMES[u.kind]}: its net needs ${u.net} cut${u.net > 1 ? 's' : ''} from animals next to it.`; else if (u) note = `${NAMES[u.kind]}: ${u.hp} health. ${u.dazed ? 'It was sprayed and cannot attack this round.' : ABOUT[u.kind]}`; else if (s.pad && same(s.pad, r, c) && !pick) note = 'A drone lands here after this turn. Stand on it to stop it, for 1 damage, or cover it with rubble.'; else if (pick) log.wrong++;
  refresh();
}
$('c').addEventListener('click', e => {
  if (busy || s?.status !== 'playing') return; const b = $('c').getBoundingClientRect(), x = (e.clientX - b.left - OX) / S, y = (e.clientY - b.top - OY) / S;
  // A finger on a body means that unit, also where its head covers the tile behind. Only if that tile can be tapped too, the head gives way.
  const [d, k] = near(x, y), o = options(), open = !unitAt(s, ...k) && (o.aim.some(p => same(p, ...k)) || k.join() in o.move), aiming = open && o.aim.length;
  const body = aiming ? null : s.units.filter(u => u.hp > 0 && (([a, q]) => Math.abs(x - a) < 10 && y > q - (open ? 14 : ['gorilla', 'box', 'beacon'].includes(u.kind) ? 24 : 18) && y < q + 13)(spot(u.r, u.c)) && !(unitAt(s, ...k) && unitAt(s, ...k) !== u && y < spot(u.r, u.c)[1] - 15)).sort((a, b_) => spot(b_.r, b_.c)[1] - spot(a.r, a.c)[1])[0];
  if (body) tap(body.r, body.c); else if (d < 24) tap(...k); else if (pick) { pick = mode = lifted = null; note = ''; refresh(); }
});
async function doAct(a) {
  history.push(clone({ s, log })); const mine = game, u = byId(s, a.id), out = act(s, a);
  for (const e of out) { if (e.type === 'move' && e.tunnel) log.tunnel++; if (e.type === 'strike') { log.strikes++; if (e.angle === 'back' && u.id === 'ferret') log.behind++; } if (['lift', 'rubble', 'dig', 'roll', 'spray'].includes(e.type)) log[e.type] = (log[e.type] || 0) + 1; if (e.type === 'cut' && e.open) log.freed = s.turn; }
  mode = lifted = null; if (u.moved && u.acted) pick = null; busy = 'you'; refresh(); await play(out); if (game !== mine) return;
  busy = false; keep(); refresh(); if (s.status !== 'playing') finish();
}
async function endTurn() {
  if (busy || s.status !== 'playing') return; shown = 1; note = ''; busy = 'foe'; pick = mode = lifted = null; history = []; refresh(); const mine = game;
  burn(s);
  for (const d of drones(s)) { if (d.hp <= 0 || s.status !== 'playing') continue; await play(fire(s, d)); await wait(90); if (game !== mine) return; }
  if (s.status === 'playing') { const out = arrive(s);
    if (out.length) { const e = out[0];
      if (e.type === 'arrive') { sync(e.id); const v = V.get(e.id), u = byId(s, e.id), p = spot(u.r, u.c); await tween(420, k => { v.z = 150 * (1 - k) ** 1.6; v.alpha = .99 * Math.min(1, k * 3) + (k === 1 ? .01 : 0); }); dust(p); jolt(3); await wait(160); }
      else { impact(out); await wait(400); }
      if (game !== mine) return; } }
  sync();
  if (s.status === 'playing') nextTurn(s);
  if (s.status === 'playing') {
    // The drones walk to their next places in plain sight.
    const old = new Map(drones(s).map(d => [d.id, [d.r, d.c]])); aimAll(s); refresh();
    const go = drones(s).map(d => [V.get(d.id), spot(...old.get(d.id)), spot(d.r, d.c), d.dir]); go.forEach(([v, , , dir]) => v.dir = dir);
    await tween(380, k => go.forEach(([v, a, b]) => { place(v, a, b, ease(k)); v.z = a[0] === b[0] && a[1] === b[1] ? 0 : Math.sin(k * Math.PI) * 9; })); if (game !== mine) return;
  }
  sync(); busy = false; keep(); refresh(); if (s.status !== 'playing') finish(); else roundSign();
}
const roundSign = () => effect(800, k => { g.globalAlpha = Math.min(1, k * 6) * (1 - part(k, .7, 1)); word(`Round ${s.turn}`, 130, 112, 30, '#ffc83d'); });

// ---- start, end, records
const keep = () => store('battle', s.status === 'playing' ? { s, log, place: job.place } : null);
function board() { // the board always comes from its seed. The wave decides which drones come, where and when.
  const f = LAND_FIGHTS[job.place], setup = { ...fightSetup(job.place, job.mode), ...job.setup, up: job.up || {} }, n = newBattle(f.goal, 1, SEED[job.place], job.team, setup); n.wave = f.seed ? 0 : job.wave;
  if (n.wave) { n.units = n.units.filter(u => u.side !== 'foe' || u.kind === 'beacon'); n.made = 0; n.rng = n.wave >>> 0; for (let i = 0; i < setup.start; i++) { const p = arrival(n, 2); if (p) addDrone(n, ...p); } aimAll(n); }
  return n;
}
function open(state) {
  game++; s = state?.s || board(); V.clear(); fx = []; tweens = []; history = []; pick = mode = lifted = null; note = ''; shown = state ? 1 : 0; current = null; hint = null; $('cards').replaceChildren(); $('talk').hidden = true;
  log = state?.log || { ms: 0, wrong: 0, undos: 0, tunnel: 0, behind: 0, lift: 0, rubble: 0, strikes: 0, knock: 0, freed: 0 }; coach = job.tips && TIPS[job.place] ? newCoach(job.place) : null; sync(); size(); busy = state ? false : 'intro'; refresh(); keep();
}
async function intro() {
  busy = 'intro'; refresh(); const box = $('intro'), mine = game;
  if (!calm.matches) {
    const foes = [...new Set(s.units.map(u => u.kind))].filter(k => ['ram', 'beam', 'burst', 'beacon'].includes(k)).sort((a, b) => (b === 'beacon') - (a === 'beacon')).slice(0, 3);
    box.innerHTML = job.team.map(k => `<img src="art/face-${k}.webp" alt="">`).join('') + `<div class="foes">${foes.map(k => `<img src="art/face-${k}.webp" alt="" class="v-${k}">`).join('')}</div><div class="band">${goalName()}</div>`; box.hidden = false; const o = { duration: 1300, fill: 'both', easing: 'ease-out' };
    box.animate([{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .88 }, { opacity: 0 }], o);
    box.querySelector('.band').animate([{ transform: 'rotate(-6deg) translateX(-110%)' }, { transform: 'rotate(-6deg) translateX(2%)', offset: .2 }, { transform: 'rotate(-6deg)', offset: .28 }, { transform: 'rotate(-6deg)', offset: .86 }, { transform: 'rotate(-6deg) translateX(110%)' }], o);
    box.querySelectorAll('.foes img').forEach((im, i) => im.animate([{ transform: 'scaleX(-1) translateX(-180%)' }, { transform: 'scaleX(-1) translateX(-180%)', offset: .16 + i * .07 }, { transform: 'scaleX(-1) translateX(6%)', offset: .32 + i * .07 }, { transform: 'scaleX(-1)', offset: .4 + i * .07 }, { transform: 'scaleX(-1)' }], o));
    box.querySelectorAll(':scope>img').forEach((im, i) => im.animate([{ transform: 'translateY(130%)' }, { transform: 'translateY(130%)', offset: .1 + i * .08 }, { transform: 'translateY(-8%)', offset: .26 + i * .08 }, { transform: 'none', offset: .34 + i * .08 }, { transform: 'none' }], o));
    await new Promise(r => setTimeout(r, 1300)); box.hidden = true; box.replaceChildren(); if (game !== mine) return;
  }
  busy = false; refresh();
}
let onYes, onNo, onMore;
function talk(who_, line, { face = who_, facts = '', yes, no, more }) {
  const t = $('talk'); t.hidden = false; t.className = ''; t.querySelector('img').src = `art/face-${face === 'otter' ? 'pup' : face}.webp`; t.querySelector('.who').textContent = NAMES[face]; $('line').textContent = line; $('facts').textContent = facts; $('facts').hidden = !facts; t.dataset.face = face;
  $('hard').querySelectorAll('button').forEach(b => b.ariaPressed = 'false');
  [$('yes').textContent, onYes] = yes; $('no').hidden = !no; if (no) [$('no').textContent, onNo] = no; $('more').hidden = !more; if (more) [$('more').textContent, onMore] = more; fitTalk(); void t.offsetWidth; t.classList.add('in'); $('yes').focus({ preventScroll: true });
}
const fitTalk = () => { const b = $('talk').querySelector('.box'); if (!$('talk').hidden) $('talk').style.setProperty('--box', b.offsetHeight + 4 + 'px'); };
$('yes').addEventListener('click', () => onYes()); $('no').addEventListener('click', () => onNo()); $('more').addEventListener('click', () => onMore());
function rules() {
  const has = k => s.units.some(u => u.kind === k), up = k => s.up?.[k] || 0, li = ['Each animal gets one move and one action a round. Green ring: both left. Yellow ring: one left. Grey ring: finished.', 'Striped tiles get hit when you end the turn. Move away, block the shot, or turn it on another target.', 'Blue tiles are free to choose. The red arrow shows where a drone faces. Hit it from the side or from behind for more damage.', ...(s.setup.every ? ['A dashed circle shows where the next drone lands. Stand on it to stop it, for 1 damage.'] : []),
    ...(has('ferret') ? ['<b>Ferret:</b> moves farthest, runs through the two tunnels, and hits hardest from behind.'] : []), ...(has('armadillo') ? ['<b>Armadillo:</b> its shell takes 1 off every hit, and it knocks back a drone that hits it from the next tile.'] : []), ...(has('skunk') ? ['<b>Skunk:</b> a drone it strikes turns to face away from it.'] : []), ...(has('eagle') ? [`<b>Eagle:</b> flies over rock. Lift carries a drone or a ${up('eagle') > 1 ? 'friend' : 'small friend'} up to ${up('eagle') ? 4 : 2} tiles away.`] : []), ...(has('gorilla') ? [`<b>Gorilla:</b> Rubble blocks a tile or does 1 damage, up to ${up('gorilla') ? 4 : 3} tiles away in a line.`] : []), ...s.team.flatMap(k => UPGRADES[k].slice(0, up(k)).map(([n, x]) => `<b>${NAMES[k]}, ${n}:</b> ${x}`))];
  $('dHelp').querySelector('ul').innerHTML = [AIM[s.goal](), ...li].map(t => `<li>${t}</li>`).join(''); $('dHelp').showModal();
}
const clock = n => `${Math.floor(n / 60)}:${String(Math.round(n % 60)).padStart(2, '0')}`;
const WON = { break: 'The box is broken. No more of them will come!', rescue: 'Everyone is out. Let us go!', hold: 'The stove still burns. They are giving up!', clear: 'That was the last of them.', boss: 'It is powering down. Did it just say something?' };
const LOST = { 'lost-team': 'We are all down. Fall back!', 'lost-time': 'That took too long. Fall back!', 'lost-heater': 'The stove is out. Fall back!', 'lost-otter': 'They got hurt. Fall back!' };
function finish() {
  busy = 'over'; coach = tip = null; record(s.status); const won = s.status === 'won', alive = animals(s).filter(a => a.kind !== 'otter').map(a => a.kind), mine = game, face = alive[0] || job.team[0]; job.done?.(s.status);
  setTimeout(() => { if (game === mine) talk(face, won ? (s.setup.captive ? 'You got me out. I will not forget that.' : WON[s.goal]) : LOST[s.status], { face: won && s.setup.captive || face, facts: `${won ? 'You won' : 'You lost'} in round ${s.turn}. ${clock(current.seconds)}.${won ? '' : ' Try again brings the same board and the same drones, just as hard.'}`, yes: won ? ['Go on', () => close('won')] : ['Try again', () => { store('battle', null); open(); intro(); }], no: won ? null : ['Leave', () => close('lost')], more: !won && job.swap ? ['Change team', () => close('swap')] : null }); }, calm.matches ? 0 : 900);
}
let db = null, pushing = false, local = load('fights', []);
function record(result) {
  current = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), at: new Date().toISOString(), player: job.player, run: job.run, place: job.place, goal: s.goal, mode: LEVEL[job.mode], seed: s.seed, wave: s.wave, result, turns: s.turn, seconds: Math.round(log.ms / 1000), alive: animals(s).map(a => a.id).join(' '), team: s.team.join(' '), ...log, tips: Boolean(job.tips), up: s.team.filter(k => s.up[k]).map(k => k + s.up[k]).join(' '), ...(job.training ? { training: true } : {}), hard: '', rules: RULES.version }; delete current.ms; save(current);
}
function save(rec) { const i = local.findIndex(x => x.id === rec.id), x = { ...rec, sent: false }; if (i < 0) local.push(x); else local[i] = x; store('fights', local); push(); }
async function push() {
  if (!db || pushing) return; pushing = true;
  try { for (let x; x = local.find(f => !f.sent);) { const { sent, ...data } = x; await db.doc('fights/' + x.id).set(data); if (local.find(f => f.id === x.id) === x) x.sent = true; store('fights', local); } } catch {}
  pushing = false;
}
window.claude?.use?.('db').then(x => { if (x) { db = x; push(); onDb?.(x); } }).catch(() => {}); let onDb = null;
$('hard').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !current) return; $('hard').querySelectorAll('button').forEach(x => x.ariaPressed = String(x === b)); current.hard = b.dataset.v; save(current); });
$('skill').addEventListener('click', () => { const u = byId(s, pick); if (!u || busy) return; shown = 1; if (!skillTargets(s, u).length) { note = skill(u)[1]; return refresh(); } note = ''; mode = 'skill'; refresh(); });
$('undo').addEventListener('click', () => { const h = history.pop(); if (!h || busy) return; const { undos, ms, wrong } = log; s = h.s; log = { ...h.log, undos: undos + 1, ms, wrong }; pick = mode = lifted = null; note = ''; V.forEach(v => { v.gone = false; }); sync(); keep(); refresh(); });
$('end').addEventListener('click', endTurn); $('help').addEventListener('click', rules);
const again = () => { if (shown && s.status === 'playing') record('restarted'); store('battle', null); open(); intro(); };
$('again').addEventListener('click', () => { if (busy) return; shown || s.turn > 1 ? $('dSure').showModal() : again(); }); $('sure').addEventListener('click', () => { $('dSure').close(); again(); });
$('leave').addEventListener('click', () => { if (busy) return; $('dLeave').showModal(); }); $('go').addEventListener('click', () => { $('dLeave').close(); if (shown) record('left'); close('left'); });
document.querySelectorAll('.b-dialog [data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
// Playing time stops while the page is hidden or a dialog is open.
let last = performance.now(); setInterval(() => { const now = performance.now(); if (shown && !document.hidden && s?.status === 'playing' && !document.querySelector('dialog[open]') && $('talk').hidden) log.ms += Math.min(now - last, 1000); last = now; }, 250);
addEventListener('resize', () => { if (open_) { size(); fitTalk(); } });

let resolve = null;
function close(status) { game++; coach = tip = null; busy = 'over'; store('battle', null); resolve?.({ status, turns: s.turn }); }
document.fonts?.ready.then(fitTalk); requestAnimationFrame(loop);
return {
  begin(o) { // o: place, mode, team, wave, tips, player, run, and done(status), which is told every result
    job = o; const old = load('battle', null), state = old?.place === o.place && old.s?.status === 'playing' ? old : null; ['board-' + o.place, 'rock-' + o.place, ...Object.keys(META).map(HERO)].forEach(pic);
    $('talk').hidden = true; open_ = true; open(state); return { ready: () => state ? null : intro(), over: new Promise(r => resolve = r) };
  },
  end() { open_ = false; }, saved: () => { const o = load('battle', null); return o?.s?.status === 'playing' ? o.place : null; }, warm: place => ['board-' + place, 'rock-' + place, ...Object.keys(META).map(HERO)].forEach(pic),
  db: f => { onDb = f; if (db) f(db); }, get s() { return s; }, get busy() { return busy; }, get view() { return [S, OX, OY]; }, get tip() { return tip; }, clock,
};
})();
