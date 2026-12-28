# One-battle test

Step 1 of the prototype plan: is one tactics fight fun?

Open `index.html` in a browser. There is no build step.

- `engine.js`: battle rules and numbers. No page code, so it also loads in Node.
- `game.js`: board, taps, undo and fight records.
- To tune the fight, change `RULES` in `engine.js`, and raise `rules` in `record()` in `game.js` so old and new fights can be told apart.
