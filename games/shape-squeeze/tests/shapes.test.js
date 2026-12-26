import test from 'node:test';
import assert from 'node:assert/strict';
import { BodyHand } from '../../../shared/motion/hand-pointer.js';
import { POSES, SIZES, canFlip, fits, hint, needsFeet, target } from '../src/poses.js';
import { Reader } from '../src/reader.js';
import { bodyOf, landmarks } from './pretend.js';

const STAND = { arms: [[14, 8], [14, 8]], legs: [[5, 2], [5, 2]], lean: 0 };
const ids = Object.keys(POSES);
/** Stands for a second, then holds the shape, seen by a shaky camera. */
function see(shape, { fps = 30, ...how } = {}) {
  const reader = new Reader();
  let seen;
  for (let t = 0; t < 2500; t += 1000 / fps) seen = reader.update(bodyOf(landmarks(t < 1000 ? STAND : shape, { jitter: 0.004, ...how })), t);
  return seen;
}
const sloppy = (shape, by) => ({ ...shape, arms: shape.arms.map(([u, f], i) => [u + by * (i ? 1 : -1), f + by]) });

test('every shape is recognised in every size of hole, both ways round, near and far', () => {
  for (const id of ids) for (const flip of canFlip(id) ? [false, true] : [false]) for (const size of Object.keys(SIZES)) for (const far of [0.13, 0.22]) {
    const fit = fits(id, see(target(id, flip), { size: far }), { flip, size });
    assert.ok(fit.all, `${id} ${flip} ${size} ${far} ${JSON.stringify(fit)}`);
  }
});
test('an untidy shape still fits a normal hole', () => {
  for (const id of ids) for (const by of [-15, 15]) assert.ok(fits(id, see(sloppy(target(id), by))).all, `${id} ${by}`);
});
test('just standing fits no hole at all, even a huge one', () => {
  for (const id of ids) for (const flip of [false, true]) assert.ok(!fits(id, see(STAND), { size: 'huge', flip, eitherWay: true }).all, id);
});
test('shapes that look different are not mixed up', () => {
  const same = new Set(['plane>flamingo', 'star>plane', 'star>rocket', 'dancer>rocket', 'banana>rocket', 'flamingo>plane', 'crab>strong', 'egg>mushroom', 'star>dancer']);
  for (const did of ids) for (const want of ids) if (did !== want && !same.has(`${did}>${want}`)) assert.ok(!fits(want, see(target(did))).all, `${did} passed as ${want}`);
});
test('a squat seen from the front, with short-looking thighs, is a squat', () => {
  const squat = { ...target('crab'), legs: [[25, 0, 0.4, 0.95], [25, 0, 0.4, 0.95]] };
  assert.ok(fits('crab', see(squat)).all);
});
test('the mirrored shape counts when either way is fine, and says so', () => {
  const seen = see(target('teapot', true));
  assert.ok(!fits('teapot', seen).all);
  const fit = fits('teapot', seen, { eitherWay: true });
  assert.ok(fit.all && fit.flip);
});
test('one hand out of the picture is forgiven, two are not. Nobody fits nothing', () => {
  assert.ok(fits('rocket', see(target('rocket'), { hide: [15] })).all);
  assert.ok(!fits('rocket', see(target('rocket'), { hide: [15, 16] })).all);
  assert.ok(!fits('rocket', null).all);
});
test('without feet in the picture the arms still count', () => {
  const seen = see(target('strong'), { hide: [25, 26, 27, 28] });
  assert.equal(seen.feet, null);
  assert.ok(fits('strong', seen).all);
});
test('a player with their back to the camera is read the right way round', () => {
  const reader = new Reader();
  const b = bodyOf(landmarks(target('disco')));
  const turned = Object.fromEntries(Object.entries(b).map(([n, p]) => [n.replace(/[LR]$/, (s) => (s === 'L' ? 'R' : 'L')), p]));
  assert.ok(fits('disco', reader.update(turned, 0)).all);
});
test('there is always a useful hint', () => {
  for (const id of ids) assert.ok(hint(id, fits(id, see(STAND))).endsWith('!') && hint(id, fits(id, see(STAND))) !== 'Hold it!', id);
});
test('no shape holds a hand on the pause button', () => {
  for (const id of ids) for (const flip of [false, true]) for (const size of [0.13, 0.22]) {
    const hand = new BodyHand();
    let at = [];
    for (let t = 0; t < 2000; t += 33) at = hand.update(bodyOf(landmarks(target(id, flip), { size })), t);
    for (const p of at) assert.ok(!(p.x < 0.18 && p.y > 0.84), `${id} ${flip} ${p.x} ${p.y}`);
  }
});
test('only shapes with legs need feet', () => assert.deepEqual(ids.filter(needsFeet), ['star', 'flamingo', 'dancer', 'crab', 'egg']));
