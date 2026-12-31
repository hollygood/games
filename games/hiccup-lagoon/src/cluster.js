// Bubbles that stick together on a honeycomb. Knows what matches, what bursts and what falls. Draws nothing.
// A cell is (q, r): r is the row, and each row down starts half a bubble further to the right.
//
// A bubble is one of
//   { c }           a colour, 0 to 4          { c, ice: true }  frozen: melts when a bubble lands or bursts beside it
//   { t: 'friend' } somebody to set free      { t: 'cup' }      china: never matches, falls when nothing holds it
//   { t: 'lamp' }   bursts everything near    { t: 'hub' }      the middle of a wheel
//   { t: 'wild' }   only as a shot: takes the colour that fits best
export const R = 40; // radius of a bubble
export const H = R * Math.sqrt(3); // from one row to the next
const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
const TOUCH = (R * 1.68) ** 2; // a shot may squeeze through gaps that look wide enough
const key = (q, r) => (q + 5000) * 10000 + r + 5000;
export const spot = (q, r) => ({ x: (q + r / 2) * 2 * R, y: r * H });
export const steps = (q, r) => (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2; // cells away from (0, 0)

export class Cluster {
  /** holds(q, r): is this cell held up by itself? allowed(q, r): may a bubble land here? */
  constructor({ holds, allowed = () => true }) {
    Object.assign(this, { holds, allowed, cells: new Map() });
  }
  get(q, r) {
    return this.cells.get(key(q, r));
  }
  put(q, r, ball) {
    const cell = { ...ball, q, r };
    this.cells.set(key(q, r), cell);
    return cell;
  }
  drop(cell) {
    this.cells.delete(key(cell.q, cell.r));
  }
  all() {
    return [...this.cells.values()];
  }
  beside({ q, r }) {
    return NEAR.map(([a, b]) => this.get(q + a, r + b)).filter(Boolean);
  }

  /** Does a bubble at this place touch another one? */
  touches(x, y) {
    const r0 = Math.round(y / H);
    for (let r = r0 - 1; r <= r0 + 1; r++) {
      const q0 = Math.round(x / (2 * R) - r / 2);
      for (let q = q0 - 1; q <= q0 + 1; q++) {
        if (!this.cells.has(key(q, r))) continue;
        const p = spot(q, r);
        if ((p.x - x) ** 2 + (p.y - y) ** 2 < TOUCH) return true;
      }
    }
    return false;
  }
  /** The free cell nearest to a place where a bubble can stay. */
  nearest(x, y) {
    let best = null;
    let least = Infinity;
    const r0 = Math.round(y / H);
    for (let r = r0 - 2; r <= r0 + 2; r++) {
      const q0 = Math.round(x / (2 * R) - r / 2);
      for (let q = q0 - 2; q <= q0 + 2; q++) {
        if (this.cells.has(key(q, r)) || !this.allowed(q, r)) continue;
        if (!this.holds(q, r) && !this.beside({ q, r }).length) continue;
        const p = spot(q, r);
        const d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < least) [best, least] = [{ q, r }, d];
      }
    }
    return best;
  }

  /** All bubbles of one colour that hang together with this one. */
  group(cell) {
    const found = new Set([cell]);
    for (const a of found) for (const b of this.beside(a)) if (b.c === cell.c && b.c !== undefined && !b.ice) found.add(b);
    return found;
  }
  /** Everything that nothing holds up. */
  loose() {
    const held = new Set(this.all().filter((a) => this.holds(a.q, a.r)));
    for (const a of held) for (const b of this.beside(a)) held.add(b);
    return this.all().filter((a) => !held.has(a));
  }

  /** What a wild bubble turns into at (q, r): the colour with the most bubbles there. */
  fits(q, r) {
    let best = null;
    for (const b of this.beside({ q, r })) {
      if (b.c === undefined || b.ice) continue;
      const size = this.group(b).size;
      if (!best || size > best.size) best = { c: b.c, size };
    }
    return best;
  }
  /** Would this bubble do something good at (q, r)? */
  works(q, r, ball) {
    const near = this.beside({ q, r });
    if (near.some((b) => b.t === 'lamp' || b.t === 'hub')) return true;
    if (ball.t === 'wild') return !!this.fits(q, r);
    const seen = new Set();
    for (const b of near) if (b.c === ball.c) b.ice ? seen.add(b) : this.group(b).forEach((x) => seen.add(x));
    return seen.size >= 2;
  }

  /**
   * A shot arrives. Answers { cell, burst, fell, freed, melted, lamps, hub }, lists of the bubbles it changed.
   * Friends come free when a bubble bursts beside them or when nothing holds them any more.
   */
  land(q, r, ball) {
    let c = ball.c;
    let need = 3;
    if (ball.t === 'wild') {
      const fit = this.fits(q, r);
      c = fit?.c ?? 0;
      if (fit) need = 2;
    }
    const cell = this.put(q, r, { c });
    const out = { cell, burst: [], fell: [], freed: [], melted: [], lamps: [], hub: false };
    const melt = (b) => b.ice && (delete b.ice, out.melted.push(b));
    const near = this.beside(cell);
    near.forEach(melt);
    out.hub = near.some((b) => b.t === 'hub');
    const going = new Set(near.filter((b) => b.t === 'lamp'));
    const same = this.group(cell);
    if (same.size >= need) same.forEach((b) => going.add(b));
    for (const b of going) {
      // A lamp takes everything around it along, other lamps too.
      if (b.t === 'lamp') {
        out.lamps.push(b);
        for (const d of this.beside(b)) if (d.t !== 'hub') going.add(d);
      } else if (b.t !== 'friend') for (const d of this.beside(b)) if (d.t === 'friend' || d.t === 'lamp') going.add(d);
    }
    for (const b of going) {
      this.drop(b);
      (b.t === 'friend' ? out.freed : out.burst).push(b);
    }
    for (const b of going) if (b.t !== 'friend') for (const [a, d] of NEAR) this.get(b.q + a, b.r + d)?.ice && melt(this.get(b.q + a, b.r + d));
    this.#shed(out);
    return out;
  }
  /** Bursts these cells and lets go of what hung on them. */
  clear(cells) {
    const out = { burst: [], fell: [], freed: [], melted: [], lamps: [], hub: false };
    for (const b of cells) {
      if (b.t === 'hub') continue;
      this.drop(b);
      (b.t === 'friend' ? out.freed : out.burst).push(b);
    }
    this.#shed(out);
    return out;
  }
  #shed(out) {
    for (const b of this.loose()) {
      this.drop(b);
      (b.t === 'friend' ? out.freed : out.fell).push(b);
    }
  }
}
