// Battle rules only: no page code here, so the same file can be simulated in Node.
const ROWS = 8, COLS = 6;
const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]]; // up, right, down, left
const RULES = {
  turnLimit: 10, beamRange: 5, maxRubble: 2, boxHp: 5,
  ferret: { hp: 3, move: 4, hit: 1, side: 1, back: 2, size: 'Small' },
  eagle: { hp: 4, move: 3, hit: 1, side: 1, back: 1, size: 'Medium' },
  gorilla: { hp: 6, move: 2, hit: 2, side: 1, back: 1, size: 'Large' },
  beam: { hp: 6, move: 3, hit: 2 },
  burst: { hp: 7, move: 2, hit: 2 },
};
const WALLS = [[3, 0], [3, 1], [3, 2], [3, 4], [3, 5], [1, 3], [5, 4]];
const TUNNELS = [[4, 1], [2, 1]];
const STARTS = [ // beam drone, burst drone
  [[2, 4], [1, 1]],
  [[1, 5], [0, 2]],
  [[2, 2], [1, 0]],
];

const key = (r, c) => r + ',' + c;
const inside = (r, c) => r >= 0 && c >= 0 && r < ROWS && c < COLS;
const dist = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c);
const isWall = (r, c) => WALLS.some(w => w[0] === r && w[1] === c);
const rubbleAt = (s, r, c) => s.rubble.findIndex(x => x[0] === r && x[1] === c);
const solid = (s, r, c) => isWall(r, c) || rubbleAt(s, r, c) >= 0;
const unitAt = (s, r, c) => s.units.find(u => u.hp > 0 && u.r === r && u.c === c);
const byId = (s, id) => s.units.find(u => u.id === id);
const animals = s => s.units.filter(u => u.side === 'you' && u.hp > 0);
const drones = s => s.units.filter(u => u.side === 'foe' && u.hp > 0);
const free = (s, r, c) => inside(r, c) && !solid(s, r, c) && !unitAt(s, r, c);

function newBattle(start = 0) {
  const you = (id, r, c) => ({ id, side: 'you', r, c, hp: RULES[id].hp, dir: 0, moved: false, acted: false });
  const foe = (id, p) => ({ id, side: 'foe', r: p[0], c: p[1], hp: RULES[id].hp, dir: 2 });
  const s = {
    start, turn: 1, status: 'playing', rubble: [],
    units: [you('ferret', 6, 1), you('gorilla', 6, 3), you('eagle', 6, 4),
      foe('beam', STARTS[start][0]), foe('burst', STARTS[start][1]),
      { id: 'box', side: 'box', r: 0, c: 0, hp: RULES.boxHp, dir: 2 }],
  };
  drones(s).forEach(d => droneMove(s, d));
  return s;
}

// Tiles a unit can end on, with the route to each.
function reach(s, u) {
  const flies = u.id === 'eagle', seen = { [key(u.r, u.c)]: [] }, out = {};
  let edge = [[u.r, u.c]];
  for (let step = 0; step < RULES[u.id].move; step++) {
    const next = [];
    for (const [r, c] of edge) {
      const near = DIRS.map(d => [r + d[0], c + d[1]]);
      if (u.id === 'ferret') {
        const i = TUNNELS.findIndex(t => t[0] === r && t[1] === c);
        if (i >= 0) near.push(TUNNELS[1 - i]);
      }
      for (const [nr, nc] of near) {
        if (!inside(nr, nc) || seen[key(nr, nc)]) continue;
        const other = unitAt(s, nr, nc), pass = flies || (!solid(s, nr, nc) && (!other || other.side === u.side));
        if (!pass) continue;
        seen[key(nr, nc)] = [...seen[key(r, c)], [nr, nc]];
        if (free(s, nr, nc)) out[key(nr, nc)] = seen[key(nr, nc)];
        next.push([nr, nc]);
      }
    }
    edge = next;
  }
  return out;
}

// Which way the target is hit from: front, side or back of the way it faces.
function angle(a, t) {
  if (t.side === 'box') return 'front';
  const d = DIRS.findIndex(x => t.r + x[0] === a.r && t.c + x[1] === a.c);
  return d === t.dir ? 'front' : d === (t.dir + 2) % 4 ? 'back' : 'side';
}
function damage(a, t) {
  const k = RULES[a.id], g = angle(a, t);
  return k.hit + (g === 'front' ? 0 : k[g]);
}
const strikes = (s, u) => s.units.filter(t => t.hp > 0 && t.side !== 'you' && dist(u, t) === 1);

// Skill targets. Eagle: neighbours it can lift. Gorilla: tiles or drones in a clear straight line.
function skillTargets(s, u) {
  if (u.id === 'eagle') return s.units.filter(t => t.hp > 0 && t !== u && t.side !== 'box' && t.id !== 'gorilla' && dist(u, t) === 1 && drops(s, u, t).length).map(t => [t.r, t.c]);
  if (u.id !== 'gorilla') return [];
  const out = [];
  for (const [dr, dc] of DIRS) for (let i = 1; i <= 3; i++) {
    const r = u.r + dr * i, c = u.c + dc * i;
    if (!inside(r, c) || solid(s, r, c)) break;
    const t = unitAt(s, r, c);
    if (t) { if (t.side !== 'you' && i > 1) out.push([r, c]); break; }
    out.push([r, c]);
  }
  return out;
}
function drops(s, u, t) {
  const out = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (free(s, r, c) && dist({ r, c }, t) <= 2) out.push([r, c]);
  return out;
}

function hurt(s, t, n, log) { t.hp = Math.max(0, t.hp - n); log.push({ type: 'hurt', id: t.id, n, r: t.r, c: t.c, down: !t.hp }); }
function settle(s) {
  if (byId(s, 'box').hp <= 0) s.status = 'won-box';
  else if (!drones(s).length) s.status = 'won-drones';
  else if (!animals(s).length) s.status = 'lost-team';
}

// Player actions change the state and return what happened.
function act(s, a) {
  const u = byId(s, a.id), log = [];
  if (a.type === 'move') {
    const route = reach(s, u)[key(a.r, a.c)];
    let last = [u.r, u.c], tunnel = false;
    for (const p of route) { if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) > 1) tunnel = true; last = p; }
    u.r = a.r; u.c = a.c; u.moved = true;
    log.push({ type: 'move', id: u.id, route, tunnel });
  } else {
    u.acted = true;
    if (a.type === 'strike') {
      const t = byId(s, a.target);
      log.push({ type: 'strike', id: u.id, angle: angle(u, t) });
      hurt(s, t, damage(u, t), log);
    } else if (a.type === 'lift') {
      const t = byId(s, a.target); t.r = a.r; t.c = a.c;
      log.push({ type: 'lift', id: u.id, target: t.id });
    } else if (a.type === 'rubble') {
      const t = unitAt(s, a.r, a.c);
      log.push({ type: 'rubble', id: u.id });
      if (t) hurt(s, t, 1, log);
      else { s.rubble.push([a.r, a.c]); if (s.rubble.length > RULES.maxRubble) s.rubble.shift(); }
    }
  }
  settle(s);
  return log;
}

// Tiles a drone will hit when the turn ends, from where it stands now.
function threat(s, d) {
  if (d.id === 'burst') {
    const out = [];
    for (let r = d.r - 1; r <= d.r + 1; r++) for (let c = d.c - 1; c <= d.c + 1; c++) if (inside(r, c) && (r !== d.r || c !== d.c) && !isWall(r, c)) out.push([r, c]);
    return out;
  }
  const out = [];
  for (let i = 1; i <= RULES.beamRange; i++) {
    const r = d.r + DIRS[d.dir][0] * i, c = d.c + DIRS[d.dir][1] * i;
    if (!inside(r, c) || isWall(r, c)) break;
    out.push([r, c]);
    if (rubbleAt(s, r, c) >= 0 || unitAt(s, r, c)) break;
  }
  return out;
}
function fire(s, d) {
  const log = [], tiles = threat(s, d);
  log.push({ type: 'fire', id: d.id, tiles });
  for (const [r, c] of tiles) {
    const i = rubbleAt(s, r, c), t = unitAt(s, r, c);
    if (i >= 0) s.rubble.splice(i, 1);
    if (t && !(d.id === 'burst' && t.side === 'box')) hurt(s, t, RULES[d.id].hit, log);
  }
  settle(s);
  return log;
}
function droneMove(s, d) {
  const from = [d.r, d.c], spots = [from, ...Object.keys(reach(s, d)).map(k => k.split(',').map(Number))];
  const box = byId(s, 'box'); let best = null;
  for (const [r, c] of spots) {
    d.r = r; d.c = c;
    const near = Math.min(...animals(s).map(a => dist(a, d)));
    if (d.id === 'burst' && dist(d, box) > 3) continue;
    for (let dir = 0; dir < 4; dir++) {
      d.dir = dir;
      const hits = threat(s, d).map(p => unitAt(s, p[0], p[1])).filter(Boolean);
      let v = 0;
      for (const h of hits) v += h.side === 'you' ? 10 + (h.hp <= RULES[d.id].hit ? 4 : 0) - h.hp * .2 : d.id === 'beam' || h.side === 'foe' ? -12 : 0;
      if (d.id === 'beam') v += v > 0 ? near * .3 : -near;
      else v += -dist(d, box) * .5 - near * .1;
      const a = animals(s).reduce((m, x) => dist(x, d) < dist(m, d) ? x : m);
      v += ((a.r - d.r) * DIRS[dir][0] + (a.c - d.c) * DIRS[dir][1]) * .01;
      if (!best || v > best.v + 1e-9) best = { v, r, c, dir };
    }
  }
  if (best) { d.r = best.r; d.c = best.c; d.dir = best.dir; } else { d.r = from[0]; d.c = from[1]; }
}
function nextTurn(s) {
  if (s.turn >= RULES.turnLimit) { s.status = 'lost-time'; return; }
  s.turn++;
  animals(s).forEach(a => { a.moved = a.acted = false; });
}
if (typeof module !== 'undefined') module.exports = { RULES, newBattle, reach, strikes, skillTargets, drops, act, threat, fire, droneMove, nextTurn, animals, drones, byId, unitAt, dist, damage, solid, free, STARTS };
