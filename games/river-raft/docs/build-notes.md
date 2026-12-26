# Build notes: River Raft

- `src/raft.js` rules, `src/steps.js` body to steering. Neither draws, so they are tested without a screen.
- `src/art.js` draws the river in strips from the horizon down, then everything on it from far to near. Trees, rocks, signs and heads are drawn once per world and reused.
- `src/main.js` screens, camera, words and loop.
- `tests/pretend.js` makes a pretend player.
- `?test` in the address gives `window.game`. `game.pretend()` stands in for the camera, and `game.onBody(body, time)` moves the player.
