import test from 'node:test';
import assert from 'node:assert/strict';
import { Cluster, R, spot, steps } from '../src/cluster.js';
import { Game, LINE, MODES, SIDE, WHEELS } from '../src/game.js';
import { STOPS, readStop } from '../src/stops.js';

const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
/** Plays a whole game. `player(game, time)` gives the controls for each moment. */
function play(g, player, { fps = 60, seconds = 600 } = {}) {
  const events = [];
  for (let i = 0; i < seconds * fps && !g.over; i++) events.push(...g.update(1 / fps, player(g, i / fps)).map((e) => ({ ...e, time: g.time })));
  return events;
}
const names = (events, name) => events.filter((e) => e.name === name).length;
/** Goes where the words say, and claps `slow` seconds after it is right. */
export function follower(slow = 0.5) {
  let since = null;
  let tired = 0;
  return (g, t) => {
    if (g.shot || !g.ball || g.rest > 0) return (since = null), {};
    const { hint } = g;
    if (hint) return (since = null), { move: hint * 0.6 };
    since ??= t;
    if (t - since < slow || t < tired) return {};
    tired = t + 0.5, (since = null);
    return { shoot: true };
  };
}

test('three of a colour burst, two do not, and what hung on them falls', () => {
  const b = new Cluster({ holds: (q, r) => r === 0 });
  b.put(0, 0, { c: 1 }), b.put(1, 0, { c: 1 }), b.put(1, 1, { c: 2 }), b.put(5, 0, { c: 0 });
  assert.equal(b.land(4, 0, { c: 0 }).burst.length, 0);
  const out = b.land(-1, 0, { c: 1 });
  assert.equal(out.burst.length, 3);
  assert.deepEqual(out.fell.map((x) => x.c), [2]);
  assert.equal(b.cells.size, 2);
});
test('friends come free beside a burst, cups only fall, lamps burst what is around them', () => {
  const b = new Cluster({ holds: (q, r) => r === 0 });
  b.put(0, 0, { c: 1 }), b.put(1, 0, { c: 1 }), b.put(3, 0, { t: 'cup' }), b.put(2, 1, { t: 'friend' });
  const out = b.land(2, 0, { c: 1 });
  assert.equal(out.freed.length, 1);
  assert.ok(b.get(3, 0));
  b.put(4, 0, { t: 'lamp' }), b.put(6, 0, { c: 3 });
  const boom = b.land(5, 0, { c: 0 });
  assert.equal(boom.lamps.length, 1);
  assert.deepEqual([...b.all().map((x) => x.q)], [6]);
});
test('a shot melts the ice it touches and can match it at once', () => {
  const b = new Cluster({ holds: (q, r) => r === 0 });
  b.put(0, 0, { c: 1, ice: true }), b.put(2, 0, { c: 1 });
  assert.ok(b.works(1, 0, { c: 1 }));
  const out = b.land(1, 0, { c: 1 });
  assert.equal(out.melted.length, 1);
  assert.equal(out.burst.length, 3);
});
test('a wild bubble takes the colour that fits', () => {
  const b = new Cluster({ holds: (q, r) => r === 0 });
  b.put(0, 0, { c: 1 }), b.put(2, 0, { c: 3 }), b.put(3, 0, { c: 3 });
  assert.deepEqual(b.land(1, 0, { t: 'wild' }).burst.map((x) => x.c), [3, 3, 3]);
});
test('every stop is drawn right: full rows, friends, and nothing hangs in the air', () => {
  for (const s of STOPS) {
    s.rows.forEach((row, i) => assert.equal(row.length, i % 2 ? 8 : 9, row));
    const b = new Cluster({ holds: (q, r) => r === 0 });
    for (const { q, r, ball } of readStop(s)) b.put(q, r, ball), assert.ok(Math.abs(spot(q, r).x - 8 * R) <= 8 * R);
    assert.ok(b.all().some((x) => x.t === 'friend'));
    assert.equal(b.loose().length, 0, s.rows.join(' '));
  }
});
STOPS.forEach((s, stop) => {
  test(`stop ${stop + 1}: a child who follows the words sets everybody free`, () => {
    const shots = [];
    for (let seed = 1; seed < 40; seed++) {
      const g = new Game('trail', { stop, random: dice(seed) });
      const events = play(g, follower());
      assert.ok(g.won, `seed ${seed}`);
      assert.equal(names(events, 'won'), 1);
      shots.push(g.shots);
    }
    shots.sort((a, b) => a - b);
    if (process.env.SHOTS) console.log(stop + 1, 'par', s.par, 'shots', shots[0], shots[19], shots.at(-1));
    assert.ok(shots.at(-1) < s.par * 3, `at worst ${shots.at(-1)}`);
    assert.ok(shots[19] <= s.par, `usually ${shots[19]}, par ${s.par}`);
  });
});
test('somebody who only claps, or claps anywhere, never gets stuck on the trail', () => {
  for (let stop = 0; stop < STOPS.length; stop++) {
    for (let seed = 1; seed < 8; seed++) {
      const random = dice(seed * 7);
      const g = new Game('trail', { stop, random: dice(seed) });
      let aim = 0;
      play(g, (_, t) => ((t * 60) % 60 < 1 ? { aim: (aim = random() * 2 - 1), shoot: true } : { aim }));
      assert.ok(g.won, `stop ${stop + 1} seed ${seed}`);
    }
  }
});
test('Big Wheel is finished by a follower, and by somebody who claps without turning', () => {
  const shots = [];
  for (let seed = 1; seed < 40; seed++) {
    const g = new Game('wheel', { random: dice(seed) });
    const events = play(g, follower());
    assert.ok(g.won && g.freed === WHEELS.length, `seed ${seed}`);
    assert.equal(names(events, 'free'), WHEELS.length);
    shots.push(g.shots);
    if (seed > 8) continue;
    const lazy = new Game('wheel', { random: dice(seed) });
    play(lazy, (_, t) => ({ shoot: (t * 60) % 60 < 1 }), { seconds: 2000 });
    assert.ok(lazy.won, `lazy, seed ${seed}`);
  }
  shots.sort((a, b) => a - b);
  if (process.env.SHOTS) console.log('wheel', shots[0], shots[19], shots.at(-1));
});
test('Bubble Rain: ends without clapping, and lasts for somebody who keeps up', () => {
  const idle = new Game('rain', { random: dice(3) });
  const events = play(idle, () => ({}));
  assert.ok(idle.over && !idle.won);
  assert.equal(names(events, 'splash'), 3);
  assert.equal(idle.score, 0);
  assert.ok(events[0].time > 20, `first heart after ${events[0].time}`);
  let quick = Infinity;
  for (const [slow, least] of [[0.4, 150], [1.2, 80], [2.2, 45]]) {
    const times = [];
    for (let seed = 1; seed < 10; seed++) {
      const g = new Game('rain', { random: dice(seed) });
      play(g, follower(slow), { seconds: 900 });
      assert.ok(g.over, 'it gets faster until even a quick player loses');
      times.push([Math.round(g.time), g.score, g.wave]);
    }
    times.sort((a, b) => a[0] - b[0]);
    if (process.env.SHOTS) console.log('rain', slow, times[0], times[4], times.at(-1));
    assert.ok(times[4][0] > least && times[4][0] <= quick);
    quick = times[4][0];
  }
});
test('the dots never lie: a shot stays in the very cell that was shown', () => {
  for (const modeId of Object.keys(MODES)) {
    const g = new Game(modeId, { random: dice(11), stop: 4 });
    const random = dice(5);
    let shown = null;
    let checked = 0;
    for (let i = 0; i < 6000 && !g.over; i++) {
      const events = g.update(1 / 60, { aim: modeId === 'wheel' ? null : Math.sin(i / 50), move: modeId === 'wheel' ? 0.4 : 0, shoot: random() < 0.05 });
      if (events.some((e) => e.name === 'shoot')) shown = { ...g.shot.cell, sure: g.board.get(g.shot.cell.q, g.shot.cell.r) };
      if (shown) assert.equal(shown.sure, undefined), checked++, (shown = null);
      if (g.shot) assert.ok(Math.abs(g.shot.x) <= SIDE - R + 1);
    }
    assert.ok(checked > 3);
  }
});
test('the window never fills up, however badly somebody shoots', () => {
  for (const modeId of ['trail', 'wheel']) {
    const random = dice(9);
    const g = new Game(modeId, { random: dice(2), stop: 11 });
    for (let i = 0; i < 20000 && !g.over; i++) {
      g.update(1 / 60, { aim: random() * 2 - 1, shoot: i % 40 === 0 });
      if (!g.shot) for (const b of g.board.all()) assert.ok(modeId === 'wheel' ? steps(b.q, b.r) <= 4 : g.place(b).y + R <= LINE + 1);
    }
  }
});
test('a clap that comes a moment too early still counts', () => {
  const g = new Game('trail', { random: dice(1), stop: 5 });
  g.update(0.016, { shoot: true });
  g.update(0.1, { shoot: true });
  for (let i = 0; i < 40; i++) g.update(0.016);
  assert.equal(g.shots, 2);
});
