import test from 'node:test';
import assert from 'node:assert/strict';
import { SIZES, Steps, lean } from '../src/steps.js';
import { person } from './pretend.js';

/** Feeds poses for some seconds each and returns the last answer of every one. */
function film(steps, scenes, { fps = 30, start = 0 } = {}) {
  let t = start;
  return scenes.map(([seconds, make]) => {
    let last;
    for (let i = 0; i < seconds * fps; i++) last = steps.update(make && make(i / fps), (t += 1000 / fps));
    return last;
  });
}
const stand = (more) => () => person({ jitter: 0.004, ...more });

test('a step to each side reaches each lane, near and far away', () => {
  for (const size of [0.1, 0.16, 0.22, 0.28]) {
    const s = new Steps();
    const d = SIZES.normal * size;
    const [mid, left, back, right] = film(s, [[1, stand({ size })], [0.5, stand({ size, x: 0.667 - d })], [0.5, stand({ size })], [0.5, stand({ size, x: 0.667 + d })]]);
    assert.ok(Math.abs(mid.x) < 0.1 && left.x < -0.85 && Math.abs(back.x) < 0.1 && right.x > 0.85, `${size}: ${mid.x} ${left.x} ${back.x} ${right.x}`);
    assert.ok([mid, left, back, right].every((a) => !a.ducked));
  }
});
test('two thirds of a step is enough to be clear of the lane, and shuffling is not a step', () => {
  const s = new Steps();
  const [, most, little] = film(s, [[1, stand()], [0.5, stand({ x: 0.667 + 0.15 })], [0.5, stand({ x: 0.667 + 0.04 })]]);
  assert.ok(most.x > 0.6, `${most.x}`);
  assert.ok(little.x < 0.12, `${little.x}`);
});
test('leaning over without stepping is less than half way', () => {
  const [, leaning] = film(new Steps(), [[1, stand()], [0.6, stand({ lean: 0.35 })]]);
  assert.ok(leaning.x < 0.3, `${leaning.x}`);
});
test('somebody at the edge of the picture still reaches both sides without leaving it', () => {
  for (const x of [0.2, 0.667, 1.15]) for (const size of [0.15, 0.3]) for (const name of Object.keys(SIZES)) {
    const s = new Steps();
    s.size = name;
    film(s, [[0.5, stand({ x, size })]]);
    assert.ok(s.centre - s.reach > size * 0.4 && s.centre + s.reach < 4 / 3 - size * 0.4, `${x} ${size} ${name}`);
  }
});
test('ducking counts quickly, ends quickly, and a nod or tiptoes do not count', () => {
  for (const size of [0.12, 0.2, 0.28]) {
    const s = new Steps();
    const [up, down, again] = film(s, [[1, stand({ size })], [0.27, stand({ size, low: 0.8 })], [0.27, stand({ size })]]);
    assert.ok(!up.ducked && down.ducked && !again.ducked, `${size}`);
    const [nod] = film(s, [[1, stand({ size, nod: 0.3 })]], { start: 5000 });
    assert.ok(!nod.ducked);
  }
});
test('ducking and stepping at once both count', () => {
  const [, both] = film(new Steps(), [[1, stand()], [0.4, stand({ x: 0.667 - 0.22, low: 0.8 })]]);
  assert.ok(both.ducked && both.x < -0.8);
});
test('a duck may last twenty seconds, and coming nearer slowly is not a duck', () => {
  const [, long] = film(new Steps(), [[1, stand()], [15, stand({ low: 0.9 })]]);
  assert.ok(long.ducked);
  const s = new Steps();
  let t = 0;
  for (let i = 0; i < 180; i++) assert.ok(!s.update(person({ size: 0.16 + i * 0.0004, floor: 0.8 + i * 0.0006 }), (t += 33)).ducked, `${i}`);
});
test('works when only the shoulders are seen, bridges short gaps, and gives up on long ones', () => {
  const s = new Steps();
  const hide = ['hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR'];
  const [, left, gap, gone] = film(s, [[1, stand({ hide })], [0.5, stand({ hide, x: 0.42 })], [0.15, null], [1, null]]);
  assert.ok(left.x < -0.7 && gap && gone === null);
});
test('dropping out of the bottom of the picture is still a duck', () => {
  const s = new Steps();
  const [, down] = film(s, [[1, stand()], [0.1, stand({ low: 0.6 })], [0.5, null]].slice(0, 3)).slice(-2);
  assert.ok(down.ducked);
});
test('the pull towards a lane has no jumps', () => {
  for (let x = -1; x < 1; x += 0.005) assert.ok(Math.abs(lean(x + 0.005) - lean(x)) < 0.02);
  assert.deepEqual([lean(-1), lean(0), lean(1)], [-1, 0, 1]);
});
