// Turns the points of a tracked body into the keeper in the goal. Everything is measured in body lengths, shoulders
// to hips, so a small child far away fills the goal as well as a big one. See keeper.js for the directions.
const SURE = 0.35;
const FAST = 38; // milliseconds of smoothing for hands, knees and feet
const SLOW = 55;
const KEEP = 350; // a hand that is lost for a moment stays where it was
const LEAP = 1.3; // body lengths in one picture. Nobody is that fast, so it waits for a second opinion
const EDGE = 2.6; // the keeper stays between the posts
const soft = (dt, time) => 1 - Math.exp(-Math.min(200, Math.max(0, dt)) / time);

export class Body {
  constructor() {
    this.reset();
  }
  reset() {
    Object.assign(this, { last: -Infinity, size: 0, stand: null, centre: null, at: {}, answer: null });
  }
  /** Where the player stands now is the middle of the goal. */
  recentre() {
    this.centre = null;
  }

  /** Give it every body, null too. Answers { joints, x, see, hips, knees, middle, big, room }, or null when nobody is there. */
  update(raw, t) {
    const dt = t - this.last;
    if (!raw || raw.shoulderL.sure < SURE || raw.shoulderR.sure < SURE) {
      if (dt > 300) this.answer = null;
      return this.answer;
    }
    this.last = t;
    const { shoulderL: a, shoulderR: b, hipL, hipR, aspect } = raw;
    const top = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const hips = hipL.sure > SURE && hipR.sure > SURE ? { x: (hipL.x + hipR.x) / 2, y: (hipL.y + hipR.y) / 2 } : null;
    const size = Math.max(Math.hypot(a.x - b.x, a.y - b.y) * 1.35, hips ? Math.hypot(top.x - hips.x, top.y - hips.y) : 0);
    if (size < 0.03) return this.answer;
    if (!this.size || dt > 1500 || size > this.size * 1.9) Object.assign(this, { size, stand: top.y, at: {} });
    // The standing height follows slowly, so a jump or a crouch shows as one.
    const sunk = (top.y - this.stand) / this.size;
    this.stand += (top.y - this.stand) * soft(dt, sunk > 0.25 ? 20000 : sunk < -0.6 ? 500 : 2500);
    if (Math.abs(sunk) < 0.15) this.size += (size - this.size) * soft(dt, 500);
    this.centre ??= top.x;

    const s = this.size;
    // Somebody who walks out of the goal takes the middle along.
    const over = (top.x - this.centre) / s;
    if (Math.abs(over) > EDGE) this.centre = top.x - Math.sign(over) * EDGE * s;
    const place = (p) => ({ x: (p.x - this.centre) / s, y: (this.stand - p.y) / s });
    const j = {};
    const put = (name, p, time, sure = SURE) => {
      const was = this.at[name];
      if (!p || p.sure < sure) {
        if (was && t - was.t < KEEP) j[name] = was;
        return;
      }
      const now = place(p);
      if (was && t - was.t < 150 && !was.leap && Math.hypot(now.x - was.x, now.y - was.y) > LEAP) return void (j[name] = this.at[name] = { ...was, leap: true });
      const share = was && t - was.t < KEEP ? soft(t - was.t, time) : 1;
      j[name] = this.at[name] = { x: was ? was.x + (now.x - was.x) * share : now.x, y: was ? was.y + (now.y - was.y) * share : now.y, t };
    };
    put('shL', a, SLOW), put('shR', b, SLOW);
    put('hipL', hipL, SLOW), put('hipR', hipR, SLOW);
    if (!j.hipL || !j.hipR) Object.assign(j, { hipL: { x: j.shL.x + 0.16, y: j.shL.y - 1 }, hipR: { x: j.shR.x - 0.16, y: j.shR.y - 1 } });
    // The head is higher than the nose. A turned face still has its head above the shoulders.
    const nose = raw.nose;
    put('head', nose.sure > SURE ? { x: nose.x, y: nose.y - 0.08 * s, sure: 1 } : null, SLOW);
    j.head ??= { x: (j.shL.x + j.shR.x) / 2, y: (j.shL.y + j.shR.y) / 2 + 0.55 };
    for (const side of ['L', 'R']) {
      const [wrist, tip] = [raw[`wrist${side}`], raw[`hand${side}`]];
      put(`hand${side}`, { x: (wrist.x + tip.x) / 2, y: (wrist.y + tip.y) / 2, sure: wrist.sure }, FAST, 0.25);
      put(`knee${side}`, raw[`knee${side}`], FAST), put(`foot${side}`, raw[`ankle${side}`], FAST, 0.45);
    }
    const see = { left: -this.centre / s, right: (aspect - this.centre) / s, top: this.stand / s, bottom: (this.stand - 1) / s };
    const x = (j.shL.x + j.shR.x + j.hipL.x + j.hipR.x) / 4;
    this.answer = { joints: j, x, see, hips: !!hips, knees: !!(j.kneeL && j.kneeR), middle: top.x / aspect, big: s, room: see.top };
    return this.answer;
  }
}
