# Battle test

Steps 1 and 2 of the prototype plan: is one tactics fight fun, and do different teams play differently?

You choose a team from six animals with 6 points, then fight on a generated board with one of three goals.

Open `index.html` in a browser. There is no build step.

- `engine.js`: battle rules and numbers. No page code, so it also loads in Node.
- `game.js`: board, taps, undo and fight records.
- To add an animal, give it an entry in `RULES` and `TEAM` (`engine.js`), and in `NAMES`, `ELEMENT`, `ABOUT` and `ART` (`game.js`).
- To tune the fight, change `RULES` in `engine.js`, and raise `RULES.version` so old and new fights can be told apart.
