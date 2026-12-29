# Hexagon battle

A trial of the battle on hexagon tiles: the ferret, eagle and gorilla in "Break the signal box". Everything else about the game stays in `../battle-test`, which this folder does not touch.

Open `index.html` in a browser. There is no build step.

- `engine.js`: the battle-test rules ported to hexagons. All six animals and all three goals are ported and run in the simulation, but the page only offers this one fight.
- `game.js`: the board, taps, animations and fight records.
- `simulate.js`: a simple computer player. `node simulate.js [engine.js] [fights per level] [goal] [level]` also accepts the square engine, so the two can be compared.

## Choices made for hexagons

- Columns stand upright, so straight up and straight down exist and nothing goes straight sideways. The board is 7 columns of 8 and 7 tiles (53, against 48 squares) and takes the same room on a phone.
- Tiles use axial coordinates: straight lines are still repeated additions, so most of the square rules carried over.
- A drone's front is 3 tiles, its sides 2 and its back 1.
- Boards have 8 to 12 walls instead of 6 to 10.
- Animals reach about 40% more tiles per move, which made the fight easier. The signal box has 1 to 4 more health per level to make up for it. Rescue and Survival have not been rebalanced.

Share of fights the computer player wins, 150 per level:

| Level | Squares | Hexagons, same numbers | Hexagons, box health raised |
| --- | --- | --- | --- |
| 1 | 99% | 100% | 100% |
| 2 | 91% | 99% | 92% |
| 3 | 81% | 95% | 88% |
| 4 | 68% | 83% | 67% |
| 5 | 40% | 70% | 47% |
