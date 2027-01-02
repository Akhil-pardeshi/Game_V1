// The Dim Flats: 22 columns by 54 rows, walked from the bottom to the top. Shared by the game and by the script that paints it.
// # forest   . open   : path   ~ river   = bridge   w ruined wall   r rock   G gate
// D dish   H home heater   s stove   l tall pillar   p broken solar panel
const MAP = [
  '######################', // 0
  '########......########',
  '######...DDDD...######',
  '######...DDDD...######',
  '#####r....:.....r#####', // 4 north hill: the boss drone waits below the dish
  '#####.....:......#####',
  '###......::......r.###',
  '##.......:..........##',
  '##.r.....:.....r....##',
  '####.....::...########',
  'wwwwwwwwwwGwwwwwwwwwww', // 10 the gate needs the mill stove and the signal box
  '###l......:......l..##',
  '#.........:...p......#',
  '#.r..w....::.....w..r#',
  '#....w.....:.....w...#',
  '#s...w..p..:.....w...#', // 15 mill stove, west. Ruined tower, east
  '#....w.....:.....w...#',
  '#.r..l....::.....l..r#',
  '##........:.........##',
  '###..r....:.....r..###',
  '##########:###########', // 20 a fallen rock, moved by the gorilla
  '####......:.....######',
  '##........::.......###',
  '#..........:........##', // 23 the gorilla in a net, east. Drone patrol, west
  '#..r.......:.....r..##',
  '#.........::........##',
  '##........:.......####',
  '~~~~~~~~~~=~~~~~~~~~~~', // 27
  '~~~~~~~~~~=~~~~~~~~~~~',
  '#.........:..........#', // 29 the small signal box that holds the bridge
  '#...r....::.......#..#',
  '##.......:.....r.....#',
  '#........::..........#',
  '#.s.......:......r..s#', // 33 lost otters, west. Old camp, east
  '##...r....:...#.....##',
  '###.......:...##...###',
  '####......:....#######',
  '#########.:.##########', // 37 the pup in the pass
  '#######...::..########',
  '####.......:.....#####',
  '##.........:..r....###', // 40
  '##....s...::.......###', // 41 the eagle's stove
  '###.......:......#####',
  '#####.....:...########',
  '##########:###########', // 44 the stray Ram drone
  '#######...::..########',
  '######...HH:...#######', // 46 home
  '######....::....######',
  '#######...:....#######',
  '######################',
  '######################',
  '######################',
  '######################',
  '######################',
];
const MW = 22, MH = MAP.length;
// Where things stand, as [row, column].
const SPOT = {
  start: [47, 11], elder: [47, 13], pups: [[46, 7], [48, 12], [47, 9], [45, 8], [48, 9]],
  ram: [44, 10], stove: [41, 7], pup: [37, 10], mast: [30, 13], net: [23, 14], rock: [20, 10], mill: [15, 2], box: [12, 10], boss: [5, 10],
  lost: [[33, 3], [34, 4]], camp: [33, 19], patrol: [24, 5], tower: [14, 19], last: [7, 4],
};
// The hovering drones around a fight that has not been won yet.
const GUARDS = {
  stove: [['beam', 40, 4], ['ram', 40, 8]], pup: [['beam', 36, 9], ['ram', 36, 11]], mast: [['burst', 31, 12], ['ram', 29, 14]], net: [['beam', 22, 15], ['burst', 24, 13]], mill: [['ram', 14, 3], ['burst', 16, 2]],
  box: [['ram', 12, 8], ['burst', 12, 12]], lost: [['beam', 32, 4]], camp: [['burst', 32, 18]], patrol: [['ram', 24, 5], ['beam', 23, 4], ['burst', 25, 6]], tower: [['beam', 15, 18]], last: [['beam', 7, 6], ['burst', 6, 5]],
};
// Places that turn from frost to green, with the radius in tiles.
const WARM = {
  home: [46.5, 10.5, 3.6], ram: [44, 10, 3], stove: [40.5, 8, 6], pup: [36, 10, 5], mast: [30, 12, 6.5], net: [23.5, 13, 6], mill: [15, 3, 5.5], box: [13, 10.5, 6], boss: [4.5, 10, 7],
  lost: [33, 3, 4.5], camp: [33, 18, 4.5], patrol: [24, 5, 5], tower: [15, 19, 4.5], last: [7, 4, 4.5],
};
const PAVED = [11, 19]; // rows with old paving stones
if (typeof module !== 'undefined') module.exports = { MAP, MW, MH, SPOT, GUARDS, WARM, PAVED };
