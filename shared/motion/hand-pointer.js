import { handsAllowed } from './camera-choice.js';
import { OneEuro } from './one-euro.js';

const HOLD = 1.2; // seconds a hand rests on a button to press it
const GRACE = 250; // milliseconds a hand may slip off a button without starting again
const RING = 2 * Math.PI * 34;

/**
 * Lets a hand press the ordinary buttons and links of a page: point at one, keep the hand there, and it is clicked.
 *
 *   const pointer = new HandPointer();
 *   pointer.update([{ x, y }], t);   // x and y in 0..1 of the window, t in milliseconds. [] when no hand is up
 *   pointer.rest();                  // call when the screen changes
 *
 * After a press or a change of screen the hand has to move before it can press again, so a hand that is
 * still in the air never presses whatever appears under it. Put data-no-hand on a button to leave it out.
 * Does nothing while the player has switched hand control off. `steady` smooths points that are not smooth yet.
 */
export class HandPointer {
  constructor({ hold = HOLD, steady = false, onPress = () => {} } = {}) {
    Object.assign(this, { hold, onPress, target: null, held: 0, last: 0, off: 0, at: null, from: null, waiting: false });
    this.filters = steady && [new OneEuro(STEADY), new OneEuro(STEADY)];
    const style = document.createElement('style');
    style.textContent = `#hand-pointer { position: fixed; left: 0; top: 0; z-index: 99; width: 84px; height: 84px; margin: -42px 0 0 -42px; pointer-events: none; }
#hand-pointer[hidden] { display: none; }
.hand-on { outline: 6px solid #ffd83d !important; outline-offset: 3px; }`;
    this.mark = document.createElement('div');
    this.mark.id = 'hand-pointer';
    this.mark.hidden = true;
    this.mark.innerHTML = `<svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="34" fill="rgba(7,24,32,.35)" stroke="#fff" stroke-width="5"/>
<circle class="fill" cx="42" cy="42" r="34" fill="none" stroke="#ffd83d" stroke-width="11" stroke-dasharray="0 ${RING}" transform="rotate(-90 42 42)"/>
<text x="42" y="54" font-size="34" text-anchor="middle">\u270B</text></svg>`;
    document.head.append(style);
    document.body.append(this.mark);
    this.fill = this.mark.querySelector('.fill');
  }

  /** The screen changed. Whatever is under the hand now was not chosen by the player. */
  rest() {
    this.#aim(null);
    this.from = null;
    this.waiting = true;
  }

  /** quiet: only show the pointer on a button, for use during play. */
  update(points, t, { quiet = false } = {}) {
    const dt = Math.min(0.25, Math.max(0, (t - this.last) / 1000));
    this.last = t;
    const hand = handsAllowed() ? this.#follow(points, t) : null;
    const p = hand && { x: hand.x * innerWidth, y: hand.y * innerHeight };
    if (!p) {
      this.at = null;
      this.filters && this.filters.forEach((f) => f.reset());
      this.#aim(null);
      this.from = null;
      this.waiting = false; // a hand that comes up again is a new choice
      this.mark.hidden = true;
      return;
    }
    if (this.waiting) {
      this.from ??= p;
      if (Math.hypot(p.x - this.from.x, p.y - this.from.y) > Math.min(innerWidth, innerHeight) * 0.09) this.waiting = false;
    }
    const found = this.waiting ? null : this.#find(p);
    if (found) this.off = t;
    if (found || this.waiting || t - this.off > GRACE) this.#aim(found);
    if (found) this.held += dt;
    this.mark.hidden = quiet && !this.target;
    this.mark.style.transform = `translate(${p.x}px, ${p.y}px)`;
    this.fill.setAttribute('stroke-dasharray', `${Math.min(1, this.held / this.hold) * RING} ${RING}`);
    if (this.held < this.hold) return;
    const pressed = this.target;
    this.rest();
    this.from = p;
    this.onPress(pressed);
    pressed.click();
  }

  /** Stays with the hand it already follows. With two hands up, the pointer would jump between them. */
  #follow(points, t) {
    const far = (q) => Math.hypot(q.x - this.at.x, q.y - this.at.y);
    const q = this.at && points.length > 1 ? points.reduce((a, b) => (far(b) < far(a) ? b : a)) : points[0];
    this.at = q ?? null;
    return q && this.filters ? { x: this.filters[0].filter(q.x, t / 1000), y: this.filters[1].filter(q.y, t / 1000) } : q;
  }

  #aim(el) {
    if (el === this.target) return;
    this.target?.classList.remove('hand-on');
    el?.classList.add('hand-on');
    this.target = el;
    this.held = 0;
  }

  /** The button under the hand, or just beside it. The one already chosen is harder to leave than to find. */
  #find(p) {
    let best = null;
    let nearest = Infinity;
    for (const el of document.querySelectorAll('button, a[href]')) {
      if (el.disabled || 'noHand' in el.dataset || !el.getClientRects().length) continue;
      const r = el.getBoundingClientRect();
      const away = Math.hypot(Math.max(r.left - p.x, 0, p.x - r.right), Math.max(r.top - p.y, 0, p.y - r.bottom));
      const d = el === this.target ? away - 24 : away;
      if (away <= (el === this.target ? 48 : 30) && d < nearest) [best, nearest] = [el, d];
    }
    return best;
  }
}

const SURE = 0.3;
const STEADY = { minCutoff: 0.7, beta: 2.5, snap: 0 };
const LOOKS = 5; // pictures compared, so that a wrong guess in one or two of them never shows
const SWITCH = 500; // milliseconds the other hand must be clearly higher to take over

const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

/**
 * Fits the stretch lo..hi into what the camera sees well, so nobody has to reach out of the picture.
 * It is cropped first, and moved sideways once cropping would make the pointer too jumpy.
 */
export function fitReach(lo, hi, from, to) {
  const least = Math.min((hi - lo) * 0.6, to - from);
  const a = Math.max(from, Math.min(lo, to - least));
  const b = Math.min(to, Math.max(hi, a + least));
  return b - a < least ? [b - least, b] : [a, b];
}

/**
 * Turns a body from BodyTracker into a pointer. The space it covers follows the player's own shoulders and
 * size, so a small child far away reaches every corner without walking, and it never leaves the camera
 * picture, so someone close by does too. A hand counts once it is up. While the player has switched hand
 * control off, no hand is ever up. `reach` is that space, for drawing it.
 */
export class BodyHand {
  constructor() {
    this.fx = new OneEuro(STEADY);
    this.fy = new OneEuro(STEADY);
    this.#lose();
  }

  #lose() {
    this.side = null;
    this.reach = null; // { left, right, top, bottom } in the units of the body
    this.point = null;
    this.seen = -Infinity;
    this.since = null; // when this hand came up
    this.other = null; // when the other hand became the higher one
    this.looks = [];
    this.fx.reset();
    this.fy.reset();
  }

  /** Returns [{ x, y }] in 0..1, or [] when no hand is up. t: milliseconds. */
  update(body, t) {
    if (!handsAllowed()) {
      this.#lose();
      return [];
    }
    const best = body && this.#pick(body, t);
    if (!best) {
      if (t - this.seen > 300) this.#lose();
      return this.point ? [this.point] : [];
    }
    if (best.side !== this.side) this.#lose();
    this.side = best.side;
    this.since ??= t;
    const dt = Math.min(200, Math.max(0, t - this.seen));
    this.seen = t;
    // The space settles quickly and then moves slowly, so breathing and swaying do not shake the pointer.
    if (!this.reach) this.reach = best.reach;
    else {
      const share = Math.min(1, dt / Math.max(120, Math.min(900, t - this.since)));
      for (const k in this.reach) this.reach[k] += (best.reach[k] - this.reach[k]) * share;
    }
    this.looks.push(best.p);
    if (this.looks.length > LOOKS) this.looks.shift();
    const { left, right, top, bottom } = this.reach;
    const inside = (v) => Math.max(0.01, Math.min(0.99, v));
    const x = inside((middle(this.looks.map((p) => p.x)) - left) / (right - left));
    const y = inside((middle(this.looks.map((p) => p.y)) - top) / (bottom - top));
    const sure = this.looks.length > 2;
    if (!sure) {
      this.fx.reset();
      this.fy.reset();
    }
    this.point = { x: this.fx.filter(x, t / 1000), y: this.fy.filter(y, t / 1000) };
    return sure ? [this.point] : [];
  }

  #pick({ aspect, shoulderL: a, shoulderR: b, hipL, hipR, wristL, wristR }, t) {
    if (a.sure < SURE || b.sure < SURE) return null;
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const width = Math.hypot(a.x - b.x, a.y - b.y);
    const hips = hipL.sure > SURE && hipR.sure > SURE;
    // Turning sideways narrows the shoulders and leaning shortens the back, so the longer one is nearer the truth.
    const torso = Math.max(width * 1.35, hips ? Math.hypot(mid.x - (hipL.x + hipR.x) / 2, mid.y - (hipL.y + hipR.y) / 2) : 0);
    if (torso < 0.03) return null;
    const found = [];
    for (const [side, shoulder, wrist] of [['L', a, wristL], ['R', b, wristR]]) {
      // The wrist is found more steadily than the fingers. The palm is a little above it. A wrist that has
      // left the picture is only a guess.
      const p = { x: wrist.x, y: wrist.y - torso * 0.12 };
      const low = (p.y - shoulder.y) / torso; // 0 at the shoulder, about 1.1 when the arm hangs down
      if (wrist.sure < SURE || wrist.x < 0 || wrist.x > aspect || wrist.y < 0 || wrist.y > 1) continue;
      if (low > (side === this.side ? 0.9 : 0.75)) continue;
      const out = Math.sign(shoulder.x - mid.x) || 1;
      const centre = shoulder.x + out * torso * 0.25;
      const [left, right] = fitReach(centre - torso * 0.8, centre + torso * 0.8, aspect * 0.07, aspect * 0.93);
      // The bottom edge is left alone: a hand down there is half out of the picture and gets lost.
      const [top, bottom] = fitReach(shoulder.y - torso * 0.6, shoulder.y + torso * 0.55, 0.1, 0.82);
      found.push({ side, p, low, reach: { left, right, top, bottom } });
    }
    found.sort((p, q) => p.low - q.low);
    const mine = found.find((f) => f.side === this.side);
    if (!mine) return this.side ? null : (found[0] ?? null); // a lost hand gets a moment to come back
    if (mine === found[0] || mine.low - found[0].low < 0.35) this.other = null;
    else this.other ??= t;
    return this.other !== null && t - this.other > SWITCH ? found[0] : mine;
  }
}
