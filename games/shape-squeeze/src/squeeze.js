// The rules, apart from drawing, sound and camera.
import { EASY, POSES, canFlip, needsFeet } from './poses.js';

export const MODES = {
  wait: { name: 'Wobbly Walls', blurb: 'The wall waits for you', walls: 10, hearts: Infinity },
  peek: { name: 'Peekaboo', blurb: 'Look, remember, squeeze', walls: 6, hearts: Infinity },
  rush: { name: 'Squeeze Rush', blurb: 'Faster and faster!', walls: 20, hearts: 3 },
};
const NEAR = 0.02; // where a waiting wall stands. 1 is far away, 0 is at the player
const HELP = 14; // seconds until a waiting wall lets anyone through
const PASS = 0.8;
const SPLAT = 2;
const SLIP = 0.25; // a shape may be lost this long

export class Squeeze {
  /** feet: whether the camera sees the player's feet. Without them, only arm shapes come. */
  constructor(modeId, { random = Math.random, feet = () => true } = {}) {
    Object.assign(this, { modeId, mode: MODES[modeId], random, feet });
    Object.assign(this, { wall: 0, done: 0, helped: 0, remembered: 0, splats: 0, hearts: this.mode.hearts, over: false });
    Object.assign(this, { phase: 'rest', left: 1, since: 0, z: 1, pose: null, flip: false, covered: false, held: 0, slip: 0, bag: [] });
  }

  get stars() {
    if (this.modeId === 'peek') return this.remembered >= 5 ? 3 : this.remembered >= 3 ? 2 : 1;
    return this.helped === 0 ? 3 : this.helped <= 2 ? 2 : 1;
  }
  /** Seconds this wall takes to arrive. */
  get travel() {
    return this.modeId === 'rush' ? Math.max(3, 6 * 0.955 ** (this.wall - 1)) : 3.2;
  }

  #go(phase) {
    this.phase = phase;
    this.since = 0;
  }
  #next() {
    this.wall++;
    const feet = this.feet();
    const early = this.wall <= (this.modeId === 'rush' ? 3 : 2);
    const ok = (id) => id !== this.pose && (feet || !needsFeet(id)) && (!early || (this.wall === 1 ? EASY.includes(id) : !needsFeet(id)));
    let i = this.bag.findIndex(ok);
    if (i < 0) {
      this.bag = Object.keys(POSES).map((id) => [this.random(), id]).sort((a, b) => a[0] - b[0]).map(([, id]) => id);
      i = this.bag.findIndex(ok);
    }
    [this.pose] = this.bag.splice(i, 1);
    this.flip = canFlip(this.pose) && this.random() < 0.5;
    this.#start();
  }
  #start() {
    Object.assign(this, { z: 1, covered: false, held: 0, slip: 0, forgot: false });
    this.#go(this.modeId === 'peek' ? 'look' : 'coming');
  }

  /** After a pause the wall starts again from far away. */
  settle() {
    if (this.phase === 'look' || this.phase === 'coming' || this.phase === 'waiting') this.#start();
  }

  /** fit: the player makes the shape right now. Returns what happened, as a list of names. */
  update(dt, { fit = false } = {}) {
    if (this.over) return [];
    const events = [];
    this.since += dt;
    if (fit) {
      if (!this.held) events.push('fits');
      this.held += dt;
      this.slip = 0;
    } else if (this.held && (this.slip += dt) > SLIP) this.held = 0;
    const step = this[this.phase];
    step.call(this, events);
    return events;
  }

  rest(events) {
    if (this.since < this.left) return;
    this.#next();
    events.push('wall');
  }
  look(events) {
    this.z = 1 - 0.3 * Math.min(1, this.since / this.lookFor());
    if (this.since < this.lookFor()) return;
    this.covered = true;
    this.held = 0;
    this.#go('coming');
    events.push('cover');
  }
  /** Seconds a Peekaboo shape can be seen. */
  lookFor() {
    return Math.max(2, 3.4 - this.wall * 0.2);
  }
  coming(events) {
    const from = this.modeId === 'peek' ? 0.7 : 1;
    const to = this.modeId === 'rush' ? 0 : NEAR;
    this.z = Math.max(to, from - ((from - to) * this.since) / this.travel);
    if (this.since < this.travel) return;
    if (this.modeId !== 'rush') return this.#go('waiting');
    if (this.held > 0.12) this.#through(events);
    else if (this.since > this.travel + 0.4) {
      this.hearts--;
      this.#splat(events);
    }
  }
  waiting(events) {
    if (this.held >= (this.covered ? 0.35 : 0.5)) {
      if (this.covered) this.remembered++;
      this.#through(events);
    } else if (this.covered) {
      if (this.since < 3.5) return;
      this.covered = false; // no harm done: here is the shape again
      this.forgot = true;
      this.#splat(events);
    } else if (this.since > HELP) {
      this.helped++;
      this.#through(events);
      events.push('helped');
    }
  }
  #through(events) {
    this.done++;
    this.covered = false;
    this.#go('through');
    events.push('through');
  }
  #splat(events) {
    this.splats++;
    this.#go('splat');
    events.push('splat');
  }
  through(events) {
    this.z = -0.25 * Math.min(1, this.since / PASS);
    if (this.since >= PASS) this.#finish(events);
  }
  splat(events) {
    this.z = this.since < 0.9 ? 0 : 0.35 * Math.min(1, (this.since - 0.9) / 0.7);
    if (this.since < SPLAT) return;
    if (this.forgot) {
      this.forgot = false;
      this.held = 0;
      this.z = NEAR;
      this.#go('waiting');
      events.push('again');
    } else this.#finish(events);
  }
  #finish(events) {
    if (this.hearts <= 0 || this.wall >= this.mode.walls) {
      this.over = true;
      events.push(this.hearts > 0 ? 'won' : 'lost');
      return;
    }
    // A longer breather after every five walls, because bodies get tired.
    this.left = this.modeId === 'rush' ? (this.wall % 5 ? 0.6 : 2.6) : 0.9;
    this.held = 0;
    this.#go('rest');
  }
}
