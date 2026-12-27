# How the team works

The owner talks to the **Boss**. The Boss directs everyone else. This file is shared by all roles and all games.

| Role | Owns | Writes |
| --- | --- | --- |
| `boss` | The request, the plan, the final word | `brief.md`, `board.md` |
| `game-designer` | Rules, modes, scoring, difficulty | `design.md` |
| `art-director` | Look, colour, assets, readability | `art.md`, art files |
| `sound-designer` | Music, effects, mix | `audio.md`, sound module |
| `motion-specialist` | Camera, gestures and other controls | `controls.md`, `shared/motion/` |
| `game-developer` | The working game | code, tests, `build-notes.md` |
| `game-tester` | Whether it works | `test-report.md` |
| `player-advocate` | Whether it is worth playing | `player-review.md` |

All documents live in the game's own folder, `games/<slug>/docs/`.

## The path of a new game

```
owner
  -> boss               brief
  -> game-designer      design
  -> player-advocate    quick review of the design
  -> art-director, sound-designer, motion-specialist   (at the same time)
  -> game-developer     the game
  -> game-tester   <->  whoever owns each bug, until it passes
  -> player-advocate    review of the real thing
  -> boss               report to the owner
```

Smaller work skips steps. Only the tester is never skipped.

## Handing work over

Roles do not share a memory. **If it is not in a file, the next role does not know it.**

1. Start by reading the brief, the board and the documents your work depends on.
2. Stay inside what you own. If another role's document is wrong, do not rewrite it: say so in your handover.
3. When you finish, update your row on `docs/board.md` and end with this handover:

```
Done:      what exists now, with file paths
Checked:   what you ran or looked at, and the result
Not sure:  guesses, open questions, things only a person can check
Next:      which role should act, and on what
```

4. If you are blocked, hand over early with what you need. Do not invent an answer to keep going.

When two documents disagree: the owner's words come first, then the brief, then the design, then the rest.

## The folder

```
start.command          opens the shelf with every game
make-website.mjs       makes site/, the files to put on a web host
make-readme.mjs        fills the picture list in README.md from the game folders
security.mjs           browser rules for every page, on this computer and online
publish.command        puts site/ online with Cloudflare. Only with the owner's yes, each time. Then run it with --yes
talk-to-boss.command   opens a conversation with the Boss
ai-agents/roles/       one file per role. Edit roles here only
ai-agents/templates/   blank documents for a new game or a new role
games/<slug>/          one folder per game: start.command, game.json, screenshot.jpg, index.html, src/, tests/, docs/
shared/                code more than one game can use: motion, audio, fonts, vendor
```

A game appears on the shelf when it has a `game.json` with `title`, `tagline`, `controls`, `color` and `order`.
Every game also gets its own `start.command`, copied unchanged from `ai-agents/templates/`, which opens that game directly.
A game appears in `README.md` when it also has a `screenshot.jpg`: 1280 x 720, taken in the middle of play, with no real person in it. The tester saves it once the game passes, takes it again when the game's look changes, and runs `node make-readme.mjs`. Never edit that list by hand.
Changing something in `shared/` means every game that uses it is tested again.

## Every game

- Works on an ordinary web host, in any sub-folder: relative links only, and nothing that needs its own server.
- Runs offline from this folder, with no account and no build step, unless the brief says otherwise.
- Has its own name, look and sound. Everything in it is made here or licensed for this use, with the source written down.
- Never stores or sends camera or microphone data.
- If it uses the camera: has a "Turn camera off" button in the menu and while paused that really stops the camera, not just hides the picture. The game carries on with other controls, and a "Turn camera on" button in the same place starts it again without losing the game. It also rests while the player is in another tab (`shared/motion/camera-tracker.js` does this).
- Loads nothing from, and sends nothing to, any other site. `security.mjs` makes the browser enforce this. Do not loosen it without the owner's yes.
- If it uses the camera: every choice can be made by hand, from the list of games to going back, by holding a hand on a button (`shared/motion/hand-pointer.js`). This works only while "Hand control" is on, a switch on the page that lists the games that starts off. While it is off, no menu in any game may react to a hand or a swing, no camera starts by itself, and playing by moving still works: `HandPointer` obeys by itself, and `handsAllowed()` in `shared/motion/camera-choice.js` says when not to ask for a hand. Only turning the camera off or choosing another control needs a click. Use ordinary buttons and links so this works by itself, and have an "All games" link in the menu, while paused and when a game is over. Every button, corners included, can be reached with the whole hand inside the camera picture, for a small child, an adult and someone close by.
- If it is started or steered by moving: the next thing to do is always on screen in a few big words that a child can read from where they stand. Test it by standing back.
- Can be paused, muted, and played without special equipment.
