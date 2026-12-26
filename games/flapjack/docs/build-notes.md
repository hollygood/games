# Build notes: Flapjack

Plain browser modules, no build step, one canvas plus ordinary HTML for text and buttons.

| File | Job |
| --- | --- |
| `src/flight.js` | Rules, towers, movement. No drawing, sound or camera |
| `src/worlds.js`, `src/worlds/` | The four worlds: hero, towers, treats, scenery and colours. Copy one to add another |
| `src/art.js`, `background.js`, `effects.js` | Drawing tools, moving scenery, crumbs and words |
| `src/sound.js` | Music and effects |
| `src/main.js` | Scenes, input, main loop |
| `shared/motion/body-tracker.js` | Finds the player's body with the camera |
| `shared/motion/jump-detector.js` | Turns body positions into jumps |

- The camera code from Zest Storm's hand tracker moved to `shared/motion/camera-tracker.js`, so both trackers use it. Zest Storm's own files did not change.
- Body tracking is MediaPipe Pose Landmarker, lite model (`@mediapipe/tasks-vision` 1.5.0, Apache 2.0), stored in `shared/vendor/mediapipe/`. It works offline. It would send usage statistics (never pictures) to Google, so `security.mjs` blocks every outside connection.
- Best scores and settings are kept in the browser on this computer.
- Add `?test` to the address to get `window.game` in the console.
