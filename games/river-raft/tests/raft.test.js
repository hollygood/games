import test from 'node:test';
import assert from 'node:assert/strict';
import { CALL, FRIENDS, MODES, Raft, VIEW } from '../src/raft.js';

const DT = 1 / 60;
/** A child who sees a thing `react` seconds after it could be judged, and needs 0.7 s for a lane. */
function child({ react = 0.6, miss = 0, pace = 1 / 0.7, still = false } = {}) {
  let [x, plan, thinking] = [0, new Map(), 0];
  return (game) => {
    if (still) return { x: 0, ducked: false };
    const item = game.items.find((i) => !i.over && !i.ok && i.kind !== 'end');
    if (!item || game.eta(item) > 2.4) return { x, ducked: false };
    if (!plan.has(item)) plan.set(item, { good: Math.random() >= miss, at: game.time });
    const { good, at } = plan.get(item);
    if (game.time - at < react || !good) return { x, ducked: false };
    if (item.kind === 'branch') return { x, ducked: game.eta(item) < 0.8 };
    let to = item.lane;
    if (item.kind === 'rocks') {
      const gift = game.items.find((i) => i.kind === 'duckling' && i.at === item.at);
      to = gift?.lane ?? [-1, 0, 1].filter((l) => !item.lanes.includes(l)).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
    }
    x += Math.sign(to - x) * Math.min(Math.abs(to - x), pace * DT);
    thinking = Math.abs(to - x) < 0.05 && game.waiting ? thinking + DT : 0;
    return { x, ducked: item.kind === 'docks' && thinking > 0.5 };
  };
}
function play(modeId, how, seconds = 900) {
  const game = new Raft(modeId);
  const move = child(how);
  const seen = [];
  let t = 0;
  for (; t < seconds && !game.over; t += DT) {
    const before = game.pos;
    seen.push(...game.update(DT, move(game)));
    assert.ok(game.pos >= before && game.hearts >= 0);
  }
  return { game, seen, t };
}
const count = (list, e) => list.filter((x) => x === e).length;

test('a child who does every move finishes every game with everything', () => {
  for (const id of Object.keys(MODES)) for (let i = 0; i < 30; i++) {
    const { game, seen, t } = play(id);
    assert.equal(game.done, MODES[id].goal, `${id} ${seen}`);
    assert.equal(seen.at(-1), 'won');
    assert.equal(count(seen, 'bump') + count(seen, 'bonk') + game.wrong + game.helped, 0);
    assert.equal(game.stars, 3);
    assert.ok(t > 50 && t < 125, `${id} took ${t}`);
  }
});
test('Duckling River and Ferry Friends cannot be lost, even by standing still', () => {
  for (const id of ['ducklings', 'ferry']) {
    const { game, seen, t } = play(id, { still: true });
    assert.equal(seen.at(-1), 'won');
    assert.ok(t < 270, `${id} ${t}`);
    assert.equal(game.stars, 1);
  }
});
test('the first ten seconds cannot go wrong', () => {
  for (const id of ['ducklings', 'ferry']) for (let i = 0; i < 20; i++) {
    const { seen } = play(id, { still: true }, 10);
    assert.ok(!seen.some((e) => ['bump', 'bonk', 'wrong'].includes(e)));
  }
});
test('Wild Rapids ends after three bumps, and is fair to a child who misses one in six', () => {
  const { game, seen } = play('rapids', { still: true });
  assert.equal(game.hearts, 0);
  assert.equal(count(seen, 'bump') + count(seen, 'bonk'), 3);
  assert.equal(seen.at(-1), 'lost');
  const some = Array.from({ length: 200 }, () => play('rapids', { miss: 1 / 6 }).game.done);
  const mean = some.reduce((a, b) => a + b) / some.length;
  assert.ok(mean > 12 && mean < 27, `${mean}`);
});
test('Wild Rapids can be done by a slow child too, at one second for each lane', () => {
  let won = 0;
  for (let i = 0; i < 60; i++) won += play('rapids', { react: 0.6, pace: 1 }).seen.at(-1) === 'won';
  assert.ok(won > 45, `${won} of 60`);
});
test('there is always a way through, and rocks never sit on a duckling', () => {
  for (let i = 0; i < 60; i++) for (const id of ['ducklings', 'rapids']) {
    const game = new Raft(id);
    const all = new Set();
    while (!game.over) {
      game.hearts = 3;
      game.update(1 / 30, { x: 0, ducked: true });
      game.items.forEach((x) => all.add(x));
    }
    const list = [...all];
    for (const r of list.filter((x) => x.kind === 'rocks')) {
      assert.ok(r.lanes.length < 3);
      assert.ok(!list.some((d) => d.kind === 'duckling' && d.at === r.at && r.lanes.includes(d.lane)));
    }
    const gates = [...new Set(list.filter((x) => x.gate).map((x) => x.at))].sort((a, b) => a - b);
    if (id === 'rapids') assert.equal(gates.length, 30);
    else assert.equal(list.filter((x) => x.kind === 'duckling').length, 15);
    for (let n = 1; n < gates.length; n++) assert.ok((gates[n] - gates[n - 1]) / 3.5 > 1.4);
  }
});
test('things come into view before they are needed', () => {
  const game = new Raft('rapids');
  for (let i = 0; i < 1800; i++) {
    game.update(DT, { x: 0, ducked: true }), (game.hearts = 3);
    assert.ok(game.ended || game.last > game.pos + VIEW);
  }
});
test('a duck a little early or late counts, and much too early does not', () => {
  const at = (from, to) => {
    const game = new Raft('rapids');
    game.items = [{ kind: 'branch', at: 5, id: 1 }], (game.last = 60), (game.pos = 0);
    const seen = [];
    while (!seen.some((e) => ['under', 'bonk'].includes(e))) {
      const eta = game.eta(game.items[0]);
      seen.push(...game.update(DT, { x: 0, ducked: eta < from && eta > to }));
    }
    return seen.at(-1);
  };
  assert.equal(at(0.7, 0.3), 'under');
  assert.equal(at(CALL - 0.3, CALL - 0.9), 'under'); // somebody quick, who ducks at the call and gets up again
  assert.equal(at(-0.1, -1), 'under');
  assert.equal(at(1.9, 0.9), 'bonk');
});
test('every friend wants one thing that is on exactly one of three different signs', () => {
  for (let i = 0; i < 40; i++) {
    const docks = new Raft('ferry').script.filter((s) => s.docks);
    assert.equal(new Set(docks.map((d) => d.docks)).size, 6);
    for (const d of docks) {
      assert.equal(new Set(d.signs).size, 3);
      assert.equal(d.signs[d.lane + 1], FRIENDS[d.docks]);
    }
  }
});
test('the wrong home costs nothing but a try, and holding a duck down does not answer', () => {
  const game = new Raft('ferry');
  const pick = (kind) => game.items.find((i) => i.kind === kind && !i.over && !i.ok);
  while (!game.rider) game.update(DT, { x: pick('friend').lane });
  const dock = pick('docks');
  while (!game.waiting) game.update(DT, { x: 0, ducked: true });
  const wrong = dock.lane === 0 ? 1 : 0;
  assert.equal(game.wrong, 0);
  game.update(DT, { x: wrong, ducked: false });
  assert.deepEqual(game.update(DT, { x: wrong, ducked: true }), ['wrong']);
  for (let i = 0; i < 60; i++) assert.deepEqual(game.update(DT, { x: wrong, ducked: true }), []);
  game.update(DT, { x: dock.lane, ducked: false });
  assert.deepEqual(game.update(DT, { x: dock.lane, ducked: true }), ['home']);
  assert.equal(game.home, 1);
});
test('after a pause nothing arrives at once', () => {
  const game = new Raft('rapids');
  while (game.eta(game.next) > 0.3) game.update(DT, { x: 0 });
  game.settle();
  assert.ok(game.eta(game.next) >= 2.39);
});
