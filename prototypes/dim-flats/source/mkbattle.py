# One-time conversion of the survival screen into the battle screen of the walk. Afterwards page/battle.js is edited directly.
import re
s=open('/home/user/sw/sv/game/fight.js').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:120]); s=s.replace(a,b)
r("""{
// The battle screen in the new style. engine.js holds the rules and is the same file as in hex-battle. This file only shows them.
const $ = id => document.getElementById(id),""","""// The battle screen in the new style. engine.js holds the rules and is the same file as in hex-battle. This file only shows them.
// Battle.begin({ place, mode, team, wave, tips }) opens a fight of fights.js and resolves with { status } when the player goes on.
window.Battle = (() => {
const $ = id => document.getElementById('b-' + id),""")
s=s.replace("'metal-'","'dim3-'")
r("beam: 'Beam drone', burst: 'Burst drone', ram: 'Ram drone', heater: 'Stove' };","""armadillo: 'Armadillo', skunk: 'Skunk', otter: 'Otter', beam: 'Beam drone', burst: 'Burst drone', ram: 'Ram drone', heater: 'Stove', box: 'Signal box', beacon: 'Beacon' };
const LEVEL = { easy: 'Easy', normal: 'Normal', hard: 'Hard', expert: 'Expert' };
// The painted board of each fight. seed 14 and 124 also fix the drones, so the tips of the first two fights always fit.
const SEED = SEEDS;
const GOAL = { break: 'Break the signal box', rescue: 'Rescue survivors', clear: 'Beat the drones', boss: 'Beat the boss drone', hold: () => `Survive ${turnsOf(s)} rounds` }, goalName = () => s.setup.captive ? 'Free the gorilla' : s.goal === 'clear' && turnsOf(s) === 12 ? 'Beat the drone' : typeof GOAL[s.goal] === 'string' ? GOAL[s.goal] : GOAL[s.goal]();
const AIM = {
  break: () => `Break the purple box before round ${turnsOf(s)} ends. More drones keep coming, so beating them does not win.`,
  rescue: () => s.setup.captive ? `Cut the gorilla loose and bring it to the green tiles at the bottom before round ${turnsOf(s)} ends.` : `Cut ${s.setup.otters > 1 ? 'both otters' : 'the otter'} loose and get ${s.setup.otters > 1 ? 'them' : 'it'} to the green tiles at the bottom before round ${turnsOf(s)} ends.`,
  hold: () => `Keep the stove running until round ${turnsOf(s)} ends. The drones will go for it.`,
  clear: () => s.setup.start > 1 ? `Beat every drone before round ${turnsOf(s)} ends. No more will come.` : `Beat the drone before round ${turnsOf(s)} ends.`,
  boss: () => `Beat the boss before round ${turnsOf(s)} ends. Strikes on its front do only 1 damage.`,
};""")
r(", FIRST = 24 * 7919; // the first wave: a computer player can hold it, but only just",";")
r("game = 0;\n","game = 0, job = null, coach = null, tip = null, open_ = false;\n")
r("""src: `art/${n}.webp` });
['board', 'rock', 'face-ferret', 'face-eagle', 'face-gorilla', ...Object.keys(META)].forEach(pic);""","""src: `art/${n}.webp` }), META = BATTLE_META;""")
r("$('stage').style.width = wide + 'px';","$('stage').style.width = wide + 'px'; if (!h) return;")
r("v.gone = u.hp <= 0;","v.side = u.side; v.net = u.side === 'net' ? u.net : 0; v.gone = u.hp <= 0 || u.side === 'safe';")
# bars
r("const c = Math.min(4.4, 23 / max), w = max * c + 1.4;","if (max > 8) { g.fillStyle = INK; g.beginPath(); g.roundRect(x - 15, y, 30, 5.4, 1.2); g.fill(); g.fillStyle = '#5a504b'; g.fillRect(x - 13.7, y + 1.2, 27.4, 3); g.fillStyle = foe ? '#f0441c' : '#b98cff'; g.fillRect(x - 13.7, y + 1.2, 27.4 * hp / max, 3); return; }\n  const c = Math.min(4.4, 23 / max), w = max * c + 1.4;")
r("ring = u => u.moved && u.acted ? 'done' : u.moved || u.acted ? 'half' : 'ready';","ring = u => u.moved && u.acted ? 'done' : u.moved || (u.acted && u.kind !== 'otter') ? 'half' : 'ready';")
r("hint = { o, danger }; panel();","hint = { o, danger }; tip = coach && !busy && s.status === 'playing' ? coach({ s, pick, mode, lifted, log }) : null; panel();")
# drawing
r("img('board'); if (!s) return;","img('board-' + job.place);")
r("  const blue = p =>","""  if (s.goal === 'rescue') for (const [r, c] of CELLS) if (isExit(r, c)) { const p = spot(r, c), y = p[1] + (calm.matches ? 0 : Math.sin(now * 4) * 1.5); hex(p, .9); g.fillStyle = 'rgba(60,200,60,.42)'; g.fill(); edge(p, .9, '#a6f26a', 1.6); if (!unitAt(s, r, c)) { g.beginPath(); g.moveTo(p[0] - 5, y - 3); g.lineTo(p[0], y + 3); g.lineTo(p[0] + 5, y - 3); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#eaffd0'; g.lineWidth = 2.4; g.stroke(); } }
  const blue = p =>""")
r("  img('rock');\n","""  if (tip?.tiles && !busy) for (const k of tip.tiles) { const p = spot(...k), q = calm.matches ? 1 : 1 + Math.sin(now * 6) * .05; edge(p, .84 * q, '#ffffff', 2.6); }
  img('rock-' + job.place);
""")
r("if (v.side === 'home' || v.gone) continue; const u = byId(s, v.id),","if (v.gone) continue; const u = byId(s, v.id); if (me && o.hit.includes(u)) edge(spot(u.r, u.c), .88, '#ffe04a', 2.4); if (['home', 'box', 'net'].includes(v.side)) continue; const")
r(" if (me && o.hit.includes(u)) { edge(spot(u.r, u.c), .88, '#ffe04a', 2.4); }\n","\n")
r("      if (v.kind === 'heater') sheet('stove', 0, 0, x, y + 6, k);","      if (v.kind === 'heater') sheet('stove', 0, 0, x, y + 6, k);\n      else if (v.kind === 'box') sheet('signal', 0, 0, x, y + 6, k);")
r("else if (v.kind === 'eagle') sheet('eagle', v.dir, t * 10, x, y + 12 - v.z, k);","else if (v.kind === 'eagle') sheet('eagle', v.dir, t * 10, x, y + 12 - v.z, k);\n      else if (v.kind === 'beacon') sheet('beacon', v.dir, t * 5, x, y + 8 - v.z, k);")
r("    body();\n    g.globalAlpha = 1;","    body(); if (v.net) mesh(x, y - (v.kind === 'gorilla' ? 5 : 3), v.kind === 'gorilla' ? 15 : 12);\n    g.globalAlpha = 1;")
r("const u = byId(s, v.id); bar(v.x, v.y + 6.6 - v.z, v.hp, v.max, v.side === 'foe');","const u = byId(s, v.id); if (v.net) { word(v.net, v.x + 11, v.y + 9, 12, '#ffffff'); if (!busy && me && o.hit.includes(u)) word('cut', v.x, v.y - 15, 10, '#ffc83d'); continue; } bar(v.x, v.y + (v.kind === 'beacon' ? 9 : 6.6) - v.z, v.hp, v.max, v.side === 'foe');")
r("else if (v.side !== 'foe') { const n","else if (['you', 'home'].includes(v.side)) { const n")
r("  fx = fx.filter(","  if (tip?.tiles && !busy) for (const k of tip.tiles) { const p = spot(...k), y = p[1] - (unitAt(s, ...k) ? 27 : 13) + (calm.matches ? 0 : Math.abs(Math.sin(now * 4)) * -5); g.beginPath(); g.moveTo(p[0] - 6, y - 7); g.lineTo(p[0] + 6, y - 7); g.lineTo(p[0], y + 2); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.fillStyle = '#ffffff'; g.fill(); }\n  fx = fx.filter(")
r("const clockNow = ()","""function mesh(x, y, q) { // the net over somebody who is caught
  const p = new Path2D(); p.ellipse(x, y, q, q * 1.02, 0, 0, 7); g.save(); g.clip(p);
  for (const [c, l] of [[INK, 2.2], ['#e9ddbd', 1]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); for (let i = -4; i < 5; i++) { const u = x + i * q * .5; g.moveTo(u - q, y - q); g.lineTo(u + q, y + q); g.moveTo(u + q, y - q); g.lineTo(u - q, y + q); } g.stroke(); } g.restore();
  for (const [c, l] of [[INK, 3.4], ['#e9ddbd', 1.6]]) { g.strokeStyle = c; g.lineWidth = l; g.stroke(p); }
}
const clockNow = ()""")
r("if (!document.hidden && hint) draw(now);","if (open_ && !document.hidden && hint) draw(now);")
# events
r("function impact(out) { // the moment a hit lands: health drops and numbers rise\n  for (const e of out) if (e.type === 'hurt') {","""const rise = (p, t, c = '#ffc83d') => effect(800, k => { g.globalAlpha = 1 - part(k, .7, 1); word(t, p[0], p[1] - 16 - 16 * Math.sqrt(k), 14, c); });
function impact(out) { // the moment a hit lands: health drops and numbers rise
  for (const e of out) if (e.type === 'turn') { const u = byId(s, e.id), p = spot(u.r, u.c); V.get(e.id).dir = u.dir; effect(520, k => { g.globalAlpha = .75 * (1 - k); for (let i = 0; i < 6; i++) { const a = i * 1.05 + k; oval(p[0] + Math.cos(a) * (5 + k * 12), p[1] - 8 + Math.sin(a) * (4 + k * 8), 6, '#b6d94a', INK, 1, 1); } }); }
    else if (e.type === 'cut') { const v = V.get(e.target), u = byId(s, e.target), p = spot(u.r, u.c); v.shake = 1; v.net = e.open ? 0 : u.net; if (e.open) { boom(p, 20, '#e9ddbd'); rise(p, 'Free!'); } }
    else if (e.type === 'hurt') {""")
r("  } else if (e.type === 'strike') {","  if (u.side === 'safe') { const p = spot(...u.exit); v.gone = true; boom(p, 18, '#8bd645'); rise(p, 'Safe!', '#a6f26a'); await wait(350); }\n  } else if (e.type === 'strike' || e.type === 'cut') {")
r("} else if (e.type === 'fire') await shot(e, out, v);","} else if (e.type === 'fire') {\n    await shot(e, out, v); const n = out.find(x => x.type === 'knock');\n    if (n) { const a = V.get(n.id), b = V.get(n.target); log.knock++; dust(spot(...n.from)); await tween(280, k => { a.z = Math.sin(k * Math.PI) * 14; place(b, spot(...n.from), spot(...n.to), ease(k)); }); }\n  }")
r("t.quiet = false; v.front = t.front = 0;","t.quiet = false; v.front = t.front = 0; { const q = byId(s, e.target); if (q.side === 'safe') { t.gone = true; boom(b, 18, '#8bd645'); rise(b, 'Safe!', '#a6f26a'); await wait(300); } }")
r("  } else if (!end) await tween(TIME * .6,","""  } else if (e.kind === 'beacon') {
    let done = false;
    for (const l of e.lines) if (l.length) { const to = spot(...l.at(-1)), n = Math.hypot(to[0] - from[0], to[1] - from[1]), a = [from[0] + (to[0] - from[0]) / n * 12, from[1] - 8 + (to[1] - from[1]) / n * 9]; ray(a, to); effect(TIME * .4, k => star(a[0], a[1], 3 + 8 * k, '#ff8a1f', '#fff0b0', 7, k * 3)); }
    await tween(TIME, k => { v.big = 1 + .12 * Math.sin(k * Math.PI); if (k >= .55 && !done) { done = true; impact(out); e.lines.forEach(l => l.length && boom(spot(...l.at(-1)), 14, '#f0441c')); jolt(4); } });
  } else if (!end) await tween(TIME * .6,""")
i=s.index("    effect(TIME * .55, k => { const q = part(k, 0, .3), b ="); j=s.index("\n",i); beam=s[i:j]; s=s[:i]+"    ray(a, to);"+s[j:]
s=s.replace("async function shot(e, out, v) {","const ray = (a, to) => "+beam.strip()+"\nasync function shot(e, out, v) {",1)
# choices
r("'Move next to a drone or the ferret to lift it.'","'Move next to a drone or a small friend to lift it.'")
r("ABOUT = { heater: 'Keep it running.',","ABOUT = { heater: 'Keep it running.', box: 'Break it to win.', beacon: 'Strikes on its front do 1. On odd rounds it fires 3 beams, and on even rounds it hits all 6 tiles around it.', otter: 'Get it to the green tiles.', gorilla: 'Get it to the green tiles.',")
i=s.index("function panel() {"); j=s.index("  $('undo').disabled",i)
s=s[:i]+"""function panel() {
  const L = s.units.filter(u => ['you', 'net', 'safe', 'home', 'box'].includes(u.side) || u.kind === 'beacon');
  L.forEach((u, i) => { let b = $('cards').children[i]; if (!b) { b = document.createElement('button'); b.innerHTML = `<i class="f-${{ heater: 'stove', box: 'signal' }[u.kind] || u.kind}"></i><b></b>`; b.addEventListener('click', () => { const x = byId(s, u.id); if (busy || s.status !== 'playing' || x.side === 'safe') return; x.side === 'you' ? choose(x.id) : tap(x.r, x.c); }); $('cards').append(b); }
    b.className = 'card ' + (u.side === 'safe' ? 'safe' : u.side === 'net' ? 'net' : u.side !== 'you' ? 'goal ' + u.kind : u.hp <= 0 ? 'out' : ring(u) + (u.id === pick ? ' pick' : '')); b.lastChild.innerHTML = u.max > 8 ? `<s style="background:linear-gradient(90deg,var(--bar,#8bd645) ${u.hp / u.max * 100}%,#4a4340 0)"></s>` : Array.from({ length: u.max }, (_, k) => `<s class="${k < u.hp ? 'on' : ''}"></s>`).join(''); b.ariaLabel = `${NAMES[u.kind]}, ${u.side === 'safe' ? 'safe' : u.side === 'net' ? 'in a net' : `${u.hp} of ${u.max} health`}`; });
  $('round').textContent = `Round ${s.turn} of ${turnsOf(s)}, ${LEVEL[job.mode]}`; for (const k of ['undo', 'end']) $(k).classList.toggle('tipped', tip?.button === k);
"""+s[j:]
r("$('again').disabled = Boolean(busy);","$('again').disabled = $('leave').disabled = Boolean(busy);")
r("let name = '', t = note;\n  if (!t) {","let name = '', t = note; $('say').classList.toggle('tip', !t && Boolean(tip)); if (!t && tip) t = tip.text;\n  if (!t) {")
r("busy === 'foe' ? 'The drones are acting.' : '';","busy === 'foe' ? 'The drones are acting.' : busy === 'intro' ? AIM[s.goal]() : '';")
r("s.turn > 1 || shown ? 'Green rings","s.turn > 1 ? 'Green rings")
r("'Keep the stove running until round 10 ends. Tap an animal to start.'","AIM[s.goal]()")
r("u.acted ? 'Action used.' : strikes(s, u).length ? 'Tap a gold edged drone to attack.' : useful(u) ? 'Its skill is ready.' : 'Get next to a drone to attack.'].join(' ')","u.kind === 'otter' ? 'Bring it to the green tiles.' : u.acted ? 'Action used.' : strikes(s, u).some(x => x.side === 'net') ? 'Tap the net to cut it.' : strikes(s, u).length ? 'Tap a gold edged target to attack.' : useful(u) ? 'Its skill is ready.' : 'Get next to an enemy to attack.'].join(' ')")
r("b.hidden = !on; if (!on) return;","b.hidden = !on || (!skillTargets(s, u).length && Boolean(tip?.tiles?.length)); if (b.hidden) return;")
r("(skillTargets(s, u).length ? '' : ' off');","(skillTargets(s, u).length ? '' : ' off') + (tip?.button === 'skill' ? ' tipped' : '');")
r("  if (u) note = `${NAMES[u.kind]}: ${u.hp} health. ${ABOUT[u.kind]}`;","  if (u?.side === 'net') note = `${NAMES[u.kind]}: its net needs ${u.net} cut${u.net > 1 ? 's' : ''} from animals next to it.`; else if (u) note = `${NAMES[u.kind]}: ${u.hp} health. ${ABOUT[u.kind]}`;")
r("u.kind === 'gorilla' ? 24 : 18)","['gorilla', 'box', 'beacon'].includes(u.kind) ? 24 : 18)")
r("if (['lift', 'rubble'].includes(e.type)) log[e.type]++; }","if (['lift', 'rubble'].includes(e.type)) log[e.type]++; if (e.type === 'cut' && e.open) log.freed = s.turn; }")
# start and end
i=s.index("// ---- start, end, records"); j=s.index("async function intro() {")
s=s[:i]+"""// ---- start, end, records
const keep = () => store('battle', s.status === 'playing' ? { s, log, place: job.place } : null);
function board() { // the board always comes from its seed. The wave decides which drones come, where and when.
  const f = LAND_FIGHTS[job.place], setup = fightSetup(job.place, job.mode), n = newBattle(f.goal, 1, SEED[job.place], job.team, setup); n.wave = f.seed ? 0 : job.wave;
  if (n.wave) { n.units = n.units.filter(u => u.side !== 'foe' || u.kind === 'beacon'); n.made = 0; n.rng = n.wave >>> 0; for (let i = 0; i < setup.start; i++) { const p = arrival(n, 2); if (p) addDrone(n, ...p); } aimAll(n); }
  return n;
}
function open(state) {
  game++; s = state?.s || board(); V.clear(); fx = []; tweens = []; history = []; pick = mode = lifted = null; note = ''; shown = state ? 1 : 0; current = null; hint = null; $('cards').replaceChildren(); $('talk').hidden = true;
  log = state?.log || { ms: 0, wrong: 0, undos: 0, tunnel: 0, behind: 0, lift: 0, rubble: 0, strikes: 0, knock: 0, freed: 0 }; coach = job.tips && TIPS[job.place] ? newCoach(job.place) : null; sync(); size(); busy = state ? false : 'intro'; refresh();
}
"""+s[j:]
r("""'<img src="art/face-ferret.webp" alt=""><img src="art/face-eagle.webp" alt=""><img src="art/face-gorilla.webp" alt=""><div class="band">Survive 10 rounds</div>'""","""job.team.map(k => `<img src="art/face-${k}.webp" alt="">`).join('') + `<div class="band">${goalName()}</div>`""")
i=s.index("const rules = () => $('dHelp').showModal()"); j=s.index("const clock = n =>",i)
s=s[:i]+"""const LINE = {
  ram: ['Run' , 'One of them down. Now keep going.'],
};
function rules() {
  const has = k => s.units.some(u => u.kind === k), li = ['Each animal gets one move and one action a round. Green ring: both left. Yellow ring: one left. Grey ring: finished.', 'Striped tiles get hit when you end the turn. Move away, block the shot, or turn it on another target.', 'Blue tiles are free to choose. The red arrow shows where a drone faces. Hit it from the side or from behind for more damage.', ...(s.setup.every ? ['A dashed circle shows where the next drone lands. Stand on it to stop it, for 1 damage.'] : []),
    ...(has('ferret') ? ['<b>Ferret:</b> moves farthest, runs through the two tunnels, and hits hardest from behind.'] : []), ...(has('armadillo') ? ['<b>Armadillo:</b> its shell takes 1 off every hit, and it knocks back a drone that hits it from the next tile.'] : []), ...(has('skunk') ? ['<b>Skunk:</b> a drone it strikes turns to face away from it.'] : []), ...(has('eagle') ? ['<b>Eagle:</b> flies over rock. Lift carries a drone or a small friend up to 2 tiles away.'] : []), ...(has('gorilla') ? ['<b>Gorilla:</b> Rubble blocks a tile or does 1 damage, up to 3 tiles away in a line.'] : [])];
  $('dHelp').querySelector('ul').innerHTML = [AIM[s.goal](), ...li].map(t => `<li>${t}</li>`).join(''); $('dHelp').showModal();
}
"""+s[j:]
s=re.sub(r"const LINE = \{\n  ram: .*?\n\};\n","",s,flags=re.S)
i=s.index("function finish() {"); j=s.index("let db = null",i)
s=s[:i]+"""const WON = { break: 'The box is broken. No more of them will come!', rescue: 'Everyone is out. Let us go!', hold: 'The stove still burns. They are giving up!', clear: 'That was the last of them.', boss: 'It is powering down. Did it just say something?' };
const LOST = { 'lost-team': 'We are all down. Fall back!', 'lost-time': 'That took too long. Fall back!', 'lost-heater': 'The stove is out. Fall back!', 'lost-otter': 'They got hurt. Fall back!' };
function finish() {
  busy = 'over'; coach = tip = null; record(s.status); const won = s.status === 'won', alive = animals(s).filter(a => a.kind !== 'otter').map(a => a.kind), mine = game, face = alive[0] || job.team[0]; job.done?.(s.status);
  setTimeout(() => { if (game === mine) talk(face, won ? (s.setup.captive ? 'You got me out. I will not forget that.' : WON[s.goal]) : LOST[s.status], { face: won && s.setup.captive ? 'gorilla' : face, facts: `${won ? 'You won' : 'You lost'} in round ${s.turn}. ${clock(current.seconds)}.${won ? '' : ' Try again brings the same board and the same drones, just as hard.'}`, yes: won ? ['Go on', () => close('won')] : ['Try again', () => { store('battle', null); open(); intro(); }], no: won ? null : ['Leave', () => close('lost')] }); }, calm.matches ? 0 : 900);
}
"""+s[j:]
r("function talk(face, line, { facts = '', yes, no, hard = false, players = false }) {","function talk(who_, line, { face = who_, facts = '', yes, no }) {")
r("$('hard').hidden = !hard; $('players').hidden = !players;","t.dataset.face = face;")
r(" $('players').querySelectorAll('button').forEach(b => b.ariaPressed = String(b.dataset.v === who));","")
r("[$('no').textContent, onNo] = no;","$('no').hidden = !no; if (no) [$('no').textContent, onNo] = no;")
s=s.replace("t.querySelector('img').src = `art/face-${face}.webp`; t.querySelector('.who')","t.querySelector('img').src = `art/face-${face}.webp`; t.querySelector('.who')")
i=s.index("  current = { id: Date.now()"); j=s.index("\n",i)
s=s[:i]+"  current = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), at: new Date().toISOString(), player: job.player, run: job.run, place: job.place, goal: s.goal, mode: LEVEL[job.mode], seed: s.seed, wave: s.wave, result, turns: s.turn, seconds: Math.round(log.ms / 1000), alive: animals(s).map(a => a.id).join(' '), team: s.team.join(' '), ...log, tips: Boolean(job.tips), hard: '', rules: RULES.version }; delete current.ms; save(current);"+s[j:]
r("window.claude?.use?.('db').then(x => { if (x) { db = x; push(); } }).catch(() => {});","window.claude?.use?.('db').then(x => { if (x) { db = x; push(); onDb?.(x); } }).catch(() => {}); let onDb = null;")
i=s.index("$('players').addEventListener"); j=s.index("\n",i); s=s[:i]+s[j+1:]
i=s.index("const redo = ()"); j=s.index("document.querySelectorAll('[data-close]')")
s=s[:i]+"""const again = () => { if (shown && s.status === 'playing') record('restarted'); store('battle', null); open(); intro(); };
$('again').addEventListener('click', () => { if (busy) return; shown || s.turn > 1 ? $('dSure').showModal() : again(); }); $('sure').addEventListener('click', () => { $('dSure').close(); again(); });
$('leave').addEventListener('click', () => { if (busy) return; $('dLeave').showModal(); }); $('go').addEventListener('click', () => { $('dLeave').close(); if (shown) record('left'); close('left'); });
"""+s[j:]
r("document.querySelectorAll('[data-close]')","document.querySelectorAll('.b-dialog [data-close]')")
r("addEventListener('resize', () => { size(); fitTalk(); });","addEventListener('resize', () => { if (open_) { size(); fitTalk(); } });")
i=s.index("const saved = load('fight', null);")
s=s[:i]+"""let resolve = null;
function close(status) { game++; coach = tip = null; busy = 'over'; store('battle', null); resolve?.({ status, turns: s.turn }); }
document.fonts?.ready.then(fitTalk); requestAnimationFrame(loop);
return {
  begin(o) { // o: place, mode, team, wave, tips, player, run, and done(status), which is told every result
    job = o; const old = load('battle', null), state = old?.place === o.place && old.s?.status === 'playing' ? old : null; ['board-' + o.place, 'rock-' + o.place, ...Object.keys(META)].forEach(pic);
    $('talk').hidden = true; open_ = true; open(state); return { ready: () => state ? null : intro(), over: new Promise(r => resolve = r) };
  },
  end() { open_ = false; }, saved: () => { const o = load('battle', null); return o?.s?.status === 'playing' ? o.place : null; }, warm: place => ['board-' + place, 'rock-' + place, ...Object.keys(META)].forEach(pic),
  db: f => { onDb = f; if (db) f(db); }, get s() { return s; }, get busy() { return busy; }, get view() { return [S, OX, OY]; }, get tip() { return tip; }, clock,
};
})();
"""
s=s.replace("const SEED = SEEDS;","const SEED = "+open('/home/user/sw/fights/tools/seeds.json').read().strip().replace('"','')+";")
open('page/battle.js','w').write(s)

# style: the survival page's rules, kept inside #battle
c=open('/home/user/sw/sv/game/index.html').read(); css=c[c.index('<style>')+7:c.index('</style>')]
css=re.sub(r'/\*.*?\*/','',css); out=[]
def scope(sel):
    L=[]
    for x in sel.split(','):
        x=re.sub(r'#([a-zA-Z][\w-]*)',r'#b-\1',x.strip())
        if x.startswith('dialog') or x.startswith('#b-dHelp'): L.append(x.replace('dialog','.b-dialog') if x.startswith('dialog') else x)
        elif x==':root': L.append(x)
        else: L.append('#battle '+x)
    return ','.join(L)
def walk(t):
    o='';i=0
    while i<len(t):
        j=t.find('{',i)
        if j<0: break
        sel=t[i:j].strip(); d=1;k=j+1
        while d: d+={'{':1,'}':-1}.get(t[k],0);k+=1
        body=t[j+1:k-1]; i=k
        if sel.startswith('@font-face') or sel in('*','html,body','body','button','button:focus-visible','button:disabled','[hidden]') or sel.startswith('.f-') or sel in('.plate','.hot','.icon','.icons','.grey','.icon svg'): continue
        if sel==':root': body='--top:92px;--bot:136px' if '--ink' in body else body
        if sel.startswith('@media'): o+=sel+'{'+walk(body)+'}\n'
        elif sel.startswith('@'): o+='' if 'slam' in sel or 'pop' in sel else sel+'{'+body+'}\n'
        elif '#b' in sel and False: pass
        else: o+=scope(sel)+'{'+body.strip()+'}\n'
    return o
open('page/battle.css','w').write(walk(css))
