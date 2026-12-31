# Hexagon battle

The game's battle, on hexagon tiles. Akhil chose hexagons over squares on 2026-12-29, so this is the version to build on. `../battle-test` is the older square version, kept as it was.

Open `index.html` in a browser. There is no build step.

- `engine.js`: battle rules and numbers. To tune a fight, change `RULES` and raise `RULES.version`.
- `game.js`: the board, taps, animations and fight records. `../small-world` uses it too.
- `art-source/`: the miner, the fallen rock, the skunk and the boss drone, painted with the tools in `../battle-test/art-source`. `node render.js outdir` makes the PNGs, which were then cropped and saved as 240 pixel webp.
- `simulate.js`: a simple computer player. `node simulate.js [engine.js] [fights per level] [goal] [level]` also accepts the square engine, so the two can be compared.

## Choices made for hexagons

- Columns stand upright, so straight up and straight down exist and nothing goes straight sideways. The board is 7 columns of 8 and 7 tiles (53, against 48 squares) and takes the same room on a phone.
- Tiles use axial coordinates: straight lines are still repeated additions, so most of the square rules carried over.
- A drone's front is 3 tiles, its sides 2 and its back 1.
- Boards have 8 to 12 walls instead of 6 to 10.
- Animals reach about 40% more tiles per move, which made every goal easier. To make up for it, the signal box has 1 to 4 more health per level, Rescue and Survival have one more drone, the heater has less health, and freed otters move 2 tiles instead of 3.

Share of fights the computer player wins with the ferret, eagle and gorilla (80 to 150 per level). It is a weaker player than a person, so read it only as a comparison:

| Goal | Tiles | Level 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- | --- |
| Break the signal box | Squares | 99% | 91% | 81% | 68% | 40% |
| | Hexagons | 100% | 93% | 85% | 64% | 48% |
| Rescue survivors | Squares | 86% | 53% | 49% | 28% | 21% |
| | Hexagons | 91% | 68% | 59% | 28% | 24% |
| Survival mode | Squares | 84% | 76% | 71% | 71% | 61% |
| | Hexagons | 85% | 80% | 78% | 69% | 55% |

## Difficulties

`MODES` in `engine.js` holds the numbers for Easy, Normal, Hard and Expert. Drones can now also do more damage (`power`) and move farther (`speed`). Akhil and Ankita won 18 of 19 fights at levels 3 to 5, with nearly every animal left standing, so Normal is close to those levels and Hard and Expert go beyond them.

Share of fights a careful computer player wins (36 to 48 fights each, with teams the players used). People do better than it does, so read it only as a comparison:

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| First rescue (2 or 3 animals) | 90% | 88% | 70% | 44% |
| Break the signal box | 100% | 92% | 50% | 36% |
| Rescue survivors | 83% | 75% | 42% | 28% |
| Survival mode | 100% | 97% | 81% | 50% |
| Escort the miner | 100% | 88% | 71% | 55% |

## Escort the miner (2026-12-30)

The goal of its own for Burrow Cities, the second land. On this page you now pick the goal and the difficulty of each fight. The small world does not use it yet, because it belongs to the next land.

- A mole miner walks to the gate at the top by itself, after the drones have acted: 1 tile a turn, or 2 with a friend beside it. Dots show its path, and the yellow ones show where it goes this turn (`minerPlan`).
- Rocks fall on its best path. It digs 1 health a turn, and animals can strike them. The gorilla's rubble hits them too.
- Drones aim at it as they aim at a heater. It cannot be lifted, pushed or healed.
- The fight is lost when the miner falls or turn 10 ends.

## Added for the new Dim Flats (2026-12-30)

- **Skunk** (cost 1, passive): any drone it strikes turns to face away, so its red stripes turn too and its back is open. Akhil approved it as the third starter.
- **Beat the drones** (`clear`) and **Beat the boss drone** (`boss`) are two more goals. They are not in the goal picker on this page; `../small-world/fights.js` uses them.
- **Beacon**, the boss drone: strikes on its front do 1. On odd turns it fires three beams from its front, on even turns it blasts all 6 tiles around it. It cannot be lifted, pushed or knocked. The name is a placeholder.
- `newBattle` takes a `setup`: `turns`, `kinds` (which drones), `captive` (an animal in a net that fights along once freed), `beside` (an animal that starts next to the heater), `noSkill`, `boss` (its health), `every` (0 means no new drones).
- `begin({ coach })` shows tips during a fight. A coach is a function that looks at the fight and answers with one tip, or nothing.
