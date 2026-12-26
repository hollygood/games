# Build notes: Zest Storm

Plain browser modules, no build step, one canvas plus ordinary HTML for text and buttons.

| File | Job |
| --- | --- |
| `src/rules.js` | Score, hearts, time, combos. No drawing or clock |
| `src/spawner.js` | What is thrown, when and where |
| `src/blade.js` | Strokes and hit checks |
| `src/art.js`, `background.js`, `effects.js` | Drawing |
| `src/sound.js` | Music and effects |
| `src/main.js` | Scenes, input, main loop |

- The world is always 1000 units tall. Its width follows the window.
- Hand tracking is MediaPipe Hand Landmarker (`@mediapipe/tasks-vision` 1.5.0, Apache 2.0) with Google's hand model, stored in `shared/vendor/mediapipe/`. It works offline. It would send usage statistics (never pictures) to Google, so `security.mjs` blocks every outside connection. It uses the graphics chip and falls back to the processor.
- Looking for a second hand doubles the tracking time, so `HandTracker` uses a one-hand model and looks for a second hand every 0.6 s. Measured on the owner's M1 MacBook on 26 December 2026 with one hand up: 27 ms a picture before, 16 ms after. Drawing a frame takes about 2 ms.
- Best scores and settings are kept in the browser on this computer.
- Add `?test` to the address to get `window.game` in the console.
