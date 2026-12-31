# Controls: Hiccup Lagoon

| Action | With the camera | Without |
| --- | --- | --- |
| Shoot | Clap | Space, up arrow, click, or lift the finger |
| Friend Trail: aim | Both hands up, move them left or right. Leaning helps | Left and right arrow, or point |
| Big Wheel: turn | Hold both hands like a steering wheel and tilt | Left and right arrow, move the mouse, or drag |
| Bubble Rain: move | Step or lean left and right | Left and right arrow, or point |
| Choose, pause, go back | While Hand control is on: hold one hand on it, the other one down | Click. Games 1, 2, 3. Pause P or Escape. Music M |
| Camera off or on | | Button in the menu and while paused |

- **Everything is measured in body lengths**, shoulders to hips. Hips, shoulders and hands are enough, the legs may be out of the picture.
- **Clap:** hands more than 0.52 apart, then less than 0.33, above the hips. Hands that hide each other while they come together fast count too. At most one every 0.3 s.
- **Widest aim:** hands 0.72 to the side of the tummy. **Wheel:** starts at 9 degrees, full speed at 36. **Step:** 1.35 body lengths, less in a small picture.
- **Pause by hand** only with one hand up, so playing never presses it.
- **Lost for a moment:** a hand stays where it was for 0.4 s, the whole body for 0.3 s.
- Code: `src/moves.js` on top of `shared/motion/body-tracker.js`, which is unchanged.
- The camera picture is read in the browser on this computer. It is never stored or sent.
