// node simulate.js [path to an engine.js] [fights per level] [goal] [level]: a simple player that looks one turn ahead.
// It works on both the hexagon and the square engine, so the two can be compared.
const E = require(require('path').resolve(process.argv[2])), N = +process.argv[3] || 60, goal = process.argv[4] || 'break';
const LEVELS = process.argv[5] ? [+process.argv[5]] : [1, 2, 3, 4, 5]; // give one level to run several at the same time
const copy = x => JSON.parse(JSON.stringify(x));
function endTurn(s) {
  E.burn(s);
  for (const d of E.drones(s)) if (d.hp > 0 && s.status === 'playing') E.fire(s, d);
  if (s.status === 'playing') E.arrive(s);
  if (s.goal === 'escort') E.minerWalk(s);
}
function score(s) { // what the board looks like after the drones have acted
  s = copy(s); endTurn(s);
  if (s.status === 'won') return 1e4;
  if (s.status !== 'playing') return -1e4;
  const a = E.animals(s), box = E.byId(s, 'box'), heater = E.byId(s, 'heater'), miner = E.byId(s, 'miner'), pups = s.units.filter(E.captive);
  let v = a.length * 5 + a.reduce((n, u) => n + u.hp * 2, 0) - E.drones(s).reduce((n, d) => n + d.hp + 2, 0);
  if (box) v -= box.hp * 4 + a.reduce((n, u) => n + E.dist(u, box), 0) * .5;
  if (heater) v += heater.hp * 5;
  if (miner) v += miner.hp * 5 - E.minerWay(s).length * 5;
  for (const o of pups) { if (o.side === 'safe') v += 60; else if (o.side === 'you') v += 25 - 4 * (E.height ? 7 - E.height(o.r, o.c) : 7 - o.r); else v -= o.net * 6 + Math.min(...a.map(u => E.dist(u, o))) * 2; }
  return v;
}
function actions(s, u) {
  if (u.acted || u.hp <= 0) return [];
  const out = E.strikes(s, u).map(t => ({ type: 'strike', id: u.id, target: t.id }));
  for (const [r, c] of E.skillTargets(s, u)) {
    if (u.kind === 'eagle') { const t = E.unitAt(s, r, c); for (const p of E.drops(s, u, t)) out.push({ type: 'lift', id: u.id, target: t.id, r: p[0], c: p[1] }); }
    else out.push({ type: { gorilla: 'rubble', tiger: 'flame', beaver: 'wave' }[u.kind], id: u.id, r, c });
  }
  return out;
}
function turn(s) {
  for (const id of E.animals(s).map(u => u.id)) {
    const u0 = E.byId(s, id); if (!u0 || u0.side !== 'you' || u0.hp <= 0) continue;
    let best = { v: score(s), s };
    const spots = [null, ...(u0.moved ? [] : Object.keys(E.reach(s, u0)).map(k => k.split(',').map(Number)))];
    for (const p of spots) {
      const a = copy(s); if (p) E.act(a, { type: 'move', id, r: p[0], c: p[1] });
      if (a.status !== 'playing') { const v = a.status === 'won' ? 1e5 : -1e5; if (v > best.v) best = { v, s: a }; continue; }
      let v = score(a); if (v > best.v) best = { v, s: a };
      for (const x of actions(a, E.byId(a, id))) { const b = copy(a); E.act(b, x); v = b.status === 'won' ? 1e5 : b.status === 'playing' ? score(b) : -1e5; if (v > best.v) best = { v, s: b }; }
    }
    s = best.s; if (s.status !== 'playing') return s;
  }
  return s;
}
module.exports={turn,endTurn,copy,E};if(require.main===module)for (const level of LEVELS) {
  const n = {}; let turns = 0, moves = 0, spots = 0;
  for (let i = 1; i <= N; i++) {
    let s = E.newBattle(goal, level, i * 7919);
    while (s.status === 'playing') {
      for (const u of E.animals(s)) { moves++; spots += Object.keys(E.reach(s, u)).length; }
      s = turn(s);
      if (s.status === 'playing') { endTurn(s); if (s.status === 'playing') { E.nextTurn(s); if (s.status === 'playing') E.aimAll(s); } }
    }
    n[s.status] = (n[s.status] || 0) + 1; turns += s.turn;
  }
  console.log(`level ${level}: won ${Math.round((n.won || 0) / N * 100)}%, ${(turns / N).toFixed(1)} turns, ${(spots / moves).toFixed(1)} tiles to choose from per move`, JSON.stringify(n));
}
