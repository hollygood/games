// The rules, with no drawing or camera in them. Times are in seconds.
export const MODES = {
  sneak: {
    name: 'Sneaky Steps', blurb: 'Tiptoe, then freeze!',
    pots: 3, hearts: Infinity, walk: 12, sleep: [4, 7], stir: 1.4, awake: [2.2, 3.4], grace: 0.7, back: 0.25, faster: 0.15, fakes: 0,
  },
  disguise: {
    name: 'Silly Disguise', blurb: 'Be a tree when the bear looks!',
    pots: 3, hearts: Infinity, walk: 11, sleep: [4, 6], stir: 3, awake: [2, 2.8], grace: 0.8, back: 0.2, faster: 0.1, fakes: 0, poses: ['tree', 'scarecrow', 'signpost'],
  },
  tricky: {
    name: 'Tricky Bear', blurb: 'It plays tricks! You have 3 hearts.',
    pots: 10, hearts: 3, walk: 10, sleep: [1.8, 5.5], stir: 1, awake: [1.2, 4], grace: 0.7, back: 0.25, faster: 0.04, fakes: 0.3,
  },
};
const FIRST_SLEEP = 5;
const CARRY = 1.8;
const GRUMPY = 1.8;
const SLIP = 0.35; // a disguise may be lost for this long before the bear notices

/**
 * bear: 'asleep' -> 'stirring' -> 'awake' -> 'asleep'. Being seen makes it 'grumpy' for a moment. In Tricky
 * Bear some stirs come to nothing. 'carrying' means a treat is on its way home, and the bear sleeps through that.
 */
export class Sneak {
  constructor(modeId, rand = Math.random) {
    const mode = MODES[modeId];
    Object.assign(this, { modeId, mode, rand, hearts: mode.hearts, pots: 0, place: 0, time: 0, caught: 0, frozen: 0, walking: false, pose: null, over: false, slipped: 0 });
    this.#go('asleep', FIRST_SLEEP);
  }

  #go(bear, seconds) {
    Object.assign(this, { bear, left: seconds, since: 0 });
  }
  #between([a, b]) {
    return a + (b - a) * this.rand();
  }
  #sleep() {
    this.pose = null;
    this.#go('asleep', this.#between(this.mode.sleep) * (1 - this.pots * this.mode.faster));
  }
  #stir() {
    this.fake = this.rand() < this.mode.fakes;
    const others = this.mode.poses?.filter((p) => p !== this.lastPose);
    if (others) this.pose = this.lastPose = others[Math.min(others.length - 1, Math.floor(this.rand() * others.length))];
    this.#go('stirring', this.mode.stir);
  }

  /** After a pause the bear always starts asleep, because nobody can carry on standing still. */
  settle() {
    if (this.bear !== 'carrying') this.#go('asleep', 2.5);
    this.pose = null;
  }

  /** 1 to 3 stars, for the modes that cannot be lost. */
  get stars() {
    return this.caught === 0 ? 3 : this.caught <= 2 ? 2 : 1;
  }

  /**
   * step: 0..1, how busily the player tiptoes. wiggle: they move too much for a statue. posed: they are in
   * this.pose. Returns what happened: honey, won, stir, awake, safe, fooled, caught, lost.
   */
  update(dt, { step, wiggle, posed = true }) {
    if (this.over) return [];
    const events = [];
    this.time += dt;
    this.left -= dt;
    this.since += dt;
    this.walking = step > 0 && (this.bear === 'asleep' || this.bear === 'stirring');
    if (this.walking) this.place += (dt / this.mode.walk) * (0.6 + 0.4 * step);

    if (this.bear === 'carrying') this.place = Math.max(0, this.left / CARRY);
    else if (this.place >= 1) return this.#take(events);
    else if (this.bear === 'awake') {
      this.slipped = this.pose && !posed ? this.slipped + dt : 0;
      const noPose = this.slipped > SLIP;
      if (this.since > this.mode.grace && (wiggle || noPose)) return this.#seen(noPose ? 'pose' : 'wiggle', events);
    }
    if (this.left > 0) return events;
    if (this.bear === 'asleep') {
      this.#stir();
      events.push('stir');
    } else if (this.bear === 'stirring' && !this.fake) {
      this.slipped = 0;
      this.#go('awake', this.#between(this.mode.awake));
      events.push('awake');
    } else {
      if (this.bear === 'awake') {
        this.frozen++;
        events.push('safe');
      } else if (this.bear === 'stirring') events.push('fooled');
      else if (this.bear === 'carrying') this.place = 0;
      this.#sleep();
    }
    return events;
  }

  #take(events) {
    this.pots++;
    this.place = 1;
    this.walking = false;
    this.pose = null;
    events.push('honey');
    if (this.pots === this.mode.pots) {
      this.over = true;
      events.push('won');
    } else this.#go('carrying', CARRY);
    return events;
  }

  #seen(why, events) {
    this.why = why;
    this.caught++;
    this.hearts--;
    this.place = Math.max(0, this.place - this.mode.back);
    this.#go('grumpy', GRUMPY);
    events.push('caught');
    if (this.hearts <= 0) {
      this.over = true;
      events.push('lost');
    }
    return events;
  }
}
