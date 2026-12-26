// Measures how much a body is moving, for games about sneaking and standing still.
const WINDOW = 300; // milliseconds of movement looked at
const SMOOTH = 60; // takes the shimmer out of the tracking, in milliseconds
const SURE = 0.5;
const LEGS = ['shoulderL', 'shoulderR', 'hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR'];
const ALL = [...LEGS, 'wristL', 'wristR', 'handL', 'handR'];

export const STEP = 0.08; // more than this is a tiptoe
export const WOBBLE = { kind: 0.3, medium: 0.2, strict: 0.13 }; // more than this wakes the bear

/**
 * Give it every body from BodyTracker. It answers { seen, steps, wiggle }, measured in torso lengths, so a
 * small child far away counts the same as a grown-up close by. `steps` leaves the arms out, `wiggle` does not.
 */
export class WiggleMeter {
  constructor() {
    this.reset();
  }

  reset() {
    this.past = [];
    this.smooth = {};
    this.torso = 0;
    this.last = -Infinity;
  }

  update(body, t) {
    const torso = body && torsoOf(body);
    if (!torso) return { seen: false, steps: 0, wiggle: 0 };
    // After a gap, or when somebody else steps in, the jump in position is not a movement.
    if (t - this.last > 400 || torso > this.torso * 1.6 || torso < this.torso / 1.6) this.reset();
    const mix = 1 - Math.exp(-Math.min(200, t - this.last) / SMOOTH);
    this.last = t;
    this.torso += (torso - this.torso) * (this.torso ? 0.1 : 1);
    const now = { t };
    for (const name of ALL) {
      const p = body[name];
      if (p.sure < SURE) {
        delete this.smooth[name];
        continue;
      }
      const s = (this.smooth[name] ??= { x: p.x, y: p.y });
      s.x += (p.x - s.x) * mix;
      s.y += (p.y - s.y) * mix;
      now[name] = { ...s };
    }
    this.past.push(now);
    while (t - this.past[0].t > WINDOW) this.past.shift();
    return { seen: true, steps: this.#moved(LEGS), wiggle: this.#moved(ALL) };
  }

  /** How far the second busiest point travelled. One point alone may just be a tracking mistake. */
  #moved(names) {
    if (this.last - this.past[0].t < WINDOW * 0.6) return 0;
    const far = names.map((name) => {
      const seen = this.past.map((b) => b[name]);
      if (seen.includes(undefined)) return 0;
      const [xs, ys] = [seen.map((p) => p.x), seen.map((p) => p.y)];
      return Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / this.torso;
    });
    return far.sort((a, b) => b - a)[1];
  }
}

export function torsoOf({ shoulderL: a, shoulderR: b, hipL: c, hipR: d }) {
  if (a.sure < SURE || b.sure < SURE) return 0;
  const width = Math.hypot(a.x - b.x, a.y - b.y) * 1.35;
  const back = c.sure > SURE && d.sure > SURE ? Math.hypot((a.x + b.x - c.x - d.x) / 2, (a.y + b.y - c.y - d.y) / 2) : 0;
  const torso = Math.max(width, back);
  return torso > 0.03 ? torso : 0;
}
