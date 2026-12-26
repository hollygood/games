# Controls: River Raft

| Action | With the camera | Without |
| --- | --- | --- |
| Steer | Step left or right | Left and right arrows, or tap that part of the river |
| Duck | Bend the knees | Hold the down arrow or space, or the Duck button |
| Choose anything, go back, pause | Hold a hand on it for 1.2 s | Click. Games 1, 2, 3. Pause P or Escape. Music M |
| Camera off or on | | Button in the menu and while paused |

- **Everything is measured in body lengths**, shoulders to hips, so distance from the camera does not matter.
- **Stepping:** the hips count most, so leaning over is less than half a lane. A lane is 0.75, 1.1 or 1.5 body lengths ("Steps"): about 25, 35 or 50 cm for a child of six. It shrinks by itself when the picture is too narrow for it. The raft lies still while the player shuffles.
- **The middle** is where the player stands when a game starts or carries on. The camera picture shows the three places to stand.
- **Ducking:** shoulders 0.42 body lengths lower than when standing, up again at 0.28. Standing height is learned while playing. A nod is not enough. Dropping out of the bottom of the picture while ducking still counts.
- **Lost for a moment:** the last answer stands for 0.25 s, or 0.9 s while ducking. After 2 s the game pauses.
- Code: `src/steps.js`, on top of `shared/motion/body-tracker.js`, which is unchanged.
- The camera picture is read in the browser on this computer. It is never stored or sent.
