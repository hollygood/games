// The rules, apart from drawing, sound and camera. Places on the river are measured in steps along it: `at` for
// a thing, `pos` for the raft. Lanes are -1 (left), 0 and 1 (right), and the raft's `x` moves smoothly between them.
export const MODES = {
  ducklings: { name: 'Duckling River', blurb: 'Pick up the lost ducklings', hearts: Infinity, goal: 15 },
  ferry: { name: 'Ferry Friends', blurb: 'Bring everyone home. No rush!', hearts: Infinity, goal: 6 },
  rapids: { name: 'Wild Rapids', blurb: 'Faster and faster!', hearts: 3, goal: 30 },
};
/** Who rides the ferry, and what is on the sign at their home. */
export const FRIENDS = {
  bunny: 'carrot', mouse: 'cheese', monkey: 'banana', dog: 'bone', bee: 'flower', cat: 'fish', squirrel: 'acorn', frog: 'fly',
};
export const VIEW = 10; // how far along the river the player can see
const HIT = 0.45; // a rock is hit when the raft is this near its lane
const CATCH = 0.6;
const LATE = 0.22; // seconds after which a move still counts
const EARLY = { branch: 0.8, rocks: 0.05 }; // a duck a little too soon counts too
export const CALL = 1.1; // seconds before a branch when the game calls "Duck!". Anyone who ducks at the call is in time
const STOP = 0.75; // where a waiting raft stops, before the thing it waits for
const HELP = { branch: 10, friend: 9, docks: 18 }; // seconds until the river lets anyone through
const HINT = 7;
const SAFE = 1.3; // seconds of peace after a bump in Wild Rapids

export class Raft {
  constructor(modeId, { random = Math.random } = {}) {
    Object.assign(this, { modeId, mode: MODES[modeId], random });
    Object.assign(this, { pos: 0, speed: 2, x: 0, ducked: false, hearts: this.mode.hearts, over: false, time: 0, safeUntil: 0 });
    Object.assign(this, { items: [], gate: 0, last: 6, lane: 0, caught: 0, passed: 0, home: 0, wrong: 0, helped: 0, waited: 0, rider: null, ended: false });
    this.script = { ducklings: () => this.#ducklings(), ferry: () => this.#ferry(), rapids: () => null }[modeId]();
    this.#plan();
  }

  /** What counts in this mode, out of mode.goal. */
  get done() {
    return { ducklings: this.caught, ferry: this.home, rapids: this.passed }[this.modeId];
  }
  get stars() {
    if (this.modeId === 'ducklings') return this.caught >= 12 ? 3 : this.caught >= 8 ? 2 : 1;
    const slips = this.wrong + this.helped;
    return slips <= 1 ? 3 : slips <= 4 ? 2 : 1;
  }
  /** Normal speed here. A thing comes into view VIEW / cruise seconds before it arrives. */
  get cruise() {
    return this.modeId === 'rapids' ? 2.2 + 1.3 * Math.min(1, this.passedGates() / 26) : this.modeId === 'ferry' ? 2.4 : 2.1;
  }
  passedGates() {
    return this.items.filter((i) => i.gate && i.over).length + (this.dropped ?? 0);
  }
  /** The next thing that asks for a move, for the words on screen. */
  get next() {
    return this.items.find((i) => !i.over && !i.ok && i.kind !== 'end');
  }
  /** Seconds until a thing arrives at normal speed. */
  eta(item) {
    return (item.at - this.pos) / this.cruise;
  }
  get waiting() {
    return this.waited > 0;
  }
  get hinting() {
    return this.waited > HINT;
  }

  // ---------- What comes along ----------
  #shuffle(list) {
    return list.map((v) => [this.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  }
  #pick(list) {
    return list[Math.floor(this.random() * list.length)];
  }
  #ducklings() {
    const [side, other] = this.#shuffle([-1, 1]);
    const start = [{ d: 0 }, { d: side }, { d: other }, { branch: true }, { d: side, rocks: true }, { d: 0 }, { branch: true }];
    let rest;
    do rest = this.#shuffle([...Array(6).fill('rocks'), ...Array(4).fill('d'), ...Array(4).fill('branch')]);
    while (rest.some((k, i) => k === 'branch' && (i === 0 || rest[i - 1] === 'branch')));
    let lane = 0;
    return [...start, ...rest.map((k) => {
      if (k === 'branch') return { branch: true };
      lane = this.#pick([-1, 0, 1].filter((l) => l !== lane));
      return { d: lane, rocks: k === 'rocks' };
    })];
  }
  #ferry() {
    const list = this.#shuffle(Object.keys(FRIENDS)).slice(0, MODES.ferry.goal);
    let lane = 0;
    return list.flatMap((who, i) => {
      const from = this.#pick([-1, 0, 1].filter((l) => l !== lane));
      const to = this.#pick([-1, 0, 1].filter((l) => l !== from));
      lane = to;
      const others = this.#shuffle(Object.values(FRIENDS).filter((t) => t !== FRIENDS[who])).slice(0, 2);
      const signs = [-1, 0, 1].map((l) => (l === to ? FRIENDS[who] : others.pop()));
      return [{ friend: who, lane: from }, ...(i % 2 ? [{ branch: true }] : []), { docks: who, lane: to, signs }];
    });
  }
  #add(kind, more = {}) {
    this.items.push({ kind, at: this.last, id: ++this.made || (this.made = 1), ...more });
  }
  /** Lays out the river a little further than the player can see. */
  #plan() {
    while (!this.ended && this.last < this.pos + VIEW * 1.5) {
      const n = this.gate++;
      if (this.script) {
        const s = this.script[n];
        const seconds = this.modeId === 'ferry' ? 3 : 2.7;
        this.last += n ? seconds * this.cruise : 0;
        if (!s) this.#end();
        else if (s.branch) this.#add('branch', { wait: true, gate: true });
        else if (s.friend) this.#add('friend', { who: s.friend, lane: s.lane, wait: true, gate: true });
        else if (s.docks) this.#add('docks', { who: s.docks, lane: s.lane, signs: s.signs, wait: true, gate: true });
        else {
          // In the lane beside the duckling, so that going for it is always safe.
          if (s.rocks) this.#add('rocks', { lanes: [this.#pick([-1, 0, 1].filter((l) => l !== s.d))], gate: true });
          this.#add('duckling', { lane: s.d, gate: !s.rocks });
        }
      } else this.#rapid(n);
    }
  }
  #rapid(n) {
    const { goal } = MODES.rapids;
    const speed = 2.2 + 1.3 * Math.min(1, n / 26);
    const gap = Math.max(1.75, 2.8 - n * 0.045) * speed;
    if (n) this.last += gap;
    if (n >= goal) return this.#end();
    // A breather after every ten, with a heart in it.
    if (n && n % 10 === 0) {
      this.last += 1.2 * speed;
      this.#add('heart', { lane: this.lane });
      this.last += 2.6 * speed;
    }
    const twice = this.kinds?.slice(-2).every((k) => k === 'branch');
    const branch = n === 2 || (n > 2 && !twice && this.random() < 0.36);
    this.kinds = [...(this.kinds ?? []), branch ? 'branch' : 'rocks'];
    if (branch) return this.#add('branch', { gate: true });
    if (n > 3 && this.random() < 0.6) {
      // One way through. Never two steps away until the player has warmed up, and then with more time.
      const open = this.#pick([-1, 0, 1].filter((l) => l !== this.lane && (n > 12 || Math.abs(l - this.lane) < 2)));
      if (Math.abs(open - this.lane) > 1) this.last += 0.6 * speed;
      this.lane = open;
      return this.#add('rocks', { lanes: [-1, 0, 1].filter((l) => l !== open), gate: true });
    }
    this.#add('rocks', { lanes: [this.lane], gate: true });
    if (this.lane) this.lane = 0;
    else this.lane = this.#pick([-1, 1]); // either side is fine, so this is a guess
  }
  #end() {
    this.ended = true;
    this.#add('end');
  }

  // ---------- Moving ----------
  /** After a pause the raft drifts back a little, so nothing arrives in the first moment. */
  settle() {
    const next = this.next;
    if (next) this.pos = Math.min(this.pos, next.at - 2.4 * this.cruise);
    for (const i of this.items) if (!i.over) i.safe = false;
    this.speed = Math.min(this.speed, 1);
    this.waited = 0;
  }

  /** x: where the raft is, -1..1. ducked: whether the player is down. Returns what happened, as a list of names. */
  update(dt, { x = this.x, ducked = false } = {}) {
    if (this.over) return [];
    const events = [];
    const down = ducked && !this.ducked; // the moment of ducking
    Object.assign(this, { x, ducked });
    this.time += dt;
    const next = this.next;
    let want = this.cruise;
    const near = next && next.at - this.pos;
    if (next?.wait) {
      // Slows down gently and stops just before it.
      want = Math.min(want, Math.max(0, (near - STOP) * 2.5));
      if (near < STOP + 0.08) {
        if (!this.waited) events.push('wait');
        this.waited += dt;
      }
    }
    this.speed += (want - this.speed) * (1 - Math.exp(-dt / (want < this.speed ? 0.05 : 0.3)));
    this.pos += this.speed * dt;
    if (next?.wait) this.#ask(next, near, down, dt, events);
    for (const i of this.items) if (!i.over) this.#meet(i, events);
    const gone = this.items.filter((i) => i.over && i.at < this.pos - 2);
    if (gone.length) {
      this.dropped = (this.dropped ?? 0) + gone.filter((i) => i.gate).length;
      this.items = this.items.filter((i) => !gone.includes(i));
    }
    this.#plan();
    return events;
  }
  #free(item, events, helped = false) {
    item.ok = true;
    if (helped) this.helped++, events.push('helped');
    this.waited = 0;
  }
  /** Things the river waits for. */
  #ask(item, near, down, dt, events) {
    const help = this.waited > HELP[item.kind];
    if (item.kind === 'branch') {
      if (near < STOP + 1 && this.ducked) this.#free(item, events), events.push('under');
      else if (help) this.#free(item, events, true);
    } else if (item.kind === 'friend') {
      item.held = near < STOP + 1.5 && Math.abs(this.x - item.lane) < 0.45 ? (item.held ?? 0) + dt : 0;
      if (item.held < 0.35 && !help) return;
      this.rider = item.who;
      this.#free(item, events, help), events.push('friend');
    } else {
      if (help) return this.#arrive(item, events, true);
      if (near > STOP + 1 || !down) return;
      const lane = Math.round(this.x);
      if (lane === item.lane) return this.#arrive(item, events, false);
      this.wrong++;
      item.no = lane;
      events.push('wrong');
    }
  }
  #arrive(item, events, helped) {
    this.home++;
    this.rider = null;
    item.no = null;
    item.home = true;
    this.#free(item, events, helped);
    events.push('home');
  }
  /** Things that reach the raft whether the player is ready or not. */
  #meet(item, events) {
    const late = (this.pos - item.at) / this.cruise; // seconds since it got here
    if (item.kind === 'end') {
      if (late < 0) return;
      this.over = item.over = true;
      return events.push('won');
    }
    if (item.kind === 'branch' && !item.warned && late > -CALL) item.warned = true, events.push('warn');
    if (item.wait) {
      if (late > 0) item.over = true;
      return;
    }
    if (item.kind === 'duckling' || item.kind === 'heart') {
      if (late < 0) return;
      if (Math.abs(this.x - item.lane) < CATCH) {
        item.over = item.got = true;
        if (item.kind === 'duckling') this.caught++;
        else this.hearts = Math.min(this.mode.hearts, this.hearts + 1);
        events.push(item.kind);
      } else if (late > LATE) item.over = true;
      return;
    }
    if (late < -EARLY[item.kind]) return;
    if (item.kind === 'branch' ? this.ducked : item.lanes.every((l) => Math.abs(this.x - l) > HIT)) item.safe = true;
    if (late < 0 || (!item.safe && late < LATE)) return;
    item.over = true;
    if (item.safe) {
      this.passed++;
      return events.push(item.kind === 'branch' ? 'under' : 'past');
    }
    if (this.time < this.safeUntil) return;
    item.hit = true;
    events.push(item.kind === 'branch' ? 'bonk' : 'bump');
    if (this.mode.hearts === Infinity) return;
    this.safeUntil = this.time + SAFE;
    if (--this.hearts > 0) return;
    this.over = true;
    events.push('lost');
  }
}
