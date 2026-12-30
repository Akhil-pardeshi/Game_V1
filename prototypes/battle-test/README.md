# Battle test (square tiles)

Replaced by `../hex-battle`. Kept because the first Dim Flats page is built from it.

Steps 1 and 2 of the prototype plan: is one tactics fight fun, and do different teams play differently?

You choose a team from six animals with 6 points, then fight on a generated board with one of three goals.

Open `index.html` in a browser. There is no build step.

- `engine.js`: battle rules and numbers. No page code, so it also loads in Node.
- `game.js`: board, taps, undo and fight records.
- To add an animal, give it an entry in `RULES` and `TEAM` (`engine.js`), and in `NAMES`, `ELEMENT` and `ABOUT` (`game.js`). It also needs two pictures in `art/`: `<name>.webp`, the head on the board, and `<name>-scene.webp`, for the team screen.
- To tune the fight, change `RULES` in `engine.js`, and raise `RULES.version` so old and new fights can be told apart.
- `art-source/`: draws the pictures as SVG. `node art-source/render.js <folder>` (needs Playwright) saves each character as `<name>.png` (scene) and `<name>-cut.png` (head). The files in `art/` are those, cropped square, scaled to 300 and 240 pixels, and saved as WebP.
