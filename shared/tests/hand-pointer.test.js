import test from 'node:test';
import assert from 'node:assert/strict';
import { BodyHand, fitReach } from '../motion/hand-pointer.js';

const T = 0.25; // torso length
const p = (x, y, sure = 1) => ({ x, y, sure });
/** The palm is a little above the wrist. */
const wrists = (a, b, t) => ({ wristL: p(a.x, a.y + 0.12 * t, a.sure), wristR: p(b.x, b.y + 0.12 * t, b.sure) });
/** A player at x with the hands given in torso lengths from their own shoulder: [outwards, down]. */
function body({ x = 0.66, size = 1, left = [0.1, 1.2], right = [0.1, 1.2] } = {}) {
  const t = T * size;
  const [l, r] = [x - 0.36 * t, x + 0.36 * t];
  return {
    aspect: 4 / 3, shoulderL: p(l, 0.35), shoulderR: p(r, 0.35), hipL: p(l, 0.35 + t), hipR: p(r, 0.35 + t),
    handL: p(l - left[0] * t, 0.35 + left[1] * t), handR: p(r + right[0] * t, 0.35 + right[1] * t), ...wrists(p(l - left[0] * t, 0.35 + left[1] * t), p(r + right[0] * t, 0.35 + right[1] * t), t),
  };
}
const settle = (hand, b, from = 0) => {
  let out;
  for (let t = from; t < from + 1500; t += 33) out = hand.update(b, t);
  return out;
};

test('hanging arms do not point', () => {
  assert.deepEqual(settle(new BodyHand(), body()), []);
});

test('a raised hand points, and reaches both sides without stretching right out', () => {
  const [far] = settle(new BodyHand(), body({ right: [1.05, 0] }));
  const [near] = settle(new BodyHand(), body({ right: [-0.55, 0] }));
  const [top] = settle(new BodyHand(), body({ right: [0.25, -0.6] }));
  const [low] = settle(new BodyHand(), body({ right: [0.25, 0.55] }));
  assert.ok(far.x > 0.95 && near.x < 0.05, `${far.x} ${near.x}`);
  assert.ok(top.y < 0.05 && low.y > 0.95, `${top.y} ${low.y}`);
});

test('a small child far away points at the same place as an adult close by', () => {
  const pose = { right: [0.6, 0.1] };
  const [a] = settle(new BodyHand(), body(pose));
  const [b] = settle(new BodyHand(), body({ ...pose, size: 0.4, x: 0.5 }));
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 0.01);
});

test('a blurred frame or two does not lose the hand, and lowering it does', () => {
  const hand = new BodyHand();
  settle(hand, body({ right: [0.5, 0] }));
  assert.equal(hand.update(null, 1550).length, 1);
  assert.equal(settle(hand, body(), 1600).length, 0);
});

test('every corner is reached without the hand leaving the picture, near, far and off centre', () => {
  for (const size of [0.35, 0.6, 1, 1.6, 2.4, 3]) {
    for (const x of [0.35, 0.66, 1]) {
      for (const y of [0.3, 0.5, 0.75]) {
        for (const side of ['handL', 'handR']) {
          const b = body({ size, x });
          for (const k of ['shoulderL', 'shoulderR']) b[k].y = y;
          for (const k of ['hipL', 'hipR']) b[k] = p(b[k].x, y + T * size, y + T * size > 1 ? 0 : 1);
          const wrist = side === 'handL' ? 'wristL' : 'wristR';
          b.wristL.sure = b.wristR.sure = 0;
          const put = (hx, hy) => (b[wrist] = p(hx, hy + 0.12 * T * size));
          const shoulder = b[side === 'handL' ? 'shoulderL' : 'shoulderR'];
          put(shoulder.x, Math.min(0.8, y));
          const hand = new BodyHand();
          settle(hand, b);
          const { left, right, top, bottom } = hand.reach;
          const at = `size ${size}, x ${x}, y ${y}, ${side}`;
          assert.ok(left > 0.05 && right < 4 / 3 - 0.05 && top >= 0.099 && bottom <= 0.821, at);
          for (const [cx, cy] of [[left, top], [right, top], [left, bottom], [right, bottom]]) {
            // Somebody very close has their shoulders near the bottom, so the arm test must not reject the corner.
            put(cx, cy);
            const [q] = settle(hand, b, 5000);
            assert.ok(q && Math.abs(q.x - (cx === left ? 0.01 : 0.99)) < 0.03 && Math.abs(q.y - (cy === top ? 0.01 : 0.99)) < 0.03, `${at}: ${q?.x} ${q?.y}`);
          }
        }
      }
    }
  }
});

test('the reach is cropped to the picture, then moved', () => {
  assert.deepEqual(fitReach(0.2, 0.6, 0.1, 0.8), [0.2, 0.6]);
  assert.deepEqual(fitReach(0.4, 1, 0.1, 0.8), [0.4, 0.8]);
  const [a, b] = fitReach(0.7, 1.2, 0.1, 0.8);
  assert.ok(Math.abs(a - 0.5) < 1e-9 && Math.abs(b - 0.8) < 1e-9);
  assert.deepEqual(fitReach(-3, 3, 0.1, 0.8), [0.1, 0.8]);
});

/** Runs a list of bodies at 30 pictures a second and returns the pointer after each. */
const run = (hand, bodies, from) => bodies.map((b, i) => hand.update(b, from + i * 33)[0]);

test('wrong guesses about the wrist, one or two pictures long, do not move the pointer', () => {
  const hand = new BodyHand();
  const still = body({ right: [0.5, 0] });
  const [start] = settle(hand, still);
  const wild = body({ right: [-0.6, -0.5] });
  for (const p of run(hand, [wild, still, still, still, wild, wild, still, still, still, still], 1500)) {
    assert.ok(Math.hypot(p.x - start.x, p.y - start.y) < 0.02, `${p.x} ${p.y}`);
  }
});

test('the pointer stays with one hand when both are up, until the other is clearly higher for a while', () => {
  const hand = new BodyHand();
  settle(hand, body({ right: [0.5, 0] }));
  const wobble = (i) => body({ right: [0.5, 0], left: [0.5, i % 2 ? -0.2 : 0.2] });
  run(hand, Array.from({ length: 40 }, (_, i) => wobble(i)), 1500);
  assert.equal(hand.side, 'R');
  settle(hand, body({ right: [0.5, 0.5], left: [0.5, -0.4] }), 2900);
  assert.equal(hand.side, 'L');
});

test('a real move arrives quickly', () => {
  const hand = new BodyHand();
  settle(hand, body({ right: [-0.4, 0] }));
  const to = body({ right: [0.8, 0] });
  const path = run(hand, Array(12).fill(to), 1500);
  const [end] = settle(hand, to, 2000);
  assert.ok(Math.abs(path[11].x - end.x) < 0.08, `${path[11].x} ${end.x}`);
});

test('no hand is up while hand control is off', () => {
  globalThis.document = {};
  globalThis.sessionStorage = { getItem: () => null };
  try {
    assert.deepEqual(settle(new BodyHand(), body({ right: [0.5, 0] })), []);
  } finally {
    delete globalThis.document;
    delete globalThis.sessionStorage;
  }
});
