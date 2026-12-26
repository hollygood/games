# Test report: Shape Squeeze

**Verdict:** pass, still to be tried with a real child and camera
**Date and version:** 26 December 2026, first full version
**Tested with:** Chromium at 1280 x 800 and 390 x 780, Node 22

## Checked
| What | How | Result |
| --- | --- | --- |
| Shapes, holes and rules | 19 automatic tests, `node --test` | pass |
| All 15 shapes recognised near and far, untidy ones too. Just standing fits none | same | pass |
| Each mode from start to end screen. Squeeze Rush won, and lost after three splats. Doing nothing in Peekaboo still finishes | pretend body in a browser, clock sped up | pass |
| Hero, game, pause, carry on and All games chosen by hand | pretend body in a browser | pass |
| Stepping out of view pauses, coming back carries on | same | pass |
| "Turn camera off" stops the camera, "on" carries on with the same game | same | pass |
| No camera: message, then a whole game with the number keys | browser without a camera | pass |
| Real camera library, with the page rules on, reads a photo of a person correctly and contacts no other site | browser with a photo instead of a camera | pass |

## Bugs
| # | Steps | Happened | Expected | Severity | For |
| --- | --- | --- | --- | --- | --- |
| 1 | Do a flamingo when a star is asked | could count as feet apart | not a star | hurts play | motion-specialist, fixed and checked again |

## Not tested
- **A real child and a real camera.** Are crouching and one foot up noticed? Are shapes too strict or too easy? Change "Holes" in the menu, and tell the Boss.
- **How it sounds.**
- Safari.
