// The rules, apart from drawing, sound and camera. Places in the goal are measured in body lengths (shoulders to
// hips) from the middle of the goal: x to the right, y up, with 0 at the height of the standing shoulders.
// So the hips are at -1, the floor is near -2.5, and a raised hand gets to about 1.1.
export const MODES = {
  kickabout: { name: 'Kickabout', blurb: 'Stop the ball any way you like', hearts: Infinity, goal: 15 },
  body: { name: 'Body Ball', blurb: 'Head, hands or knee? No rush!', hearts: Infinity, goal: 12 },
  cup: { name: 'Super Cup', blurb: 'Three rivals. Faster and faster!', hearts: 3, goal: 30 },
};
export const BALL = 0.3; // half its width
export const SIDE = 3.2; // from the middle to a post
const RADIUS = { hand: 0.3, arm: 0.16, head: 0.36, tummy: 0.42, knee: 0.26, foot: 0.24 };
const EARLY = 0.28; // seconds: a hand that was there just before the ball still stops it
const LATE = 0.24; // and so does one that comes a moment too late, because cameras lag
const HINT = 6; // Body Ball: seconds of hanging before an arrow helps
const HELP = 15; // and before the ball gives up and drops by itself
const HOLD = 0.12; // Body Ball: how long the right part has to touch
const WRONG = 0.8;

/** Where a shot can go. Hands that hang down reach none of these. */
const SPOTS = {
  left: { x: -1.35, y: 0.05, say: 'Left!' },
  right: { x: 1.35, y: 0.05, say: 'Right!' },
  highLeft: { x: -0.95, y: 0.85, say: 'High left!' },
  highRight: { x: 0.95, y: 0.85, say: 'High right!' },
  high: { x: 0, y: 1.3, say: 'Up high!' },
  lowLeft: { x: -1.3, y: -1.25, say: 'Low left!' },
  lowRight: { x: 1.3, y: -1.25, say: 'Low right!' },
};
const FAR = {
  left: { x: -1.8, y: 0.1, say: 'Far left!' },
  right: { x: 1.8, y: 0.1, say: 'Far right!' },
};
const DOUBLES = [['left', 'right'], ['highLeft', 'highRight']];
/** Body Ball: what has to touch, and where the ball hangs. `side` is filled in when the ball is made. */
export const PARTS = {
  hand: { x: 1.3, y: 0.45, say: 'One hand!' },
  hands: { x: 0, y: 1.25, say: 'Two hands!' },
  head: { x: 1.05, y: 0.42, say: 'Use your head!' },
  knee: { x: 0.4, y: -0.85, say: 'Lift your knee!' },
};
const OOPS = { hand: 'With your hand!', hands: 'Both hands!', head: 'With your head!', knee: 'With your knee!' };

/** Every part that can stop a ball: { part, side, x, y, r }. side is -1 on the left of the screen. */
export function partsOf(j) {
  if (!j) return [];
  const list = [];
  const add = (part, p, side = 0) => p && list.push({ part, side, x: p.x, y: p.y, r: RADIUS[part] });
  for (const [s, side] of [['L', -1], ['R', 1]]) {
    const [hand, sh] = [j[`hand${s}`], j[`sh${s}`]];
    add('hand', hand, side);
    if (hand && sh) add('arm', { x: (hand.x + sh.x) / 2, y: (hand.y + sh.y) / 2 }, side);
    add('knee', j[`knee${s}`], side), add('foot', j[`foot${s}`], side);
  }
  add('head', j.head);
  if (j.shL && j.hipL) for (const share of [0.25, 0.75]) add('tummy', { x: mix((j.shL.x + j.shR.x) / 2, (j.hipL.x + j.hipR.x) / 2, share), y: mix((j.shL.y + j.shR.y) / 2, (j.hipL.y + j.hipR.y) / 2, share) });
  return list;
}
const mix = (a, b, s) => a + (b - a) * s;
const reach = (p, ball) => Math.hypot(p.x - ball.x, p.y - ball.y) - p.r - BALL;
const inside = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));

export class Match {
  constructor(modeId, { random = Math.random, knees = true } = {}) {
    Object.assign(this, { modeId, mode: MODES[modeId], random, knees });
    Object.assign(this, { time: 0, n: 0, saves: 0, wrong: 0, helped: 0, misses: 0, hearts: this.mode.hearts, over: false, shot: null, gap: 1.6 });
    if (modeId === 'body') this.script = this.#bodyScript();
  }

  get done() {
    return this.saves;
  }
  get stars() {
    if (this.modeId === 'kickabout') return this.saves >= 12 ? 3 : this.saves >= 7 ? 2 : 1;
    const slips = this.wrong + this.helped;
    return slips <= 2 ? 3 : slips <= 5 ? 2 : 1;
  }
  /** Which of the three rivals is shooting in Super Cup, from 0. */
  get rival() {
    return Math.min(2, Math.floor(Math.max(0, this.n - 1) / 10));
  }

  // ---------- What comes along ----------
  #pick(list) {
    return list[Math.floor(this.random() * list.length)];
  }
  #bodyScript() {
    const kinds = this.knees ? ['hand', 'head', 'hands', 'knee'] : ['hand', 'head', 'hands'];
    const list = [];
    while (list.length < MODES.body.goal) {
      const round = kinds.map((k) => [list.length ? this.random() : 0, k]).sort((a, b) => a[0] - b[0]).map(([, k]) => k);
      if (round[0] === list.at(-1)) round.reverse();
      list.push(...round);
    }
    return list.slice(0, MODES.body.goal);
  }
  #next() {
    const n = this.n++;
    const { modeId } = this;
    if (modeId === 'body') {
      const part = this.script[n];
      const side = PARTS[part].x ? this.#pick([-1, 1]) : 0;
      return { runup: 1, flight: 1.5, aims: [{ part, side, x: PARTS[part].x * (side || 1), y: PARTS[part].y, say: PARTS[part].say }] };
    }
    const cup = modeId === 'cup';
    // The first two come straight at the tummy, so everybody starts with a save.
    if (n < (cup ? 1 : 2)) return { runup: 1.4, flight: cup ? 1.5 : 1.9, aims: [{ x: n ? 0.12 : 0, y: -0.45, say: 'Here it comes!' }] };
    const names = Object.keys(SPOTS).filter((s) => s !== this.spot);
    const name = (this.spot = this.#pick(names));
    if (!cup) return { runup: 1.2, flight: this.misses >= 2 ? 2.5 : 1.9, easy: this.misses >= 2, aims: [SPOTS[name]] };
    const shot = { runup: 0.85, flight: Math.max(0.98, 1.55 - n * 0.021), aims: [SPOTS[name]] };
    if (n % 10 === 0) shot.runup = 3, shot.fresh = true; // a new rival walks up, time to breathe
    const pair = n >= 12 && !this.double && this.random() < 0.3;
    this.double = pair;
    if (pair) {
      const two = this.#pick(DOUBLES);
      return { ...shot, flight: shot.flight + 0.25, aims: two.map((s) => ({ ...SPOTS[s], say: 'Both sides!' })) };
    }
    if (n > 10 && FAR[name] && this.random() < 0.6) shot.aims = [FAR[name]], shot.flight += 0.15;
    if (n > 6 && this.random() < 0.45) shot.curve = this.#pick([-1, 1]);
    return shot;
  }
  /** Decides where the balls go, from where the player stands now and what the camera can see. */
  #aim(shot, x, see) {
    const edge = SIDE - BALL;
    shot.from = x;
    shot.balls = shot.aims.map((a) => ({
      ...a,
      x: inside(inside(x + a.x, see.left + 0.2, see.right - 0.2), -edge, edge),
      // A hand has to fit in the picture, not only a finger.
      y: inside(a.y, see.bottom + 0.2, see.top - 0.2),
      state: 'flying', age: 0, touched: null, held: 0, bad: 0,
    }));
  }

  // ---------- Playing ----------
  /** After a pause the kicker takes the shot again. */
  settle() {
    const { shot } = this;
    if (shot && !shot.over) Object.assign(shot, { t: -Math.max(1.5, shot.runup), balls: null });
    else this.gap = Math.max(this.gap, 0.8);
  }

  /** joints: the player's body, from body.js or pose.js. see: how far the camera sees. Returns what happened, as a list. */
  update(dt, { joints = null, x = 0, see = { left: -9, right: 9, top: 9, bottom: -9 } } = {}) {
    if (this.over) return [];
    const events = [];
    const say = (name, more) => events.push({ name, ...more });
    this.time += dt;
    if (!this.shot || this.shot.over) {
      this.gap -= dt;
      for (const b of this.shot?.balls ?? []) b.age += dt;
      if (this.gap > 0) return events;
      if (this.n >= this.mode.goal) {
        this.over = true;
        say('won');
        return events;
      }
      const shot = this.#next();
      this.shot = { ...shot, t: -shot.runup, balls: null };
      if (shot.fresh) {
        this.hearts = Math.min(this.mode.hearts, this.hearts + 1);
        say('rival');
      }
      return events;
    }
    const { shot } = this;
    shot.t += dt;
    if (shot.t < 0) return events;
    if (!shot.balls) this.#aim(shot, x, see), say('kick');
    const parts = partsOf(joints);
    const late = shot.t - shot.flight;
    for (const b of shot.balls) {
      if (b.state === 'flying' || b.state === 'hanging') this.modeId === 'body' ? this.#hang(b, late, parts, dt, say) : this.#meet(b, late, parts, shot, say);
      else b.age += dt;
    }
    if (shot.balls.some((b) => b.state === 'flying' || b.state === 'hanging')) return events;
    this.#close(shot, say);
    return events;
  }
  #close(shot, say) {
    shot.over = true;
    this.gap = this.modeId === 'cup' ? 0.75 : 1.1;
    const missed = shot.balls.some((b) => b.state === 'goal');
    this.misses = missed ? this.misses + 1 : 0;
    if (!missed) return void this.saves++;
    if (this.mode.hearts === Infinity || --this.hearts > 0) return;
    this.over = true;
    say('lost');
  }
  #meet(b, late, parts, shot, say) {
    if (late < -EARLY) return;
    const [best] = parts.map((p) => [reach(p, b), p]).sort((a, c) => a[0] - c[0]);
    if (best && best[0] < (shot.easy ? 0.1 : 0)) b.touched = best[1];
    if (late >= 0 && b.touched) {
      Object.assign(b, { state: 'saved', by: b.touched.part === 'arm' ? 'hand' : b.touched.part, off: Math.sign(b.x - b.touched.x) || 1 });
      say('save', { by: b.by, x: b.x, y: b.y });
    } else if (late > LATE) {
      b.state = 'goal';
      say('goal', { x: b.x, y: b.y });
    }
  }
  /** Body Ball: the ball hangs in the air until the right part touches it. */
  #hang(b, late, parts, dt, say) {
    if (late < -0.1) return;
    if (b.state === 'flying') b.state = 'hanging', b.wait = 0;
    b.wait += dt;
    b.hint = b.wait > HINT;
    const touching = (part) => parts.filter((p) => p.part === part && reach(p, b) < (part === 'knee' || b.part === 'hands' ? 0.12 : 0.04));
    const right = b.part === 'hands' ? touching('hand').length === 2 : touching(b.part).length > 0;
    b.held = right ? b.held + dt : 0;
    if (b.held > HOLD || b.wait > HELP) {
      const helped = b.held <= HOLD;
      Object.assign(b, { state: 'saved', by: b.part, off: b.side || 1, helped });
      if (helped) this.helped++;
      return say(helped ? 'helped' : 'save', { by: b.part, x: b.x, y: b.y });
    }
    // A hand that goes along with the head is no mistake. One that stays on the ball by itself is.
    const other = b.part !== 'hand' && b.part !== 'hands' && touching('hand').length > 0;
    b.bad = other && !right ? b.bad + dt : 0;
    if (b.bad < WRONG || b.told) return;
    b.told = true;
    b.say = OOPS[b.part];
    this.wrong++;
    say('wrong');
  }
}
