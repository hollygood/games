# Test report: Shh, Bear!

**Verdict:** pass, still to be tried with a real child and camera
**Date and version:** 25 December 2026, first full version
**Tested with:** Chromium at 1280 x 800 and 390 x 780, Node 22

## Checked
| What | How | Result |
| --- | --- | --- |
| Movement, disguises and rules | 14 automatic tests, `node --test` | pass |
| Each mode from menu to end screen, again, pause, menu and home, all by hand | pretend body in a browser. The walk was shortened to save time | pass |
| Standing still is never seen, being seen costs a heart, three hearts end Tricky Bear | same | pass |
| Tree, scarecrow and signpost shown and accepted, a missing one refused | same | pass |
| Stepping out of view pauses, coming back carries on | same | pass |
| "Turn camera off" really stops the camera, and the space bar takes over | same, and with the real camera library | pass |
| Camera library and its model start with the page rules from `security.mjs` switched on | browser with a test picture instead of a camera | pass |

## Bugs
| # | Steps | Happened | Expected | Severity | For |
| --- | --- | --- | --- | --- | --- |
| 1 | Lose a disguise in Silly Disguise, wait for the bear to sleep | the game froze | play goes on | blocks play | game-developer, fixed and checked again |

## Not tested
- **A real child and a real camera.** Does tiptoeing always count? Is standing still forgiven? If not, change "Bear's eyes" in the menu and tell the Boss.
- **How it sounds.** Does the silence when the bear stirs work as a warning?
- Safari.
