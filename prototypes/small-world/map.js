// The Dim Flats: 22 columns by 42 rows. Shared by the game and by the script that paints it.
// # forest   . open   : path   ~ river   = bridge   w ruined wall   r rock   G gate   n net across the pass
// D dish   H home heater   s stove   b burrow mound   l tall pillar   p broken solar panel
const MAP = [
  '######################', // 0
  '########......########',
  '######...DDDD...######',
  '######...DDDD...######',
  '#####r...s:.....r#####', // 4 stove that powers the dish
  '#####.....:......#####',
  '######..r.:...r.######',
  '#######...:....#######',
  'wwwwwwwwwwGwwwwwwwwwww', // 8 gate
  '###l......:......l..##',
  '#.........:...p......#',
  '#.r..w....::.....w..s#', // 11 patrol stove, east
  '#s...w..p..:.....w...#', // 12 tiger den stove, west
  '#....w.....:...p.w...#',
  '#.r..l....::.....l..r#',
  '##........:.........##',
  '###..r....:.....r..###', // 16
  '~~~~~~~~~~=~~~~~~~~~~~',
  '~~~~~~~~~~=~~~~~~~~~~~',
  '#.........:..........#', // 19
  '#...r....::.......#..#',
  '##.......:.....r.....#',
  '###......::.........##',
  '####......:.....r..###', // 23
  '########..:..#########',
  '#########.:.##########', // 25 pass
  '#######...::..########',
  '####.......:.....#####',
  '##.........:..r....###', // 28
  '#..bb.....::......####',
  '#...:::::::......#####',
  '##.......#:#...#######', // 31
  '#########.:.##########',
  '#######...::..########', // 33
  '######...HH:...#######',
  '######....::....######',
  '#######...:....#######', // 36
  '######################',
  '######################',
  '######################',
  '######################',
  '######################',

];
const MW = 22, MH = MAP.length;
// Where things stand. The two starters you did not pick wait at friend1 and friend2.
const SPOT = {
  start: [35, 11], elder: [35, 13], pups: [[34, 7], [36, 12]],
  friend1: [28, 12], burrow: [30, 4], net: [25, 10], friend2: [23, 12],
  beaver: [19, 11], logs: [[20, 3], [21, 19], [23, 5]],
  box: [9, 10], tiger: [12, 2], patrol: [12, 19], dish: [4, 9], relic: [4, 10],
};
// Places that turn from frost to green, with the radius in tiles.
const WARM = { home: [34.5, 10.5, 3.6], pass: [24.5, 10, 6], burrow: [29.5, 4, 5], bridge: [19, 10, 5.5], ruins: [11, 10, 6], tiger: [12, 2, 5], patrol: [12, 19, 5], dish: [4, 10, 7] };
if (typeof module !== 'undefined') module.exports = { MAP, MW, MH, SPOT, WARM };
