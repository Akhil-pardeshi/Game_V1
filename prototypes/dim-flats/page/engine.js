// Battle rules on hexagons, ported from prototypes/battle-test/engine.js. No page code here, so Node can simulate it.
// A tile is [r, c] in "axial" coordinates: c is the column, and r runs straight down it. Going one column right without
// changing r is half a tile down. That keeps every straight line a repeated addition, just as on squares.
const ROWS = 8, COLS = 7;
const DIRS = [[-1, 0], [-1, 1], [0, 1], [1, 0], [1, -1], [0, -1]]; // up, then clockwise in steps of 60 degrees
const height = (r, c) => r + c / 2; // how far down the board a tile is, in tiles
const RULES = {
  version: 'hex2', maxRubble: 2, points: 6,
  turns: { break: 10, rescue: 10, hold: 10, escort: 10, clear: 10, boss: 10 }, // a fight's own setup can change this
  extra: { break: 0, rescue: 1, hold: 1, escort: 0, clear: 0, boss: 0 }, // more drones than the level says, because animals reach about 40% more tiles than on squares
  // Size is what an animal costs when you choose a team.
  ferret: { size: 1, hp: 3, move: 4, hit: 1, side: 1, back: 2 },
  armadillo: { size: 1, hp: 3, move: 3, hit: 1, side: 1, back: 1, armor: 1 },
  skunk: { size: 1, hp: 3, move: 3, hit: 1, side: 1, back: 1 }, // a drone it strikes turns to face away from it
  eagle: { size: 2, hp: 4, move: 3, hit: 1, side: 1, back: 1 },
  beaver: { size: 2, hp: 5, move: 3, hit: 2, side: 0, back: 1, gnaw: true },
  gorilla: { size: 3, hp: 6, move: 2, hit: 2, side: 1, back: 1 },
  tiger: { size: 3, hp: 5, move: 3, hit: 2, side: 1, back: 1 },
  otter: { size: 1, hp: 3, move: 2 },
  mole: { size: 1, hp: 5 }, // the miner of an escort. It walks by itself, 1 tile a turn, or 2 with a friend beside it.
  beam: { hp: 4, move: 3, hit: 2, range: 5 },
  burst: { hp: 5, move: 2, hit: 2 },
  ram: { hp: 3, move: 2, hit: 2, range: 4 },
  // The boss of the Dim Flats. Odd turns: three beams from its front. Even turns: all 6 tiles around it. A strike on its front does 1.
  beacon: { size: 3, hp: 14, move: 1, hit: 2, range: 3 },
  // The box has 1 to 4 more health than on squares, because animals reach about 40% more tiles here.
  // One entry per level: drones at the start, most at once, turns between arrivals, extra drone health,
  // box and heater health, trapped otters, and cuts needed to open each net.
  levels: [
    { start: 2, cap: 4, every: 3, tough: 0, box: 11, heater: 6, otters: 1, net: 1 },
    { start: 3, cap: 4, every: 2, tough: 0, box: 16, heater: 6, otters: 2, net: 1 },
    { start: 3, cap: 5, every: 2, tough: 1, box: 18, heater: 6, otters: 2, net: 1 },
    { start: 4, cap: 5, every: 1, tough: 1, box: 20, heater: 5, otters: 2, net: 2 },
    { start: 4, cap: 6, every: 1, tough: 2, box: 22, heater: 5, otters: 2, net: 2 },
  ],
};
// The difficulty chosen before a walk. Every fight of the walk uses its numbers, so the walk stays about as hard throughout.
// first is the opening rescue, fought with only two or three animals. power adds to drone damage and speed to drone moves.
const MODES = {
  easy: {
    first: { start: 2, cap: 2, every: 3, tough: 0, otters: 1, net: 1 },
    break: { start: 3, cap: 4, every: 2, tough: 0, box: 16 },
    rescue: { start: 3, cap: 3, every: 3, tough: 0, otters: 2, net: 1 },
    hold: { start: 4, cap: 5, every: 2, tough: 0, heater: 6 },
    escort: { start: 3, cap: 3, every: 3, tough: 0, miner: 7, rocks: 2, rock: 2 },
  },
  normal: {
    first: { start: 3, cap: 3, every: 3, tough: 0, otters: 1, net: 2 },
    break: { start: 4, cap: 5, every: 1, tough: 1, box: 20 },
    rescue: { start: 4, cap: 5, every: 2, tough: 1, otters: 2, net: 1 },
    hold: { start: 5, cap: 7, every: 1, tough: 2, heater: 5 },
    escort: { start: 4, cap: 6, every: 1, tough: 1, miner: 5, rocks: 4, rock: 3 },
  },
  hard: {
    first: { start: 3, cap: 4, every: 2, tough: 1, otters: 1, net: 2 },
    break: { start: 5, cap: 7, every: 1, tough: 2, box: 28, power: 1 },
    rescue: { start: 5, cap: 7, every: 1, tough: 2, otters: 2, net: 2, power: 1 },
    hold: { start: 6, cap: 8, every: 1, tough: 2, heater: 4, power: 1 },
    escort: { start: 6, cap: 8, every: 1, tough: 2, miner: 4, rocks: 4, rock: 3, power: 1 },
  },
  expert: {
    first: { start: 3, cap: 4, every: 2, tough: 1, otters: 1, net: 2, power: 1 },
    break: { start: 6, cap: 8, every: 1, tough: 3, box: 32, power: 1, speed: 1 },
    rescue: { start: 6, cap: 8, every: 1, tough: 3, otters: 2, net: 2, power: 1, speed: 1 },
    hold: { start: 7, cap: 9, every: 1, tough: 3, heater: 4, power: 1, speed: 1 },
    escort: { start: 6, cap: 8, every: 1, tough: 3, miner: 4, rocks: 4, rock: 4, power: 1, speed: 1 },
  },
};
const GOALS = ['break', 'rescue', 'hold', 'escort']; // the small world also uses 'clear' (beat every drone) and 'boss'
const TEAM = ['ferret', 'armadillo', 'skunk', 'eagle', 'beaver', 'gorilla', 'tiger'];
// A fight on the world map can bring its own numbers instead of a level's.
const setupOf = s => { if (s.setup) return s.setup; const l = RULES.levels[s.level - 1], n = RULES.extra[s.goal]; return { miner: 5, rocks: 3, rock: 2, ...l, start: l.start + n, cap: l.cap + n }; };
// A setup can also hold: turns, kinds (which drones come), captive (an animal in the net instead of otters),
// beside (an animal that starts next to the heater), and boss (the boss's health).
const turnsOf = s => s.setup?.turns ?? RULES.turns[s.goal];
const captive = u => u.kind === 'otter' || Boolean(u.captive);
const heavy = u => RULES[u.kind].size === 3; // too heavy to push or lift
const cost = team => team.reduce((n, k) => n + RULES[k].size, 0);

const key = (r, c) => r + ',' + c;
// Even columns have 8 tiles and odd columns 7, so the board is the same left to right.
const inside = (r, c) => c >= 0 && c < COLS && height(r, c) >= 0 && height(r, c) <= ROWS - 1;
const CELLS = [];
for (let c = 0; c < COLS; c++) for (let r = -COLS; r < ROWS; r++) if (inside(r, c)) CELLS.push([r, c]);
const steps = (dr, dc) => (Math.abs(dr) + Math.abs(dc) + Math.abs(dr + dc)) / 2;
const dist = (a, b) => steps(a.r - b.r, a.c - b.c);
const isExit = (r, c) => height(r, c) >= ROWS - 1.5; // the lowest tile of each column
const same = (p, r, c) => p[0] === r && p[1] === c;
const isWall = (s, r, c) => s.walls.some(w => same(w, r, c));
const rubbleAt = (s, r, c) => s.rubble.findIndex(x => same(x, r, c));
const solid = (s, r, c) => isWall(s, r, c) || rubbleAt(s, r, c) >= 0;
const burning = (s, r, c) => s.fire.some(f => same(f, r, c));
const unitAt = (s, r, c) => s.units.find(u => u.hp > 0 && u.r === r && u.c === c);
const byId = (s, id) => s.units.find(u => u.id === id);
const animals = s => s.units.filter(u => u.side === 'you' && u.hp > 0);
const drones = s => s.units.filter(u => u.side === 'foe' && u.hp > 0);
const isGate = (s, r, c) => Boolean(s.gate) && same(s.gate, r, c); // where the miner is going. Only the miner may stand there.
const free = (s, r, c) => inside(r, c) && !solid(s, r, c) && !unitAt(s, r, c) && !isGate(s, r, c);
// Skills bought in the store, 0 to 2 for each animal: s.up = { eagle: 1 }. They come with the setup of a fight.
const level = (s, u) => u.side === 'you' ? s.up?.[u.kind] || 0 : 0;
function random(s) { s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0; return ((s.rng >>> 8) % 65536) / 65536; }
const choice = (s, list) => list[Math.floor(random(s) * list.length)];

// Boards are drawn from a seed, so any fight can be replayed exactly.
const SHAPES = [[[0, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0], [-1, 1]], [[0, 0], [0, 1], [-1, 1]], [[0, 0], [0, 1], [-1, 2]], [[0, 0], [-1, 1], [0, 2]]];
function makeBoard(s) {
  const between = (from, to) => CELLS.filter(([r, c]) => height(r, c) >= from && height(r, c) <= to);
  for (;;) {
    s.walls = []; s.tunnels = [];
    const pieces = 5 + Math.floor(random(s) * 2);
    for (let i = 0; i < pieces; i++) {
      const shape = choice(s, SHAPES), [r, c] = choice(s, between(1, 5));
      for (const [a, b] of shape) if (inside(r + a, c + b) && height(r + a, c + b) >= 1 && height(r + a, c + b) <= 5 && !isWall(s, r + a, c + b)) s.walls.push([r + a, c + b]);
    }
    const open = (r, c) => DIRS.filter(d => inside(r + d[0], c + d[1]) && !isWall(s, r + d[0], c + d[1])).length;
    const pick = (from, to, c1, c2, sides) => { const o = between(from, to).filter(([r, c]) => c >= c1 && c <= c2 && !isWall(s, r, c) && open(r, c) >= sides); return o.length ? choice(s, o) : null; };
    const spot = ['break', 'boss', 'clear'].includes(s.goal) ? pick(1, 2, 1, 5, 5) : s.goal === 'rescue' ? pick(0, 1, 0, 6, 3) : s.goal === 'escort' ? pick(0, .5, 1, 5, 3) : pick(4, 5, 1, 5, 5);
    const t1 = pick(4, 5, 0, 6, 3), t2 = pick(0, 2, 0, 6, 3);
    if (!spot || !t1 || !t2 || s.walls.length < 8 || s.walls.length > 12 || [t1, t2].some(t => same(t, ...spot))) continue;
    // Every open tile must be reachable on foot, without passing the goal piece.
    const seen = new Set(['7,0']), todo = [[7, 0]];
    while (todo.length) { const [r, c] = todo.pop(); for (const d of DIRS) { const a = r + d[0], b = c + d[1]; if (inside(a, b) && !isWall(s, a, b) && !seen.has(key(a, b)) && !same(spot, a, b)) { seen.add(key(a, b)); todo.push([a, b]); } } }
    if (seen.size !== CELLS.length - s.walls.length - 1) continue;
    s.tunnels = [t1, t2];
    return spot;
  }
}

function addDrone(s, r, c) {
  const kinds = s.setup?.kinds || ['beam', 'burst', 'ram'], count = k => drones(s).filter(d => d.kind === k).length;
  const low = Math.min(...kinds.map(count)), kind = choice(s, kinds.filter(k => count(k) === low));
  const d = { id: 'd' + ++s.made, kind, side: 'foe', r, c, dir: 3 };
  const l = setupOf(s); d.hp = d.max = RULES[kind].hp + l.tough; if (l.power) d.power = l.power; if (l.speed) d.speed = l.speed;
  s.units.push(d); return d;
}
function newBattle(goal = 'break', level = 1, seed = 1, team = ['ferret', 'gorilla', 'eagle'], setup = null) {
  const s = { goal, level, seed, team: [...team], rng: seed >>> 0, turn: 1, status: 'playing', rubble: [], fire: [], pad: null, made: 0, units: [], up: setup?.up || {} };
  if (setup) s.setup = setup;
  const spot = makeBoard(s), l = setupOf(s);
  const you = (kind, r, c) => ({ id: kind, kind, side: 'you', r, c, hp: RULES[kind].hp, max: RULES[kind].hp, dir: 0, moved: false, acted: false });
  const row = [0, 1, 2, 3, 4, 5, 6];
  for (let i = 6; i > 0; i--) { const j = Math.floor(random(s) * (i + 1)); [row[i], row[j]] = [row[j], row[i]]; }
  team.forEach((kind, i) => s.units.push(you(kind, 6 - Math.floor(row[i] / 2), row[i])));
  if (goal === 'break') s.units.push({ id: 'box', kind: 'box', side: 'box', r: spot[0], c: spot[1], hp: l.box, max: l.box, dir: 3 });
  if (goal === 'rescue') {
    const trap = (id, p, kind = 'otter') => s.units.push({ ...you(kind, ...p), id, side: 'net', net: l.net });
    if (l.captive) { trap(l.captive, spot, l.captive); s.units.at(-1).captive = true; } else trap('otter', spot);
    if (l.otters > 1) { // the second one goes as far away as the top rows allow
      const o = CELLS.filter(([r, c]) => height(r, c) <= 2 && free(s, r, c));
      const far = p => steps(p[0] - spot[0], p[1] - spot[1]);
      trap('otter2', o.reduce((m, p) => far(p) > far(m) ? p : m));
    }
  }
  if (goal === 'hold') s.units.push({ id: 'heater', kind: 'heater', side: 'home', r: spot[0], c: spot[1], hp: l.heater, max: l.heater, dir: 0 });
  if (l.beside) { const u = byId(s, l.beside), p = DIRS.map(d => [spot[0] + d[0], spot[1] + d[1]]).find(p => free(s, ...p)); if (u && p) [u.r, u.c] = p; }
  if (goal === 'boss') s.units.push({ id: 'beacon', kind: 'beacon', side: 'foe', r: spot[0], c: spot[1], hp: l.boss, max: l.boss, dir: 3, power: l.power || 0 });
  if (goal === 'escort') {
    s.gate = spot;
    const c = choice(s, [0, 2, 4, 6]);
    s.units.push({ id: 'miner', kind: 'mole', side: 'home', r: 7 - c / 2, c, hp: l.miner, max: l.miner, dir: 0 });
    // Each rock falls on the miner's best path, so there is always something to dig or walk around.
    for (let i = 0; i < l.rocks; i++) {
      const way = minerWay(s).slice(1, -1).filter(([r, c]) => free(s, r, c));
      if (way.length) { const [r, c] = choice(s, way); s.units.push({ id: 'rock' + i, kind: 'rock', side: 'rock', r, c, hp: l.rock, max: l.rock, dir: 0 }); }
    }
  }
  for (let i = 0; i < l.start; i++) { const p = arrival(s, 2); if (p) addDrone(s, ...p); }
  aimAll(s);
  return s;
}
function arrival(s, lastRow) {
  const o = CELLS.filter(([r, c]) => height(r, c) <= lastRow && free(s, r, c));
  return o.length ? choice(s, o) : null;
}

// The way the miner takes to the gate, from the next tile on. Rocks cost the turns it takes to dig them, and a tile with
// a drone on it is only used when there is no other way.
function minerWay(s) {
  const m = byId(s, 'miner'), best = { [key(m.r, m.c)]: 0 }, from = {}, todo = [[m.r, m.c]];
  while (todo.length) {
    todo.sort((a, b) => best[key(...b)] - best[key(...a)]);
    const [r, c] = todo.pop();
    if (isGate(s, r, c)) { const way = []; for (let p = [r, c]; p; p = from[key(...p)]) way.unshift(p); return way.slice(1); }
    for (const [a, b] of DIRS) {
      const x = r + a, y = c + b; if (!inside(x, y) || isWall(s, x, y)) continue;
      const u = unitAt(s, x, y), n = best[key(r, c)] + 1 + (u ? { rock: u.hp, foe: 6, you: .5 }[u.side] || 0 : rubbleAt(s, x, y) >= 0 ? 1 : 0);
      if (n < (best[key(x, y)] ?? 1e9) - 1e-9) { best[key(x, y)] = n; from[key(x, y)] = [r, c]; todo.push([x, y]); }
    }
  }
  return [];
}
// What the miner will do after the drones have acted, if nothing changes: walk, dig, or wait.
const helped = s => { const m = byId(s, 'miner'); return animals(s).some(a => dist(a, m) === 1); };
function minerPlan(s) {
  const way = minerWay(s), route = []; let end = 0;
  for (const [r, c] of way.slice(0, helped(s) ? 2 : 1)) {
    const u = unitAt(s, r, c);
    if (u?.side === 'rock' || rubbleAt(s, r, c) >= 0) { if (!route.length) return { way, route: [], dig: [r, c] }; break; }
    if (u?.side === 'foe') break;
    route.push([r, c]); if (!u) end = route.length; // it can pass a friend, but not stop on the same tile
  }
  return { way, route: route.slice(0, end), dig: null };
}
function minerWalk(s) {
  const log = [], m = byId(s, 'miner'); if (s.goal !== 'escort' || s.status !== 'playing') return log;
  const { route, dig } = minerPlan(s);
  if (dig) {
    const u = unitAt(s, ...dig), i = rubbleAt(s, ...dig); log.push({ type: 'dig', id: m.id, to: dig });
    if (u) hurt(s, u, 1, log); else s.rubble.splice(i, 1);
  } else if (route.length) { log.push({ type: 'walk', id: m.id, route: [[m.r, m.c], ...route] }); [m.r, m.c] = route.at(-1); }
  settle(s);
  return log;
}

// Tiles a unit can end on, with the route to each.
function reach(s, u) {
  const flies = u.kind === 'eagle', seen = { [key(u.r, u.c)]: [] }, out = {};
  let edge = [[u.r, u.c]];
  for (let step = 0; step < RULES[u.kind].move + (u.speed || 0); step++) {
    const next = [];
    for (const [r, c] of edge) {
      const near = DIRS.map(d => [r + d[0], c + d[1]]);
      if (u.kind === 'ferret') { const i = s.tunnels.findIndex(t => same(t, r, c)); if (i >= 0) near.push(s.tunnels[1 - i]); const j = (s.dug || []).findIndex(t => same(t, r, c)); if (j >= 0) near.push(s.dug[1 - j]); }
      for (const [nr, nc] of near) {
        if (!inside(nr, nc) || seen[key(nr, nc)]) continue;
        const other = unitAt(s, nr, nc);
        if (!flies && (solid(s, nr, nc) || (other && other.side !== u.side && !(other.side === 'foe' && u.kind === 'ferret' && level(s, u))))) continue;
        if (u.side === 'foe' && burning(s, nr, nc)) continue;
        seen[key(nr, nc)] = [...seen[key(r, c)], [nr, nc]];
        if (free(s, nr, nc)) out[key(nr, nc)] = seen[key(nr, nc)];
        next.push([nr, nc]);
      }
    }
    edge = next;
  }
  return out;
}

// Which way a drone is hit from. The three tiles it faces are its front, the one straight behind is its back,
// and the two beside that are its sides.
function angle(a, t) {
  if (t.side !== 'foe') return 'front';
  const d = DIRS.findIndex(x => t.r + x[0] === a.r && t.c + x[1] === a.c);
  const turn = (d - t.dir + 6) % 6;
  return turn === 3 ? 'back' : turn === 2 || turn === 4 ? 'side' : 'front';
}
function damage(a, t) { const k = RULES[a.kind], g = angle(a, t); if (t.kind === 'beacon' && g === 'front') return 1; return k.hit + (g === 'front' ? 0 : k[g]); }
// Enemies next to the unit, and a trapped otter it can free.
const strikes = (s, u) => u.kind === 'otter' ? [] : s.units.filter(t => t.hp > 0 && ['foe', 'box', 'net', 'rock'].includes(t.side) && dist(u, t) === 1);

// What an animal's skill is called in act(). Ferret, armadillo and skunk only get theirs with an upgrade.
const SKILLS = { eagle: ['lift', 0], gorilla: ['rubble', 0], beaver: ['wave', 0], tiger: ['flame', 0], ferret: ['dig', 2], armadillo: ['roll', 2], skunk: ['spray', 1] };
const skillOf = (s, u) => SKILLS[u.kind] && u.side === 'you' && level(s, u) >= SKILLS[u.kind][1] ? SKILLS[u.kind][0] : null;
// Dig: from a tile next to rock, straight through to the first open tile behind it. Once a fight.
function digs(s, u) {
  return DIRS.map(([a, b]) => { let i = 1; while (isWall(s, u.r + a * i, u.c + b * i)) i++; return i > 1 && free(s, u.r + a * i, u.c + b * i) ? [u.r + a * i, u.c + b * i] : null; }).filter(Boolean);
}
// Roll: up to 3 free tiles in a line, or into the first drone on it.
function rolls(s, u) {
  const out = [];
  for (const [a, b] of DIRS) for (let i = 1; i <= 3; i++) { const r = u.r + a * i, c = u.c + b * i; if (free(s, r, c)) { out.push([r, c]); continue; } if (unitAt(s, r, c)?.side === 'foe') out.push([r, c]); break; }
  return out;
}
// Spray: one tile up to 2 away. At level 2 the tiles on both sides of it too, at the same distance from the skunk.
const sprayable = (s, r, c) => { const t = unitAt(s, r, c); return t && t.side === 'foe' && !heavy(t) && !t.dazed ? t : null; };
function cloud(s, u, [r, c]) {
  const d = dist(u, { r, c }); if (level(s, u) < 2) return [[r, c]];
  return [[r, c], ...DIRS.map(x => [r + x[0], c + x[1]]).filter(p => inside(...p) && dist(u, { r: p[0], c: p[1] }) === d)];
}
function skillTargets(s, u) {
  const skill = skillOf(s, u);
  if (skill === 'dig') return u.dug ? [] : digs(s, u);
  if (skill === 'roll') return rolls(s, u);
  if (skill === 'spray') return s.turn < (u.ready || 0) ? [] : CELLS.filter(p => { const d = dist(u, { r: p[0], c: p[1] }); return d > 0 && d < 3 && !solid(s, ...p) && cloud(s, u, p).some(q => sprayable(s, ...q)); });
  if (u.kind === 'eagle') return s.units.filter(t => t.hp > 0 && t !== u && ['foe', 'you'].includes(t.side) && !(RULES[t.kind].size > 1 && !(t.side === 'you' && level(s, u) > 1)) && dist(u, t) === 1 && drops(s, u, t).length).map(t => [t.r, t.c]);
  const out = [];
  if (u.kind === 'tiger') return DIRS.flatMap(d => flameLine(s, u, d));
  if (u.kind === 'beaver') {
    for (const d of DIRS) for (let i = 1; i <= 3; i++) {
      const r = u.r + d[0] * i, c = u.c + d[1] * i;
      if (!inside(r, c) || solid(s, r, c)) break;
      const t = unitAt(s, r, c); if (!t) continue;
      // Drones can always be pushed. Friends only when they have room, so the wave never hurts them.
      if (['foe', 'box'].includes(t.side) || (t.side === 'you' && RULES[t.kind].size < 3 && free(s, r + d[0], c + d[1]))) out.push([r, c]);
      break;
    }
    return out;
  }
  if (u.kind !== 'gorilla') return [];
  for (const [dr, dc] of DIRS) for (let i = 1; i <= (level(s, u) ? 4 : 3); i++) {
    const r = u.r + dr * i, c = u.c + dc * i;
    if (!inside(r, c) || solid(s, r, c)) break;
    const t = unitAt(s, r, c);
    if (t) { if (['foe', 'box', 'rock'].includes(t.side) && i > 1) out.push([r, c]); break; }
    if (!isGate(s, r, c)) out.push([r, c]);
  }
  return out;
}
// Flames cover up to 3 tiles in a line, through drones, and stop at walls, friends and the box.
function flameLine(s, u, d) {
  const out = [];
  for (let i = 1; i <= 3; i++) {
    const r = u.r + d[0] * i, c = u.c + d[1] * i, t = inside(r, c) && unitAt(s, r, c);
    if (!inside(r, c) || solid(s, r, c) || (t && !['foe', 'box'].includes(t.side))) break;
    out.push([r, c]); if (t && t.side === 'box') break;
  }
  return out;
}
function drops(s, u, t) {
  return CELLS.filter(([r, c]) => free(s, r, c) && dist({ r, c }, t) <= (level(s, u) ? 4 : 2));
}

function hurt(s, t, n, log) { t.hp = Math.max(0, t.hp - n); log.push({ type: 'hurt', id: t.id, n, down: !t.hp }); }
function settle(s) {
  if (s.status !== 'playing') return;
  const pups = s.units.filter(captive);
  // An otter that reaches the exit row leaves the board.
  for (const o of pups) if (o.side === 'you' && o.hp > 0 && isExit(o.r, o.c)) { o.side = 'safe'; o.exit = [o.r, o.c]; o.r = -9; }
  if (s.goal === 'break' && byId(s, 'box').hp <= 0) s.status = 'won';
  else if (s.goal === 'boss' && byId(s, 'beacon').hp <= 0) s.status = 'won';
  else if (s.goal === 'clear' && !drones(s).length) s.status = 'won';
  else if (s.goal === 'hold' && byId(s, 'heater').hp <= 0) s.status = 'lost-heater';
  else if (s.goal === 'escort' && byId(s, 'miner').hp <= 0) s.status = 'lost-miner';
  else if (s.goal === 'escort' && isGate(s, byId(s, 'miner').r, byId(s, 'miner').c)) s.status = 'won';
  else if (pups.some(o => o.hp <= 0)) s.status = 'lost-otter';
  else if (pups.length && pups.every(o => o.side === 'safe')) s.status = 'won';
  else if (!animals(s).some(a => a.kind !== 'otter')) s.status = 'lost-team';
}

// Pushes a drone 1 tile, if it is not too heavy and there is room.
function shove(s, t, d, log) { const from = [t.r, t.c], to = [t.r + d[0], t.c + d[1]]; if (t.hp > 0 && t.side === 'foe' && !heavy(t) && free(s, ...to)) { [t.r, t.c] = to; log.push({ type: 'push', id: t.id, from, to }); } }
// Player actions change the state and return what happened.
function act(s, a) {
  const u = byId(s, a.id), log = [];
  if (a.type === 'move') {
    const from = [u.r, u.c], route = reach(s, u)[key(a.r, a.c)];
    let last = [u.r, u.c], tunnel = false;
    for (const p of route) { if (steps(p[0] - last[0], p[1] - last[1]) > 1) tunnel = true; last = p; }
    u.r = a.r; u.c = a.c; u.moved = true;
    log.push({ type: 'move', id: u.id, tunnel, route: [from, ...route] });
  } else {
    u.acted = true;
    if (a.type === 'strike') {
      const t = byId(s, a.target);
      if (t.side === 'net') { t.net = RULES[u.kind].gnaw ? 0 : t.net - 1; if (!t.net) { t.side = 'you'; t.moved = false; t.acted = t.kind === 'otter'; } log.push({ type: 'cut', id: u.id, target: t.id, open: !t.net }); }
      else { log.push({ type: 'strike', id: u.id, target: t.id, angle: angle(u, t) }); hurt(s, t, damage(u, t), log); if (u.kind === 'skunk' && t.side === 'foe' && t.hp > 0) { t.dir = DIRS.findIndex(x => u.r + x[0] === t.r && u.c + x[1] === t.c); log.push({ type: 'turn', id: t.id }); } }
    } else if (a.type === 'lift') {
      const t = byId(s, a.target);
      log.push({ type: 'lift', id: u.id, target: t.id, from: [t.r, t.c], to: [a.r, a.c] });
      t.r = a.r; t.c = a.c;
    } else if (a.type === 'rubble') {
      const t = unitAt(s, a.r, a.c);
      log.push({ type: 'rubble', id: u.id, to: [a.r, a.c] });
      if (t) { hurt(s, t, 1, log); if (level(s, u) > 1) shove(s, t, [Math.sign(a.r - u.r), Math.sign(a.c - u.c)], log); }
      else { s.rubble.push([a.r, a.c]); if (s.rubble.length > RULES.maxRubble) s.rubble.shift(); }
    } else if (a.type === 'dig') {
      s.dug = [[u.r, u.c], [a.r, a.c]]; u.dug = true; log.push({ type: 'dig', id: u.id, from: [u.r, u.c], to: [a.r, a.c] }); u.r = a.r; u.c = a.c;
    } else if (a.type === 'roll') {
      const t = unitAt(s, a.r, a.c), d = [Math.sign(a.r - u.r), Math.sign(a.c - u.c)], from = [u.r, u.c];
      [u.r, u.c] = t ? [a.r - d[0], a.c - d[1]] : [a.r, a.c]; log.push({ type: 'roll', id: u.id, from, to: [u.r, u.c], target: t?.id });
      if (t) { hurt(s, t, 1, log); shove(s, t, d, log); }
    } else if (a.type === 'spray') {
      const tiles = cloud(s, u, [a.r, a.c]), hit = tiles.map(p => sprayable(s, ...p)).filter(Boolean); hit.forEach(t => t.dazed = true); u.ready = s.turn + 2;
      log.push({ type: 'spray', id: u.id, tiles, hit: hit.map(t => t.id) });
    } else if (a.type === 'flame') {
      const d = [Math.sign(a.r - u.r), Math.sign(a.c - u.c)], tiles = flameLine(s, u, d);
      log.push({ type: 'flame', id: u.id, tiles });
      for (const [r, c] of tiles) { const t = unitAt(s, r, c); if (t) hurt(s, t, 1, log); if (!burning(s, r, c)) s.fire.push([r, c]); }
    } else if (a.type === 'wave') {
      const t = unitAt(s, a.r, a.c), d = [Math.sign(a.r - u.r), Math.sign(a.c - u.c)], from = [t.r, t.c];
      let n = 0;
      if (t.side !== 'box' && !(t.side === 'foe' && heavy(t))) while (n < 2 && free(s, t.r + d[0], t.c + d[1])) { t.r += d[0]; t.c += d[1]; n++; }
      log.push({ type: 'wave', id: u.id, target: t.id, from, to: [t.r, t.c], hit: n < 2 });
      if (n < 2 && t.side !== 'you') hurt(s, t, 1, log);
    }
  }
  settle(s);
  return log;
}

// Tiles a drone will hit when the turn ends, from where it stands now.
const fan = (s, d) => [0, 5, 1].map(k => { // the three beams of the boss
  const out = [], [a, b] = DIRS[(d.dir + k) % 6];
  for (let i = 1; i <= RULES.beacon.range; i++) { const r = d.r + a * i, c = d.c + b * i; if (!inside(r, c) || isWall(s, r, c)) break; out.push([r, c]); if (rubbleAt(s, r, c) >= 0 || unitAt(s, r, c)) break; }
  return out;
});
const blast = (s, d) => d.kind === 'burst' || (d.kind === 'beacon' && s.turn % 2 === 0);
function threat(s, d) {
  const out = []; if (d.dazed) return out; // sprayed: it cannot attack this turn
  if (d.kind === 'beacon' && !blast(s, d)) return fan(s, d).flat();
  if (blast(s, d)) return DIRS.map(x => [d.r + x[0], d.c + x[1]]).filter(([r, c]) => inside(r, c) && !isWall(s, r, c));
  for (let i = 1; i <= RULES[d.kind].range; i++) {
    const r = d.r + DIRS[d.dir][0] * i, c = d.c + DIRS[d.dir][1] * i;
    if (!inside(r, c) || isWall(s, r, c)) break;
    out.push([r, c]);
    if (rubbleAt(s, r, c) >= 0 || unitAt(s, r, c)) break;
  }
  return out;
}
const covered = (s, t) => t.side === 'you' && t.kind !== 'armadillo' && s.units.some(a => a.kind === 'armadillo' && a.hp > 0 && level(s, a) && dist(a, t) === 1); // behind the armadillo's shell
const blow = (s, d, t) => Math.max(1, RULES[d.kind].hit + (d.power || 0) - (RULES[t.kind]?.armor || 0) - (covered(s, t) ? 1 : 0));
const harms = (d, t) => t.side !== 'net' && !(d.kind === 'burst' && t.side === 'box');
function fire(s, d) {
  const tiles = threat(s, d), shot = { type: 'fire', id: d.id, kind: d.kind, from: [d.r, d.c], tiles, blast: blast(s, d) }, log = [shot];
  if (d.dazed) return [{ type: 'idle', id: d.id }];
  if (d.kind === 'beacon' && !shot.blast) shot.lines = fan(s, d);
  const hits = tiles.map(p => { const t = unitAt(s, ...p); return t ? blow(s, d, t) : 0; }); // all at once, so the order of the tiles does not matter
  for (const [n, [r, c]] of tiles.entries()) {
    const i = rubbleAt(s, r, c), t = unitAt(s, r, c);
    if (i >= 0) s.rubble.splice(i, 1);
    if (t && harms(d, t)) hurt(s, t, hits[n], log);
    if (d.kind === 'ram') {
      if (t && t.hp > 0 && ['you', 'foe'].includes(t.side) && t.kind !== 'armadillo') { const a = r + DIRS[d.dir][0], b = c + DIRS[d.dir][1]; if (free(s, a, b)) { shot.push = { id: t.id, from: [r, c], to: [a, b] }; t.r = a; t.c = b; } }
      if (free(s, r, c) && i < 0) { d.r = r; d.c = c; }
    }
  }
  shot.stop = [d.r, d.c];
  // The armadillo leaps when it is hit and knocks a drone on the next tile away.
  const a = s.units.find(u => u.kind === 'armadillo' && u.hp > 0 && dist(u, d) === 1 && log.some(e => e.type === 'hurt' && e.id === u.id));
  if (a && d.hp > 0) {
    const p = [d.r * 2 - a.r, d.c * 2 - a.c];
    if (free(s, ...p) && !heavy(d)) { d.r = p[0]; d.c = p[1]; }
    log.push({ type: 'knock', id: a.id, target: d.id, from: shot.stop, to: [d.r, d.c] });
    hurt(s, d, 1, log);
  }
  settle(s);
  return log;
}
// Drones still standing in flames are hurt again before they act.
function burn(s) {
  const log = [];
  for (const d of drones(s)) if (burning(s, d.r, d.c)) hurt(s, d, 1, log);
  return log;
}
// Each drone picks the spot and direction that hurts most, sharing targets with the others.
function droneMove(s, d, planned) {
  const from = [d.r, d.c], spots = [from, ...Object.keys(reach(s, d)).map(k => k.split(',').map(Number))];
  const pups = s.units.filter(u => captive(u) && u.hp > 0 && u.side !== 'safe');
  const focus = byId(s, 'heater') || byId(s, 'miner') || byId(s, 'box') || pups.find(o => o.side === 'you') || pups[0], prey = [...animals(s), ...(['hold', 'escort'].includes(s.goal) ? [focus] : [])];
  let best = null;
  for (const [r, c] of spots) {
    d.r = r; d.c = c;
    const near = Math.min(...prey.map(a => dist(a, d))), onPad = s.pad && same(s.pad, r, c);
    for (let dir = 0; dir < DIRS.length; dir++) {
      d.dir = dir;
      let v = onPad ? -5 : 0;
      for (const [a, b] of threat(s, d)) {
        const h = unitAt(s, a, b); if (!h || !harms(d, h)) continue;
        // On the first turn only one drone may aim at the heater, so no fight is lost before it starts.
        if (s.turn === 1 && h.side === 'home' && planned[h.id]) { v -= 12; continue; }
        const left = h.hp - (planned[h.id] || 0), hit = blow(s, d, h);
        if (h.side === 'you' || h.side === 'home') v += (left <= 0 ? 2 : 10 + (left <= hit ? 4 : 0)) + (captive(h) || h.side === 'home' ? 3 : 0);
        else v -= h.side === 'rock' ? 1 : 12;
      }
      v += v > 5 ? near * .2 : -near;
      if (focus) v -= dist(d, focus) * (s.goal === 'break' ? .4 : .1);
      if (!best || v > best.v + 1e-9) best = { v, r, c, dir };
    }
  }
  d.r = best.r; d.c = best.c; d.dir = best.dir;
  for (const [a, b] of threat(s, d)) { const h = unitAt(s, a, b); if (h && harms(d, h)) planned[h.id] = (planned[h.id] || 0) + blow(s, d, h); }
}
function aimAll(s) { const planned = {}; for (const d of drones(s)) delete d.dazed; for (const d of drones(s)) droneMove(s, d, planned); s.fire = []; }

// After the drones fire: a marked tile brings a new drone, unless something stands on it.
function arrive(s) {
  const log = [];
  if (s.pad) {
    const t = unitAt(s, ...s.pad), i = rubbleAt(s, ...s.pad);
    if (t) { if (t.side === 'you') hurt(s, t, 1, log); }
    else if (i >= 0) s.rubble.splice(i, 1);
    else log.push({ type: 'arrive', id: addDrone(s, ...s.pad).id });
    s.pad = null; settle(s);
  }
  return log;
}
function nextTurn(s) {
  if (s.turn >= turnsOf(s)) { s.status = s.goal === 'hold' ? 'won' : 'lost-time'; return; }
  s.turn++;
  animals(s).forEach(a => { a.moved = false; a.acted = a.kind === 'otter'; });
  const l = setupOf(s);
  if (l.every && s.turn % l.every === 0 && drones(s).length < l.cap && s.turn < turnsOf(s)) s.pad = arrival(s, 3);
}
if (typeof module !== 'undefined') module.exports = { level, skillOf, cloud, sprayable, covered, RULES, MODES, turnsOf, captive, heavy, blast, fan, GOALS, minerWay, minerPlan, minerWalk, isGate, helped, TEAM, cost, burn, blow, ROWS, COLS, DIRS, CELLS, steps, height, isExit, isWall, newBattle, reach, strikes, skillTargets, drops, act, threat, harms, fire, arrive, aimAll, nextTurn, animals, drones, byId, unitAt, dist, damage };
