import test from 'node:test';
import assert from 'node:assert/strict';
import { Glide } from '../motion/glide.js';
import { HandTracker } from '../motion/hand-tracker.js';

/** Feeds 30 pictures a second of position(t), then says where the point is shown at `now`. */
function follow(position, until, now = until) {
  const g = new Glide();
  for (let i = 0; i / 30 <= until + 1e-9; i++) g.sample(position(i / 30), 0.5, i / 30);
  return g.at(now).x;
}

test('a moving hand is shown ahead of the last picture', () => {
  const x = follow((t) => t, 0.5);
  assert.ok(x > 0.52 && x < 0.56, `shown at ${x}`);
});

test('the point keeps moving between two pictures', () => {
  const g = new Glide();
  for (let i = 0; i <= 15; i++) g.sample(i / 30, 0, i / 30);
  assert.ok(g.at(0.516).x > g.at(0.5).x + 0.005);
});

test('a resting hand stays where it is', () => {
  const x = follow((t) => 0.5 + (Math.round(t * 30) % 2 ? 0.001 : -0.001), 1);
  assert.ok(Math.abs(x - 0.5) < 0.002, `shown at ${x}`);
});

test('a hand that disappears does not fly on', () => {
  assert.ok(follow((t) => t, 0.5, 3) < 0.6);
});

test('a hand that comes back somewhere else starts there', () => {
  const g = new Glide();
  g.sample(0.1, 0.1, 0);
  g.sample(0.2, 0.1, 0.03);
  g.sample(0.9, 0.9, 1);
  assert.deepEqual(g.at(1), { x: 0.9, y: 0.9 });
});

test('the slower model for two hands is only used when it is needed', () => {
  const tracker = Object.assign(Object.create(HandTracker.prototype), { maxHands: 2 });
  tracker.onStart();
  const models = ['one', 'two'];
  const used = (from, to) => {
    let two = 0, all = 0;
    for (let t = from; t < to; t += 33, all++) if (tracker.chooseModel(models, t) === 'two') two++;
    return two / all;
  };
  assert.ok(used(0, 6000) < 0.08);
  tracker.bothUntil = 7000; // a second hand was seen
  assert.equal(used(6000, 6990), 1);
  assert.ok(used(7000, 12000) < 0.08);
});

test('a tracker for one hand has one model', async () => {
  const tracker = Object.assign(Object.create(HandTracker.prototype), { maxHands: 1 });
  tracker.onStart();
  const models = await tracker.makeModels(async () => 'one');
  assert.deepEqual(models, ['one']);
  assert.equal(tracker.chooseModel(models, 0), 'one');
});
