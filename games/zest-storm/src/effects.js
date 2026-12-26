import { LOOKS, RADIUS, drawHalf } from './art.js';
import { GRAVITY } from './spawner.js';

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);

/** Everything that happens after a slice: halves, juice, stains, words and lightning. */
export class Effects {
  constructor({ calm = false } = {}) {
    this.calm = calm; // the player asked their computer for less motion
    this.clear();
  }
  clear() {
    this.halves = [];
    this.drops = [];
    this.stains = [];
    this.words = [];
    this.bolts = [];
    this.shake = 0;
    this.flash = 0;
  }

  /** item: { look, x, y, vx, vy, angle }, dir: angle of the stroke. */
  cut(item, dir, speed) {
    const { look, x, y, vx, vy, angle } = item;
    const { juice } = LOOKS[look];
    const push = 95 + Math.min(150, speed * 0.03);
    // Point the cut so that "below" is really below on screen.
    const flat = Math.cos(dir) < 0 ? dir + Math.PI : dir;
    for (const side of [1, -1]) {
      this.halves.push({
        look, side, x, y,
        angle: flat,
        cut: flat - angle,
        tilt: 0.12,
        vx: vx * 0.6 - Math.sin(flat) * push * side,
        vy: vy * 0.35 + Math.cos(flat) * push * side - 60,
        spin: side * rand(0.7, 1.9),
      });
    }
    const n = this.calm ? 8 : 20;
    for (let i = 0; i < n; i++) {
      const t = dir + rand(-0.6, 0.6) + (Math.random() < 0.3 ? Math.PI : 0);
      const v = rand(120, 620);
      this.drops.push({ x, y, vx: Math.cos(t) * v + vx * 0.4, vy: Math.sin(t) * v - 90, r: rand(3, 11), color: juice, life: rand(0.45, 0.95) });
    }
    if (this.stains.length > 15) this.stains.shift();
    const blobs = Array.from({ length: 11 }, (_, i) => {
      const t = (i / 11) * TAU + rand(-0.25, 0.25);
      const d = i % 2 ? rand(38, 100) : rand(8, 36);
      return { x: Math.cos(t) * d, y: Math.sin(t) * d, r: i % 2 ? rand(4, 13) : rand(20, 34) };
    });
    this.stains.push({ x, y, blobs, color: juice, life: 1 });
  }

  zap(x, y) {
    this.shake = this.calm ? 0 : 1;
    this.flash = this.calm ? 0.12 : 0.32;
    for (let k = 0; k < 5; k++) {
      const t = rand(0, TAU);
      const pts = [{ x, y }];
      for (let i = 1; i <= 7; i++) pts.push({ x: x + Math.cos(t) * i * 62 + rand(-34, 34), y: y + Math.sin(t) * i * 62 + rand(-34, 34) });
      this.bolts.push({ pts, life: rand(0.25, 0.45) });
    }
    for (let i = 0; i < 24; i++) {
      const t = rand(0, TAU), v = rand(80, 420);
      this.drops.push({ x, y, vx: Math.cos(t) * v, vy: Math.sin(t) * v, r: rand(6, 20), color: i % 3 ? '#4a5268' : '#ffe45c', life: rand(0.4, 0.9) });
    }
  }

  word(text, x, y, { color = '#fff6da', size = 44, life = 0.9 } = {}) {
    this.words.push({ text, x, y, color, size, life, full: life });
  }

  /** dt: seconds of world time, so frost slows the juice too. */
  update(dt) {
    for (const h of this.halves) {
      h.vy += GRAVITY * 1.25 * dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.angle += h.spin * dt;
      h.tilt = Math.min(0.55, h.tilt + dt * 1.5);
    }
    for (const d of this.drops) {
      d.vy += GRAVITY * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt;
    }
    for (const s of this.stains) s.life -= dt / 3;
    for (const w of this.words) {
      w.life -= dt;
      w.y -= 55 * dt;
    }
    for (const b of this.bolts) b.life -= dt;
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.flash = Math.max(0, this.flash - dt * 1.1);
    this.halves = this.halves.filter((h) => h.y < 1000 + RADIUS * 2);
    for (const k of ['drops', 'stains', 'words', 'bolts']) this[k] = this[k].filter((e) => e.life > 0);
  }

  drawStains(ctx) {
    for (const s of this.stains) {
      ctx.globalAlpha = Math.min(1, s.life * 1.4) * 0.34;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      for (const b of s.blobs) {
        ctx.moveTo(s.x + b.x + b.r, s.y + b.y);
        ctx.arc(s.x + b.x, s.y + b.y, b.r, 0, TAU);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  drawHalves(ctx) {
    for (const h of this.halves) drawHalf(ctx, h);
  }
  drawTop(ctx) {
    for (const d of this.drops) {
      ctx.globalAlpha = Math.min(1, d.life * 3);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, TAU);
      ctx.fill();
    }
    ctx.lineJoin = 'round';
    for (const b of this.bolts) {
      ctx.globalAlpha = Math.min(1, b.life * 4);
      for (const [width, color] of [[14, 'rgba(255,228,92,.45)'], [4, '#fffbe0']]) {
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.beginPath();
        for (const p of b.pts) ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  drawWords(ctx) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const w of this.words) {
      const age = w.full - w.life;
      const pop = this.calm ? 1 : 1 + 0.45 * Math.max(0, 1 - age * 7);
      ctx.globalAlpha = Math.min(1, w.life * 3);
      ctx.font = `${w.size * pop}px "Lilita One", sans-serif`;
      ctx.lineWidth = w.size * 0.2;
      ctx.strokeStyle = '#0b2530';
      ctx.strokeText(w.text, w.x, w.y);
      ctx.fillStyle = w.color;
      ctx.fillText(w.text, w.x, w.y);
    }
    ctx.globalAlpha = 1;
  }
}
