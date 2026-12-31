import test from 'node:test';
import assert from 'node:assert/strict';
import { Moves } from '../src/moves.js';
import { clapping, person } from './pretend.js';

const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
/** Shows a film of a pretend player to the camera, 30 pictures a second. pose(t) in milliseconds. */
function film(pose, seconds, moves = new Moves(), from = 0) {
  const seen = [];
  for (let t = from; t < from + seconds * 1000; t += 1000 / 30) {
    const p = pose(t - from);
    const a = moves.update(p && person(p), t);
    seen.push(a && { ...a, t: t - from });
  }
  return seen;
}
const claps = (seen) => seen.filter((a) => a?.clap).length;

for (const [who, size, x, jitter] of [['a child far away', 0.12, 0.667, 0.003], ['a child nearby', 0.24, 0.6, 0.004], ['somebody big', 0.34, 0.7, 0.005]]) {
  test(`${who}: every clap counts once, and nothing else does`, () => {
    const base = { size, x, jitter, random: dice(4) };
    assert.equal(claps(film((t) => ({ ...base, apart: clapping((t % 900) - 400) }), 9)), 10);
    assert.equal(claps(film((t) => ({ ...base, aim: Math.sin(t / 500) * 0.7, tilt: Math.sin(t / 700) * 0.6 }), 10)), 0, 'aiming and turning');
    assert.equal(claps(film(() => ({ ...base, apart: 0.2, high: -0.5 }), 5)), 0, 'hands folded');
    assert.equal(claps(film((t) => ({ ...base, high: -1.1, apart: 0.9 + Math.sin(t / 200) * 0.4 }), 5)), 0, 'arms hanging down');
  });
  test(`${who}: the aim goes where the hands go, and a clap does not move it`, () => {
    const moves = new Moves();
    for (const aim of [-0.5, 0, 0.36]) {
      moves.reset();
      // People clap a little nearer to their middle than they aim.
      const seen = film((t) => ({ size, x, jitter, random: dice(8), aim: t > 1400 && t < 1700 ? aim * 0.6 : aim, apart: clapping(t - 1400) }), 2.2, moves);
      const at = seen.find((a) => a.clap);
      assert.ok(at, 'the clap is seen');
      assert.ok(Math.abs(at.aim - aim / 0.72) < 0.1, `${at.aim} for ${aim / 0.72}`);
    }
  });
}
test('hands that hide each other when they meet still clap', () => {
  const seen = film((t) => {
    const u = (t % 900) - 400;
    return { apart: clapping(u), hide: u > 70 && u < 200 ? ['wristR', 'handR'] : [] };
  }, 9);
  assert.equal(claps(seen), 10);
});
test('a hand that drops out of sight for a moment is not a clap', () => {
  assert.equal(claps(film((t) => ({ hide: t % 1000 < 150 ? ['wristL', 'handL'] : [] }), 6)), 0);
});
test('tilted hands turn the wheel to the lower side, level hands and claps do not', () => {
  assert.ok(film(() => ({ tilt: 0.7 }), 1).at(-1).turn > 0.9);
  assert.ok(film(() => ({ tilt: -0.4 }), 1).at(-1).turn < -0.3);
  assert.ok(film(() => ({ jitter: 0.004, random: dice(2), tilt: 0.08 }), 2).every((a) => a.turn === 0));
  assert.ok(film((t) => ({ tilt: 0.05, apart: clapping((t % 900) - 400) }), 5).every((a) => a.turn === 0));
});
test('stepping aside moves Fig, also in a small room, and coming back is the middle again', () => {
  const at = (x, size = 0.2) => film((t) => ({ size, x: 0.667 + (t > 500 ? x : 0) }), 1.6).at(-1).step;
  assert.ok(Math.abs(at(0)) < 0.05);
  assert.ok(at(0.27) > 0.9 && at(-0.27) < -0.9);
  assert.ok(at(0.2, 0.36) > 0.4, 'somebody close by');
});
test('nobody in the picture is noticed, and so is coming back', () => {
  const moves = new Moves();
  film(() => ({}), 1, moves);
  assert.equal(film(() => null, 1, moves, 1000).at(-1), null);
  assert.ok(film(() => ({}), 0.5, moves, 2000).at(-1).up);
});
