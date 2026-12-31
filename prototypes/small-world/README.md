# The Dim Flats: small world prototype

The first land of the game, rebuilt on 2026-12-30 as a starter map with tutorial fights (Akhil).

- Pick a starter that costs 1 and has a passive skill: ferret, armadillo or skunk. The eagle (cost 2) joins after fight 2 and the gorilla (cost 3) in fight 5. The team never has more than these three here.
- Eight needed fights: a stray Ram drone, the eagle's stove (5 turns, teaches the eagle's Lift), a trapped pup, the bridge's signal box, the gorilla in a net, the mill stove, the gate's signal box (these two in any order) and the boss drone.
- Five optional fights: two lost otters, the old camp, a drone patrol, the ruined tower and the last trapped otter. Each gives a part for the navigator.
- The boss drone becomes the navigator: a button at the top that opens the map. It never walks along. Parts add functions to it. This is a first version, still to be discussed.
- Tips show in fights 1 to 5 and the boss fight until each is won once. The menu turns them off, or on again.
- Fight 1 has the same numbers on every difficulty. Fights 1 and 2 always use the same board, so that the tips fit.
- Walk by tapping, by sliding a thumb, or with the arrow keys. Enter talks. Places turn from frost to green as you help them.
- The player picks Easy, Normal, Hard or Expert before a walk, and every fight of that walk uses it. Try again replays the same board at the same difficulty.
- One friend walks beside the leader. Tap a head in the top bar to lead with that animal.
- It saves on the device (version 2; walks from the older land cannot be continued) and writes one record per run (`runs`) and per fight (`fights`) to the page's database.

## Files

- `map.js`: the map as text, and where everyone stands.
- `fights.js`: the goal and numbers of each fight on each difficulty.
- `tips.js`: the tips of the tutorial fights.
- `world.js`: walking, talking, story, fights and drawing.
- `build.js`: `node build.js` joins this folder and `../hex-battle` into `page/`. Open `page/index.html`.
- `source/save.sh`: repaints every picture into `land/` (needs Playwright and Pillow).

## How hard it is

Share of fights a careful computer player wins. People do better than it does, so read it only as a comparison. Fight 1 can be won by every starter in 3 to 6 turns.

| Fight | Normal | Hard | Expert |
| --- | --- | --- | --- |
| 2. The eagle's stove | 100% | 100% | 97% |
| 3. Trapped pup | 95% | 79% | 79% |
| 4. Bridge signal box | 93% | 75% | 73% |
| 5. Gorilla in a net | 88% | 79% | 62% |
| 6. Mill stove | 90% | 67% | 55% |
| 7. Gate signal box | 79% | 53% | 53% |
| 8. Boss drone | 81% | 62% | 52% |
| Two lost otters | 96% | 82% | 67% |
| Old camp | 96% | 78% | 67% |
| Drone patrol | 89% | 89% | 42% |
| Ruined tower | 79% | 69% | 53% |
| Last trapped otter | 87% | 73% | 70% |
