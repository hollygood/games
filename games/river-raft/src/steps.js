// Turns the points of a tracked body into where the player stands and whether they duck.
// Everything is measured in body lengths, shoulders to hips, so a small child far away counts the same as a big one.
const SURE = 0.35;
const SMOOTH = 55; // milliseconds. Takes the shimmer out without feeling late
const DOWN = 0.42; // how far the shoulders sink before it is a duck
const UP = 0.28;
const EDGE = 0.55; // half a body, kept inside the picture

/** How far to step to change lanes. For a six-year-old, normal is about 35 centimetres. */
export const SIZES = { small: 0.75, normal: 1.1, big: 1.5 };

const settle = (dt, time) => 1 - Math.exp(-Math.min(200, Math.max(0, dt)) / time);

export class Steps {
  constructor() {
    this.size = 'normal';
    this.reset();
  }

  reset() {
    Object.assign(this, { last: -Infinity, body: 0, at: null, stand: null, centre: null, ducked: false, drop: 0, answer: null });
  }

  /** Where the player stands now is the middle of the river, unless that is too near the edge of the picture. */
  recentre() {
    this.centre = null;
  }

  get reach() {
    const wish = SIZES[this.size] * this.body;
    return Math.min(wish, Math.max(0.5 * this.body, this.aspect / 2 - EDGE * this.body));
  }

  /** Give it every body, null too. Answers { x, ducked, drop, hips, middle, big }, or null when nobody is there. */
  update(raw, t) {
    const dt = t - this.last;
    if (!raw || raw.shoulderL.sure < SURE || raw.shoulderR.sure < SURE) {
      // Somebody who ducks out of the bottom of the picture is still ducking.
      if (this.answer && dt < (this.drop > 0.15 ? 900 : 250)) return (this.answer = { ...this.answer, ducked: this.ducked || this.drop > 0.15 });
      this.answer = null;
      return null;
    }
    this.last = t;
    this.aspect = raw.aspect;
    const { shoulderL: a, shoulderR: b, hipL, hipR } = raw;
    const top = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const hips = hipL.sure > SURE && hipR.sure > SURE ? { x: (hipL.x + hipR.x) / 2, y: (hipL.y + hipR.y) / 2 } : null;
    const body = Math.max(Math.hypot(a.x - b.x, a.y - b.y) * 1.35, hips ? Math.hypot(top.x - hips.x, top.y - hips.y) : 0);
    if (body < 0.03) return this.answer;
    // Somebody much bigger or smaller, or back after a while, is measured afresh.
    if (!this.at || dt > 1500 || body > this.body * 1.9) {
      Object.assign(this, { body, at: null, stand: null, ducked: false });
    }
    // The hips say where somebody stands. Leaning over is not a step, but it helps a little.
    const x = hips ? hips.x * 0.65 + top.x * 0.35 : top.x;
    const head = raw.nose.sure > SURE ? raw.nose.y : null;
    const mix = this.at ? settle(dt, SMOOTH) : 1;
    this.at ??= { x, y: top.y, head };
    this.at.x += (x - this.at.x) * mix;
    this.at.y += (top.y - this.at.y) * mix;
    this.at.head = head === null || this.at.head === null ? head : this.at.head + (head - this.at.head) * mix;

    // Remembers the standing height. It follows somebody who straightens up at once, and forgets slowly otherwise,
    // slower still while they are down, so a long duck stays a duck.
    const { at } = this;
    this.stand ??= { y: at.y, head: at.head };
    const track = (now, was, slow) => was + (now - was) * settle(dt, now < was ? 180 : slow);
    const slow = this.drop > 0.2 ? 25000 : 3500;
    this.stand.y = track(at.y, this.stand.y, slow);
    if (at.head !== null) this.stand.head = this.stand.head === null ? at.head : track(at.head, this.stand.head, slow);
    // A nod moves the head only, so the head has to sink further than the shoulders.
    const low = (at.y - this.stand.y) / this.body;
    const nod = at.head === null || this.stand.head === null ? 0 : (at.head - this.stand.head) / this.body;
    this.drop = Math.max(low, nod * 0.72);
    this.ducked = this.drop > (this.ducked ? UP : DOWN);
    if (this.drop < 0.15) this.body += (body - this.body) * settle(dt, 500);

    const { reach } = this;
    if (this.centre === null) {
      const room = Math.max(0, this.aspect / 2 - reach - EDGE * this.body);
      this.centre = Math.max(this.aspect / 2 - room, Math.min(this.aspect / 2 + room, at.x));
    }
    const far = Math.max(-1, Math.min(1, (at.x - this.centre) / reach));
    this.answer = { x: lean(far), ducked: this.ducked, drop: this.drop, hips: !!hips, middle: at.x / this.aspect, big: this.body };
    return this.answer;
  }
}

/** Pulls gently towards the nearest lane, so the raft lies still while the player shuffles about. */
export function lean(x) {
  const lane = Math.round(x);
  const off = x - lane;
  return lane + (Math.sign(off) * Math.abs(off * 2) ** 1.7) / 2;
}
