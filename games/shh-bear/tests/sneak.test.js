import test from 'node:test';
import assert from 'node:assert/strict';
import { POSES, isPose } from '../src/poses.js';
import { MODES, Sneak } from '../src/sneak.js';
import { STEP, WOBBLE, WiggleMeter } from '../src/wiggle.js';

const REST = { shoulderL: [0.6, 0.3], shoulderR: [0.74, 0.3], hipL: [0.62, 0.52], hipR: [0.72, 0.52], kneeL: [0.62, 0.7], kneeR: [0.72, 0.7], ankleL: [0.62, 0.88], ankleR: [0.72, 0.88], wristL: [0.56, 0.52], wristR: [0.78, 0.52], handL: [0.56, 0.55], handR: [0.78, 0.55] };
const noise = (n) => (Math.random() - 0.5) * 2 * n;
const body = (move = () => [0, 0], jitter = 0.002) =>
  Object.fromEntries(Object.entries(REST).map(([name, [x, y]]) => {
    const [dx, dy] = move(name);
    return [name, { x: x + dx + noise(jitter), y: y + dy + noise(jitter), sure: 0.95 }];
  }));
function watch(move, { fps = 30, ms = 3000, jitter } = {}) {
  const meter = new WiggleMeter();
  const seen = [];
  for (let t = 0; t < ms; t += 1000 / fps) {
    const m = meter.update(body((name) => move(name, t / 1000), jitter), t);
    if (t > 500) seen.push(m);
  }
  return seen;
}
const lift = (name, t) => {
  const side = name.endsWith('L') ? 0 : Math.PI;
  const up = Math.max(0, Math.sin(t * Math.PI * 2 * 1.2 + side));
  return /knee|ankle/.test(name) ? [0, -0.07 * up] : [0, 0];
};
const busy = (list, key, level) => list.filter((m) => m[key] > level).length / list.length;

test('standing still never wakes the bear, at any setting or camera speed', () => {
  for (const fps of [15, 30, 60]) {
    const seen = watch(() => [0, 0], { fps, jitter: 0.005 });
    assert.equal(busy(seen, 'wiggle', WOBBLE.strict), 0);
    assert.equal(busy(seen, 'steps', STEP), 0);
  }
});
test('breathing and swaying are forgiven', () => {
  const sway = watch((_, t) => [Math.sin(t * 3) * 0.012, 0]);
  assert.equal(busy(sway, 'wiggle', WOBBLE.medium), 0);
});
test('tiptoeing on the spot counts most of the time and wakes an open-eyed bear', () => {
  const seen = watch(lift);
  assert.ok(busy(seen, 'steps', STEP) > 0.8);
  assert.ok(busy(seen, 'wiggle', WOBBLE.medium) > 0.4);
});
test('waving an arm is a wiggle but not a step', () => {
  const wave = watch((name, t) => (/(wrist|hand)L/.test(name) ? [Math.sin(t * 9) * 0.08, 0] : [0, 0]));
  assert.ok(busy(wave, 'wiggle', WOBBLE.medium) > 0.6);
  assert.equal(busy(wave, 'steps', STEP), 0);
});
test('one jumping point, nobody in view, and a new person do not count', () => {
  const lost = watch((name) => (name === 'ankleL' ? [noise(0.2), 0] : [0, 0]));
  assert.equal(busy(lost, 'wiggle', WOBBLE.medium), 0);
  const meter = new WiggleMeter();
  for (let t = 0; t < 600; t += 33) meter.update(body(), t);
  assert.equal(meter.update(null, 630).seen, false);
  assert.equal(meter.update(body(() => [0.4, 0]), 1200).wiggle, 0);
});

// ---------- Disguises ----------
const ARMS = { up: [[0.02, -0.26], [0.02, -0.29]], wide: [[0.2, -0.0], [0.23, 0]], down: [[0.04, 0.22], [0.04, 0.25]], bent: [[0.08, -0.14], [0.05, -0.18]] };
/** A body with its arms like this. Left is on the left of the mirrored picture, as in BodyTracker. */
function posing(left, right) {
  const b = body(undefined, 0.004);
  for (const [side, arm, out] of [['L', left, -1], ['R', right, 1]]) {
    const s = b[`shoulder${side}`];
    [['wrist', 0], ['hand', 1]].forEach(([part, i]) => (b[part + side] = { x: s.x + out * ARMS[arm][i][0], y: s.y + ARMS[arm][i][1], sure: 0.9 }));
  }
  return b;
}
test('each disguise is told apart from the others and from just standing', () => {
  const all = { tree: posing('up', 'up'), scarecrow: posing('wide', 'wide'), signpost: posing('up', 'down'), standing: posing('down', 'down') };
  for (const want of Object.keys(POSES)) for (const [done, b] of Object.entries(all)) assert.equal(isPose(want, b), want === done, `${done} as ${want}`);
});
test('a signpost can point either way, and a tree may have bent elbows', () => {
  assert.ok(isPose('signpost', posing('down', 'up')));
  assert.ok(isPose('tree', posing('bent', 'bent')));
});
test('one hand out of the picture is forgiven, two are not, and nobody is no pose', () => {
  const b = posing('up', 'up');
  b.wristL.sure = 0;
  assert.ok(isPose('tree', b));
  b.wristR.sure = 0;
  assert.ok(!isPose('tree', b));
  assert.ok(!isPose('tree', null));
});

// ---------- Rules ----------
/** Plays with someone who reacts late to the bear's eyes, and sometimes forgets. */
function play(modeId, { late = 0.5, forgets = 0, seconds = 600 } = {}) {
  const game = new Sneak(modeId);
  let awake = false;
  let forgot = false;
  for (let t = 0; t < seconds && !game.over; t += 1 / 60) {
    if (game.bear === 'awake' && !awake) forgot = Math.random() < forgets;
    awake = game.bear === 'awake';
    const still = awake && game.since > late && !forgot;
    game.update(1 / 60, { step: still ? 0 : 1, wiggle: !still, posed: still });
    assert.ok(game.place >= 0 && game.place <= 1);
  }
  return game;
}
test('a child who freezes in time is never caught and gets every treat', () => {
  for (const id of Object.keys(MODES)) {
    for (let i = 0; i < 30; i++) {
      const g = play(id);
      assert.equal(g.pots, MODES[id].pots);
      assert.equal(g.caught, 0);
      assert.equal(g.stars, 3);
      assert.ok(id === 'tricky' ? g.time < 330 : g.time > 38 && g.time < 110, `${id} ${g.time}`);
    }
  }
});
test('the easy modes cannot be lost, even by a child who forgets half the time', () => {
  for (const id of ['sneak', 'disguise']) for (let i = 0; i < 30; i++) assert.equal(play(id, { forgets: 0.5 }).pots, 3);
});
test('Tricky Bear ends after three hearts and leaves most forgetful children with something', () => {
  const games = Array.from({ length: 300 }, () => play('tricky', { forgets: 0.25 }));
  assert.ok(games.every((g) => g.over && (g.hearts === 0) !== (g.pots === 10)));
  const mean = games.reduce((sum, g) => sum + g.pots, 0) / games.length;
  assert.ok(mean > 1.5 && mean < 8, `${mean}`);
});
test('Tricky Bear plays tricks, the others never do', () => {
  const count = (id) => {
    const g = new Sneak(id);
    let n = 0;
    for (let i = 0; i < 60 * 300; i++) n += g.update(1 / 60, { step: 0, wiggle: false, posed: true }).includes('fooled');
    return n;
  };
  assert.equal(count('sneak') + count('disguise'), 0);
  assert.ok(count('tricky') > 3);
});
test('a lost disguise is noticed, a short slip is not', () => {
  const g = new Sneak('disguise');
  const run = (seconds, posed) => {
    const seen = [];
    for (let t = 0; t < seconds; t += 1 / 60) seen.push(...g.update(1 / 60, { step: 0, wiggle: false, posed }));
    return seen;
  };
  while (g.bear !== 'awake') run(1 / 60, false);
  assert.ok(POSES[g.pose]);
  assert.deepEqual([...run(0.9, true), ...run(0.2, false), ...run(0.2, true)], []);
  assert.ok(run(0.5, false).includes('caught'));
  assert.equal(g.why, 'pose');
});
test('doing nothing is safe and goes nowhere, and a pause puts the bear back to sleep', () => {
  const g = new Sneak('sneak');
  for (let i = 0; i < 60 * 60; i++) g.update(1 / 60, { step: 0, wiggle: false });
  assert.equal(g.place + g.caught, 0);
  while (g.bear !== 'awake') g.update(1 / 60, { step: 0, wiggle: false });
  g.settle();
  assert.equal(g.bear, 'asleep');
});
