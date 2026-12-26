import { OneEuro } from './one-euro.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Gives each detected hand a stable id from frame to frame.
 * Fast swings blur the picture and the detector drops the hand for a few frames,
 * so a lost hand keeps its id for `graceMs` and is picked up again where it reappears.
 */
export class HandTracks {
  constructor({ maxHands = 2, graceMs = 250, maxJump = 0.45, filter = {} } = {}) {
    Object.assign(this, { maxHands, graceMs, maxJump, filter });
    this.tracks = [];
    this.nextId = 1;
  }

  /** points: [{x, y}] in 0..1, t: milliseconds. Returns the hands seen in this frame. */
  update(points, t) {
    this.tracks = this.tracks.filter((k) => t - k.seen <= this.graceMs);
    const freeTracks = new Set(this.tracks);
    const freePoints = new Set(points);
    const pairs = [];
    for (const k of this.tracks) for (const p of points) pairs.push({ k, p, d: dist(k.raw, p) });
    pairs.sort((a, b) => a.d - b.d);
    const out = [];
    const take = (k, p) => {
      freeTracks.delete(k);
      freePoints.delete(p);
      k.raw = { x: p.x, y: p.y };
      k.seen = t;
      k.x = k.fx.filter(p.x, t / 1000);
      k.y = k.fy.filter(p.y, t / 1000);
      out.push({ id: k.id, x: k.x, y: k.y, t });
    };
    for (const { k, p, d } of pairs) {
      if (d <= this.maxJump && freeTracks.has(k) && freePoints.has(p)) take(k, p);
    }
    // One hand left and one place it could be: it is the same hand, however far it swung.
    if (freeTracks.size === 1 && freePoints.size === 1 && points.length === 1) {
      take([...freeTracks][0], [...freePoints][0]);
    }
    for (const p of [...freePoints]) {
      if (this.tracks.length >= this.maxHands) break;
      const k = { id: this.nextId++, fx: new OneEuro(this.filter), fy: new OneEuro(this.filter) };
      this.tracks.push(k);
      take(k, p);
    }
    return out;
  }
}
