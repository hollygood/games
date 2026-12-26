# Test report: Goal Keeper

**Verdict:** pass, still to be tried with a real child and camera
**Date and version:** 26 December 2026, first full version
**Tested with:** Chromium at 1280 x 800, and at 390 x 780 for the menu and one moment of play. Node 22

## Checked
| What | How | Result |
| --- | --- | --- |
| Rules, saves, tracking | 19 automatic tests, `node --test` | pass |
| Each mode finished by a pretend child, near and far from a shaky camera, and the two gentle ones by somebody who stands still | same | pass |
| Super Cup played for 16 s by a pretend body | browser | pass, no hearts lost |
| Each mode from start to end screen with the mouse and with the keys | browser, clock sped up | pass |
| Pitch, game, pause and carry on chosen by hand | pretend body in a browser | pass |
| Stepping out of view pauses, coming back carries on | same | pass |
| "Turn camera off" stops the camera, and the same game carries on without | same | pass |
| No camera: message, then a game with the mouse | browser without a camera | pass |
| The real camera library starts and stops with the page rules on, and contacts no other site | browser with a test picture instead of a camera | pass |
| Started ten times in a row. Listed on the page with all games | browser | pass |

## Bugs
| # | Steps | Happened | Expected | Severity | For |
| --- | --- | --- | --- | --- | --- |
| 1 | Let a ball hang in Body Ball | it slid out of its ring | it stays in the ring | hurts play | art-director, fixed and looked at |
| 2 | Stand still in Kickabout after two goals | some balls saved themselves | the player has to move | hurts play | game-designer, fixed and tested |
| 3 | Let the arms hang | elbows bent across the chest | bent outwards | cosmetic | art-director, fixed and looked at |

## Not tested
- **A real child and a real camera.** Is Super Cup too fast? Does lifting a knee count easily? Tell the Boss.
- **How it sounds.**
- Safari.
