# Design: Hiccup Lagoon

## The idea
Fig the axolotl has the hiccups. Every clap is a hiccup, and every hiccup is a bubble. Three of a kind burst. Friends caught in the bubbles come free, swim down and cheer beside Fig.

## Games
| | Friend Trail | Big Wheel | Bubble Rain |
| --- | --- | --- | --- |
| What is different | aim and think, no hurry | turn the bubbles, not the shot | be quick, 3 hearts |
| The move | both hands to the side to aim | tilt both arms like a steering wheel | step left and right |
| The shot | bounces off the walls | straight up | straight up |
| Goal | free every friend, 12 stops | reach the middle of 4 wheels | last as long as you can |
| Missed | nothing lost | nothing lost | bubbles in the water cost a heart |
| Stars | 3 up to the par of the stop, 2 up to 1.7 times that, else 1 | the same, par 22 | counts points |

## Rules
- Three or more of a colour burst. What hangs on nothing falls. Friends come free beside a burst or when they fall.
- **Teahouse:** china cups never match, they only fall. **Cave:** a lamp bursts everything around it as soon as a bubble touches it. **Ice Pond:** frozen bubbles melt when a bubble lands or bursts beside them. The last stop has all three.
- **Next bubble:** 85 in 100 are of use right now. After five that did nothing comes a wild one that fits anywhere.
- **Window full:** a very big hiccup blows the lowest rows away. Nobody loses for it.
- **Big Wheel:** touching the friend in the middle bursts the whole wheel. Rings and colours: 2 and 3, 3 and 3, 3 and 4 with 2 lamps, 3 and 5 with 3 lamps. 2.6 s of rest between wheels.
- **Bubble Rain:** falls 6 units a second, faster with every wave. A wave ends after 35 bubbles, then 40, 45... Then 4 s of rest, a heart back, and from the third wave a new colour every two waves. A bubble is a point, a friend 5.

## Being fair
- The dots show where the bubble goes, the ring where it stays, and that is exactly what happens.
- Near a good place the aim goes there by itself: 6 degrees on the trail, 9 on the wheel, half a bubble more than its width in the rain. Then the dots are yellow.
- While the hands come together the aim stays where it was before the clap.
- A clap up to 0.45 s too early still counts.
- While the player is not seen, everything waits.

## When things go wrong
Out of view for 2 s: the game pauses, and carries on 1 s after the player is back.

## Tune in play
- Speed of Bubble Rain: `waveFor` in `src/game.js`.
- How much the aim helps: `HELP` in `src/game.js`.
- How near the hands must come for a clap: `SHUT` in `src/moves.js` (0.33 of a body length, try 0.25 to 0.45).
- Stars: `par` for each stop in `src/stops.js`.
