const SURE = 0.3; // blur during a jump makes the model doubt points that are really there
const mid = (a, b) => (a.sure > SURE && b.sure > SURE ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : null);

/** How far the body has to rise, as a share of the player's own torso length. */
export const HOP_SIZES = { small: 0.045, medium: 0.06, big: 0.15 };

const MEMORY = 1000; // ms of movement used to work out standing height
const SETTLE = 250; // ms of movement needed before a jump can count
const BURST = { speed: 1, climb: 2 }; // torso lengths a second, and how many times the hop size

/**
 * Turns body positions into jumps. A jump counts on the way up, not at the top or on landing,
 * so the game answers while the player is still in the air.
 *
 * Every distance is measured in the player's own torso lengths, so a small child far away and
 * an adult close by need the same effort. Shoulders AND hips must rise (or shoulders and nose, when the
 * hips are out of view), so lifting the arms, shrugging or nodding does not count.
 *
 * Children bounce, wander and never stand still, so standing height is worked out from the last
 * moments of movement all the time. A clear upward burst counts even when that height is wrong.
 */
export class JumpDetector {
  constructor({ size = 'medium' } = {}) {
    this.size = size;
    this.reset();
  }

  reset() {
    this.torso = 0;
    this.perWidth = 1.35; // torso length for each shoulder width, learned while the hips are in view
    this.lastSeen = -Infinity;
    this.lastJump = -Infinity;
    this.readySince = null;
    this.#forgetPlace();
  }

  /** The player is somewhere else now, so old heights mean nothing. */
  #forgetPlace() {
    this.parts = new Map(); // name -> { y, level, seen: [{ t, y }] }
    this.history = []; // { t, rise }
    this.rise = 0;
    this.armed = true;
    this.peak = 0;
    this.lastClimb = 0;
    this.valley = 0; // lowest point since the last jump came down
    this.x = null;
  }

  get need() {
    return HOP_SIZES[this.size];
  }

  /**
   * body: from BodyTracker, or null. t: milliseconds.
   * Returns { seen, ready, rise, jumped }. `rise` is in torso lengths above standing height.
   * `ready` means the player has stood still for a moment. Jumps count without it.
   */
  update(body, t) {
    const shoulders = body && mid(body.shoulderL, body.shoulderR);
    if (!shoulders) {
      // A fast jump can blur the picture for a frame or two. Longer than that and we start again.
      if (t - this.lastSeen > 700) this.reset();
      return this.#say(false, false);
    }
    const hips = mid(body.hipL, body.hipR);
    const nose = body.nose.sure > SURE ? body.nose : null;
    const width = Math.hypot(body.shoulderL.x - body.shoulderR.x, body.shoulderL.y - body.shoulderR.y);
    const torso = hips ? Math.hypot(shoulders.x - hips.x, shoulders.y - hips.y) : width * this.perWidth;
    if (torso < 0.03) return this.#say(false, false);

    // Another person has been picked up. Crouching and leaning change the torso too, but never this much.
    if (this.x !== null && (Math.abs(shoulders.x - this.x) > this.torso * 1.5 || torso > this.torso * 2.2 || torso < this.torso * 0.35)) {
      this.#forgetPlace();
      this.torso = 0;
    }
    this.x = shoulders.x;
    this.torso = this.torso ? this.torso + (torso - this.torso) * 0.08 : torso;
    if (hips && width > 0.02) this.perWidth += (Math.max(0.8, Math.min(2.5, torso / width)) - this.perWidth) * 0.05;
    this.lastSeen = t;

    const now = { shoulders: shoulders.y };
    if (hips) now.hips = hips.y;
    else if (nose) now.nose = nose.y;
    for (const [name, y] of Object.entries(now)) this.#place(name, y, t);
    for (const [name, part] of this.parts) if (t - part.seen.at(-1).t > 400) this.parts.delete(name);

    const rises = Object.keys(now).map((name) => (this.parts.get(name).level - now[name]) / this.torso);
    // Nearly all of it is the part that rose least, so arms alone are never enough.
    this.rise = Math.min(...rises) * 0.75 + Math.max(...rises) * 0.25;

    this.history.push({ t, rise: this.rise });
    while (t - this.history[0].t > 700) this.history.shift();
    if (this.#still(t)) this.readySince ??= t;
    return this.#say(true, this.#judge(t));
  }

  /** Remembers where a part has been and works out its standing height from that. */
  #place(name, y, t) {
    let part = this.parts.get(name);
    if (!part) {
      // A part that has just come into view starts from where the rest of the body already is.
      part = { seen: [], start: y + this.rise * this.torso, since: t };
      this.parts.set(name, part);
    }
    part.y = y;
    part.seen.push({ t, y });
    while (t - part.seen[0].t > MEMORY) part.seen.shift();
    // Someone who keeps jumping is in the air about half of the time and below standing height in every
    // crouch, so standing height is a little below the middle of everywhere they have been.
    const ys = part.seen.map((s) => s.y).sort((a, b) => a - b);
    const usual = ys[Math.floor((ys.length - 1) * 0.6)];
    const trust = Math.min(1, (t - part.since) / 500);
    part.level = part.start + (usual - part.start) * trust;
  }

  #judge(t) {
    const before = this.history.findLast((h) => t - h.t >= 55) ?? this.history[0];
    const speed = t > before.t ? ((this.rise - before.rise) / (t - before.t)) * 1000 : 0;

    if (!this.armed) {
      this.peak = Math.max(this.peak, this.rise);
      // Ready for the next jump once the player is clearly on the way down.
      this.lastClimb = this.peak - this.valley;
      if (this.peak - this.rise > Math.max(0.05, (this.peak - this.valley) * 0.4)) {
        this.armed = true;
        this.valley = this.rise;
      }
      return false;
    }
    this.valley = Math.min(this.valley, this.rise);
    // An old crouch must not make the next small movement look like a big climb.
    const low = Math.min(...this.history.filter((h) => t - h.t <= 450).map((h) => h.rise));
    const climb = this.rise - Math.max(this.valley, low);
    if (t - this.history[0].t < SETTLE || t - this.lastJump < 260) return false;
    // Knees give on landing and straighten again. That is much smaller than the jump just before it.
    if (t - this.lastJump < 650 && climb < this.lastClimb * 0.55) return false;

    // A slow camera only catches part of the climb, so it looks slower than it was.
    const brisk = t - before.t > 100 ? 0.5 : 0.8;
    // A burst may start a little below standing height, on the way out of a crouch, except when only big jumps count.
    const hop = this.rise > this.need && climb > this.need * 0.8 && speed > brisk;
    const burst = speed > BURST.speed && climb > this.need * BURST.climb && this.rise > this.need * 2.5 - 0.25;
    if (!hop && !burst) return false;
    this.armed = false;
    this.valley = this.rise - climb;
    this.peak = this.rise;
    this.lastJump = t;
    return true;
  }

  #still(t) {
    if (t - this.history[0].t < 450) return false;
    const recent = this.history.filter((h) => t - h.t <= 480).map((h) => h.rise);
    return Math.max(...recent) - Math.min(...recent) < 0.08;
  }

  #say(seen, jumped) {
    return { seen, ready: seen && this.readySince !== null, rise: seen ? this.rise : 0, jumped };
  }
}
