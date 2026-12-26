# Test report: Zest Storm

**Verdict:** pass with known gaps. Nobody has played it in front of a real camera yet.
**Date and version:** 21 December 2026, first version
**Tested with:** Chromium (the Playwright build) on Linux, no graphics card. Not yet Safari, Chrome on a Mac, or a real webcam.

## Checked
| What | How | Result |
| --- | --- | --- |
| Rules, throwing, hit checks, hand smoothing | `npm test` | 19 of 19 pass |
| Mouse: menu, Classic, pause, resume, game over, play again | Played by a script in the browser | works |
| Hand tracking starts and finds hands, from this folder only | Moving photo of real hands as the webcam | works, no outside requests |
| Tracking keeps up with a blurred swing | 99 blurred frames of that photo | a hand found in all 99 |
| Slicing by hand | Those tracked positions replayed at 30 a second | 12 to 16 fruit sliced in about 20 s of play, menus work |
| Hand leaves and returns | Same replay, stopped and restarted | pauses, then counts back in |
| Camera missing or refused | Browser without a camera, refused permission | clear message, mouse still works |
| Tab hidden, window made narrow, ten quick restarts | Script | works, no errors |
| Sound levels | Music and effects rendered to numbers | no clipping, effects above the music |

## Bugs
None open.

## Not tested
| What | Why | Check for the owner |
| --- | --- | --- |
| Real hand in a real room | Needs a person and a camera | Play Breeze once. Do swings land where you expect? If your arm travels too far, set "Arm swing" to small |
| Smoothness on the Mac | The test computer has no graphics card | Does the fruit move smoothly while you swing? |
| How it sounds | Only levels were measured | Listen to a full game |
| The AI team in a live conversation | Claude Code was not signed in on the test computer. Role files were checked for structure only | Open `talk-to-boss.command` and ask who is on the team |
