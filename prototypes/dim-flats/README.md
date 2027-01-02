# The Dim Flats

The first land, playable from start to boss: a walk map, 13 tactics battles on hexagon tiles, upgrade chips and a store.

- `page/`: the game. Open `page/index.html` in a browser. Fight records are only kept when it runs as a Claude artifact.
- `source/`: Python and JavaScript that made the pictures, and the checks.
  - `game.js width height starter mode shots motion [fights]` plays fights by tapping and compares them with the rules. Also `stv.js` (store), `loss.js` (Try again, Restart, Leave), `up.js` and `upui.js` (upgrades), `faces.js` (conversations).
  - `portraits/`: the animals and drones, made with Blender (`pip install bpy OpenEXR`).
  - The scripts expect the folders of the machine they were written on, so their paths need changing before they run elsewhere.
