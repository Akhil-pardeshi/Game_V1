// The two upgrades of each animal, what they cost in the store, and how many upgrade chips each fight pays. engine.js holds what they do.
const PRICE = [2, 5], PAY = { lost: 2, last: 2, camp: 1, patrol: 1, tower: 1, boss: 3 };
const FROM = { lost: 'Two otters rescued', last: 'Otter on the hill rescued', camp: 'Camp stove kept burning', patrol: 'Drone patrol beaten', tower: 'Box below the ruined tower broken', boss: 'A gift from Beacon' };
const UPGRADES = {
  ferret: [['Slip through', 'Runs through drones. It cannot stop on the same tile.'], ['Dig', 'New skill button: digs a tunnel through a wall, once per fight. It can run through that tunnel again.']],
  armadillo: [['Big shell', 'Friends next to it take 1 less damage from every hit, down to 1.'], ['Roll', 'New skill button: rolls up to 3 tiles in a line. A drone in its way takes 1 damage and is pushed back 1 tile.']],
  skunk: [['Spray', 'New skill button: a drone up to 2 tiles away cannot attack this round. Then the spray rests for 1 round.'], ['Cloud', 'The spray covers 3 tiles side by side.']],
  eagle: [['Long lift', 'Lift sets its target down up to 4 tiles away instead of 2.'], ['Strong lift', 'Lift can also carry a gorilla.']],
  gorilla: [['Long throw', 'Rubble reaches 4 tiles in a line instead of 3.'], ['Hard throw', 'A drone hit by the rock is also knocked back 1 tile.']],
};
