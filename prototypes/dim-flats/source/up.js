// Rule checks for the upgrades, one small board each.
const E = require('./page/engine.js'), A = require('assert');
const base = (team, up, walls = []) => { const s = E.newBattle('clear', 1, 5, team, { start: 0, cap: 0, every: 0, tough: 0, up }); s.walls = walls; s.tunnels = []; s.rubble = []; return s; };
const put = (s, id, r, c) => Object.assign(E.byId(s, id), { r, c }), foe = (s, r, c, kind = 'beam', dir = 3) => { const d = { id: 'd' + ++s.made, kind, side: 'foe', r, c, dir, hp: E.RULES[kind].hp, max: 9 }; s.units.push(d); return d; };
const has = (l, r, c) => l.some(p => p[0] === r && p[1] === c);
let s, d, u, out;
// eagle
for (const [l, far] of [[0, 2], [1, 4], [2, 4]]) { s = base(['eagle', 'gorilla'], { eagle: l }); u = put(s, 'eagle', 3, 3); put(s, 'gorilla', 3, 4); d = foe(s, 2, 3); A(has(E.skillTargets(s, u), 2, 3)); A.equal(has(E.skillTargets(s, u), 3, 4), l > 1); A.equal(Math.max(...E.drops(s, u, d).map(p => E.steps(p[0] - 2, p[1] - 3))), far); }
d = foe(s, 4, 3, 'beacon'); A(!has(E.skillTargets(s, u), 4, 3));
// gorilla
for (const l of [0, 1, 2]) { s = base(['gorilla'], { gorilla: l }); u = put(s, 'gorilla', 5, 3); A.equal(has(E.skillTargets(s, u), 1, 3), l > 0); A(!has(E.skillTargets(s, u), 0, 3)); d = foe(s, 2, 3); out = E.act(s, { type: 'rubble', id: 'gorilla', r: 2, c: 3 }); A.equal(d.hp, 3); A.equal(d.r, l > 1 ? 1 : 2); A.equal(out.some(e => e.type === 'push'), l > 1); }
s = base(['gorilla'], { gorilla: 2 }, [[1, 3]]); put(s, 'gorilla', 5, 3); d = foe(s, 2, 3); E.act(s, { type: 'rubble', id: 'gorilla', r: 2, c: 3 }); A.equal(d.r, 2);
// ferret: a wall of rock and drones from side to side, with one drone in the gap
const row = E.CELLS.filter(p => E.height(...p) >= 3 && E.height(...p) < 4);
for (const l of [0, 1, 2]) { s = base(['ferret'], { ferret: l }, row.filter(p => p[1] !== 2)); u = put(s, 'ferret', 3, 2); foe(s, 2, 2); const k = Object.keys(E.reach(s, u)); A.equal(k.includes('1,2'), l > 0); A(!k.includes('2,2')); A.equal(E.skillTargets(s, u).length > 0, l > 1); }
out = E.skillTargets(s, u); A(out.length >= 1); const [r, c] = out[0]; E.act(s, { type: 'dig', id: 'ferret', r, c }); A.deepEqual([u.r, u.c], [r, c]); A.equal(E.skillTargets(s, u).length, 0); A(u.acted && !u.moved); A('3,2' in E.reach(s, u)); // the hole can be used again
// armadillo
for (const l of [0, 1, 2]) { s = base(['armadillo', 'ferret', 'skunk'], { armadillo: l }); u = put(s, 'armadillo', 4, 3); const f = put(s, 'ferret', 4, 4), k = put(s, 'skunk', 6, 0); d = foe(s, 2, 4); A.equal(E.blow(s, d, f), l ? 1 : 2); A.equal(E.blow(s, d, k), 2); A.equal(E.blow(s, d, u), 1); A.equal(E.skillTargets(s, u).length > 0, l > 1); d.power = 1; out = E.fire(s, d); A.equal(f.hp, 0 + (l ? 1 : 0)); }
d = foe(s, 1, 3); E.act(s, { type: 'roll', id: 'armadillo', r: 1, c: 3 }); A.deepEqual([u.r, d.r, d.hp], [2, 0, 3]);
s = base(['armadillo'], { armadillo: 2 }); u = put(s, 'armadillo', 4, 3); d = foe(s, 3, 3, 'beacon'); E.act(s, { type: 'roll', id: 'armadillo', r: 3, c: 3 }); A.deepEqual([u.r, d.r, d.hp], [4, 3, 13]);
// skunk
for (const l of [0, 1, 2]) { s = base(['skunk'], { skunk: l }); u = put(s, 'skunk', 4, 3); const a = foe(s, 2, 3, 'burst'), b = foe(s, 2, 4, 'burst'), far = foe(s, 1, 3, 'ram'); const t = E.skillTargets(s, u); A.equal(t.length > 0, l > 0); if (!l) continue; A(!has(t, 1, 3)); if (l === 1) A.equal(t.length, 2);
  E.act(s, { type: 'spray', id: 'skunk', r: 2, c: 3 }); A(a.dazed); A.equal(Boolean(b.dazed), l > 1); A.equal(E.threat(s, a).length, 0); A.deepEqual(E.fire(s, a), [{ type: 'idle', id: a.id }]);
  E.nextTurn(s); E.aimAll(s); A(!a.dazed); u.r = 4; u.c = 3; Object.assign(a, { r: 2, c: 3 }); A.equal(E.skillTargets(s, u).length, 0); E.nextTurn(s); A(E.skillTargets(s, u).length > 0); }
// without upgrades nothing changed
const O = require('/tmp/engine.before.js'); for (let seed = 1; seed < 40; seed++) { const [x, y] = [E, O].map(e => { const s = e.newBattle('clear', 3, seed, ['skunk', 'eagle', 'gorilla']); for (let n = 0; n < 6; n++) { for (const a of e.animals(s)) { const t = e.strikes(s, a)[0]; if (t) e.act(s, { type: 'strike', id: a.id, target: t.id }); } for (const d of e.drones(s)) e.fire(s, d); e.arrive(s); if (s.status !== 'playing') break; e.nextTurn(s); e.aimAll(s); } delete s.up; return JSON.stringify(s); }); A.equal(x, y); }
console.log('upgrades follow the rules');
