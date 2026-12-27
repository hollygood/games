# Test report: Little Pilot

**Verdict:** pass, still to be tried with a real child and camera
**Date and version:** 27 December 2026, first full version, then a faster Peak Dash
**Tested with:** Chromium at 1280 x 800, 1024 x 768 and 390 x 780, Node 22

## Checked
| What | How | Result |
| --- | --- | --- |
| Rules, steering, spins, landing | 22 automatic tests, `node --test` | pass |
| Each flight finished by a pretend child with slow reactions, and the two gentle ones by somebody who stands still | same | pass |
| All three flights from start to end screen by a pretend body that does only what the words and arrows say | browser, clock sped up, 14 flights, and 10 more after Peak Dash got faster | pass, no hearts lost, at least 41 of 45 stars |
| Fast Peak Dash with 200 pretend children each | same rules without a screen | reacting in 0.7 s: all finish. Missing one move in six: three in four finish |
| Place, flight, pause and carry on chosen by hand | pretend body in a browser | pass |
| Long steep tilts and arms held up do not press Pause | same | pass |
| Stepping out of view pauses, coming back carries on | same | pass |
| "Turn camera off" stops the camera, and the same flight carries on | same | pass |
| No camera: message, then a flight with the keys and by pointing | browser without a camera | pass |
| The real camera library starts and stops with the page rules on, and contacts no other site | browser with a test picture instead of a camera | pass |
| Started ten times in a row. Listed on the page with all games | browser | pass |

## Bugs
| # | Steps | Happened | Expected | Severity | For |
| --- | --- | --- | --- | --- | --- |
| 1 | Do what the arrows say in Peak Dash | "Good spot!" too close to a balloon, and a cheer hid the next arrow: hearts lost | safe | hurts play | game-developer, fixed and tested |
| 2 | Stand still in Follow the Goose | the plane followed by itself, 39 of 45 stars | the player has to steer | hurts play | game-designer, fixed and tested |
| 3 | One hand leaves the picture | taken for pointing, no steering | the other hand steers | hurts play | motion-specialist, fixed and tested |

## Not tested
- **A real child and a real camera.** Is the tilt right? Change "Tilt" in the menu. Is the last gear of Peak Dash exciting or too much? Do arms get tired before the rests? Tell the Boss.
- **How it sounds.**
- Safari.
