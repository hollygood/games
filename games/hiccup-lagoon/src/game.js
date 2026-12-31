// The rules of the three games. Draws nothing and plays nothing: update() answers with what happened.
// The picture is 900 high and its middle is x = 0. Fig sits at the bottom and always shoots upwards.
import { Cluster, H, R, spot, steps } from './cluster.js';
import { STOPS, readStop } from './stops.js';

export const MODES = {
  trail: { name: 'Friend Trail', blurb: 'Aim with your hands. Clap to set friends free!' },
  wheel: { name: 'Big Wheel', blurb: 'Turn the wheel with your arms. Clap to reach the middle!' },
  rain: { name: 'Bubble Rain', blurb: 'Step under the bubbles and clap. Be quick!', hearts: 3 },
};
export const FROM = 762; // the height a bubble starts from
export const TOP = 66; // the middle of the first row
export const LINE = 655; // bubbles must not come lower than this
export const HUB = { x: 0, y: 318 };
export const SIDE = 9 * R; // the walls
export const WIDEST = (66 * Math.PI) / 180;
const SPEED = 1700;
const TURN = Math.PI * 2;
// How far the aim may be helped onto a good place, in the units of each game.
const HELP = { trail: 0.11, wheel: 0.16, rain: R * 1.05 };
export const WHEELS = [{ rings: 2, colors: 3, lamps: 0 }, { rings: 3, colors: 3, lamps: 0 }, { rings: 3, colors: 4, lamps: 2 }, { rings: 3, colors: 5, lamps: 3 }];
const WHEEL_PAR = 22;
/** Bubble Rain, wave by wave: units a second, and how many colours. */
export const waveFor = (n) => ({ fall: Math.min(90, 6 + n * 2.6 + n * n * 0.25), colors: Math.min(5, 3 + Math.floor(n / 2)), goal: 35 + n * 5 });

const between = (a, b, v) => Math.max(a, Math.min(b, v));
/** The short way round from a to b. */
const around = (a, b) => ((((b - a + Math.PI) % TURN) + TURN) % TURN) - Math.PI;

export class Game {
  constructor(modeId, { stop = 0, random = Math.random } = {}) {
    Object.assign(this, { modeId, stop, random, over: false, won: false, shots: 0, dry: 0, score: 0, freed: 0, hearts: MODES[modeId].hearts ?? 0, wave: 0, popped: 0, rest: 0, time: 0 });
    this.v = 0; // the aim: an angle for the trail, a place for the rain, the turn of the wheel
    this.shot = null;
    this.waiting = 0; // a clap that came a moment too early
    this.events = [];
    this.#build();
  }

  // ---------- Setting up ----------
  #build() {
    const m = this.modeId;
    this.at = m === 'wheel' ? HUB : { x: -8 * R, y: TOP };
    if (m === 'trail') {
      this.board = new Cluster({ holds: (q, r) => r === 0, allowed: (q, r) => r >= 0 && this.#inside(q, r) });
      for (const { q, r, ball } of readStop(STOPS[this.stop])) this.board.put(q, r, ball);
      this.friends = this.board.all().filter((b) => b.t === 'friend').length;
    } else if (m === 'wheel') {
      const { rings, colors, lamps } = WHEELS[this.wave];
      this.v = 0;
      this.board = new Cluster({ holds: (q, r) => !q && !r });
      this.board.put(0, 0, { t: 'hub', who: this.wave });
      const cells = [];
      for (let q = -rings; q <= rings; q++) for (let r = -rings; r <= rings; r++) if (steps(q, r) && steps(q, r) <= rings) cells.push([q, r]);
      cells.sort(() => this.random() - 0.5);
      for (const [q, r] of cells) this.board.put(q, r, { c: this.#blend(q, r, colors) });
      const second = cells.filter(([q, r]) => steps(q, r) === 2);
      for (let i = 0; i < lamps; i++) this.board.put(...second[i * 4], { t: 'lamp' });
      this.friends = WHEELS.length;
    } else {
      this.first = 0; // the highest row
      this.board = new Cluster({ holds: (q, r) => r === this.first, allowed: (q, r) => this.#inside(q, r) });
      this.at = { x: -8 * R, y: TOP + H * 2 };
      for (let r = 0; r >= -4; r--) this.#row(r);
    }
    this.#changed();
    this.next = this.#pick();
    this.ball = this.#pick();
    this.#look();
  }
  #inside(q, r) {
    return Math.abs(spot(q, r).x - 8 * R) <= 8 * R + 1;
  }
  /** A colour that often goes with the ones beside it, so there are groups to find. */
  #blend(q, r, colors) {
    const near = this.board.beside({ q, r }).filter((b) => b.c !== undefined && this.board.group(b).size < 5);
    if (near.length && this.random() < 0.62) return near[Math.floor(this.random() * near.length)].c;
    return Math.floor(this.random() * colors);
  }
  #row(r) {
    const { colors } = waveFor(this.wave);
    const friend = r < 0 && r % 3 === 0 ? 1 + Math.floor(this.random() * 6) : -1;
    const from = -Math.floor(r / 2);
    const count = r % 2 ? 8 : 9;
    for (let i = 0; i < count; i++) this.board.put(from + i, r, i === friend ? { t: 'friend', who: -r / 3 } : { c: this.#blend(from + i, r, colors) });
    this.first = r;
  }

  // ---------- Places ----------
  /** Where a bubble of the board is in the picture. */
  place({ q, r }) {
    const p = spot(q, r);
    if (this.modeId !== 'wheel') return { x: this.at.x + p.x, y: this.at.y + p.y };
    const [s, c] = [Math.sin(this.v), Math.cos(this.v)];
    return { x: this.at.x + p.x * c - p.y * s, y: this.at.y + p.x * s + p.y * c };
  }
  /** Where Fig sits. */
  get x() {
    return this.modeId === 'rain' ? this.v : 0;
  }
  /** Which way Fig looks, 0 is straight up. */
  get angle() {
    return this.modeId === 'trail' ? this.guide?.v ?? this.v : 0;
  }

  /** Follows a shot aimed at v to where it stays: { path, cell }. */
  trace(v) {
    const { modeId: m, board, at } = this;
    const wheel = m === 'wheel';
    const [sin, cos] = wheel ? [Math.sin(-v), Math.cos(-v)] : [0, 1];
    const step = 10;
    let x = m === 'rain' ? v : 0;
    let y = FROM;
    let dx = m === 'trail' ? Math.sin(v) * step : 0;
    const dy = m === 'trail' ? Math.cos(v) * step : step;
    const path = [{ x, y }];
    for (let i = 0; i < 400; i++) {
      x += dx, (y -= dy);
      if (Math.abs(x) > SIDE - R) {
        x = Math.sign(x) * 2 * (SIDE - R) - x;
        dx = -dx;
        path.push({ x, y });
      }
      const [px, py] = [x - at.x, y - at.y];
      const [lx, ly] = [px * cos - py * sin, px * sin + py * cos];
      if (board.touches(lx, ly) || (m === 'trail' && y <= TOP)) {
        const cell = board.nearest(lx, ly);
        if (!cell) break;
        path.push({ x, y });
        return { path, cell };
      }
    }
    return null;
  }

  // ---------- Helping ----------
  #changed() {
    this.spots = null;
    this.guide = null;
  }
  #range() {
    const list = [];
    if (this.modeId === 'trail') for (let a = -WIDEST; a <= WIDEST; a += 0.03) list.push(a);
    else if (this.modeId === 'rain') for (let i = -16; i <= 16; i++) list.push((i * R) / 2);
    else for (let i = 0; i < 90; i++) list.push((i * TURN) / 90);
    return list;
  }
  /** Finds every aim that does something good with the bubble that is ready, and where the shot would go now. */
  #look() {
    if (!this.spots) {
      this.spots = this.ball ? this.#range().filter((v) => {
        const cell = this.trace(v)?.cell;
        return cell && this.board.works(cell.q, cell.r, this.ball);
      }) : [];
      this.guide = null;
    }
    const near = this.#nearest();
    const good = !!near && Math.abs(near.away) <= HELP[this.modeId];
    const v = good ? this.v + near.away : this.v;
    if (this.guide && Math.abs(this.guide.v - v) < 1e-4 && this.guide.good === good) return;
    this.guide = { v, good, ...this.trace(v) };
  }
  #nearest() {
    let best = null;
    for (const s of this.spots) {
      const away = this.modeId === 'wheel' ? around(this.v, s) : s - this.v;
      if (!best || Math.abs(away) < Math.abs(best.away)) best = { away };
    }
    return best;
  }
  /** Which way to go for a good shot: -1 left, 1 right, 0 right here, null when there is none. */
  get hint() {
    if (!this.ball) return null;
    this.#look();
    if (this.guide.good) return 0;
    const near = this.#nearest();
    return near ? Math.sign(near.away) : null;
  }

  /** The next bubble: nearly always one that is of use. After five that did nothing, a wild one. */
  #pick() {
    if (this.dry >= 5) {
      this.dry = 0;
      return { t: 'wild' };
    }
    const colors = new Set(this.board.all().flatMap((b) => (b.c === undefined || (this.modeId === 'rain' && this.place(b).y < -R) ? [] : [b.c])));
    if (!colors.size) return { t: 'wild' };
    const useful = new Set();
    const cells = new Map();
    this.#range().forEach((v, i) => {
      const cell = i % 3 ? null : this.trace(v)?.cell;
      if (cell) cells.set(`${cell.q},${cell.r}`, cell);
    });
    for (const { q, r } of cells.values()) for (const c of colors) if (this.board.works(q, r, { c })) useful.add(c);
    const list = [...(useful.size && this.random() < 0.85 ? useful : colors)];
    return { c: list[Math.floor(this.random() * list.length)] };
  }

  // ---------- Playing ----------
  /** aim: -1..1 for the trail and the rain, or null to leave it. move: -1..1, the speed for keys and for the wheel. */
  update(dt, { aim = null, move = 0, turn = 0, shoot = false } = {}) {
    this.events = [];
    if (this.over) return this.events;
    this.time += dt;
    this.waiting = shoot ? 0.45 : this.waiting - dt;
    if (!this.shot || this.modeId !== 'wheel') this.#steer(dt, aim, move, turn);
    if (this.shot) this.#fly(dt);
    else if (this.rest > 0) this.#pause(dt);
    if (!this.over && !this.shot && this.rest <= 0) {
      this.#look();
      if (this.waiting > 0 && this.guide.cell) this.#shoot();
    }
    if (this.modeId === 'rain' && this.rest <= 0 && !this.over) this.#fall(dt);
    return this.events;
  }
  #say(name, more = {}) {
    this.events.push({ name, ...more });
  }
  #steer(dt, aim, move, turn) {
    if (this.modeId === 'trail') {
      if (aim !== null) this.v = between(-1, 1, aim) * WIDEST;
      this.v = between(-WIDEST, WIDEST, this.v + move * dt * 1.15);
    } else if (this.modeId === 'rain') {
      if (aim !== null) this.v = between(-1, 1, aim) * 8 * R;
      this.v = between(-8 * R, 8 * R, this.v + move * dt * 620);
    } else this.v = (this.v + move * dt * 1.9 + turn) % TURN;
  }
  #shoot() {
    this.waiting = 0;
    const { v, path, cell, good } = this.guide;
    this.v = this.modeId === 'rain' ? this.v : v;
    let long = 0;
    const legs = path.slice(1).map((p, i) => {
      const from = path[i];
      const l = Math.hypot(p.x - from.x, p.y - from.y);
      return { from, to: p, start: (long += l) - l, l };
    });
    this.shot = { legs, long, gone: 0, cell, ball: this.ball, good, ...path[0] };
    this.ball = null;
    this.shots++;
    this.#say('shoot', { ball: this.shot.ball });
  }
  #fly(dt) {
    const s = this.shot;
    s.gone += SPEED * dt;
    if (s.gone < s.long) {
      const leg = s.legs.findLast((l) => s.gone >= l.start);
      const u = (s.gone - leg.start) / (leg.l || 1);
      Object.assign(s, { x: leg.from.x + (leg.to.x - leg.from.x) * u, y: leg.from.y + (leg.to.y - leg.from.y) * u });
      return;
    }
    this.shot = null;
    const out = this.board.land(s.cell.q, s.cell.r, s.ball);
    const did = this.#tell(out, s.cell);
    this.dry = did || out.hub ? 0 : this.dry + 1;
    this.#changed();
    if (this.modeId === 'trail' && this.freed >= this.friends) return this.#finish(true);
    if (this.modeId === 'wheel' && out.hub) return this.#centre();
    if (this.modeId === 'rain' && this.popped >= waveFor(this.wave).goal) return this.#wave();
    // Nobody loses for filling up the window: a very big hiccup blows the lowest bubbles away.
    const low = this.board.all().filter((b) => (this.modeId === 'wheel' ? steps(b.q, b.r) > 4 : this.modeId === 'trail' && this.place(b).y + R > LINE));
    if (low.length) {
      const from = this.modeId === 'wheel' ? (b) => steps(b.q, b.r) > 3 : (b) => this.place(b).y + R > LINE - H * 2;
      this.#say('big');
      this.#tell(this.board.clear(this.board.all().filter(from)), s.cell);
      this.#changed();
      if (this.modeId === 'trail' && this.freed >= this.friends) return this.#finish(true);
    }
    this.#load();
  }
  #load() {
    this.ball = this.next;
    // A colour that has gone in the meantime would only be in the way.
    if (this.ball.c !== undefined && !this.board.all().some((b) => b.c === this.ball.c)) this.ball = this.#pick();
    this.next = this.#pick();
    this.spots = null;
    this.#look();
  }
  /** Turns what happened on the board into events with places. Answers how many bubbles went. */
  #tell(out, from) {
    const where = (b) => ({ ...b, ...this.place(b), far: steps(b.q - from.q, b.r - from.r) });
    const { burst, fell, freed, melted, lamps } = out;
    this.popped += burst.length + fell.length;
    this.score += burst.length + fell.length + freed.length * 5;
    this.freed += this.modeId === 'wheel' ? 0 : freed.length;
    if (melted.length) this.#say('melt', { list: melted.map(where) });
    if (lamps.length) this.#say('lamp', { list: lamps.map(where) });
    if (burst.length || fell.length) this.#say('pop', { burst: burst.map(where), fell: fell.map(where) });
    else if (!freed.length) this.#say('stick');
    if (freed.length) this.#say('free', { list: freed.map(where) });
    return burst.length + fell.length + freed.length;
  }
  /** The middle of the wheel is reached: everything bursts and the next wheel comes. */
  #centre() {
    this.freed++;
    const hub = { ...this.board.get(0, 0), ...HUB };
    this.#tell(this.board.clear(this.board.all()), { q: 0, r: 0 });
    this.board.drop(hub);
    this.#say('free', { list: [hub] });
    this.ball = null;
    if (this.freed >= WHEELS.length) return this.#finish(true);
    this.rest = 2.6;
  }
  #wave() {
    this.wave++;
    this.popped = 0;
    this.hearts = Math.min(3, this.hearts + 1);
    this.rest = 4;
    this.#tell(this.board.clear(this.board.all().filter((b) => this.place(b).y > TOP + H * 2.5)), { q: 0, r: this.first });
    this.#changed();
    this.#say('wave');
  }
  /** A moment for the arms. */
  #pause(dt) {
    this.rest -= dt;
    if (this.rest > 0) return;
    this.waiting = 0;
    if (this.modeId === 'wheel') {
      this.wave++;
      this.#build();
      this.#say('wheel');
    } else this.#load();
  }
  #fall(dt) {
    this.at.y += waveFor(this.wave).fall * dt * (this.mercy > 0 ? 0 : 1);
    this.mercy = Math.max(0, (this.mercy ?? 0) - dt);
    while (this.at.y + this.first * H > -R * 2) this.#row(this.first - 1);
    const low = this.board.all().filter((b) => this.place(b).y + R > LINE);
    if (!low.length) return;
    this.hearts--;
    this.mercy = 1.6;
    const score = [this.score, this.popped];
    const gone = this.board.clear(this.board.all().filter((b) => this.place(b).y + R > LINE - H * 3));
    this.#say('splash', { list: [...gone.burst, ...gone.fell].map((b) => ({ ...b, ...this.place(b), far: 0 })) });
    if (gone.freed.length) this.#say('free', { list: gone.freed.map((b) => ({ ...b, ...this.place(b) })) });
    [this.score, this.popped] = score; // what the water took does not count
    this.#changed();
    if (this.hearts <= 0) this.#finish(false);
  }
  #finish(won) {
    Object.assign(this, { over: true, won, ball: null, shot: null });
    this.#say(won ? 'won' : 'lost');
  }
  get stars() {
    const par = this.modeId === 'trail' ? STOPS[this.stop].par : WHEEL_PAR;
    return this.shots <= par ? 3 : this.shots <= par * 1.7 ? 2 : 1;
  }
}
