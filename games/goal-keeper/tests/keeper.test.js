import test from 'node:test';
import assert from 'node:assert/strict';
import { MODES, Match } from '../src/keeper.js';
import { Body } from '../src/body.js';
import { poseAt } from '../src/pose.js';
import { person } from './pretend.js';

const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const still = () => ({ joints: poseAt().joints, x: 0 });
/** Plays a whole game. `player(match)` gives the body for each moment. */
function play(match, player, { fps = 60, seconds = 400 } = {}) {
  const events = [];
  for (let i = 0; i < seconds * fps && !match.over; i++) events.push(...match.update(1 / fps, player(match)).map((e) => ({ ...e, time: match.time })));
  return events;
}
const names = (events, name) => events.filter((e) => e.name === name).length;
/** Goes to the ball `wait` seconds after the kick. */
const eager = (wait = 0.5) => (m) => {
  const balls = m.shot?.balls;
  if (!balls || m.shot.over || m.shot.t < wait) return still();
  const [b] = balls;
  return poseAt(b, { part: b.part ?? 'hand', star: balls.length > 1 });
};

for (const id of Object.keys(MODES)) {
  test(`${id}: a child who goes to each ball gets through with everything saved`, () => {
    for (let seed = 1; seed < 40; seed++) {
      const m = new Match(id, { random: dice(seed) });
      const events = play(m, eager(id === 'cup' ? 0.6 : 0.9));
      assert.ok(m.over && names(events, 'won') === 1, `seed ${seed}`);
      assert.equal(m.saves, MODES[id].goal, `seed ${seed}`);
      assert.equal(m.wrong + m.helped, 0);
      if (id !== 'cup') assert.equal(m.stars, 3);
    }
  });
}
test('somebody who stands still finishes the two gentle games, and starts with two saves', () => {
  for (let seed = 1; seed < 20; seed++) {
    const a = new Match('kickabout', { random: dice(seed) });
    const events = play(a, still);
    assert.ok(a.over && a.stars === 1 && a.saves === 2, `${a.saves}`);
    assert.ok(events.find((e) => e.name === 'goal').time > 9);
    const b = new Match('body', { random: dice(seed) });
    play(b, still);
    assert.ok(b.over && b.helped === 12 && b.saves === 12 && b.stars === 1);
  }
});
test('Super Cup ends after three goals, and a heart comes back with each new rival', () => {
  const m = new Match('cup', { random: dice(3) });
  const events = play(m, still);
  assert.equal(names(events, 'goal') >= 3 && names(events, 'lost'), 1);
  const n = new Match('cup', { random: dice(5) });
  play(n, (g) => (g.n === 5 ? still() : eager()(g)));
  assert.equal(n.hearts, 3);
});
test('two balls at once cost one heart at most', () => {
  for (let seed = 1; seed < 40; seed++) {
    const m = new Match('cup', { random: dice(seed) });
    let [was, seen] = [3, 0];
    play(m, (g) => {
      assert.ok(was - g.hearts <= 1);
      was = g.hearts;
      const pair = g.shot?.balls?.length === 2;
      seen += pair;
      return pair ? still() : eager()(g);
    });
  }
});
test('a hand a moment too late still saves, half a second late does not', () => {
  for (const [late, saved] of [[0.2, true], [0.5, false]]) {
    const m = new Match('kickabout', { random: dice(9) });
    m.n = 2;
    play(m, (g) => (g.shot?.balls && g.shot.t > g.shot.flight + late ? poseAt(g.shot.balls[0]) : still()), { seconds: 5.2 });
    assert.equal(m.saves === 1, saved, `${late}`);
  }
});
test('after two goals in a row the next ball is slower', () => {
  const m = new Match('kickabout', { random: dice(2) });
  while (m.misses < 2) m.update(1 / 60, still());
  assert.equal(m.shot.flight, 1.9);
  play(m, still, { seconds: 2 });
  assert.equal(m.shot.flight, 2.5);
});
test('Body Ball: a hand does not count for the head or the knee, and says so once', () => {
  for (const part of ['head', 'knee']) {
    const m = new Match('body', { random: dice(4) });
    m.script = Array(12).fill(part);
    play(m, (g) => (g.shot?.balls && !g.shot.over ? poseAt(g.shot.balls[0], { part: 'hand' }) : still()), { seconds: 9 });
    assert.equal(m.saves, 0, part);
    assert.equal(m.wrong, 1, part);
  }
  const m = new Match('body', { random: dice(4) });
  m.script = Array(12).fill('hands');
  play(m, (g) => (g.shot?.balls ? { joints: { ...poseAt(g.shot.balls[0], { part: 'hands' }).joints, handL: { x: -0.6, y: -0.9 } }, x: 0 } : still()), { seconds: 7 });
  assert.equal(m.saves, 0);
});
test('Body Ball leaves the knees out when the camera cannot see them', () => {
  for (let seed = 1; seed < 30; seed++) {
    const { script } = new Match('body', { random: dice(seed), knees: false });
    assert.ok(script.length === 12 && !script.includes('knee') && script.every((k, i) => k !== script[i - 1]));
  }
});
test('no ball goes where the camera cannot see', () => {
  const see = { left: -1.2, right: 1.4, top: 0.9, bottom: -1.3 };
  for (const id of Object.keys(MODES)) for (let seed = 1; seed < 20; seed++) {
    play(new Match(id, { random: dice(seed) }), (g) => {
      for (const b of g.shot?.balls ?? []) assert.ok(b.x > see.left && b.x < see.right && b.y < see.top && b.y > see.bottom);
      return { ...eager()(g), see };
    });
  }
});
test('after a pause the shot is taken again', () => {
  const m = new Match('cup', { random: dice(3) });
  while (!(m.n === 2 && m.shot.balls)) m.update(1 / 60, eager()(m));
  m.settle();
  assert.ok(m.shot.t <= -1.5 && !m.shot.balls && m.n === 2);
});

// ---------- From a camera ----------
const film = (body, at, how, opts, seconds = 0.6, start = 0) => {
  let last;
  for (let i = 0; i < seconds * 30; i++) last = body.update(person(at, how, opts), start + (i * 1000) / 30);
  return last;
};
test('hands arrive in the right place, near and far away', () => {
  for (const size of [0.09, 0.14, 0.2]) for (const at of [{ x: -1.35, y: 0.05 }, { x: 0.95, y: 0.85 }, { x: 1.3, y: -1.25 }]) {
    const b = new Body();
    film(b, undefined, undefined, { size, jitter: 0.003 }, 1);
    const { joints } = film(b, at, undefined, { size, jitter: 0.003 }, 0.5, 1000);
    const hand = joints[at.x < 0 ? 'handL' : 'handR'];
    const want = poseAt(at).joints[at.x < 0 ? 'handL' : 'handR'];
    assert.ok(Math.hypot(hand.x - want.x, hand.y - want.y) < 0.25, `${size} ${JSON.stringify(at)} ${JSON.stringify(hand)}`);
  }
});
test('one wild guess by the camera does not move a hand', () => {
  const b = new Body();
  const { joints } = film(b, undefined, undefined, {}, 1);
  const wild = person();
  wild.wristL = wild.handL = { x: 0.2, y: 0.05, sure: 0.9 };
  assert.ok(Math.abs(b.update(wild, 1020).joints.handL.y - joints.handL.y) < 0.05);
});
test('a lost player is gone after a moment, and nobody at all is no problem', () => {
  const b = new Body();
  assert.equal(b.update(null, 0), null);
  film(b, undefined, undefined, {}, 1);
  assert.ok(b.update(null, 1100));
  assert.equal(b.update(null, 1500), null);
});
test('only the upper body in view still gives a keeper', () => {
  const b = new Body();
  const seen = film(b, undefined, undefined, { hide: ['hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR'] }, 1);
  assert.ok(seen && !seen.hips && !seen.knees && Math.abs(seen.joints.hipL.y + 1) < 0.1);
});
for (const id of Object.keys(MODES)) {
  test(`${id}: a pretend child in front of a shaky camera does well`, () => {
    for (const opts of [{ size: 0.17 }, { size: 0.1, x: 0.4 }, { size: 0.21, top: 0.42 }]) {
      const m = new Match(id, { random: dice(11) });
      const b = new Body();
      let seen;
      let i = 0;
      const go = eager(0.55);
      play(m, (g) => {
        const balls = g.shot?.balls;
        const busy = balls && !g.shot.over && g.shot.t > 0.55;
        if (i % 2 === 0) seen = b.update(person(busy ? balls[0] : undefined, busy ? { part: balls[0].part ?? 'hand', star: balls.length > 1 } : undefined, { ...opts, jitter: 0.006 }), (i * 1000) / 60);
        i++;
        return seen;
      });
      assert.ok(m.over && m.saves >= MODES[id].goal * 0.9, `${id} ${JSON.stringify(opts)} ${m.saves}`);
    }
  });
}
