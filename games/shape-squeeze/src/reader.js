// Turns the points of a tracked body into bends of arms and legs, measured against the player's own size.
import { BodyTracker } from '../../../shared/motion/body-tracker.js';

const SURE = 0.35;
const SMOOTH = 70; // milliseconds. Takes the shimmer out without feeling late

/** BodyTracker with the elbows added, which this game needs and the others do not. */
export class ShapeTracker extends BodyTracker {
  onResult(result, t) {
    const pose = result.landmarks[0];
    const tell = this.onBody;
    this.onBody = (body, at) => {
      if (body) for (const [name, i] of [['elbowL', 13], ['elbowR', 14]]) {
        const p = pose[i];
        const inside = p.x > -0.1 && p.x < 1.1 && p.y > -0.2 && p.y < 1.1;
        body[name] = { x: (1 - p.x) * body.aspect, y: p.y, sure: inside ? p.visibility ?? 1 : 0 };
      }
      tell(body, at);
    };
    try {
      super.onResult(result, t);
    } finally {
      this.onBody = tell;
    }
  }
}

const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const long = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const bend = (from, to, out) => (Math.atan2((to.x - from.x) * out, to.y - from.y) * 180) / Math.PI;

/**
 * Give it every body. It answers null when nobody is there, otherwise
 * { arms: [[upper, fore] or null, same], legs: [[thigh, shin, thigh length, shin length], same], lean,
 *   feet: null or { apart, tall, lift } }.
 * `apart` is in body lengths, `tall` is 1 when standing, `lift` is above 0 when the foot on the right of the screen is up.
 */
export class Reader {
  constructor() {
    this.reset();
  }

  reset() {
    this.smooth = {};
    this.last = -Infinity;
    this.torso = 0;
    this.stand = 0; // hips to ankles while standing, in body lengths
  }

  update(raw, t) {
    if (!raw || raw.shoulderL.sure < SURE || raw.shoulderR.sure < SURE) return null;
    const dt = t - this.last;
    if (dt > 600) this.smooth = {};
    const mix = 1 - Math.exp(-Math.min(200, Math.max(0, dt)) / SMOOTH);
    this.last = t;
    const b = {};
    for (const [name, p] of Object.entries(raw)) {
      if (typeof p !== 'object') continue;
      if (p.sure < SURE) {
        delete this.smooth[name];
        continue;
      }
      const s = (this.smooth[name] ??= { x: p.x, y: p.y });
      s.x += (p.x - s.x) * mix;
      s.y += (p.y - s.y) * mix;
      b[name] = s;
    }
    const top = mid(b.shoulderL, b.shoulderR);
    const hips = b.hipL && b.hipR && mid(b.hipL, b.hipR);
    const size = Math.max(long(b.shoulderL, b.shoulderR) * 1.35, hips ? long(top, hips) : 0);
    if (size < 0.03) return null;
    // Somebody much bigger or smaller is somebody else.
    if (size > this.torso * 1.7 || size < this.torso / 1.7) [this.torso, this.stand] = [size, 0];
    this.torso += (size - this.torso) * (1 - Math.exp(-Math.min(200, dt) / 600));

    const out = Math.sign(b.shoulderL.x - top.x) || -1; // turns round when the player shows their back
    const arm = (s, e, w, o) => {
      if (!w) return null;
      if (!e) return [bend(s, w, o), bend(s, w, o)];
      return [bend(s, e, o), bend(e, w, o)];
    };
    const arms = [arm(b.shoulderL, b.elbowL, b.wristL, out), arm(b.shoulderR, b.elbowR, b.wristR, -out)];
    const lean = hips ? (Math.atan2(top.x - hips.x, hips.y - top.y) * 180) / Math.PI : 0;
    const legs = [[5, 2, 1, 1], [5, 2, 1, 1]];
    let feet = null;
    if (hips && b.ankleL && b.ankleR) {
      const tall = (Math.max(b.ankleL.y, b.ankleR.y) - hips.y) / this.torso;
      // Remembers the tallest stand, and forgets slowly in case the player moves the camera.
      this.stand = Math.max(tall, this.stand - (this.stand - tall) * (1 - Math.exp(-Math.min(200, dt) / 60000)));
      feet = {
        apart: Math.abs(b.ankleL.x - b.ankleR.x) / this.torso,
        tall: tall / this.stand,
        lift: ((b.ankleL.y - b.ankleR.y) / this.torso) * (out < 0 ? 1 : -1),
      };
      const half = (this.stand * this.torso) / 2;
      [['L', out], ['R', -out]].forEach(([side, o], i) => {
        const [h, k, a] = [b[`hip${side}`], b[`knee${side}`], b[`ankle${side}`]];
        const share = (p, q) => Math.max(0.35, Math.min(1, long(p, q) / half));
        if (k) legs[i] = [bend(h, k, o), bend(k, a, o), share(h, k), share(k, a)];
      });
    }
    if (out > 0) arms.reverse(), legs.reverse();
    return { arms, legs, lean, feet };
  }
}
