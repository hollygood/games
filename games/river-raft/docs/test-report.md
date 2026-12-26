# Test report: River Raft

**Verdict:** pass, still to be tried with a real child and camera
**Date and version:** 26 December 2026, first full version
**Tested with:** Chromium at 1280 x 800 and 390 x 780, Node 22

## Checked
| What | How | Result |
| --- | --- | --- |
| Rules, steering and ducking | 21 automatic tests, `node --test`. All 110 tests of all games | pass |
| Each mode finished by a pretend child, and the two gentle ones by somebody who stands still | same | pass |
| Steps and ducks near and far, at the edge of the picture, and with only the shoulders in view | same | pass |
| Wild Rapids played for 16 s by a pretend body that steps and ducks | browser | pass, no hearts lost |
| Wild Rapids from start to end screen with the keys | browser, clock sped up | pass |
| River, steps, game, pause and carry on chosen by hand | pretend body in a browser | pass |
| Stepping out of view pauses, coming back carries on | same | pass |
| "Turn camera off" stops the camera, and the same game carries on with the keys | same | pass |
| No camera: message, then a game with the keys | browser without a camera | pass |
| The real camera library starts and stops with the page rules on, and contacts no other site | browser with a test picture instead of a camera | pass |
| Started ten times in a row. Listed on the page with all games | browser | pass |

## Bugs
| # | Steps | Happened | Expected | Severity | For |
| --- | --- | --- | --- | --- | --- |
| 1 | Duck as soon as "Duck!" shows, then stand up | the branch still hit | safe | hurts play | game-designer, fixed and tested |
| 2 | Stand before a home in Ferry Friends | the captain hid the sign | sign can be seen | hurts play | art-director, fixed and looked at |

## Not tested
- **A real child and a real camera.** Is a step the right size for the room? Does a comfortable duck count? Change "Steps" in the menu, and tell the Boss.
- **How it sounds.**
- Safari.
