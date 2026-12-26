# Games

## Play
- One game: double-click `start.command` inside its folder, such as `games/zest-storm`.
- All games: double-click `start.command` in this folder and choose from the shelf.

- **Choosing by hand:** on the shelf, switch **Hand control** on and allow the camera. After that, hold a hand up, point at a button and keep it there to press it, in the shelf and in the games. While the switch is off, nothing is chosen by hand, but the games are still played by moving.
- **Zest Storm:** choose **Play with my hands** and allow the camera. Slice the fruit with a fingertip.
- **Flapjack:** choose how hard it should be, allow the camera, stand back until your head and hips are in the picture, and jump. Each jump is one flap.
- **Shh, Bear!:** choose a game, allow the camera, stand back until your knees are in the picture, and tiptoe on the spot. Freeze when the bear looks.
- **Shape Squeeze:** choose a game, allow the camera, stand back until your feet are in the picture, and copy the shape in the wall to squeeze through.
- **River Raft:** choose a game, allow the camera, stand back in the middle of the picture with free floor on both sides, and step left or right to steer. Duck under the branches.
- **Goal Keeper:** choose a game, allow the camera, stand back until your raised hands are in the picture, and stop the ball with any part of your body. The yellow ring shows where it will come.

Or in Terminal, from this folder: `node start.mjs zest-storm`

The games keep running in the background at http://localhost:8321 until the computer restarts, so the window can be closed. Open pages refresh themselves when a game changes, but never in the middle of a game. To stop them: `node start.mjs --stop`

For Zest Storm, stand one or two arm's lengths from the camera with light on your hands. For Flapjack, stand about two big steps back, with clear space and a floor that is not slippery. The camera picture never leaves your computer.

## Put the games on a website
**Cloudflare:** double-click `publish.command`. The first time, sign in to Cloudflare when your browser opens. It prints the link when it is done. Double-click it again after a game changes. The site is called `games` in your account (set in `wrangler.jsonc`) and is separate from your other projects.

**Any other host:** run `node make-website.mjs` and upload what is inside the `site` folder. The host must use https, or browsers block the camera. Cloudflare reads the security settings in `site/_headers`. Most other hosts ignore that file, but the most important rules are inside each page too.

Visitors open the link and play, with nothing to install. `start.command` is only for playing on this computer.

## Talk to the Boss
Double-click `talk-to-boss.command`, or run `claude` in this folder. Then say what you want, for example:

- "Make the clouds less frequent in Rush."
- "I want a new game where I dodge things by leaning. Show me the design before you build it."
- "Have the tester check Zest Storm again."
- "Do we need a level designer? Add one."

The Boss directs the other roles and reports back to you. How they work together is in `ai-agents/TEAM.md`.

## You need
Node.js 22.19 or newer, and Claude Code for the Boss. If you have several versions, the newest one is used. The games themselves work offline.

If macOS will not open a `.command` file, use the Terminal line instead.
