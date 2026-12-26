# Build notes: Shape Squeeze

- `src/squeeze.js` rules, `src/poses.js` shapes and fitting, `src/reader.js` body to bends. None of them draw, so they are tested without a screen.
- `src/art.js` draws the hero from joints. The same joints cut the hole.
- `src/main.js` screens, camera and loop. Parts of the body that fit are pulled fully into the shape on screen, which hides small tracking mistakes.
- `tests/pretend.js` makes the points of a pretend player.
- `?test` in the address gives `window.game`.
