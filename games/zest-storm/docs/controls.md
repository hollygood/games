# Controls: Zest Storm

| Action | By hand | Mouse or touch | Keyboard |
| --- | --- | --- | --- |
| Slice | Swing a fingertip through it | Drag through it | |
| Choose in menus | Slice the fruit, or rest a hand on it for 1.2 s | Drag or click | 1, 2, 3, Space, Q |
| Buttons, all games, pause | Rest a hand on it for 1.2 s | Click | |
| Pause | Step out of view, or rest a hand on the pause button | Pause button | P or Escape |
| Music | | Button | M |
| Camera off or on | | Button in the menu and while paused | |

- Choosing by hand needs "Hand control" switched on, on the page that lists the games. While it is off, a hand only slices during play and menus need a click or a key.
- Follows the tip of the index finger, on up to two hands. A second hand is noticed within about 0.6 s.
- The tip on screen is drawn a little ahead of the last camera picture, where the hand should be by now (`shared/motion/glide.js`). Cuts are judged on the real positions.
- Slow movement does not cut. The swing has to pass 620 units/s (the screen is 1000 units tall), or 800 in menus.
- The line between two camera frames cuts too, so fast swings do not jump over fruit.
- A hand lost for up to 0.25 s keeps its trail, because fast swings blur.
- "Arm swing" sets how much of the camera picture covers the screen: small 50%, medium 68%, large 88%.
- The camera picture is read in the browser on this computer. It is never stored or sent.
