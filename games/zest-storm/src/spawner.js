// Decides what is thrown, when and where. World units: the screen is always 1000 tall.
export const GRAVITY = 760;
export const FLOOR = 1110;

export const FRUIT = ['watermelon', 'orange', 'lime', 'kiwi', 'apple', 'plum', 'dragonfruit', 'coconut', 'peach'];

const lerp = (a, b, t) => a + (b - a) * t;

export class Spawner {
  constructor(mode, rng = Math.random) {
    Object.assign(this, { mode, rng, time: 0, wait: 0.5, queue: [], waves: 0, sinceTreat: 0 });
  }

  /** 0 at the start of a game, 1 once it is as hard as it gets. */
  get level() {
    return Math.min(1, this.time / this.mode.ramp);
  }

  /** Returns the things to launch now. width: the world width. */
  update(dt, width) {
    this.time += dt;
    this.wait -= dt;
    if (this.wait <= 0 && !this.queue.length) this.#wave(width);
    const ready = [];
    this.queue = this.queue.filter((q) => {
      q.delay -= dt;
      if (q.delay <= 0) ready.push(q);
      return q.delay > 0;
    });
    return ready;
  }

  #wave(width) {
    const { rng, level } = this;
    this.waves++;
    this.sinceTreat++;
    const lanes = Math.max(3, Math.min(7, Math.floor(width / 210)));
    const most = Math.min(lanes - 1, Math.round(lerp(2, 5, level)));
    const fruit = 1 + Math.floor(rng() * most);
    const kinds = Array.from({ length: fruit }, () => 'fruit');

    if (this.sinceTreat >= 6 && rng() < 0.4) {
      kinds[0] = rng() < 0.5 ? 'gold' : 'frost';
      this.sinceTreat = 0;
    }
    // The first waves are always safe, so a new player can find the range of their arm.
    if (this.mode.clouds && this.waves > 3 && rng() < lerp(0.25, 0.6, level)) {
      kinds.push('cloud');
      if (level > 0.7 && kinds.length < lanes && rng() < 0.35) kinds.push('cloud');
    }

    // One lane each, so a cloud never leaves the ground on top of a fruit.
    const order = Array.from({ length: lanes }, (_, i) => i);
    for (let i = lanes - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const together = rng() < 0.55;
    kinds.forEach((kind, i) => {
      this.queue.push(this.#launch(kind, order[i], lanes, width, together ? i * 0.07 : i * 0.32));
    });
    this.wait = lerp(1.9, 1.15, level) + (together ? 0 : kinds.length * 0.2);
  }

  #launch(kind, lane, lanes, width, delay) {
    const { rng } = this;
    const margin = Math.min(150, width * 0.14);
    const x = margin + ((lane + 0.5) / lanes) * (width - margin * 2);
    const peak = 170 + rng() * 250;
    const vy = -Math.sqrt(2 * GRAVITY * (FLOOR - peak));
    const airtime = (-2 * vy) / GRAVITY;
    const drift = (width / 2 - x) * rng() * 0.7 + (rng() - 0.5) * 90;
    return {
      kind,
      look: kind === 'fruit' ? FRUIT[Math.floor(rng() * FRUIT.length)] : kind,
      x,
      y: FLOOR,
      vx: drift / airtime,
      vy,
      spin: (rng() - 0.5) * 4,
      delay,
    };
  }
}
