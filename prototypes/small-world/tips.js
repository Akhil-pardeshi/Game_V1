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
      { id: 'two', due: () => true, over: c => animals(c.s).some(a => a.moved || a.acted) || c.s.turn > 1, text: () => 'Now you have two animals. Each gets one move and one strike every turn, in any order. The drones aim at the heater.', tiles: c => at(byId(c.s, 'heater')) },
      { id: 'block', due: () => true, over: c => c.s.turn > 1, text: c => hitBy(c.s, byId(c.s, 'heater')) ? 'Red stripes still reach the heater. Strike a drone, or stand in between: the first thing in the line takes the hit.' : 'The heater is safe this turn. Tap End turn when you are ready.', button: c => hitBy(c.s, byId(c.s, 'heater')) ? '' : 'end' },
      PAD,
      { id: 'rings', due: () => true, over: later, text: () => 'A yellow ring means one thing left, and a grey ring means finished. The heater has to last until turn 5 ends.' },
    ],
    pup: [
      { id: 'net', due: c => !free(c), over: c => animals(c.s).some(a => a.moved || a.acted) || c.s.turn > 1, text: c => 'The pup is trapped. Stand next to it and tap it to cut the net.' + (c.net > 1 ? ' The number shows how many cuts it needs.' : ''), tiles: c => at(c.s.units.find(captive)) },
      { id: 'exit', due: free, over: c => c.s.turn > c.since + 1, text: () => 'The pup is loose. You move it like your own animals, 2 tiles a turn. Bring it to the green tiles.', tiles: c => at(free(c)) },
      { id: 'undo', due: c => c.s.turn === 1, over: later, text: () => 'Changed your mind? Undo takes back moves and strikes, one by one, until you end the turn.', button: () => 'undo' },
      { id: 'lift', due: () => true, over: c => c.log.lift > 0 || c.s.turn > c.since + 1, text: c => c.pick === 'eagle' ? 'The yellow button beside the eagle is its skill. Lift picks up a drone or a small friend next to it and drops it up to 2 tiles away.' : 'New: the eagle can use its skill. Tap the eagle.', tiles: c => c.pick === 'eagle' ? [] : at(byId(c.s, 'eagle')), button: c => c.pick === 'eagle' ? 'skill' : '' },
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
  return ({ s, pick, log }) => {
    const c = { s, pick, log, me: byId(s, s.team[0]), net: s.setup?.net };
    for (const t of TIPS[id]) {
      if (over[t.id]) continue;
      if (!(t.id in since)) { if (!t.due(c)) continue; since[t.id] = s.turn; }
      if (t.over({ ...c, since: since[t.id] })) { over[t.id] = 1; continue; }
      return { id: t.id, text: t.text(c), tiles: t.tiles?.(c), button: t.button?.(c) };
    }
    return null;
  };
}
