import test from 'node:test';
import assert from 'node:assert/strict';
import { MODES, RULES, Rules } from '../src/rules.js';

const types = (events) => events.map((e) => e.type);
const wait = (r, s) => {
  const out = [];
  for (let i = 0; i < Math.round(s * 60); i++) out.push(...r.tick(1 / 60));
  return out;
};

test('a single fruit scores and makes no combo', () => {
  const r = new Rules('classic');
  r.slice('fruit');
  assert.deepEqual(wait(r, 1), []);
  assert.equal(r.score, 10);
});

test('three quick slices pay a combo once', () => {
  const r = new Rules('classic');
  for (let i = 0; i < 3; i++) {
    r.slice('fruit');
    wait(r, 0.1);
  }
  const events = wait(r, 1);
  assert.deepEqual(events, [{ type: 'combo', count: 3, points: 30 }]);
  assert.equal(r.score, 60);
  assert.equal(r.bestCombo, 3);
});

test('slow slices are not a combo', () => {
  const r = new Rules('classic');
  for (let i = 0; i < 4; i++) {
    r.slice('fruit');
    wait(r, RULES.comboWindow + 0.1);
  }
  assert.equal(r.score, 40);
});

test('classic ends after five misses, and later input changes nothing', () => {
  const r = new Rules('classic');
  for (let i = 0; i < 4; i++) assert.ok(!types(r.miss('fruit')).includes('over'));
  assert.ok(types(r.miss('fruit')).includes('over'));
  assert.deepEqual(r.slice('fruit'), []);
  assert.deepEqual(r.miss('fruit'), []);
  assert.equal(r.score, 0);
});

test('letting a cloud or a treat fall costs nothing', () => {
  const r = new Rules('classic');
  for (const k of ['cloud', 'gold', 'frost']) assert.deepEqual(r.miss(k), []);
  assert.equal(r.hearts, 5);
});

test('a cloud costs a heart in classic and points in rush, never below zero', () => {
  const c = new Rules('classic');
  c.slice('cloud');
  assert.equal(c.hearts, 4);
  const r = new Rules('rush');
  r.slice('fruit');
  assert.equal(r.slice('cloud')[0].points, -10);
  assert.equal(r.score, 0);
  assert.equal(r.over, false);
});

test('gold doubles points, including its own', () => {
  const r = new Rules('breeze');
  r.slice('gold');
  wait(r, 1);
  r.slice('fruit');
  assert.equal(r.score, 40);
  wait(r, RULES.goldSeconds);
  r.slice('fruit');
  assert.equal(r.score, 50);
});

test('frost slows the world and the countdown', () => {
  const r = new Rules('rush');
  r.slice('frost');
  wait(r, 1);
  assert.ok(Math.abs(60 - r.timeLeft - RULES.frostSpeed) < 0.02);
  wait(r, RULES.frostSeconds);
  assert.equal(r.speed, 1);
});

test('timed modes end once, and a combo in progress still counts', () => {
  const r = new Rules('rush');
  wait(r, 59.95);
  for (let i = 0; i < 3; i++) r.slice('fruit');
  const events = wait(r, 1);
  assert.deepEqual(types(events), ['combo', 'over']);
  assert.equal(r.score, 60);
});

test('every thousand points gives a heart back, up to the maximum', () => {
  const r = new Rules('classic');
  r.miss('fruit');
  for (let i = 0; i < 100; i++) {
    r.slice('fruit');
    wait(r, 0.5);
  }
  assert.equal(r.score, 1000);
  assert.equal(r.hearts, MODES.classic.hearts);
});
