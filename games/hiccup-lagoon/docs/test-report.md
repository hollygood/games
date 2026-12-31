# Test report: Hiccup Lagoon

**Verdict:** pass, still to be tried with a real child and camera
**Date and version:** 27 December 2026, first full version
**Tested with:** Chromium at 1280 x 800, 1024 x 768, 820 x 900 and 390 x 780, Node 22

## Checked
| What | How | Result |
| --- | --- | --- |
| Rules, stops, moves, claps | 34 automatic tests, `node --test` | pass |
| All 12 stops, 39 times each, by a pretend child who follows the words, and by one who claps anywhere | same | all finished, usually in 3 to 11 claps |
| Claps counted once, near, far, shaky, and when one hand hides the other | same | pass |
| Three stops, Big Wheel and Bubble Rain from start to end screen by a pretend body that only reads the big words | browser, clock sped up | pass |
| The same with the arrow keys and space only | same | pass |
| Mouse aims and shoots, a tap shoots on a phone | browser | pass |
| Game, stop, pause and carry on chosen by hand. With Hand control off a hand presses nothing | pretend body in a browser | pass |
| Aiming and clapping do not press Pause | same | pass |
| Stepping out of view pauses, coming back carries on | same | pass |
| "Turn camera off" stops the camera | browser with a test picture instead of a camera | pass |
| The real camera library starts with the page rules on, and contacts no other site | same | pass |
| No camera: message, then a game without | browser without a camera | pass |
| Started ten times in a row | browser | pass |

## Bugs
| # | Steps | Happened | Expected | Severity | For |
| --- | --- | --- | --- | --- | --- |
| 1 | Touch a lamp in the first version of the cave | half the window burst, stops over in one clap | a small boom | hurts play | game-designer, fixed and tested |
| 2 | Win a stop | words ran over the window | beside it | cosmetic | game-developer, fixed |
| 3 | Look for the next bubble | hidden behind Fig | beside Fig | hurts play | art-director, fixed and looked at |

## Not tested
- **A real child and a real camera.** Is every clap seen? Is aiming with the hands easy? Is Bubble Rain too slow or too fast? Tell the Boss.
- **How it sounds.**
- Safari.
