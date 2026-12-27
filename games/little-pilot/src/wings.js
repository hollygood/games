// Turns the points of a tracked body into wings: how far they tilt, and whether they are out, up or down.
// Everything is measured in body lengths, shoulders to hips, so a small child far away counts the same as a big one.
const SURE = 0.35;
const SMOOTH = 60; // milliseconds. Takes the shimmer out without feeling late
const GAP = 350; // milliseconds a lost hand or body stays where it was
const LEVEL = 3.5; // degrees, from hand to hand, that still count as level
/** Degrees, from hand to hand, for the sharpest turn. Arms at 30 degrees make a line of 22, because the shoulders stay level. */
export const TILTS = { small: 15, normal: 22, big: 31 };
const UP = 0.6; // hands this far above the shoulders are up
const LOW = 0.6; // and this far below them are down
const OUT = 0.55; // a hand this far to the side makes a wing
const HOLD = { up: 90, point: 500 }; // milliseconds a pose has to last

const settle = (dt, time) => 1 - Math.exp(-Math.min(200, Math.max(0, dt)) / time);
const ramp = (v, from, to) => Math.max(0, Math.min(1, (v - from) / (to - from)));
const clamp = (v) => Math.max(-1, Math.min(1, v));

/** Degrees to steering, -1 to 1. */
export const steer = (degrees, level = LEVEL, full = TILTS.normal) => Math.sign(degrees) * ramp(Math.abs(degrees), level, full);

export class Wings {
  constructor() {
    this.size = 'normal';
    this.reset();
  }

  reset() {
    Object.assign(this, { last: -Infinity, body: 0, arms: { L: null, R: null }, hung: { L: true, R: true }, since: { up: null, point: null }, answer: null });
  }

  /**
   * Give it every body, null too. Answers null when nobody is there, otherwise
   * tilt: -1 (left) to 1, out: arms are spread, up: both hands high, low: both hands down,
   * point: one hand up while the other hangs, which is choosing and not flying,
   * hips, middle and big: for helping the player to a good place.
   */
  update(raw, t) {
    const dt = t - this.last;
    if (!raw || raw.shoulderL.sure < SURE || raw.shoulderR.sure < SURE) {
      if (this.answer && dt < GAP) return this.answer;
      this.answer = null;
      return null;
    }
    this.last = t;
    const { shoulderL: a, shoulderR: b, hipL, hipR, aspect } = raw;
    const top = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const hips = hipL.sure > SURE && hipR.sure > SURE;
    const body = Math.max(Math.hypot(a.x - b.x, a.y - b.y) * 1.35, hips ? Math.hypot(top.x - (hipL.x + hipR.x) / 2, top.y - (hipL.y + hipR.y) / 2) : 0);
    if (body < 0.03) return this.answer;
    // Somebody much bigger or smaller, or back after a while, is measured afresh.
    if (dt > 1500 || body > this.body * 1.9 || body < this.body * 0.5) this.body = body, (this.arms = { L: null, R: null });
    else this.body += (body - this.body) * settle(dt, 500);

    const left = this.#arm('L', a, raw.wristL, -1, dt, t);
    const right = this.#arm('R', b, raw.wristR, 1, dt, t);
    const seen = [left, right].filter(Boolean);
    const both = seen.length === 2;
    // Hands that hang down can leave the bottom of the picture. Then there are no wings, which is the same as down.
    const low = seen.every((h) => h.down > LOW);
    const up = this.#lasts('up', both && seen.every((h) => h.down < -UP), t);
    // A hand that went out of the picture still hangs if it hung before, and is still a wing if it was one.
    if (left) this.hung.L = left.down > 0.7 && left.side < 0.35;
    if (right) this.hung.R = right.down > 0.7 && right.side < 0.35;
    const point = this.#lasts('point', seen.length > 0 && this.hung.L !== this.hung.R, t);
    this.answer = {
      tilt: point || low ? 0 : clamp(this.#tilt(left, right, a, b)),
      out: seen.length > 0 && seen.every((h) => h.side > OUT && Math.abs(h.down) < 0.75),
      both, up, low, point, hips, middle: top.x / aspect, big: this.body,
    };
    return this.answer;
  }

  /** One hand seen from its own shoulder: how far to the side and how far down. */
  #arm(name, shoulder, wrist, way, dt, t) {
    const was = this.arms[name];
    if (wrist.sure < SURE) return was && t - was.t < GAP ? was : (this.arms[name] = null);
    const side = ((wrist.x - shoulder.x) * way) / this.body;
    const down = (wrist.y - shoulder.y) / this.body;
    const mix = was ? settle(dt, SMOOTH) : 1;
    return (this.arms[name] = was ? { side: was.side + (side - was.side) * mix, down: was.down + (down - was.down) * mix, t } : { side, down, t });
  }

  #tilt(left, right, a, b) {
    const deg = 180 / Math.PI;
    if (left && right) {
      // The line from hand to hand. Both arms may droop, as tired arms do: only the difference counts.
      const wide = left.side + right.side + Math.abs(b.x - a.x) / this.body;
      const drop = right.down - left.down + (b.y - a.y) / this.body;
      return steer(Math.atan2(drop, Math.max(wide, 0.01)) * deg, LEVEL, TILTS[this.size]) * ramp(wide, 1.15, 1.6);
    }
    // One hand is out of the picture. The other still steers, but it may just be drooping, so it has to mean it.
    const one = left ?? right;
    if (!one || one.side < OUT) return 0;
    return steer(Math.atan2(one.down, one.side) * deg * (left ? -1 : 1), 14, TILTS[this.size] + 14);
  }

  #lasts(name, now, t) {
    if (!now) this.since[name] = null;
    else this.since[name] ??= t;
    return now && t - this.since[name] >= HOLD[name];
  }
}
