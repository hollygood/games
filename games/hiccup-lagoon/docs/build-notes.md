# Build notes: Hiccup Lagoon

- `src/cluster.js` what matches and falls, `src/game.js` the three games, `src/stops.js` the stops as text, `src/moves.js` camera to moves. None of them draws, so they are tested without a screen.
- `src/art.js` draws, `src/effects.js` what flies about, `src/main.js` screens, camera, words and loop.
- A new stop is a few lines of letters in `src/stops.js`. The tests check that it can be finished.
- `tests/pretend.js` makes a pretend player who aims, turns, steps and claps.
- `?test` in the address gives `window.game`. `game.pretend()` stands in for the camera, and `game.onBody(body, time)` moves the player.
- It is on the page with all games since the owner said yes on 28 December 2026.
