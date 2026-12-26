import test from 'node:test';
import assert from 'node:assert/strict';
import { OneEuro } from '../motion/one-euro.js';
import { HandTracks } from '../motion/hand-tracks.js';

test('a still hand is steadied', () => {
  const f = new OneEuro();
  let min = 1, max = 0;
  for (let i = 0; i < 120; i++) {
    const v = f.filter(0.5 + (i % 2 ? 0.004 : -0.004), i / 30);
    if (i > 20) [min, max] = [Math.min(min, v), Math.max(max, v)];
  }
  assert.ok(max - min < 0.005, `wobble ${max - min}`);
});

test('a fast swing is followed closely', () => {
  const f = new OneEuro();
  let v;
  for (let i = 0; i <= 6; i++) v = f.filter(0.2 + i * 0.1, i / 30);
  assert.ok(0.8 - v < 0.06, `lag ${0.8 - v}`);
});

test('a hand lost in a blur keeps its id wherever it comes back', () => {
  const h = new HandTracks();
  const [a] = h.update([{ x: 0.1, y: 0.5 }], 0);
  h.update([], 33);
  h.update([], 66);
  const [b] = h.update([{ x: 0.9, y: 0.5 }], 100);
  assert.equal(a.id, b.id);
  h.update([], 200);
  const [c] = h.update([{ x: 0.9, y: 0.5 }], 900);
  assert.notEqual(c.id, b.id);
});

test('two hands do not swap when they are listed in another order', () => {
  const h = new HandTracks();
  const first = h.update([{ x: 0.2, y: 0.5 }, { x: 0.8, y: 0.5 }], 0);
  const next = h.update([{ x: 0.78, y: 0.5 }, { x: 0.22, y: 0.5 }], 33);
  const left = first.find((p) => p.x < 0.5).id;
  assert.equal(next.find((p) => p.x < 0.5).id, left);
});
