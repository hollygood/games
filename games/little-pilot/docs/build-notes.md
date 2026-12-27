# Build notes: Little Pilot

- `src/flight.js` rules, `src/wings.js` body to wings. Neither draws, so they are tested without a screen.
- `src/art.js` draws: sky and hills once for each window size, then the quilt in rows from far to near, then everything in the sky and on the ground from far to near.
- `src/main.js` screens, camera, words and loop.
- `tests/pretend.js` makes a pretend player.
- `?test` in the address gives `window.game`. `game.pretend()` stands in for the camera, and `game.onBody(body, time)` moves the player.
- For another airplane idea: `wings.js`, `worlds.js` and `art.js` know nothing about scoring. A new flight is one more list in `flight.js`.
