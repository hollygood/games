/**
 * Shows a tracked point where the hand is now, not where it was in the last picture.
 *
 * A webcam gives about 30 pictures a second, and each is already a little old when its result arrives.
 * Drawn as it comes, a point trails behind the hand and moves in steps. Glide carries on at the speed of
 * the hand between pictures, and slips over to each new result without a jump. It is for drawing only:
 * hits should be judged on the real positions.
 *
 *   glide.sample(x, y, t);   // for each new result. t in seconds
 *   glide.at(now);           // { x, y } for each frame that is drawn
 *
 * `still` is a speed, in the units of x and y a second, below which nothing is guessed, so a resting hand
 * stays at rest.
 */
export class Glide {
  constructor({ still = 0.1, lead = 0.045, longest = 0.09, gap = 0.26 } = {}) {
    Object.assign(this, { still, lead, longest, gap, last: null, slip: null });
  }

  sample(x, y, t) {
    const p = this.last;
    if (!p || t - p.t > this.gap) {
      this.last = { x, y, t, vx: 0, vy: 0, trust: 0 };
      this.slip = null;
      return;
    }
    if (t <= p.t) return;
    const shown = this.at(t);
    const vx = (x - p.x) / (t - p.t);
    const vy = (y - p.y) / (t - p.t);
    const speed = Math.hypot(vx, vy);
    const before = Math.hypot(p.vx, p.vy);
    // Nothing for a still hand, everything for a clear swing.
    let trust = Math.max(0, Math.min(1, (speed - this.still) / (this.still * 2.5))) * 0.85;
    // A hand that is stopping or turning round must not be carried past the place where it stops.
    if (speed < before) trust *= 0.5 + (0.5 * speed) / before;
    if (vx * p.vx + vy * p.vy < 0) trust *= 0.5;
    this.last = { x, y, t, vx, vy, trust };
    const next = this.#ahead(t);
    this.slip = { x: shown.x - next.x, y: shown.y - next.y, t };
  }

  #ahead(now) {
    const { x, y, t, vx, vy, trust } = this.last;
    const time = Math.min(this.longest, Math.max(0, now - t) + this.lead) * trust;
    return { x: x + vx * time, y: y + vy * time };
  }

  at(now) {
    const p = this.#ahead(now);
    if (this.slip) {
      const left = Math.exp(-Math.max(0, now - this.slip.t) / 0.03);
      p.x += this.slip.x * left;
      p.y += this.slip.y * left;
    }
    return p;
  }
}
