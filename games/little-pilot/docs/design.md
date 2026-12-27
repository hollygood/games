# Design: Little Pilot

## The idea
The player stands with arms out like wings, and the little plane tilts as they do. Every flight has a real take-off and a real landing, made with the arms.

## One session, start to finish
Pick a place and a flight by hand, spread the arms to take off, fly for about a minute, lower the arms to land, see the result, play again.

## Flying
- **Take off:** the plane waits on the runway until both arms are out. After 14 s it goes by itself.
- **Steer:** tilting turns the plane, at most 1.35 "lanes" a second. The sky is 2 lanes wide. Level wings, or resting arms, fly straight on. Up and down is done by the plane.
- **Spin:** both arms up makes a barrel roll, at any time. It never does harm.
- **Land:** the plane lines itself up. Lowering the arms brings it down, in 2.4 s or more. After 9 s it lands by itself.

## Modes
| | Hoop Flight | Follow the Goose | Peak Dash |
| --- | --- | --- | --- |
| What is different | aim at one thing at a time | stay on a winding trail | speed, low between the mountains, 3 hearts |
| Goal | 12 hoops | 45 stars | 32 mountains and balloons |
| Things arrive | every 3.1 s | every 0.95 s, along a smooth path | every 2.4, 2.1, 1.85 and 1.65 s in the four gears, 0.45 s more for a long way |
| Missed | nothing lost | nothing lost | costs a heart, then 1.5 s of peace |
| Rest for the arms | 4 s after every 4 hoops, then a spin | 4 s after every 15 stars, then a spin | 3 s and a heart after every 8, then the next gear |
| Stars | 3 for 10 hoops, 2 for 6, else 1 | 3 for 34 stars, 2 for 18, else 1 | counts what was passed |

**Peak Dash gears:** the owner found the three flights too alike and asked for a faster Peak Dash. It now flies at 3.2, 4, 4.8 and 5.6 (the others at 2.1), at half the height so that the ground rushes by, with streaks of wind. The plane also turns quicker, 1.6 to 2.05, so that it stays fair.

## Being fair
- A hoop counts within 0.3 of a lane, a star within 0.3. With nearly level wings the plane is drawn gently towards a hoop.
- A mountain is hit within 0.42 of its lane, a balloon within 0.36. Balloons drift slowly and stop drifting before they arrive.
- In Peak Dash the way through is never two lanes away before number 11.
- The first hoop is straight ahead. Nothing can go wrong in the first ten seconds of the two gentle flights.

## Places
Patchwork Farm with Truffle the pig, Button Bay with Kiko the koala, Pincushion Desert with Rusty the red panda, Moonlight Town with Bramble the hedgehog. "Surprise" picks a new one each flight. They change the look and music only.

## When things go wrong
Out of view for 2 s: the game pauses, and carries on 1 s after the player is back. After any pause the plane starts 2.4 s before the next thing.

## Tune in play
- How far to tilt: "Tilt" in the menu, small, normal or big. The sharpest turn comes with the arms at about 20, 30 or 40 degrees.
- How fast the plane turns: 1.35 (try 1.0 to 1.7), `TURN` in `src/flight.js`.
- Peak Dash: `GEARS` in `src/flight.js`, speed, time between things and turning for each gear.
- Rest for the arms: 4 s after about 12 s of flying.
