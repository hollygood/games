import test from 'node:test';
import assert from 'node:assert/strict';
import { POSES, needsFeet } from '../src/poses.js';
import { MODES, Squeeze } from '../src/squeeze.js';

/** Plays with somebody who needs `think` seconds for a shape and sometimes gets it wrong. */
function play(modeId, { think = 1.5, wrong = 0, feet = true, seconds = 900 } = {}) {
  const game = new Squeeze(modeId, { feet: () => feet });
  const seen = [];
  let [t, wall, since, bad] = [0, 0, 0, false];
  for (; t < seconds && !game.over; t += 1 / 60) {
    since += 1 / 60;
    if (game.wall !== wall) [wall, since, bad] = [game.wall, 0, Math.random() < wrong];
    if (seen.at(-1) === 'again') bad = false;
    seen.push(...game.update(1 / 60, { fit: since > think && !bad }));
    assert.ok(game.z >= -0.25 && game.z <= 1);
  }
  return { game, seen, t };
}
test('a child who makes every shape finishes every game with everything', () => {
  for (const id of Object.keys(MODES)) for (let i = 0; i < 20; i++) {
    const { game, t } = play(id);
    assert.equal(game.done, MODES[id].walls, id);
    assert.equal(game.splats, 0);
    assert.equal(game.stars, 3);
    assert.ok(t > 40 && t < 130, `${id} took ${t}`);
  }
});
test('Wobbly Walls and Peekaboo cannot be lost, even by doing nothing', () => {
  for (const id of ['wait', 'peek']) {
    const { game } = play(id, { think: Infinity });
    assert.ok(game.over && game.done === MODES[id].walls);
    assert.equal(game.stars, 1);
  }
});
test('forgetting in Peekaboo shows the shape again and does not count', () => {
  const { game, seen } = play('peek', { wrong: 1 });
  assert.equal(game.remembered, 0);
  assert.equal(seen.filter((e) => e === 'again').length, 6);
});
test('Squeeze Rush ends after three splats, gets faster, and is fair to a quick child', () => {
  const { game } = play('rush', { think: Infinity });
  assert.equal(game.hearts, 0);
  assert.equal(game.done, 0);
  const some = Array.from({ length: 200 }, () => play('rush', { wrong: 0.2 }).game.done);
  const mean = some.reduce((a, b) => a + b) / some.length;
  assert.ok(mean > 7 && mean < 15, `${mean}`);
  const g = new Squeeze('rush');
  g.wall = 1;
  const slow = g.travel;
  g.wall = 20;
  assert.ok(slow === 6 && g.travel === 3);
});
test('shapes do not repeat in a row, start easy, and leave out legs when feet are not seen', () => {
  for (let i = 0; i < 50; i++) for (const feet of [true, false]) {
    const g = new Squeeze('rush', { feet: () => feet });
    const list = [];
    while (!g.over) if (g.update(1 / 30, { fit: true }).includes('wall')) list.push(g.pose);
    assert.equal(list.length, 20);
    assert.ok(list.every((id, n) => POSES[id] && id !== list[n - 1]));
    assert.ok(list.slice(0, 3).every((id) => !needsFeet(id)));
    if (!feet) assert.ok(!list.some(needsFeet));
  }
});
test('a short slip is forgiven, a long one is not', () => {
  const g = new Squeeze('wait');
  while (g.phase !== 'waiting') g.update(1 / 60);
  const hold = (s, fit) => { const out = []; for (let t = 0; t < s; t += 1 / 60) out.push(...g.update(1 / 60, { fit })); return out; };
  hold(0.3, true), hold(0.15, false);
  assert.ok(hold(0.3, true).includes('through'));
});
test('after a pause the wall starts again from far away', () => {
  const g = new Squeeze('rush');
  while (g.z > 0.3) g.update(1 / 60);
  const { pose, hearts } = g;
  g.settle();
  assert.deepEqual([g.z, g.pose, g.hearts], [1, pose, hearts]);
});
