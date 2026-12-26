# Controls: Shh, Bear!

| Action | With the camera | Keyboard | Mouse or touch |
| --- | --- | --- | --- |
| Tiptoe | Step on the spot | Hold the space bar | Hold on the picture |
| Freeze, or do a disguise | Stand still, or hold the pose | Let go | Let go |
| Choose anything, go back, pause | Hold a hand on it for 1.2 s | 1, 2, 3, P, Escape | Click |
| Music | Hold a hand on it | M | Click |
| Camera off or on | | | Button in the menu and while paused |

- **Movement** is how far the second busiest body point travelled in 0.3 s, in torso lengths, so distance from the camera does not matter and one tracking mistake does not count. More than 0.08 without the arms is a step. More than 0.2 with the arms is a wiggle ("Bear's eyes" changes this). During a disguise it is 1.5 times more forgiving.
- **Disguises:** tree, both hands above the head. Scarecrow, both arms out. Signpost, one hand up and the other down, either way round. One hand out of the picture is forgiven.
- Tracking gaps never count as a movement. A new person stepping in does not either.
- Code: `src/wiggle.js` and `src/poses.js`. Move them to `shared/motion/` when a second game needs them.
- The camera picture is read in the browser on this computer. It is never stored or sent.
