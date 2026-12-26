// A blade is one moving point: a fingertip, a mouse or a finger on a touch screen.

/** Shortest distance from point (px, py) to the line from a to b. */
export function distanceToSegment(px, py, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / len2)) : 0;
  return Math.hypot(px - a.x - dx * t, py - a.y - dy * t);
}

const TRAIL_SECONDS = 0.22;

export class Blade {
  /** gapSeconds: how long the point may vanish and still count as one stroke. */
  constructor(source, gapSeconds) {
    Object.assign(this, { source, gapSeconds, points: [], speed: 0, lastSwish: -1 });
  }

  /** Adds a point and returns the stroke since the last one, or null. t: seconds. */
  move(x, y, t) {
    const from = this.points.at(-1);
    const to = { x, y, t };
    if (from && t <= from.t) return null;
    const joined = from && t - from.t <= this.gapSeconds;
    if (!joined) this.points = [];
    this.points.push(to);
    if (!joined) {
      this.speed = 0;
      return null;
    }
    this.speed = Math.hypot(x - from.x, y - from.y) / (t - from.t);
    return { from, to, speed: this.speed };
  }

  /** Forget the old part of the trail. */
  trim(t) {
    while (this.points.length > 1 && t - this.points[0].t > TRAIL_SECONDS) this.points.shift();
  }

  get tip() {
    return this.points.at(-1);
  }
}
