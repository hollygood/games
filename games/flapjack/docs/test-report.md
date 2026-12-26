# Test report: Flapjack

**Verdict:** pass with known gaps. The first real play test missed many jumps. That is fixed, but the fix has not been tried with a real camera yet.
**Date and version:** 26 December 2026, third version
**Tested with:** Chromium (the Playwright build) on Linux, no graphics card. Not yet Safari, Chrome on a Mac, or a real webcam.

## Checked
| What | How | Result |
| --- | --- | --- |
| Rules, jump detection and everything in Zest Storm | `npm test` | 46 of 46 pass |
| Each mode can be flown with late, spaced-out jumps | A pretend player, 20 flights a mode | works, never more than about one jump a second |
| The modes differ | A clumsier pretend player, 40 flights a mode | middle score: 31 towers in Big Jumps, 7 in Sky High |
| Four worlds | Screenshots of menu and play in each, ten flights in a row | no errors, never the same world twice in a row, a chosen world stays |
| Hero pictures in the menu | Mouse, touch and keyboard, wide screen, small laptop and phone | each picture opens its own world, the choice is kept after closing the page |
| Jumping at the camera | A photo of a real person, moved up and down like a jump, as the webcam | 12 of 12 jumps counted once each over two rounds, even at about 9 pictures a second |
| Small hops, no standing still, dim and blurry (second version) | The same photo, hopping 5 cm or so every 0.9 s, as the webcam | about 30 pictures a second: 10 of about 11 counted, the first version caught 5. About 7 a second: 13 of about 20, the first version caught none |
| Small, non-stop, wandering and flickering jumps | Made-up body positions, 20 runs each | 97% or more counted, no extra flaps |
| Waving, shrugging, slow crouching, walking closer | Made-up body positions | none counted as a jump |
| Player leaves and comes back | Same video | pauses, then waits for a jump |
| Camera missing | Browser without a camera | clear message, space bar works |
| Tab hidden, window resized, ten quick restarts | Script | works, no errors |
| Wide screen and phone size | Screenshots | readable, nothing covered |
| Outside requests | Watched while playing with the camera | none |
| Sound levels | Music and effects rendered to numbers | no clipping, effects above the music |
| Zest Storm after the shared camera code moved | Its tests, and a moving photo of a hand as the webcam | tests pass, hand found in 42 of 44 pictures, game starts. Slicing by hand was not measured again |

## Bugs
| # | Steps | Happened | Expected | Severity | For |
| --- | --- | --- | --- | --- | --- |
| 1 | Owner jumped several times in Little Hops | Many jumps did nothing | One flap each | hurts play | motion-specialist, fixed 26 December, needs another real try |

## Not tested
| What | Why | Check for the owner |
| --- | --- | --- |
| A real child jumping | Needs a person and a camera | Play Little Hops. Does every jump flap, and nothing else? If small hops are missed, set "Jump size" to small. If it flaps by itself, set it to big |
| How tiring it is | Needs a person | Is one minute of Little Hops about right? |
| Smoothness and delay on the Mac | The test computer has no graphics card | Does the bird flap while the player is still in the air? |
| How it sounds | Only levels were measured | Listen to a full flight |
