# Design: Zest Storm

## The idea
Fruit leaps out of a lantern-lit orchard while a storm gathers. Swing through the fruit, stay clear of the thunderclouds. The pleasure is one big swing that catches several fruit at once.

## One session, start to finish
Choose hands or mouse, slice a fruit in the menu to pick a mode, 3-2-1, play, see the score, slice "Again" or "Menu". Every choice after the first click can be made by hand.

## Rules
- A fruit is worth 10 points.
- Three or more fruit, each within 0.32 s of the last, make a combo: 10 extra points per fruit.
- Thundercloud: Classic loses a heart, Rush loses 50 points (never below 0), and it ends the current combo.
- Star fruit: double points for 7 s, its own points included.
- Frost berry: fruit and countdown run at 45% speed for 5 s.
- Letting a cloud, star fruit or frost berry fall costs nothing.
- Fruit is easier to hit than it looks (up to 22% larger by hand) and clouds are harder to hit (28% smaller).

## Modes
| Mode | Ends when | Clouds |
| --- | --- | --- |
| Classic | 5 hearts are gone. A dropped fruit costs one | yes |
| Rush | 60 s are up | yes |
| Breeze | 90 s are up | no |

In Classic, passing each 1000 points gives a heart back, up to 5.

## Difficulty
Rises evenly over 80 s in Classic, 45 s in Rush and 120 s in Breeze. Waves grow from 1 or 2 fruit to as many as 5, and the gap between waves shrinks from 1.9 s to 1.15 s. The chance of a cloud in a wave goes from 25% to 60%. The first three waves never have one. Each thing in a wave has its own lane, so a cloud never starts on top of a fruit.

## When things go wrong
- No hand seen for 2.5 s: the game pauses, and counts back in when a hand returns.
- Tab hidden: the game pauses.
- Camera refused, missing or busy: a message says what to do, and the mouse still works.

## Tune in play
- Swing speed needed to cut, by hand: 620 units/s (try 450 to 900).
- Combo window: 0.32 s (try 0.28 to 0.45).
- Classic hearts: 5 (try 3 to 5).
