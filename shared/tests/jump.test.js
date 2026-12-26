import test from 'node:test';
import assert from 'node:assert/strict';
import { JumpDetector } from '../motion/jump-detector.js';

// A pretend player: torso 0.2 of the picture, standing with shoulders at 0.4.
function body({ up = 0, arms = 0, x = 0.6, size = 0.2, hips = true, noise = 0 } = {}) {
  const n = () => (Math.random() - 0.5) * noise;
  const p = (dx, y, sure = 0.99) => ({ x: x + dx * size + n(), y: y + n(), sure });
  const s = 0.4 - up * size;
  return {
    aspect: 4 / 3,
    nose: p(0, s - 0.5 * size),
    shoulderL: p(0.35, s - arms * size), shoulderR: p(-0.35, s - arms * size),
    hipL: p(0.2, s + size, hips ? 0.99 : 0.1), hipR: p(-0.2, s + size, hips ? 0.99 : 0.1),
  };
}
/** Height of a real jump: a crouch, a push, then gravity. `h` in torso lengths, a child's torso is about 0.38 m. */
function jump(t, h) {
  if (t < 0) return 0;
  if (t < 0.22) return -0.25 * Math.sin((t / 0.22) * (Math.PI / 2));
  if (t < 0.32) return -0.25 + 0.25 * ((t - 0.22) / 0.1);
  const g = 9.81 / 0.38;
  const v = Math.sqrt(2 * g * h);
  const a = t - 0.32;
  return Math.max(0, v * a - (g * a * a) / 2);
}
function play(d, seconds, pose, fps = 30) {
  const hits = [];
  for (let i = 0; i < seconds * fps; i++) {
    const t = i / fps;
    if (d.update(pose(t), t * 1000).jumped) hits.push(t);
  }
  return hits;
}

for (const fps of [15, 24, 30, 60]) {
  test(`every jump counts once, quickly, at ${fps} pictures a second`, () => {
    const starts = [1.5, 2.6, 3.7, 4.8, 5.9];
    const hits = play(new JumpDetector(), 7, (t) => body({ up: starts.reduce((s, a) => s + jump(t - a, 0.4), 0), noise: 0.003 }), fps);
    assert.equal(hits.length, 5, String(hits));
    hits.forEach((t, i) => assert.ok(t - (starts[i] + 0.32) < 0.14, `late by ${t - starts[i] - 0.32}`));
  });
}

test('bouncing without a pause still counts every jump', () => {
  const hits = play(new JumpDetector(), 9, (t) => body({ up: t < 1.5 ? 0 : jump((t - 1.5) % 0.75, 0.3), noise: 0.003 }));
  assert.equal(hits.length, 10, String(hits));
});

test('standing, waving, shrugging, crouching and walking closer do not count', () => {
  const none = (pose) => assert.deepEqual(play(new JumpDetector(), 6, pose), []);
  none(() => body({ noise: 0.006 }));
  none((t) => body({ arms: t > 1.5 ? 0.25 * Math.abs(Math.sin(t * 6)) : 0 }));
  // Down to pick something up, and back up again, in two seconds. A faster squat than that looks like the start of a jump.
  none((t) => body({ up: t > 1.5 && t % 3 < 2 ? -0.5 * Math.sin(((t % 3) / 2) * Math.PI) ** 2 : 0 }));
  none((t) => body({ size: 0.2 + Math.max(0, t - 1.5) * 0.02 }));
});

test('hips out of view: jumps count, raised arms do not', () => {
  const hits = play(new JumpDetector(), 4, (t) => body({ hips: false, up: jump(t - 1.5, 0.4) + jump(t - 2.8, 0.4) }));
  assert.equal(hits.length, 2);
  assert.deepEqual(play(new JumpDetector(), 4, (t) => body({ hips: false, arms: t > 1.5 ? 0.25 * Math.abs(Math.sin(t * 6)) : 0 })), []);
});

test('hop size changes how high is high enough', () => {
  const tiny = (t) => body({ up: jump(t - 1.5, 0.12) });
  assert.equal(play(new JumpDetector({ size: 'small' }), 3, tiny).length, 1);
  assert.equal(play(new JumpDetector({ size: 'big' }), 3, tiny).length, 0);
});

test('someone else stepping in is not a jump', () => {
  assert.deepEqual(play(new JumpDetector(), 4, (t) => (t < 2 ? body() : body({ x: 1.0, up: 1, size: 0.3 }))), []);
});

// What the first real player ran into: small hops, no standing still, wandering, and points that flicker.
test('small hops count without changing a setting', () => {
  const starts = [1.5, 2.6, 3.7, 4.8];
  const hits = play(new JumpDetector(), 6, (t) => body({ up: starts.reduce((s, a) => s + jump(t - a, 0.12), 0), noise: 0.002 }));
  assert.equal(hits.length, 4, String(hits));
});

test('a child who never stands still is still counted', () => {
  for (const fps of [15, 30]) {
    const hits = play(new JumpDetector(), 8, (t) => body({ up: jump((t - 0.3) % 0.75, 0.2), noise: 0.003 }), fps);
    assert.ok(hits.length >= 9 && hits.length <= 11, `${fps}: ${hits}`);
  }
});

test('wandering towards and away from the camera does not hide jumps', () => {
  const starts = [2, 3.1, 4.2, 5.3, 6.4, 7.5];
  const hits = play(new JumpDetector(), 9, (t) => body({ size: 0.2 + 0.04 * Math.sin(t), up: starts.reduce((s, a) => s + jump(t - a, 0.2), 0) }));
  assert.equal(hits.length, 6, String(hits));
});

test('hips that come and go, and doubtful points, do not hide jumps', () => {
  const starts = [1.5, 2.6, 3.7, 4.8];
  let i = 0;
  const hits = play(new JumpDetector(), 6, (t) => {
    const b = body({ hips: i++ % 5 < 3, up: starts.reduce((s, a) => s + jump(t - a, 0.25), 0) });
    b.shoulderL.sure = b.shoulderR.sure = 0.4;
    return b;
  });
  assert.equal(hits.length, 4, String(hits));
});

test('losing sight and coming back does not count as a jump', () => {
  const d = new JumpDetector();
  play(d, 2, () => body());
  assert.equal(d.update(null, 3000).seen, false);
  const back = d.update(body({ up: 1 }), 3033);
  assert.equal(back.jumped, false);
  assert.equal(back.ready, false);
});
