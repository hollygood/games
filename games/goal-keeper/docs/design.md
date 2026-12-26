# Design: Goal Keeper

## The idea
The player looks out from the goal, over the shoulders of a keeper who copies every move. A rival runs up and shoots. A yellow ring shows where the ball will come and closes as it arrives. Any part of the body that is there in time stops it.

## One session, start to finish
Pick a pitch and a game by hand, stand in the middle of the picture, play one to two minutes, see the result, play again.

## Modes
| | Kickabout | Body Ball | Super Cup |
| --- | --- | --- | --- |
| What is different | any part, gentle | the right part, no hurry | speed, 3 hearts |
| Goal | 15 shots | 12 balls | 30 shots, three rivals |
| Ball in the air | 1.9 s | 1.5 s, then it hangs and waits | 1.55 s down to 0.98 s |
| Missed | "So close!", nothing lost | cannot be missed | costs a heart |
| Extra | after two goals in a row: 2.5 s and a bigger reach | hand, two hands, head, knee | curling shots from 8, far ones from 12, two balls at once from 13 |
| Stars | 3 for 12 saves, 2 for 7, else 1 | 3 with at most two slips, 2 with five, else 1 | counts saves |

**Body Ball:** the part that is asked for glows on the keeper. The right part has to touch for 0.12 s. A hand that stays 0.8 s on a head or knee ball counts as one slip and the words change to "With your head!". After 6 s an arrow helps, after 15 s the ball leaves by itself (a slip). Knees are left out when the camera cannot see them.
**Super Cup:** after every ten shots a new rival, 3 s of rest and one heart back. Two balls at once cost one heart at most, and never come twice in a row.

## Being fair
- Every ball is within arm's reach of where the player stands at the kick, so no steps are needed. Only the far shots of Super Cup ask for a lean.
- No ball goes where the camera cannot see the hand.
- A touch counts from 0.28 s before the ball arrives to 0.24 s after.
- The first two balls come straight at the tummy (one in Super Cup).
- While the player is not seen, the ball waits.

## Pitches
Sunny Park with Biscuit the dog, Beach Cup with Rio the parrot, Rooftop Court with Pepper the fox, Moon Stadium with Zib the alien. "Surprise" picks a new one each game. They change the look and music only. Rivals: Bruno the bull, Ella the elephant, Snap the crocodile.

## When things go wrong
Out of view for 2 s: the game pauses, and carries on 1 s after the player is back. After any pause the same shot is taken again.

## Tune in play
- Super Cup: ball in the air 1.55 to 0.98 s (try 1.8 to 1.2 if it is too hard).
- How near is near enough: `RADIUS` in `src/keeper.js` (hand 0.3, try 0.2 to 0.4).
