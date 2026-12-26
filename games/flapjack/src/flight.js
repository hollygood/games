// The rules of a flight: no drawing, sound, camera or clock in here.
export const H = 900; // the world is always this tall
export const GROUND = 780;
export const BIRD = 46; // drawn size
const TOUCH = 33; // smaller than it looks, so near misses go the player's way
export const TOWER = 150;
const LOW_WALL = 125; // the shortest pancake tower: too tall to walk past
export const MAX_HEARTS = 3;

/**
 * lift: how high one jump carries the bird. beat: seconds between jumps that keep it level.
 * swing: the furthest one gap can be from the last. step: the nearest, so the path really goes up and down.
 * drift: how far the gaps slide up and down while you fly at them. lava: touching the ground costs a heart.
 * Real jumps are tiring, so even the hardest mode asks for about one jump a second.
 */
export const MODES = {
  little: { name: 'Little Hops', blurb: 'One slow minute. Bumps are free.', hearts: Infinity, seconds: 60, lift: 190, beat: 1.75, gap: 420, speed: 185, spacing: 700, swing: 130, step: 0, drift: 0, lava: false, quicker: 0 },
  jumps: { name: 'Big Jumps', blurb: 'Faster. Gaps go high, then low.', hearts: 3, seconds: Infinity, lift: 165, beat: 1.4, gap: 340, speed: 265, spacing: 700, swing: 250, step: 130, drift: 0, lava: false, quicker: 0.35 },
  sky: { name: 'Sky High', blurb: "Fastest. Gaps move. Don't touch the ground!", hearts: 3, seconds: Infinity, lift: 150, beat: 1.2, gap: 305, speed: 310, spacing: 730, swing: 200, step: 60, drift: 50, lava: true, quicker: 0.35 },
};

export class Flight {
  constructor(modeId, { birdX = 380, random = Math.random } = {}) {
    this.modeId = modeId;
    this.mode = MODES[modeId];
    this.random = random;
    const { lift, beat } = this.mode;
    this.push = (4 * lift) / beat; // from height = v² / 2g and time = 2v / g
    this.gravity = (2 * this.push) / beat;
    this.maxFall = this.push * 0.85; // wings out: it glides, it never drops like a stone
    Object.assign(this, {
      x: birdX, y: GROUND - BIRD, vy: 0, grounded: true,
      time: 0, distance: 0, score: 0, gates: 0, berries: 0, flaps: 0, streak: 0, bestStreak: 0,
      hearts: this.mode.hearts, safe: 0, over: false, towers: [], snacks: [], made: 0,
    });
    this.lastGap = 420;
    this.nextTower = birdX + 1050;
  }

  /** 0 at the start, 1 when the mode is as quick as it gets. */
  get level() {
    return Math.min(1, this.gates / 40);
  }
  get speed() {
    return this.mode.speed * (1 + this.mode.quicker * this.level);
  }
  get timeLeft() {
    return Math.max(0, this.mode.seconds - this.time);
  }

  flap() {
    if (this.over) return;
    this.vy = -this.push;
    this.grounded = false;
    this.flaps++;
  }

  /** Moves everything on by dt seconds. `ahead` is how far past the bird the player can see. */
  update(dt, ahead = 1400) {
    if (this.over) return [];
    const events = [];
    this.time += dt;
    this.safe = Math.max(0, this.safe - dt);

    this.vy = Math.min(this.maxFall, this.vy + this.gravity * dt);
    this.y += this.vy * dt;
    if (this.y < BIRD) [this.y, this.vy] = [BIRD, Math.max(0, this.vy)];
    if (this.y >= GROUND - BIRD) {
      this.y = GROUND - BIRD;
      if (this.mode.lava && !this.grounded) {
        // It hurts, but it also throws the bird back up, so there is time to jump again.
        this.vy = -this.push;
        if (this.safe === 0 && this.#bump(events, true)) return events;
      } else {
        if (!this.grounded) events.push({ type: 'land' });
        [this.vy, this.grounded] = [0, true];
      }
    }

    const move = this.speed * dt;
    this.distance += move;
    this.nextTower -= move;
    for (const o of this.towers) {
      o.x -= move;
      if (o.drift) o.gapY = o.home + Math.sin(this.time * 1.7 + o.look) * o.drift;
    }
    for (const o of this.snacks) o.x -= move;
    while (this.nextTower < this.x + ahead + TOWER) this.#build();

    for (const s of this.snacks) {
      if (!s.eaten && Math.hypot(s.x - this.x, s.y - this.y) < BIRD + 40) {
        s.eaten = true;
        this.berries++;
        this.score++;
        events.push({ type: 'berry', x: s.x, y: s.y });
      }
    }
    for (const t of this.towers) {
      if (!t.hit && !t.passed && this.safe === 0 && this.#touches(t)) {
        t.hit = true;
        if (this.#bump(events, false)) return events;
      }
      if (!t.passed && t.x + TOWER / 2 < this.x) {
        t.passed = true;
        if (t.hit) continue;
        this.gates++;
        this.score++;
        this.streak++;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        events.push({ type: 'pass', streak: this.streak });
        if (this.gates % 10 === 0 && this.hearts < this.mode.hearts) {
          this.hearts++;
          events.push({ type: 'heart-back' });
        }
      }
    }
    this.towers = this.towers.filter((t) => t.x > -TOWER);
    this.snacks = this.snacks.filter((s) => !s.eaten && s.x > -80);
    if (this.time >= this.mode.seconds) this.#end(events);
    return events;
  }

  /** Takes a heart. Returns true when it was the last one. */
  #bump(events, ground) {
    this.streak = 0;
    this.safe = 1.8;
    this.hearts--;
    events.push({ type: 'bump', ground });
    if (this.hearts <= 0) this.#end(events);
    return this.over;
  }

  #end(events) {
    this.over = true;
    events.push({ type: 'over' });
    return events;
  }

  #touches(t) {
    const nx = Math.max(t.x - TOWER / 2, Math.min(this.x, t.x + TOWER / 2));
    const dx = this.x - nx;
    if (Math.abs(dx) >= TOUCH) return false;
    const reach = Math.sqrt(TOUCH * TOUCH - dx * dx);
    return this.y - reach < t.gapY - t.gap / 2 || this.y + reach > t.gapY + t.gap / 2;
  }

  #build() {
    const { mode, random } = this;
    // The first two gaps are roomy, whatever the mode.
    const gap = this.made < 2 ? Math.max(420, mode.gap) : mode.gap;
    const drift = this.made < 2 ? 0 : mode.drift;
    const top = 70 + gap / 2 + drift;
    const bottom = GROUND - LOW_WALL - gap / 2 - drift;
    const [near, far] = this.made < 2 ? [0, 60] : [mode.step, mode.swing];
    const move = near + random() * (far - near);
    // Turn round when there is no room to go on in the same direction.
    let way = random() < 0.5 ? -1 : 1;
    if (this.lastGap + way * near < top || this.lastGap + way * near > bottom) way = -way;
    const gapY = Math.max(top, Math.min(bottom, this.lastGap + way * move));
    if (this.made > 0 && random() < 0.75) {
      this.snacks.push({ x: this.nextTower - mode.spacing / 2, y: (gapY + this.lastGap) / 2 + (random() - 0.5) * 60 });
    }
    this.towers.push({ x: this.nextTower, gapY, home: gapY, drift, gap, look: Math.floor(random() * 1000) });
    this.lastGap = gapY;
    this.made++;
    this.nextTower += mode.spacing;
  }
}
