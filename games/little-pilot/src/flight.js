// The rules, apart from drawing, sound and camera. `pos` is how far the plane has flown and `at` where a thing is.
// Sideways the sky runs from -1 to 1. Up and down (`h`, -1 to 1) looks after itself.
export const MODES = {
  hoops: { name: 'Hoop Flight', blurb: 'Fly through every hoop', hearts: Infinity, goal: 12 },
  goose: { name: 'Follow the Goose', blurb: 'Catch the stars it drops', hearts: Infinity, goal: 45 },
  peaks: { name: 'Peak Dash', blurb: 'Super fast! Dodge the mountains', hearts: 3, goal: 32 },
};
export const VIEW = 10; // things come into clear view this far ahead
export const LEAD = 3; // the goose flies this far in front
export const STRIP = 30; // how long the runway at the end is
const CRUISE = 2.1;
const TURN = 1.35; // how fast the sharpest turn moves the plane sideways, a second
const EDGE = 1.12;
/** Peak Dash has four gears. v: speed, gap: seconds between things, turn: how fast the plane turns. */
export const GEARS = [{ v: 3.2, gap: 2.4, turn: 1.6 }, { v: 4, gap: 2.1, turn: 1.75 }, { v: 4.8, gap: 1.85, turn: 1.9 }, { v: 5.6, gap: 1.65, turn: 2.05 }];
const PER_GEAR = 8;
const HIT = { peaks: 0.42, balloon: 0.36 };
const CATCH = 0.3;
const REST = 4; // seconds for tired arms
const TRICK = 3; // seconds in which a spin is asked for
const SPIN = 1.1;
const SAFE = 1.5; // seconds of peace after a bump
const WAIT = 14; // seconds until the plane takes off by itself
const FLOAT = 9; // and lands by itself
const FIRST = 10.5; // nothing before the plane is up

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class Flight {
  constructor(modeId, { random = Math.random } = {}) {
    Object.assign(this, { modeId, mode: MODES[modeId], random });
    Object.assign(this, { phase: 'runway', pos: 0, speed: 0, x: 0, vx: 0, alt: 0, h: 0, time: 0, waited: 0, over: false });
    Object.assign(this, { hearts: this.mode.hearts, done: 0, spins: 0, spun: Infinity, safeUntil: 0, wasUp: false });
    Object.assign(this, { items: [], last: FIRST, path: [] });
    ({ hoops: () => this.#hoops(), goose: () => this.#goose(), peaks: () => this.#peaks() })[modeId]();
    this.last += (this.items.at(-1).v ?? CRUISE) * 1.2 + 6.5;
    this.#add('strip');
    this.strip = this.items.at(-1);
  }

  get stars() {
    const [three, two] = this.modeId === 'goose' ? [34, 18] : [10, 6];
    return this.done >= three ? 3 : this.done >= two ? 2 : 1;
  }
  /** Normal speed here. */
  get cruise() {
    return this.phase === 'fly' ? this.next?.v ?? CRUISE : CRUISE;
  }
  /** The next thing that asks for something, for the words on screen. */
  get next() {
    return this.items.find((i) => !i.over);
  }
  /** Seconds until a thing arrives at normal speed. */
  eta(item) {
    return (item.at - this.pos) / this.cruise;
  }
  /** 0 to 3 in Peak Dash, always 0 in the others. */
  get gear() {
    return this.next?.gear ?? 0;
  }
  get spinning() {
    return this.spun < SPIN ? this.spun / SPIN : 0;
  }
  /** Where a balloon is now. It drifts in and stops before it arrives. */
  spot(item) {
    return item.kind === 'balloon' ? item.x + item.drift * Math.max(0, this.eta(item) - 1.3) : item.x;
  }
  /** Where the goose is, or null when there is none. */
  get goose() {
    if (this.modeId !== 'goose' || this.phase === 'taxi') return null;
    return this.route(this.pos + LEAD);
  }
  /** The winding path of the goose. */
  route(at) {
    const n = this.path.findIndex((p) => p.at > at);
    if (n < 1) return n ? this.path.at(-1)?.x ?? 0 : 0;
    const [a, b] = [this.path[n - 1], this.path[n]];
    return a.x + ((b.x - a.x) * (1 - Math.cos((Math.PI * (at - a.at)) / (b.at - a.at)))) / 2;
  }

  // ---------- What comes along ----------
  #add(kind, more = {}) {
    this.items.push({ kind, at: this.last, id: this.items.length, ...more });
  }
  #pick(list) {
    return list[Math.floor(this.random() * list.length)];
  }
  /** Somewhere else in the sky, not too near and not too far. */
  #away(x, near, far) {
    for (;;) {
      const to = this.random() * 1.8 - 0.9;
      if (Math.abs(to - x) >= near && Math.abs(to - x) <= far) return to;
    }
  }
  /** Time to let the arms hang, and then, if wanted, a spin. */
  #breather(spin) {
    const v = CRUISE;
    this.last += 1.4 * v;
    this.#add('rest', { until: this.last + REST * v, v });
    this.last += REST * v;
    if (!spin) return;
    this.last += 0.3 * v;
    this.#add('trick', { until: this.last + TRICK * v, v });
    this.last += TRICK * v;
  }
  #hoops() {
    const side = this.#pick([-1, 1]);
    let x = 0;
    for (let n = 0; n < MODES.hoops.goal; n++) {
      if (n && n % 4 === 0) this.#breather(true);
      if (n) this.last += 3.1 * CRUISE;
      x = n === 0 ? 0 : n === 1 ? 0.55 * side : n === 2 ? -0.35 * side : this.#away(x, 0.45, 1.15);
      this.#add('hoop', { x, h: n < 2 ? 0 : this.random() * 2 - 1, color: n % 4 });
    }
  }
  #goose() {
    const group = 15;
    const step = 0.95 * CRUISE;
    this.path.push({ at: 0, x: 0 }, { at: FIRST + step * 2, x: 0 });
    for (let g = 0; g < MODES.goose.goal / group; g++) {
      if (g) this.#breather(true), (this.last += 2.2 * CRUISE);
      const from = this.last;
      if (g) this.path.push({ at: from, x: 0 });
      // The path turns every third star, and ends in the middle, so that the rest starts there.
      let x = 0;
      for (let k = g ? 3 : 5; k < group - 1; k += 3) this.path.push({ at: from + k * step, x: (x = this.#away(x, 0.4, 1.05)) });
      this.path.push({ at: from + group * step, x: 0 });
      for (let n = 0; n < group; n++) {
        if (n) this.last += step;
        this.#add('star', { x: this.route(this.last), h: Math.sin(this.last * 0.35) * 0.7 });
      }
    }
  }
  #peaks() {
    let lane = 0; // the free way a player is likely to be in
    this.last += 3; // time to look around after taking off
    for (let n = 0; n < MODES.peaks.goal; n++) {
      const gear = Math.floor(n / PER_GEAR);
      const { v, gap } = GEARS[gear];
      if (n && n % PER_GEAR === 0) {
        // A short rest at the old speed, a heart, and then the next gear.
        const old = { v: GEARS[gear - 1].v, gear: gear - 1 };
        this.last += 1.2 * old.v;
        this.#add('rest', { until: this.last + 3 * old.v, ...old });
        this.last += 3.6 * old.v;
        this.#add('heart', { x: 0, h: 0, ...old });
        this.#add('gear', { v, gear });
        this.last += 0.8 * v;
        lane = 0;
      }
      if (n) this.last += gap * v;
      const kind = n > 2 && this.random() < 0.3 ? 'balloon' : 'peaks';
      if (kind === 'balloon') {
        const x = lane * 0.5;
        this.#add('balloon', { x, drift: this.#pick([-0.2, 0.2]), h: 0, v, gear, color: n % 4 });
        lane = x > 0 ? -1 : x < 0 ? 1 : this.#pick([-1, 1]);
        continue;
      }
      if (n > 3 && this.random() < 0.55) {
        const open = this.#pick([-1, 0, 1].filter((l) => l !== lane && (n > 10 || Math.abs(l - lane) < 2)));
        if (Math.abs(open - lane) > 1) this.last += 0.45 * v;
        lane = open;
        this.#add('peaks', { lanes: [-1, 0, 1].filter((l) => l !== open), v, gear });
        continue;
      }
      this.#add('peaks', { lanes: [lane], v, gear });
      lane = lane ? 0 : this.#pick([-1, 1]);
    }
  }

  // ---------- Flying ----------
  /** After a pause the plane is a little further back, so nothing arrives in the first moment. */
  settle() {
    this.vx = 0;
    if (this.phase !== 'fly') return;
    const next = this.items.find((i) => !i.over && !['rest', 'trick', 'strip', 'gear'].includes(i.kind));
    if (next) this.pos = Math.min(this.pos, next.at - 2.4 * (next.v ?? CRUISE));
  }

  /** tilt: -1 to 1. out, up, low: what the arms do. Returns what happened, as a list of names. */
  update(dt, { tilt = 0, out = false, up = false, low = false } = {}) {
    if (this.over) return [];
    const events = [];
    this.time += dt;
    this.spun += dt;
    if (up && !this.wasUp && this.phase === 'fly' && !this.spinning) this.#spin(events);
    this.wasUp = up;
    if (this.phase === 'runway') {
      this.waited += dt;
      if ((out && this.waited > 1.2) || this.waited > WAIT) this.phase = 'climb', events.push('takeoff');
      return events;
    }
    this[`_${this.phase}`](dt, low, events);
    const drive = this.phase === 'taxi' ? 0 : this.alt;
    let want = clamp(tilt, -1, 1) * (this.modeId === 'peaks' ? GEARS[this.gear].turn : TURN) * (this.spinning ? 0.4 : 1);
    if (this.phase === 'land') want = want * 0.3 - this.x * 1.4; // the plane lines itself up
    else want += this.#help(tilt);
    this.vx += (want * drive - this.vx) * (1 - Math.exp(-dt / 0.12));
    this.x += this.vx * dt;
    if (Math.abs(this.x) > EDGE) this.x = Math.sign(this.x) * EDGE, (this.vx = 0);
    this.pos += this.speed * dt;
    const aim = this.phase === 'fly' ? this.next?.h ?? 0 : 0;
    this.h += (aim - this.h) * (1 - Math.exp(-dt / 0.55));
    if (this.phase === 'fly' || this.phase === 'climb') for (const i of this.items) if (!i.over) this.#meet(i, events);
    if (this.phase === 'fly' && this.pos > this.strip.at - 6.5) this.phase = 'land', (this.waited = 0), events.push('land');
    return events;
  }
  #run(dt, want, time) {
    this.speed += (want - this.speed) * (1 - Math.exp(-dt / time));
  }
  _climb(dt) {
    this.#run(dt, CRUISE, 0.9);
    if (this.pos > 2.2) this.alt = Math.min(1, this.alt + dt / 2.6);
    if (this.alt === 1) this.phase = 'fly';
  }
  _fly(dt) {
    this.#run(dt, this.cruise, 0.5);
  }
  _land(dt, low, events) {
    this.#run(dt, CRUISE, 0.5);
    this.waited += dt;
    this.alt -= dt * (low || this.waited > FLOAT ? 0.42 : 0.05);
    // Never on the grass in front of the runway.
    this.alt = Math.max(this.alt, 0, Math.min(1, (this.strip.at + 0.6 - this.pos) / 7.1));
    if (this.alt > 0) return;
    this.phase = 'taxi';
    this.waited = 0;
    events.push('touch');
  }
  _taxi(dt, low, events) {
    this.#run(dt, 0, 0.8);
    this.waited += dt;
    if (this.waited < 2.4) return;
    this.over = this.strip.over = true;
    events.push('won');
  }
  #spin(events) {
    this.spun = 0;
    this.spins++;
    const asked = this.items.find((i) => i.kind === 'trick' && !i.over && this.pos > i.at - 1);
    if (asked) asked.over = true;
    events.push(asked ? 'trick' : 'spin');
  }
  /** With level wings the plane is drawn gently towards a hoop or heart it is nearly in line with. Not towards stars:
   * they are so close together that the plane would follow the goose by itself. */
  #help(tilt) {
    const item = this.next;
    if (Math.abs(tilt) > 0.2 || !item || !['hoop', 'heart'].includes(item.kind)) return 0;
    const off = item.x - this.x;
    return Math.abs(off) < 0.42 && this.eta(item) < 1.6 ? off * 1.6 : 0;
  }
  #meet(item, events) {
    const { kind } = item;
    if (this.pos < item.at) return;
    if (kind === 'strip') return;
    if (kind === 'rest' || kind === 'trick') {
      if (!item.begun) item.begun = true, events.push(kind === 'rest' ? 'rest' : 'ask');
      if (this.pos > item.until) item.over = true;
      return;
    }
    item.over = true;
    if (kind === 'gear') return events.push('gear');
    if (kind === 'hoop' || kind === 'star' || kind === 'heart') {
      if (Math.abs(this.x - item.x) > CATCH) return events.push('miss');
      item.got = true;
      if (kind === 'heart') this.hearts = Math.min(this.mode.hearts, this.hearts + 1);
      else this.done++;
      return events.push(kind);
    }
    const near = kind === 'peaks' ? item.lanes.some((l) => Math.abs(this.x - l) < HIT.peaks) : Math.abs(this.x - item.x) < HIT.balloon;
    if (!near || this.time < this.safeUntil) {
      this.done++;
      return events.push('past');
    }
    item.hit = true;
    events.push('bump');
    this.safeUntil = this.time + SAFE;
    if (--this.hearts > 0) return;
    this.over = true;
    events.push('lost');
  }
}
