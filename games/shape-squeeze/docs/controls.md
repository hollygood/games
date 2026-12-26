# Controls: Shape Squeeze

| Action | With the camera | Without |
| --- | --- | --- |
| Make a shape | Copy it with the whole body | Click one of three pictures, or press 1, 2, 3 |
| Choose anything, go back, pause | Hold a hand on it for 1.2 s | Click. Games 1, 2, 3. Pause P or Escape. Music M |
| Camera off or on | | Button in the menu and while paused |

- **Arms** are read as two bends, shoulder to elbow and elbow to hand, and compared with eight known arms. The nearest one wins, with some slack ("Holes" sets how much). Neighbours that look alike, such as arms up and arms up and out, both count unless holes are snug.
- **Legs** are measured in body lengths: feet apart more than 0.65, one foot up more than 0.24, crouching below 75% of the player's own standing height.
- One arm out of the picture is forgiven, both are not. Feet out of the picture are ignored.
- The pause button is low on the left, where no shape puts a hand. A test checks every shape.
- Code: `src/reader.js` adds elbows to `shared/motion/body-tracker.js` without changing it. When a third game needs shapes, move `reader.js` and `poses.js` to `shared/motion/` and let Shh, Bear! use them too.
- The camera picture is read in the browser on this computer. It is never stored or sent.
