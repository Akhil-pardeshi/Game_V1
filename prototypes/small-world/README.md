# The Dim Flats: small world prototype (plan step 3)

Question: does exploring make you want the next fight? Pass mark: testers finish it without being told where to go.

- Lead a ferret, an eagle or a gorilla, and find up to five more animals.
- Walk by tapping, by sliding a thumb, or with the arrow keys. Enter talks.
- Three fights are needed to finish (pup, signal box, relic). Two are optional (tiger's stove, two trapped otters).
- Places turn from frost to green as you help them.
- Fights use the code in `../hex-battle`. The player picks Easy, Normal, Hard or Expert before a walk, and every fight of that walk uses it (`MODES` in the battle's `engine.js`; Akhil, 2026-12-30). Try again replays the same board with the same team (Akhil, 2026-12-29).
- Change team, in a fight or after a loss, restarts the same board with other animals.
- One friend walks beside the leader, and the rest wait in the top bar (Akhil chose this over three other ways, 2026-12-30). Tap a head there to lead with that animal.
- It saves on the device and writes one record per run (`runs`) and per fight (`fights`) to the page's database.

## Files

- `map.js`: the map as text, and where everyone stands.
- `world.js`: walking, talking, fights and drawing.
- `build.js`: `node build.js` joins this folder and `../hex-battle` into `page/`. Open `page/index.html`. `node build.js <folder> battle-test` builds the older square version.
- `source/save.sh`: repaints every picture into `land/` (needs Playwright and Pillow).
