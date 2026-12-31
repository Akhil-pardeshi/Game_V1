// Tips for the tutorial fights. Each fight has a list; the first tip that is due and not finished is shown under the board.
// due: when it may appear. over: when it is finished. text, tiles and button may depend on the fight (c).
const TIPS = (() => {
  const at = u => u ? [[u.r, u.c]] : [], hitBy = (s, u) => drones(s).some(d => threat(s, d).some(([r, c]) => r === u.r && c === u.c));
  const later = c => c.s.turn > c.since; // the turn in which the tip appeared has ended
  const PAD = { id: 'pad', due: c => c.s.pad, over: later, text: () => 'A new drone lands on the dashed circle when this turn ends. Stand on it to stop the drone. That costs 1 health.', tiles: c => c.s.pad ? [c.s.pad] : [] };
  const PASSIVE = {
    ferret: 'From behind, the ferret does 3 damage instead of 1. It can also run through the two round tunnels. Nobody else can.',
    armadillo: 'The armadillo’s shell takes 1 off every hit, down to 1. A drone that hits it from the next tile is knocked back.',
    skunk: 'Every drone the skunk strikes turns to face away, and its red stripes turn with it. Now its back is open.',
  };
  // How the eagle can save the heater this turn: [tile to stand on, drone, tile to drop it on].
  const onHeater = s => drones(s).filter(d => threat(s, d).some(([r, c]) => unitAt(s, r, c)?.id === 'heater')).length;
  function saves(s) {
    const e = byId(s, 'eagle'), now = onHeater(s), out = []; if (!e || e.hp <= 0 || e.acted || !now) return out;
    const spots = [[e.r, e.c], ...(e.moved ? [] : Object.keys(reach(s, e)).map(k => k.split(',').map(Number)))];
    for (const [r, c] of spots) {
      const t = structuredClone(s), u = byId(t, 'eagle'); u.r = r; u.c = c;
      for (const [dr, dc] of skillTargets(t, u)) {
        const d = unitAt(t, dr, dc); if (d.side !== 'foe') continue;
        for (const to of drops(t, u, d)) { const [a, b] = [d.r, d.c]; [d.r, d.c] = to; const left = onHeater(t); [d.r, d.c] = [a, b]; if (left < now) out.push([[r, c], d.id, to]); }
      }
    }
    return out;
  }
  // Lift, one step at a time: choose the eagle, fly next to the drone, tap Lift, tap the drone, tap where it lands.
  function liftStep(c) {
    const e = byId(c.s, 'eagle'), all = saves(c.s), beside = skillTargets(c.s, e).filter(([r, c2]) => unitAt(c.s, r, c2).side === 'foe'), here = all.filter(([p]) => p[0] === e.r && p[1] === e.c);
    if (c.lifted) { const to = all.filter(([p, d]) => d === c.lifted && p[0] === e.r && p[1] === e.c).map(x => x[2]); return { text: 'Tap where to drop it. It keeps facing the same way, so its red stripes move along.' + (to.length ? ' On the marked tiles they miss the heater.' : ''), tiles: to }; }
    if (c.mode === 'skill') return { text: 'Tap the drone to pick it up.', tiles: here.length ? at(byId(c.s, here[0][1])) : beside };
    if (c.pick !== 'eagle') return { text: 'The eagle has a skill: Lift. It carries a drone away, so its shot misses the heater. Tap the eagle.', tiles: at(e) };
    if (here.length || (e.moved && beside.length)) return { text: 'Tap the yellow Lift button beside the eagle.', button: 'skill' };
    if (e.moved) return { text: 'The eagle is too far from a drone to lift it. Undo, the arrow at the bottom left, takes the move back.', button: 'undo' };
    return { text: 'Lift works on a drone right next to the eagle. ' + (all.length ? 'Fly to a marked tile.' : 'Fly next to one.'), tiles: all.map(x => x[0]) };
  }
  const free = c => c.s.units.find(u => captive(u) && u.side === 'you');
  return {
    ram: [
      { id: 'pick', due: () => true, over: c => c.pick || c.me.moved, text: c => `This is your ${c.me.kind}. A green ring means it still has a move and an action. Tap it.`, tiles: c => at(c.me) },
      { id: 'move', due: () => true, over: c => c.me.moved, text: c => c.pick ? 'Tap a blue dot to walk there. Dark blocks are walls: nothing walks or shoots through them.' : `Tap your ${c.me.kind} to see where it can go.`, tiles: c => c.pick ? [] : at(c.me) },
      { id: 'stripes', due: () => true, over: later, text: c => hitBy(c.s, c.me) ? 'You are standing on red stripes, so the drone will hit you. Tap Undo, the arrow at the bottom left, and pick another tile.' : 'Red stripes show where the drone hits when the turn ends. You are safe here. Tap End turn.', button: c => hitBy(c.s, c.me) ? 'undo' : 'end' },
      { id: 'behind', due: () => true, over: c => c.log.strikes > 0, text: c => strikes(c.s, c.me).length && !c.me.acted ? (c.pick ? 'Tap the drone to strike it. The red number is the damage.' : `You are next to the drone. Tap your ${c.me.kind}, then the drone.`) : 'Get next to the drone. The white arrow points to its front. A strike from the side or from behind does more damage.', tiles: c => at(drones(c.s)[0]) },
      { id: 'passive', due: () => true, over: later, text: c => PASSIVE[c.me.kind] },
    ],
    stove: [
      { id: 'two', due: () => true, over: c => c.pick === 'eagle' || animals(c.s).some(a => a.moved || a.acted) || c.s.turn > 1, text: () => 'Now you have two animals. Each gets one move and one action every turn, in any order. The drones aim at the heater. Tap the eagle first.', tiles: c => at(byId(c.s, 'eagle')) },
      { id: 'lift', due: () => true, over: c => c.log.lift > 0 || c.s.turn > c.since + 1 || !(byId(c.s, 'eagle')?.hp > 0), skip: c => byId(c.s, 'eagle').acted, text: c => liftStep(c).text, tiles: c => liftStep(c).tiles, button: c => liftStep(c).button },
      { id: 'block', due: () => true, over: later, text: c => hitBy(c.s, byId(c.s, 'heater')) ? 'Red stripes still reach the heater. Strike a drone, or stand in between: the first thing in the line takes the hit.' : 'The heater is safe this turn. Tap End turn when you are ready.', button: c => hitBy(c.s, byId(c.s, 'heater')) ? '' : 'end' },
      PAD,
      { id: 'rings', due: () => true, over: later, text: () => 'A yellow ring means one thing left, and a grey ring means finished. The heater has to last until turn 5 ends.' },
    ],
    pup: [
      { id: 'net', due: c => !free(c), over: c => animals(c.s).some(a => a.moved || a.acted) || c.s.turn > 1, text: c => 'The pup is trapped. Stand next to it and tap it to cut the net.' + (c.net > 1 ? ' The number shows how many cuts it needs.' : ''), tiles: c => at(c.s.units.find(captive)) },
      { id: 'exit', due: free, over: c => c.s.turn > c.since + 1, text: () => 'The pup is loose. You move it like your own animals, 2 tiles a turn. Bring it to the green tiles.', tiles: c => at(free(c)) },
      { id: 'undo', due: c => c.s.turn === 1, over: later, text: () => 'Changed your mind? Undo takes back moves and strikes, one by one, until you end the turn.', button: () => 'undo' },
      { id: 'carry', due: c => free(c) && byId(c.s, 'eagle')?.hp > 0, over: c => c.log.lift > 0 || c.s.turn > c.since + 1, text: () => 'Lift works on small friends too: the eagle can carry the pup up to 2 tiles, even over walls.', tiles: c => at(byId(c.s, 'eagle')) },
      PAD,
    ],
    mast: [
      { id: 'box', due: () => true, over: later, text: () => 'Strike the purple box until it breaks. It has no front or back. Beating the drones does not win, because more keep landing.', tiles: c => at(byId(c.s, 'box')) },
      PAD,
    ],
    net: [
      { id: 'big', due: c => !free(c), over: later, text: () => 'Cut the gorilla loose, then bring it to the green tiles. It walks only 2 tiles a turn.', tiles: c => at(c.s.units.find(captive)) },
      { id: 'rubble', due: free, over: c => c.log.rubble > 0 || c.s.turn > c.since + 1, text: () => 'The gorilla fights along at once. Its skill, Rubble, makes a wall that stops shots, or hits a drone up to 3 tiles away.', tiles: c => at(free(c)), button: c => c.pick === 'gorilla' ? 'skill' : '' },
      PAD,
    ],
    boss: [
      { id: 'front', due: () => true, over: later, text: () => 'Its front is armored: strikes there do only 1. Go around it. On odd turns it fires 3 beams from its front.', tiles: c => at(byId(c.s, 'beacon')) },
      { id: 'blast', due: () => true, over: later, text: () => 'On even turns it blasts all 6 tiles around it. Strike first, then step away.', tiles: c => at(byId(c.s, 'beacon')) },
    ],
  };
})();
// A coach for one fight: it keeps track of which tips are finished.
function newCoach(id) {
  const over = {}, since = {};
  return ({ s, pick, mode, lifted, log }) => {
    const c = { s, pick, mode, lifted, log, me: byId(s, s.team[0]), net: s.setup?.net };
    for (const t of TIPS[id]) {
      if (over[t.id]) continue;
      if (!(t.id in since)) { if (!t.due(c)) continue; since[t.id] = s.turn; }
      if (t.over({ ...c, since: since[t.id] })) { over[t.id] = 1; continue; }
      if (t.skip?.(c)) continue; // nothing to say right now
      return { id: t.id, text: t.text(c), tiles: t.tiles?.(c), button: t.button?.(c) };
    }
    return null;
  };
}
