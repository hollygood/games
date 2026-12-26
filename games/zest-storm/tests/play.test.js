import test from 'node:test';
import assert from 'node:assert/strict';
import { MODES } from '../src/rules.js';
import { FLOOR, GRAVITY, Spawner } from '../src/spawner.js';
import { Blade, distanceToSegment } from '../src/blade.js';

const seeded = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
function run(mode, width, seed) {
  const s = new Spawner(MODES[mode], seeded(seed));
  const all = [];
  for (let i = 0; i < 60 * 150; i++) for (const l of s.update(1 / 60, width)) all.push({ ...l, time: i / 60 });
  return all;
}

test('everything thrown stays reachable on wide and narrow screens', () => {
  for (const width of [480, 1333, 1778, 2400]) {
    for (const l of run('classic', width, 5)) {
      const up = -l.vy / GRAVITY;
      const peak = FLOOR + l.vy * up + (GRAVITY * up * up) / 2;
      assert.ok(peak > 100 && peak < 500, `peak ${peak}`);
      const top = l.x + l.vx * up;
      assert.ok(top > 40 && top < width - 40, `x ${top} of ${width}`);
    }
  }
});

test('breeze has no clouds, the others do, but never at the very start', () => {
  assert.ok(!run('breeze', 1600, 3).some((l) => l.kind === 'cloud'));
  for (const mode of ['classic', 'rush']) {
    const clouds = run(mode, 1600, 3).filter((l) => l.kind === 'cloud');
    assert.ok(clouds.length > 5);
    assert.ok(clouds[0].time > 4);
  }
});

test('clouds never outnumber fruit and the game gets busier', () => {
  const all = run('classic', 1600, 9);
  assert.ok(all.filter((l) => l.kind === 'cloud').length < all.length / 3);
  const early = all.filter((l) => l.time < 30).length;
  const late = all.filter((l) => l.time > 120).length;
  assert.ok(late > early * 1.4, `${early} then ${late}`);
});

test('a fast stroke hits what lies between two camera frames', () => {
  const a = { x: 0, y: 0 };
  const b = { x: 1000, y: 0 };
  assert.equal(distanceToSegment(500, 30, a, b), 30);
  assert.equal(distanceToSegment(1040, 30, a, b), 50);
  assert.equal(distanceToSegment(3, 4, a, a), 5);
});

test('a stroke survives a short gap and breaks after a long one', () => {
  const blade = new Blade('hand', 0.26);
  assert.equal(blade.move(0, 0, 1), null);
  assert.equal(blade.move(500, 0, 1.2).speed.toFixed(0), '2500');
  assert.equal(blade.move(900, 0, 2), null);
  assert.equal(blade.points.length, 1);
});
