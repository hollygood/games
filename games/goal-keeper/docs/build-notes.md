# Build notes: Goal Keeper

- `src/keeper.js` rules, `src/body.js` camera to keeper, `src/pose.js` mouse and keys to keeper. None of them draws, so they are tested without a screen.
- `src/art.js` draws. The place behind is drawn once for each window size.
- `src/main.js` screens, camera, words and loop.
- `tests/pretend.js` makes a pretend player.
- `?test` in the address gives `window.game`. `game.pretend()` stands in for the camera, and `game.onBody(body, time)` moves the player.
