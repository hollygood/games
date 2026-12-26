# Design: Flapjack

## The idea
One jump, one flap. The hero glides down slowly, and the player's jumps keep it level with the gaps. Real jumps are slower and more tiring than taps, so everything is gentler than in other games of this kind.

## One session, start to finish
Pick a mode, step back until the camera sees head and hips, stand still for a moment, jump to take off, fly, see the score, jump to fly again. Only the mode needs a click.

## Rules
- Flying through a gap: 1 point. Treat: 1 point.
- Every tower is too tall to walk past, so nobody scores without jumping. In Little Hops and Big Jumps the ground is a safe place to rest.
- A bump costs a heart and the point for that tower. The hero then passes through things for 1.8 s, so one mistake never costs two hearts.
- Every 10 towers give a heart back, up to three.
- Five in a row gets a cheer and fuller music, but no extra points.

## Modes
Each mode adds something you can see, not only speed.

| | Little Hops | Big Jumps | Sky High |
| --- | --- | --- | --- |
| What is different | slow, wide, cannot be lost | gaps go high, then low | gaps slide up and down, and touching the ground costs a heart |
| Ends | after 60 s | after 3 bumps | after 3 bumps |
| Jumps that keep the hero level | one every 1.75 s | one every 1.4 s | one every 1.2 s |
| Gap (the screen is 900 tall) | 420 | 340 | 305 |
| How high one jump lifts the hero | 190 | 165 | 150 |
| Speed | 185 | 265, up to 35% more | 310, up to 35% more |
| From one gap to the next | up to 130 | 130 to 250 | 60 to 200, and each slides 50 either way |

The first two gaps are always 420 or wider and never slide. Speed rises evenly over the first 40 towers. In Sky High the ground throws the hero back up, so there is time to jump again.
A pretend clumsy child passes about 31 towers in Big Jumps and 7 in Sky High before losing three hearts.

## Worlds
| World | Hero | Towers | Treat |
| --- | --- | --- | --- |
| Breakfast Table | Flapjack the pancake bird | pancakes, waffles | strawberry |
| Bubble Bay | Puff the pufferfish | tube coral, crates | shell |
| Moon Station | Zip the robot | fuel drums, solar panels | star |
| Dragon Castle | Ember the baby dragon | stone towers, iron gates | gem |

The menu shows a picture of each hero. The child picks one and keeps it, or picks "Surprise" (the first setting) for a new world each flight, never the same one twice in a row. Worlds change the look and music only, so scores stay fair. In every world the day moves on every 30 s.

## When things go wrong
- Player out of view for 1.5 s: the game pauses, and waits for a jump once they are back and standing still.
- After any pause the hero hangs still until the next jump, so there is no countdown to catch.
- A jump cannot start the next game in the first 2.2 s after a flight ends.
- No camera, or permission refused: a message says what to do, and the space bar works.

## Tune in play
- Jumps per minute in each mode (`beat` in `src/flight.js`, try 1.1 to 2).
- Little Hops length: 60 s (try 45 to 90).
- Sky High: gap 305 (try 285 to 330), slide 50 (try 30 to 60).
