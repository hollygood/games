// Turns the points of a tracked body into the three moves of the game: hands that aim, arms that turn a wheel,
// and a body that steps aside. And the clap. Everything is measured in body lengths, shoulders to hips, so a small
// child far away plays as well as somebody big. x to the right, y up, from the middle of the shoulders.
import { OneEuro } from '../../../shared/motion/one-euro.js';

const SURE = 0.35;
const HAND = 0.25; // hands blur, so less is enough
export const OPEN = 0.52; // hands this far apart are ready for a clap
export const SHUT = 0.33; // and this close they have clapped
const LOW = -0.95; // hands below this are hanging down
const AIM = 0.72; // how far to the side the hands go for the widest shot
const STEP = 1.35; // how far to step for the edge of the window
const FLAT = 0.16; // radians. Arms are never quite level, so this much does not turn the wheel
const FULL = 0.62;
const KEEP = 400; // milliseconds a lost hand stays where it was
const between = (a, b, v) => Math.max(a, Math.min(b, v));

export class Moves {
  constructor() {
    this.reset();
  }
  reset() {
    const smooth = () => new OneEuro({ minCutoff: 1.6, beta: 2.2, snap: 0 });
    Object.assign(this, { last: -Infinity, size: 0, centre: null, at: {}, past: [], armed: false, clapped: -Infinity, closing: false, held: 0, answer: null, soft: { aim: smooth(), step: smooth(), tilt: smooth() } });
  }
  /** Where the player stands now is the middle. */
  recentre() {
    this.centre = null;
  }

  /** Give it every body, null too. Answers what the player does, or null when nobody is there. `clap` is true once. */
  update(raw, t) {
    const dt = t - this.last;
    if (this.answer) this.answer.clap = false;
    if (!raw || raw.shoulderL.sure < SURE || raw.shoulderR.sure < SURE) {
      if (dt > 300) this.answer = null, (this.armed = false);
      return this.answer;
    }
    this.last = t;
    const { shoulderL: a, shoulderR: b, hipL, hipR, aspect } = raw;
    const top = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const hips = hipL.sure > SURE && hipR.sure > SURE ? { x: (hipL.x + hipR.x) / 2, y: (hipL.y + hipR.y) / 2 } : null;
    const size = Math.max(Math.hypot(a.x - b.x, a.y - b.y) * 1.35, hips ? Math.hypot(top.x - hips.x, top.y - hips.y) : 0);
    if (size < 0.03) return this.answer;
    if (!this.size || dt > 1500) this.size = size, (this.at = {}), (this.past = []);
    this.size += (size - this.size) * (1 - Math.exp(-between(0, 200, dt) / 500));
    this.centre ??= top.x;
    const s = this.size;

    // The hands, half way between wrist and fingertips.
    let lost = 0;
    for (const side of ['L', 'R']) {
      const [wrist, tip] = [raw[`wrist${side}`], raw[`hand${side}`]];
      if (wrist.sure >= HAND) {
        const p = tip.sure >= HAND ? { x: (wrist.x + tip.x) / 2, y: (wrist.y + tip.y) / 2 } : wrist;
        this.at[side] = { x: (p.x - top.x) / s, y: (top.y - p.y) / s, t };
      } else {
        lost++;
        if (this.at[side] && t - this.at[side].t > KEEP) delete this.at[side];
      }
    }
    const { L, R } = this.at;
    const both = !!(L && R);
    const up = both && L.y > LOW && R.y > LOW;
    const apart = both ? Math.hypot(L.x - R.x, L.y - R.y) : 1;
    // Leaning helps the hands, so aim from the hips where they can be seen.
    const base = hips ? between(-0.35, 0.35, (top.x - hips.x) / s) : 0;
    const now = { t, apart, up, aim: both ? (L.x + R.x) / 2 + base : 0, tilt: both ? Math.atan2(L.y - R.y, Math.max(0.05, R.x - L.x)) : 0 };
    const before = this.past.findLast((p) => t - p.t >= 60) ?? now;
    const speed = ((apart - before.apart) / Math.max(1, t - before.t)) * 1000; // below 0 while the hands come together
    this.past.push(now);
    if (this.past.length > 40) this.past.shift();

    let clap = false;
    if (up && apart > OPEN) this.armed = true;
    if (!both || !up) this.armed &&= lost > 0;
    // Hands that meet hide each other from the camera: coming together fast and then gone is a clap too.
    const met = both && (apart < SHUT || (lost > 0 && speed < -1.2 && apart < OPEN * 1.4));
    if (this.armed && met && t - this.clapped > 300) {
      clap = true;
      this.armed = false;
      this.clapped = t;
    }
    // While the hands come together, the aim stays where it was before they started.
    const shutting = speed < -1.1 || apart < OPEN * 0.85;
    if (up && !shutting) {
      this.held = this.soft.aim.filter(now.aim, t / 1000);
      this.closing = false;
    } else if (up && !this.closing) {
      this.closing = true;
      const steady = this.past.filter((p) => p.up && t - p.t >= 90 && t - p.t < 260).map((p) => p.aim).sort((x, y) => x - y);
      if (steady.length) this.held = steady[steady.length >> 1];
      this.soft.aim.reset();
    }
    const room = Math.min(STEP, Math.max(0.5, Math.min(this.centre, aspect - this.centre) / s - 0.55)); // a small room needs small steps
    const step = this.soft.step.filter((top.x - this.centre) / s, t / 1000);
    if (Math.abs(step) > room * 1.5) this.centre = top.x - Math.sign(step) * room * 1.5 * s; // walked off: the middle comes along
    const tilt = this.soft.tilt.filter(up && !shutting ? now.tilt : 0, t / 1000);
    const turn = up && !shutting ? Math.sign(tilt) * between(0, 1, (Math.abs(tilt) - FLAT) / (FULL - FLAT)) : 0;
    this.answer = {
      clap, up, apart, turn, hips: !!hips, middle: top.x / aspect, big: s,
      aim: between(-1, 1, this.held / AIM), step: between(-1, 1, step / room),
      hands: { L: L && { x: L.x, y: L.y }, R: R && { x: R.x, y: R.y } },
    };
    return this.answer;
  }
}
