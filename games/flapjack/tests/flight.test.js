import test from 'node:test';
import assert from 'node:assert/strict';
import { BIRD, Flight, GROUND, MODES } from '../src/flight.js';

const seeded = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
const DT = 1 / 60;

/** A pretend child: aims for the next gap, reacts late, and cannot jump again straight away. */
function playthrough(mode, seed, { late = 0.2, rest = 0.7, seconds = 90 } = {}) {
  const f = new Flight(mode, { random: seeded(seed) });
  const wobble = seeded(seed + 99);
  let last = -9;
  let due = null;
  const jumps = [];
  for (let t = 0; t < seconds && !f.over; t += DT) {
    const next = f.towers.find((o) => o.x + 110 > f.x);
    const aim = (next ? next.gapY : 420) + f.mode.lift * 0.45 + (wobble() - 0.5) * 30;
    const soon = f.y + f.vy * late + (f.gravity * late * late) / 2;
    if (due === null && soon > aim && t - last > rest) due = t + late;
    if (due !== null && t >= due) {
      f.flap();
      jumps.push(t);
      last = t;
      due = null;
    }
    f.update(DT);
  }
  return { f, jumps };
}

for (const mode of Object.keys(MODES)) {
  test(`${MODES[mode].name} can be flown with real, late jumps`, () => {
    let passed = 0;
    let bumps = 0;
    let rate = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const { f, jumps } = playthrough(mode, seed);
      passed += f.gates;
      bumps += f.towers.length ? f.made - f.gates - f.towers.filter((t) => !t.passed && !t.hit).length : 0;
      rate = Math.max(rate, jumps.length / f.time);
    }
    const allowed = { little: 0.03, jumps: 0.1, sky: 0.25 }[mode];
    assert.ok(bumps / (passed + bumps) < allowed, `${bumps} bumps, ${passed} passed`);
    assert.ok(rate < 1.15, `${rate.toFixed(2)} jumps a second`);
  });
}

test('standing still never scores', () => {
  for (const mode of Object.keys(MODES)) {
    const f = new Flight(mode, { random: seeded(3) });
    f.flap();
    for (let i = 0; i < 60 * 59 && !f.over; i++) f.update(DT);
    assert.equal(f.score, 0);
  }
});

test('hearts: three bumps end Big Jumps, never two at once', () => {
  const f = new Flight('jumps', { random: seeded(3) });
  const bumps = [];
  while (!f.over) for (const e of f.update(DT)) if (e.type === 'bump') bumps.push(f.time);
  assert.equal(bumps.length, 3);
  assert.ok(bumps[1] - bumps[0] > 1.8);
});

test('Little Hops cannot be lost and lasts a minute', () => {
  const f = new Flight('little', { random: seeded(3) });
  while (!f.over) f.update(DT);
  assert.ok(Math.abs(f.time - 60) < 0.05);
});

test('a heart comes back after ten towers, up to three', () => {
  const f = new Flight('jumps', { random: seeded(5) });
  f.hearts = 2;
  f.gates = 9;
  f.towers = [{ x: f.x - 74, gapY: f.y, gap: 400 }];
  const types = f.update(DT).map((e) => e.type);
  assert.deepEqual(types, ['pass', 'heart-back']);
  assert.equal(f.hearts, 3);
});

test('the bird stays between the ceiling and the tablecloth', () => {
  const f = new Flight('sky', { random: seeded(5) });
  for (let i = 0; i < 300; i++) {
    f.flap();
    f.update(DT);
    assert.ok(f.y >= BIRD && f.y <= GROUND - BIRD);
  }
});

test('the same flight at 30 and 120 frames a second ends up in nearly the same place', () => {
  const end = (fps) => {
    const f = new Flight('jumps', { random: seeded(8) });
    for (let i = 0; i < fps * 3; i++) {
      if (i % fps === 0) f.flap();
      f.update(1 / fps);
    }
    return f;
  };
  assert.ok(Math.abs(end(30).y - end(120).y) < 30);
  assert.ok(Math.abs(end(30).distance - end(120).distance) < 1);
});

/** The same pretend child, but a clumsier one: later, slower to recover and less exact. */
function clumsy(mode, seed) {
  const f = new Flight(mode, { random: seeded(seed * 7919) });
  const chance = seeded(seed * 104729);
  const late = 0.25;
  let [last, due, off] = [-9, null, 0];
  for (let t = 0; t < 180 && !f.over; t += DT) {
    const next = f.towers.find((o) => o.x + 110 > f.x);
    const soon = f.y + ((f.vy + Math.min(f.maxFall, f.vy + f.gravity * late)) / 2) * late;
    if (due === null && soon > (next ? next.gapY : 420) + f.mode.lift * 0.45 + off && t - last > 0.75) due = t + late * (0.7 + 0.6 * chance());
    if (due !== null && t >= due) {
      f.flap();
      [last, due, off] = [t, null, (chance() + chance() - 1) * 110];
    }
    f.update(DT);
  }
  return f.gates;
}

test('Sky High is much harder than Big Jumps for the same player, but not hopeless', () => {
  const middle = (mode) => Array.from({ length: 40 }, (_, i) => clumsy(mode, i + 1)).sort((a, b) => a - b)[20];
  const [jumps, sky] = [middle('jumps'), middle('sky')];
  assert.ok(sky < jumps * 0.5 && sky >= 3, `${jumps} towers, then ${sky}`);
});

test('Big Jumps: every gap is well above or below the last', () => {
  const f = new Flight('jumps', { random: seeded(4) });
  f.hearts = Infinity;
  const gaps = [];
  for (let i = 0; i < 60 * 60; i++) {
    f.update(DT);
    for (const t of f.towers) if (!gaps.includes(t)) gaps.push(t);
  }
  const steps = gaps.slice(2).map((t, i) => Math.abs(t.home - gaps[i + 1].home));
  assert.ok(steps.every((s) => s > 60), String(steps.map(Math.round)));
});

test('Sky High: gaps move, and the ground costs a heart but throws the bird up', () => {
  const f = new Flight('sky', { random: seeded(4) });
  f.flap();
  let bump = null;
  for (let i = 0; i < 600 && !bump; i++) bump = f.update(DT).find((e) => e.type === 'bump');
  assert.equal(bump.ground, true);
  assert.equal(f.hearts, 2);
  assert.ok(f.vy < 0);
  const moving = new Flight('sky', { random: seeded(4) });
  for (let i = 0; i < 60 * 5; i++) moving.update(DT);
  assert.ok(moving.towers.some((t) => t.drift && Math.abs(t.gapY - t.home) > 1));
});

test('worlds: all four are complete, and none comes twice in a row', async () => {
  const { WORLDS, anotherWorld } = await import('../src/worlds.js');
  assert.equal(WORLDS.length, 4);
  for (const w of WORLDS) for (const part of ['sun', 'cloud', 'far', 'near', 'ground', 'low', 'high', 'treat', 'hero']) assert.equal(typeof w[part], 'function', `${w.id} ${part}`);
  let last = WORLDS[0];
  const seen = new Set();
  const chance = seeded(42);
  for (let i = 0; i < 60; i++) {
    const next = anotherWorld(last, chance);
    assert.notEqual(next, last);
    seen.add((last = next).id);
  }
  assert.equal(seen.size, 4);
});
