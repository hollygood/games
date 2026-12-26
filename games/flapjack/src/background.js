// The scenery behind the towers. Each world brings its own pictures, this file moves them.
import { GROUND } from './flight.js';

const PART = 30;
const TILE = 2400;
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const css = (c) => `rgb(${c})`;

export class Background {
  constructor() {
    this.ready = new Map(); // pictures of each world already drawn at this size
  }

  /** Scenery is drawn once for each world and size, then reused. */
  show(world, scale) {
    if (scale !== this.scale) this.ready.clear();
    this.scale = scale;
    this.world = world;
    if (!this.ready.has(world.id)) {
      this.ready.set(world.id, {
        far: this.#tile(330, world.far),
        near: this.#tile(200, world.near),
        ground: this.#tile(160, (g) => world.ground(g, false)),
        hem: this.#tile(160, (g) => world.ground(g, true)),
        cloud: this.#tile(130, world.cloud, 330),
        sun: this.#tile(330, world.sun, 380),
      });
    }
    Object.assign(this, this.ready.get(world.id));
  }

  #tile(height, paint, width = TILE) {
    const c = document.createElement('canvas');
    c.width = Math.round(width * this.scale);
    c.height = Math.round(height * this.scale);
    const g = c.getContext('2d');
    g.scale(c.width / width, this.scale);
    g.lineJoin = g.lineCap = 'round';
    paint(g);
    return { c, width, height };
  }

  /** view: {left, right, top, bottom} in world units. x: distance flown. time: seconds flown. */
  draw(ctx, view, x, time, clock) {
    const DAY = this.world.day;
    const p = time / PART;
    const [a, b] = [DAY[Math.floor(p) % DAY.length], DAY[(Math.floor(p) + 1) % DAY.length]];
    const k = Math.max(0, ((p % 1) - 0.7) / 0.3);
    const w = view.right - view.left;
    const sky = ctx.createLinearGradient(0, view.top, 0, GROUND - 80);
    sky.addColorStop(0, css(mix(a.top, b.top, k)));
    sky.addColorStop(1, css(mix(a.low, b.low, k)));
    ctx.fillStyle = sky;
    ctx.fillRect(view.left, view.top, w, view.bottom - view.top);

    ctx.drawImage(this.sun.c, view.right - Math.min(470, w * 0.62) - x * 0.004 % 60, 40, 380, 330);
    for (let i = 0; i < 6; i++) {
      const span = w + 700;
      const drift = x * (0.04 + (i % 3) * 0.02) + clock * 6;
      const cx = view.right + 340 - ((((drift + i * 437) % span) + span) % span);
      const s = 0.55 + ((i * 5) % 4) * 0.17;
      ctx.drawImage(this.cloud.c, cx - 330, 60 + ((i * 173) % 330), 330 * s, 130 * s);
    }
    this.#repeat(ctx, this.far, view, x * 0.12, GROUND - 316);
    this.#repeat(ctx, this.near, view, x * 0.35, GROUND - 160);
    // One wash of light over everything behind the bird keeps the whole scene in the same hour.
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = css(mix(a.light, b.light, k));
    ctx.fillRect(view.left, view.top, w, view.bottom - view.top);
    ctx.globalCompositeOperation = 'source-over';
  }

  drawGround(ctx, view, x) {
    // Tall screens show more of the ground. The extra rows go down first, so the hem is only seen at the top.
    const row = 160;
    const rows = Math.ceil((view.bottom - GROUND + 6) / row);
    for (let i = rows - 1; i >= 0; i--) this.#repeat(ctx, i ? this.ground : this.hem, view, x, GROUND - 6 + i * row);
  }

  #repeat(ctx, tile, view, x, y) {
    let at = view.left - ((x + view.left) % tile.width);
    if (at > view.left) at -= tile.width;
    // A hair of overlap hides the seam between two copies.
    for (; at < view.right; at += tile.width) ctx.drawImage(tile.c, at, y, tile.width + 0.8, tile.height + 0.8);
  }
}

