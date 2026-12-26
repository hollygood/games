# Controls: Goal Keeper

| Action | With the camera | Without |
| --- | --- | --- |
| Stop a ball | Get a hand, arm, head, tummy, knee or foot to the ring | Point with the mouse or a finger, or hold the arrow keys |
| Body Ball | Use the part that glows | Point near the ball: the right part goes there by itself |
| Choose anything, go back, pause | Hold a hand on it for about a second. Pause only between shots, so that a save never pauses the game | Click. Games 1, 2, 3. Pause P or Escape. Music M |
| Camera off or on | | Button in the menu and while paused |

- **Everything is measured in body lengths**, shoulders to hips, so distance from the camera does not matter.
- **The middle of the goal** is where the player stands when a game starts or carries on.
- **Standing height** follows slowly, so jumps and crouches show on the keeper.
- **Smoothing:** 38 ms for hands, knees and feet, 55 ms for the rest. A point that leaps more than 1.3 body lengths in one picture waits for the next picture to confirm it.
- **Lost for a moment:** a hand stays where it was for 0.35 s, the whole body for 0.3 s. After 2 s the game pauses.
- **Before a game** the player is asked to step back until raised hands fit in the picture, and the knees for Body Ball. After 9 s good is good enough.
- Code: `src/body.js` on top of `shared/motion/body-tracker.js`, which is unchanged. `src/pose.js` makes the keeper for mouse and keys.
- The camera picture is read in the browser on this computer. It is never stored or sent.
