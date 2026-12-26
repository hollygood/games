// The rules of the game. No drawing, no sound, no clock: everything here can be tested in Node.

export const MODES = {
  classic: { name: 'Classic', hearts: 5, seconds: Infinity, clouds: true, ramp: 80, blurb: '5 hearts. Drop nothing.' },
  rush: { name: 'Rush', hearts: Infinity, seconds: 60, clouds: true, ramp: 45, blurb: '60 seconds. Go wild.' },
  breeze: { name: 'Breeze', hearts: Infinity, seconds: 90, clouds: false, ramp: 120, blurb: '90 seconds. No storms.' },
};

export const RULES = {
  fruitPoints: 10,
  comboWindow: 0.32, // seconds allowed between two slices of one combo
  comboMin: 3,
  comboPoints: 10, // per fruit in the combo
  rushCloudCost: 50,
  goldSeconds: 7,
  frostSeconds: 5,
  frostSpeed: 0.45,
  heartEvery: 1000, // Classic: win back a heart at every multiple
};

export class Rules {
  constructor(modeId) {
    this.modeId = modeId;
    this.mode = MODES[modeId];
    this.score = 0;
    this.hearts = this.mode.hearts;
    this.timeLeft = this.mode.seconds;
    this.now = 0;
    this.gold = 0;
    this.frost = 0;
    this.combo = 0;
    this.lastSlice = -Infinity;
    this.sliced = 0;
    this.missed = 0;
    this.bestCombo = 0;
    this.over = false;
  }

  /** How fast the world runs: frost slows the fruit and the countdown together. */
  get speed() {
    return this.frost > 0 ? RULES.frostSpeed : 1;
  }

  #add(points, events) {
    const before = this.score;
    this.score = Math.max(0, this.score + points);
    const passed = Math.floor(this.score / RULES.heartEvery) > Math.floor(before / RULES.heartEvery);
    if (passed && this.hearts < this.mode.hearts) {
      this.hearts++;
      events.push({ type: 'heart-back' });
    }
  }

  #loseHeart(events) {
    if (this.hearts === Infinity) return;
    this.hearts--;
    events.push({ type: 'heart-lost' });
    if (this.hearts <= 0) this.#end(events);
  }

  #settleCombo(events) {
    const n = this.combo;
    this.combo = 0;
    if (n < RULES.comboMin) return;
    const points = n * RULES.comboPoints * (this.gold > 0 ? 2 : 1);
    this.bestCombo = Math.max(this.bestCombo, n);
    this.#add(points, events);
    events.push({ type: 'combo', count: n, points });
  }

  #end(events) {
    if (this.over) return;
    this.#settleCombo(events);
    this.over = true;
    events.push({ type: 'over' });
  }

  /** The blade touched something. kind: 'fruit' | 'gold' | 'frost' | 'cloud'. */
  slice(kind) {
    const events = [];
    if (this.over) return events;
    if (kind === 'cloud') {
      this.#settleCombo(events);
      const lost = this.modeId === 'rush' ? Math.min(this.score, RULES.rushCloudCost) : 0;
      if (lost) this.#add(-lost, events);
      events.push({ type: 'zap', points: -lost });
      this.#loseHeart(events);
      return events;
    }
    if (this.now - this.lastSlice > RULES.comboWindow) this.#settleCombo(events);
    this.lastSlice = this.now;
    this.combo++;
    this.sliced++;
    if (kind === 'gold') this.gold = RULES.goldSeconds;
    if (kind === 'frost') this.frost = RULES.frostSeconds;
    const points = RULES.fruitPoints * (this.gold > 0 ? 2 : 1);
    this.#add(points, events);
    events.push({ type: 'slice', kind, points, combo: this.combo });
    return events;
  }

  /** Something fell off the bottom without being sliced. Only plain fruit costs a heart. */
  miss(kind) {
    const events = [];
    if (this.over || kind !== 'fruit') return events;
    this.missed++;
    events.push({ type: 'miss' });
    this.#loseHeart(events);
    return events;
  }

  /** dt: real seconds since the last call. */
  tick(dt) {
    const events = [];
    if (this.over) return events;
    this.now += dt;
    this.timeLeft = Math.max(0, this.timeLeft - dt * this.speed);
    if (this.combo && this.now - this.lastSlice > RULES.comboWindow) this.#settleCombo(events);
    this.gold = Math.max(0, this.gold - dt);
    this.frost = Math.max(0, this.frost - dt);
    if (this.timeLeft <= 0) this.#end(events);
    return events;
  }
}
