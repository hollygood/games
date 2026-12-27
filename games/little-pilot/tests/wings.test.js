import test from 'node:test';
import assert from 'node:assert/strict';
import { Wings, steer } from '../src/wings.js';
import { person } from './pretend.js';

/** Feeds poses for some seconds each and returns the last answer of every one. */
function film(wings, scenes, { fps = 30, start = 0 } = {}) {
  let t = start;
  return scenes.map(([seconds, make]) => {
    let last;
    for (let i = 0; i < seconds * fps; i++) last = wings.update(make && make(i / fps), (t += 1000 / fps));
    return last;
  });
}
const pose = (more) => () => person({ jitter: 0.004, ...more });

test('arms out and level fly straight, tilting steers to that side, near and far', () => {
  for (const size of [0.1, 0.16, 0.22, 0.27]) {
    const [level, right, left] = film(new Wings(), [[1, pose({ size })], [0.5, pose({ size, tilt: 28 })], [0.5, pose({ size, tilt: -28 })]]);
    assert.ok(level.out && Math.abs(level.tilt) < 0.12, `${size} ${level.tilt}`);
    assert.ok(right.out && right.tilt > 0.75 && left.tilt < -0.75, `${size} ${right.tilt} ${left.tilt}`);
  }
});
test('a tilt is felt within a quarter of a second', () => {
  const [, right] = film(new Wings(), [[1, pose()], [0.25, pose({ tilt: 30 })]]);
  assert.ok(right.tilt > 0.8, `${right.tilt}`);
});
test('tired arms that droop still fly straight and still steer', () => {
  const [level, right] = film(new Wings(), [[1, pose({ droop: 30 })], [0.5, pose({ droop: 25, tilt: 20 })]]);
  assert.ok(level.out && Math.abs(level.tilt) < 0.12);
  assert.ok(right.tilt > 0.4, `${right.tilt}`);
});
test('hanging arms fly straight and are down, not out', () => {
  const [, down] = film(new Wings(), [[1, pose()], [0.6, pose({ arms: 'down' })]]);
  assert.ok(down.low && !down.out && !down.up && down.tilt === 0);
});
test('both hands high is a spin, one hand high is not', () => {
  const [, up] = film(new Wings(), [[1, pose()], [0.4, pose({ arms: 'up' })]]);
  assert.ok(up.up && !up.low);
  const [steep] = film(new Wings(), [[1, pose({ tilt: 60 })]]);
  assert.ok(!steep.up && steep.tilt > 0.9);
});
test('one hand up while the other hangs is choosing, and does not steer', () => {
  const [, point, tilted] = film(new Wings(), [[1, pose()], [1, pose({ arms: 'point' })], [1, pose({ tilt: 45 })]]);
  assert.ok(point.point && point.tilt === 0);
  assert.ok(!tilted.point && tilted.tilt === 1);
});
test('steers with one hand when the other is out of the picture', () => {
  const [, level, right, left] = film(new Wings(), [[1, pose()], [1, pose({ hide: ['wristL'] })], [0.6, pose({ hide: ['wristL'], tilt: 32 })], [0.6, pose({ hide: ['wristL'], tilt: -32 })]]);
  assert.ok(Math.abs(level.tilt) < 0.05 && right.tilt > 0.6 && left.tilt < -0.6, `${level.tilt} ${right.tilt} ${left.tilt}`);
});
test('hands that hang out of the bottom of the picture count as down', () => {
  const [, low] = film(new Wings(), [[1, pose()], [0.6, pose({ hide: ['wristL', 'wristR'] })]]);
  assert.ok(low.low && !low.out && low.tilt === 0);
});
test('bridges short gaps and gives up on long ones', () => {
  const [, gap, gone] = film(new Wings(), [[1, pose({ tilt: 30 })], [0.2, null], [0.5, null]]);
  assert.ok(gap?.tilt > 0.8 && gone === null);
});
test('steering has a level place in the middle, no jumps, and the same strength both ways', () => {
  for (let d = -40; d < 40; d++) assert.ok(Math.abs(steer(d + 1) - steer(d)) < 0.06);
  assert.equal(steer(3), 0);
  assert.equal(steer(35), 1);
  assert.equal(steer(-20), -steer(20));
});
