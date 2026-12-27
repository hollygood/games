# Controls: Little Pilot

| Action | With the camera | Without |
| --- | --- | --- |
| Take off | Both arms out to the sides | Up arrow, space, or the button |
| Steer | Tilt the arms | Left and right arrows, or point where to fly with the mouse or a finger |
| Spin | Both arms up | Up arrow, space, or the button |
| Rest, fly straight on | Let the arms hang | Let go |
| Land | Lower both arms | Up or down arrow, space, or the button |
| Choose anything, go back | Hold a hand on it for 1.2 s | Click. Flights 1, 2, 3. Pause P or Escape. Music M |
| Pause while flying | One hand up on the button, the other arm hanging | The same |
| Camera off or on | | Button in the menu and while paused |

- **Everything is measured in body lengths**, shoulders to hips, so distance from the camera does not matter.
- **Tilt** is the slope of the line from hand to hand, so arms that droop evenly still fly straight. Up to 3.5 degrees is level. "Tilt" in the menu sets the slope for the sharpest turn: 15, 22 or 31 degrees.
- **Hanging arms** never steer. Both hands 0.6 of a body length under the shoulders is "down", 0.6 above is "up".
- **Pointing** needs one hand up and the other arm hanging for half a second, so wings never press a button by accident.
- **Smoothing:** 60 ms. A tilt is felt within a quarter of a second.
- **Lost for a moment:** a hand or the body stays where it was for 0.35 s. With one hand out of the picture the other steers alone. After 2 s without a player the game pauses.
- **Before a flight** the player is asked to step back until both arms fit in the picture, and to spread them. After 9 s good is good enough, and after 14 s it starts anyway.
- Code: `src/wings.js`, on top of `shared/motion/body-tracker.js`, which is unchanged.
- The camera picture is read in the browser on this computer. It is never stored or sent.
