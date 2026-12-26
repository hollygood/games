# Design: River Raft

## The idea
The raft goes where the player stands. There are three lanes, and branches across the whole river.

## One session, start to finish
Pick a river and a game by hand, stand in the middle of the picture, ride for one to two minutes, see the result, play again.

## Modes
| | Duckling River | Ferry Friends | Wild Rapids |
| --- | --- | --- | --- |
| What is different | collect | find the right home, no hurry | speed, 3 hearts |
| Goal | 15 ducklings | 6 friends | 30 rocks and branches |
| Things arrive | every 2.7 s, seen 4.8 s before | every 3 s, the raft waits at each | every 2.8 s down to 1.75 s, more when two lanes away |
| A bump | only a wobble | there are no rocks | costs a heart, then 1.3 s of peace |
| Branches | the raft waits, 10 s at most | the same | do not wait |
| Stars | 3 for 12 ducklings, 2 for 8, else 1 | 3 with at most one mistake or help, 2 with at most four, else 1 | counts what was passed |

**Ferry Friends:** step to a friend (0.35 s in the lane) and they hop on. Three homes come, each with a picture. Step to the one the friend wants, then duck to let them off. Ducking is the answer, so that standing somewhere while thinking is not. A wrong home says "Not my home!". After 7 s an arrow helps, after 18 s the friend gets off by themselves.
**Wild Rapids:** a rest and a heart after every ten. Up to number 12, the way through is never two lanes from the last one.

## Being fair
- A rock is hit within 0.45 of a lane, so half a step is enough. Up to 0.22 s late is fine.
- "Duck!" is called 1.1 s before a branch. Ducking from 0.8 s before to 0.22 s after counts, so somebody who ducks at the call and gets up again is safe.
- In Duckling River and Ferry Friends nothing can go wrong in the first ten seconds.

## Worlds
Maple River with Skip the otter, Snowmelt Bay with Flip the penguin, Lotus Valley with Mango the tiger, Lantern Creek with Moss the cat. "Surprise" picks a new one each game. Worlds change the look and music only.

## When things go wrong
Out of view for 2 s: the game pauses, and carries on 1 s after the player is back. After any pause the raft starts 2.4 s before the next thing, and where the player stands is the middle again.

## Tune in play
- "Steps" in the menu: small, normal, big.
- Wild Rapids: time between things 2.8 to 1.75 s (try 3.2 to 1.6). The call to duck 1.1 s before (try 0.9 to 1.4).
