// Every fight of the Dim Flats, with its numbers for each difficulty. The names match the places in map.js.
// start: drones at the beginning. cap: most at once. every: turns between arrivals, 0 for none. tough: extra drone health.
// power and speed: extra drone damage and moves. kinds: which drones come. seed: always the same board.
const RB = ['ram', 'beam'];
const LAND_FIGHTS = {
  // Needed, in this order
  ram: { goal: 'clear', seed: 14, all: { start: 1, cap: 1, every: 0, tough: 3, turns: 12, power: -1, kinds: ['ram'] } },
  stove: { goal: 'hold', seed: 170, all: { turns: 5, beside: 'eagle', noSkill: true, kinds: RB },
    easy: { start: 1, cap: 2, every: 2, tough: 0, heater: 6 }, normal: { start: 2, cap: 3, every: 2, tough: 0, heater: 6 }, hard: { start: 3, cap: 4, every: 2, tough: 1, heater: 5 }, expert: { start: 3, cap: 4, every: 1, tough: 1, heater: 4, power: 1 } },
  pup: { goal: 'rescue', all: { otters: 1, kinds: RB },
    easy: { start: 2, cap: 2, every: 3, tough: 0, net: 1 }, normal: { start: 3, cap: 3, every: 3, tough: 0, net: 2 }, hard: { start: 4, cap: 5, every: 1, tough: 1, net: 3, power: 1 }, expert: { start: 5, cap: 6, every: 1, tough: 1, net: 3, power: 1 } },
  mast: { goal: 'break', all: {},
    easy: { start: 2, cap: 3, every: 3, tough: 0, box: 8 }, normal: { start: 2, cap: 4, every: 2, tough: 0, box: 12 }, hard: { start: 3, cap: 4, every: 2, tough: 1, box: 14 }, expert: { start: 3, cap: 5, every: 1, tough: 1, box: 16, power: 1 } },
  net: { goal: 'rescue', all: { captive: 'gorilla', otters: 0 },
    easy: { start: 2, cap: 3, every: 3, tough: 0, net: 1 }, normal: { start: 4, cap: 5, every: 2, tough: 0, net: 2 }, hard: { start: 5, cap: 7, every: 1, tough: 1, net: 3, power: 1 }, expert: { start: 6, cap: 8, every: 1, tough: 2, net: 3, power: 1 } },
  mill: { goal: 'hold', all: {},
    easy: { start: 3, cap: 4, every: 2, tough: 0, heater: 6 }, normal: { start: 6, cap: 8, every: 1, tough: 1, heater: 5 }, hard: { start: 6, cap: 8, every: 1, tough: 2, heater: 4, power: 1 }, expert: { start: 6, cap: 8, every: 1, tough: 2, heater: 4, power: 1, speed: 1 } },
  box: { goal: 'break', all: {},
    easy: { start: 3, cap: 4, every: 2, tough: 0, box: 14 }, normal: { start: 4, cap: 5, every: 1, tough: 1, box: 20 }, hard: { start: 5, cap: 7, every: 1, tough: 2, box: 23, power: 1 }, expert: { start: 5, cap: 7, every: 1, tough: 2, box: 26, power: 1, speed: 1 } },
  boss: { goal: 'boss', all: {},
    easy: { start: 1, cap: 3, every: 3, tough: 0, boss: 14 }, normal: { start: 2, cap: 5, every: 2, tough: 1, boss: 20 }, hard: { start: 3, cap: 6, every: 2, tough: 2, boss: 24, power: 1 }, expert: { start: 4, cap: 7, every: 1, tough: 2, boss: 28, power: 1, speed: 1 } },
  // Optional
  lost: { goal: 'rescue', all: { otters: 2 },
    easy: { start: 2, cap: 2, every: 3, tough: 0, net: 1 }, normal: { start: 3, cap: 4, every: 2, tough: 0, net: 1 }, hard: { start: 4, cap: 5, every: 2, tough: 1, net: 2 }, expert: { start: 5, cap: 6, every: 2, tough: 1, net: 2 } },
  camp: { goal: 'hold', all: { turns: 8 },
    easy: { start: 2, cap: 3, every: 2, tough: 0, heater: 6 }, normal: { start: 3, cap: 5, every: 2, tough: 1, heater: 6 }, hard: { start: 5, cap: 6, every: 1, tough: 1, heater: 5 }, expert: { start: 5, cap: 6, every: 1, tough: 1, heater: 5, power: 1 } },
  patrol: { goal: 'clear', all: { every: 0, cap: 9, turns: 8 },
    easy: { start: 3, tough: 0 }, normal: { start: 6, tough: 2 }, hard: { start: 8, tough: 3, power: 1 }, expert: { start: 9, tough: 4, power: 1, speed: 1 } },
  tower: { goal: 'break', all: {},
    easy: { start: 3, cap: 4, every: 2, tough: 0, box: 12 }, normal: { start: 4, cap: 5, every: 1, tough: 1, box: 18 }, hard: { start: 4, cap: 6, every: 1, tough: 2, box: 21, power: 1 }, expert: { start: 5, cap: 7, every: 1, tough: 2, box: 24, power: 1, speed: 1 } },
  last: { goal: 'rescue', all: { otters: 1 },
    easy: { start: 3, cap: 4, every: 2, tough: 0, net: 2 }, normal: { start: 6, cap: 7, every: 1, tough: 2, net: 3 }, hard: { start: 6, cap: 7, every: 1, tough: 2, net: 3, power: 1 }, expert: { start: 6, cap: 8, every: 1, tough: 3, net: 3, power: 1, speed: 1 } },
};
const NEEDED = ['ram', 'stove', 'pup', 'mast', 'net', 'mill', 'box', 'boss'], EXTRA = ['lost', 'camp', 'patrol', 'tower', 'last'];
const fightSetup = (id, mode) => ({ ...LAND_FIGHTS[id].all, ...LAND_FIGHTS[id][mode] });
if (typeof module !== 'undefined') module.exports = { LAND_FIGHTS, NEEDED, EXTRA, fightSetup };
