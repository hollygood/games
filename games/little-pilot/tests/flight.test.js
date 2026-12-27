import test from 'node:test';
import assert from 'node:assert/strict';
import { Flight, LEAD, MODES } from '../src/flight.js';

const DT = 1 / 60;
const FREE = [-1, 0, 1];
/** Where a thing asks the plane to be. */
function wanted(game, x) {
  const item = game.items.find((i) => !i.over && !['rest', 'trick', 'strip', 'gear'].includes(i.kind));
  if (!item || game.eta(item) > 3) return x;
  if (item.kind === 'peaks') return FREE.filter((l) => !item.lanes.includes(l)).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
  if (item.kind === 'balloon') return Math.abs(x - item.x) > 0.5 ? x : item.x + (item.x > 0.1 || (item.x > -0.1 && x < item.x) ? -0.6 : 0.6);
  return item.x;
}
/** A child who sees the plane `late` seconds late, tilts too much or not at all, and moves arms at a child's speed. */
function child({ late = 0.35, still = false, sloppy = 0.12, miss = 0 } = {}) {
  let tilt = 0;
  let [lazy, target] = [false, null];
  const seen = [];
  return (game) => {
    if (still) return {};
    seen.push(game.x);
    const x = seen.length > late / DT ? seen.shift() : seen[0];
    const next = game.next;
    if (next !== target) (target = next), (lazy = Math.random() < miss);
    const off = lazy ? 0 : wanted(game, x) - x - game.vx * late;
    const want = Math.abs(off) < sloppy ? 0 : Math.sign(off) * Math.min(1, 0.35 + Math.abs(off));
    tilt += Math.max(-DT * 4, Math.min(DT * 4, want - tilt));
    return { tilt, out: true, up: next?.kind === 'trick' && next.begun && !lazy, low: game.phase === 'land' && game.waited > 0.7 };
  };
}
function play(modeId, how, seconds = 400) {
  const game = new Flight(modeId);
  const move = child(how);
  const seen = [];
  let t = 0;
  for (; t < seconds && !game.over; t += DT) {
    const before = game.pos;
    seen.push(...game.update(DT, move(game)));
    assert.ok(game.pos >= before && game.hearts >= 0 && Math.abs(game.x) < 1.2 && game.alt >= 0 && game.alt <= 1);
  }
  return { game, seen, t };
}
const count = (list, e) => list.filter((x) => x === e).length;

test('a child who does every move finishes every flight well', () => {
  for (const id of Object.keys(MODES)) for (let i = 0; i < 40; i++) {
    const { game, seen, t } = play(id);
    assert.equal(seen.at(-1), 'won', `${id} ${game.done} ${seen}`);
    assert.ok(game.done >= MODES[id].goal * 0.85, `${id} ${game.done}`);
    if (id !== 'peaks') assert.equal(game.stars, 3);
    assert.ok(t > 50 && t < 118, `${id} took ${t}`);
    assert.equal(count(seen, 'takeoff') + count(seen, 'land') + count(seen, 'touch'), 3);
  }
});
test('the two gentle flights cannot be lost, even by standing still, and still land', () => {
  for (const id of ['hoops', 'goose']) {
    const { game, seen, t } = play(id, { still: true });
    assert.equal(seen.at(-1), 'won');
    assert.ok(t < 130, `${id} ${t}`);
    assert.ok(game.stars < 3, `${id} ${game.done}`);
  }
});
test('nothing goes wrong in the first ten seconds', () => {
  for (const id of Object.keys(MODES)) for (let i = 0; i < 20; i++) {
    const { seen } = play(id, { still: true }, 10);
    assert.ok(!seen.includes('bump') && !seen.includes('miss'));
  }
});
test('Peak Dash ends after three bumps, and is fair to a child who misses one in six', () => {
  const { game, seen } = play('peaks', { still: true });
  assert.equal(game.hearts, 0);
  assert.ok(count(seen, 'bump') >= 3); // hearts on the way can be caught by standing still
  assert.equal(seen.at(-1), 'lost');
  const some = Array.from({ length: 200 }, () => play('peaks', { miss: 1 / 6 }).game.done);
  const mean = some.reduce((a, b) => a + b) / some.length;
  assert.ok(mean > 14 && mean < 31, `${mean}`);
});
test('Peak Dash can be finished by a slower child too', () => {
  let won = 0;
  for (let i = 0; i < 100; i++) won += play('peaks', { late: 0.55 }).seen.at(-1) === 'won';
  assert.ok(won > 75, `${won} of 100`);
});
test('Peak Dash is at least half as fast again as the others, in four gears that only go up', () => {
  const gates = new Flight('peaks').items.filter((g) => ['peaks', 'balloon'].includes(g.kind));
  assert.ok(gates[0].v >= 2.1 * 1.5);
  gates.forEach((g, n) => assert.equal(g.gear, Math.floor(n / 8)));
  assert.ok(gates.at(-1).v > gates[0].v * 1.6);
  assert.equal(count(play('peaks').seen, 'gear'), 3);
});
test('there is always a way through, and time to get there', () => {
  for (let i = 0; i < 100; i++) {
    const gates = new Flight('peaks').items.filter((g) => ['peaks', 'balloon'].includes(g.kind));
    assert.equal(gates.length, 32);
    gates.forEach((g, n) => {
      if (g.kind === 'peaks') assert.ok(g.lanes.length < 3);
      if (n) assert.ok((g.at - gates[n - 1].at) / g.v > 1.6);
    });
  }
});
test('arms get a rest: never more than 25 seconds of steering in a row', () => {
  for (const id of Object.keys(MODES)) {
    const game = new Flight(id);
    let from = 0;
    for (const i of game.items) {
      if (i.kind !== 'rest' && i.kind !== 'strip') continue;
      assert.ok((i.at - from) / (i.v ?? game.items.at(-2).v ?? 2.1) < 25, id);
      from = i.until ?? i.at;
    }
    assert.equal(game.items.filter((i) => i.kind === 'rest').length, id === 'peaks' ? 3 : 2);
  }
});
test('the plane waits for the arms, and lands sooner when they come down', () => {
  const game = new Flight('hoops');
  for (let i = 0; i < 60 * 5; i++) game.update(DT, {});
  assert.equal(game.pos, 0);
  assert.deepEqual(game.update(DT, { out: true }), ['takeoff']);
  const landing = (low) => {
    const g = new Flight('hoops');
    let t = 0;
    while (!g.over) {
      const e = g.update(DT, { out: true, low });
      if (g.phase === 'land') t += DT;
      if (e.includes('touch')) assert.ok(g.pos >= g.strip.at && g.pos < g.strip.at + 24, `${g.pos - g.strip.at}`);
    }
    return t;
  };
  assert.ok(landing(true) < 4.5 && landing(false) > 9);
});
test('a spin counts once for each time the arms go up, and answers the call', () => {
  const game = new Flight('hoops');
  const seen = [];
  while (game.next?.kind !== 'trick' || !game.next.begun) seen.push(...game.update(DT, { out: true, up: false }));
  for (let i = 0; i < 120; i++) seen.push(...game.update(DT, { up: true }));
  assert.equal(count(seen, 'trick'), 1);
  assert.equal(count(seen, 'spin'), 0);
  assert.equal(game.spins, 1);
});
test('the goose drops stars on its own path, and one can keep up with it', () => {
  for (let i = 0; i < 50; i++) {
    const game = new Flight('goose');
    const stars = game.items.filter((s) => s.kind === 'star');
    assert.equal(stars.length, 45);
    for (const s of stars) assert.ok(Math.abs(game.route(s.at) - s.x) < 1e-9 && Math.abs(s.x) <= 0.9);
    for (let at = 0; at < game.last; at += 0.05) assert.ok(Math.abs(game.route(at + 0.05) - game.route(at)) / 0.05 * 2.1 < 1);
    assert.ok(Math.abs(game.goose - game.route(LEAD)) < 1e-9);
  }
});
test('after a pause nothing arrives at once', () => {
  const game = new Flight('peaks');
  const gate = game.items[0];
  while (game.phase !== 'fly' || game.eta(gate) > 0.3) game.update(DT, { out: true });
  game.settle();
  assert.ok(game.eta(gate) >= 2.39);
});
