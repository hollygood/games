// Short-lived things on top of the game: feathers, crumbs, confetti and words.
import { INK, star } from './art.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const spread = (n) => (Math.random() - 0.5) * 2 * n;

export class Effects {
  constructor({ calm = false } = {}) {
    this.calm = calm;
    this.bits = [];
    this.words = [];
    this.shake = 0;
    this.colors = {};
  }
  clear() {
    this.bits = [];
    this.words = [];
  }
  #burst(n, make) {
    for (let i = 0; i < (this.calm ? Math.ceil(n / 3) : n); i++) this.bits.push({ age: 0, spin: spread(6), angle: Math.random() * 6, fall: 500, ...make(i) });
  }
  puff(x, y) {
    this.#burst(6, () => ({ kind: 'puff', x: x + spread(24), y: y + 40, vx: spread(90) - 60, vy: 130 + Math.random() * 90, fall: -120, life: 0.45, r: 9 + Math.random() * 8, color: this.colors.puff }));
  }
  dust(x, y) {
    this.#burst(6, () => ({ kind: 'puff', x: x + spread(30), y, vx: spread(130), vy: -30 - Math.random() * 40, fall: 40, life: 0.4, r: 7 + Math.random() * 6, color: this.colors.dust }));
  }
  crumbs(x, y) {
    this.shake = this.calm ? 0 : 0.35;
    this.#burst(18, () => ({ kind: 'crumb', x, y, vx: spread(360), vy: -420 * Math.random() - 60, fall: 1100, life: 0.9, r: 5 + Math.random() * 7, color: pick(this.colors.crumbs) }));
  }
  juice(x, y) {
    this.#burst(10, () => ({ kind: 'crumb', x, y, vx: spread(260), vy: spread(260) - 60, fall: 500, life: 0.5, r: 4 + Math.random() * 6, color: pick(this.colors.juice) }));
  }
  stars(x, y, n = 8) {
    this.#burst(n, (i) => {
      const a = (i / n) * Math.PI * 2;
      return { kind: 'star', x, y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, fall: 240, life: 0.75, r: 12, color: pick(['#ffd84d', '#fff3a6', '#ffffff']) };
    });
  }
  confetti(view) {
    this.#burst(60, () => ({ kind: 'paper', x: view.left + Math.random() * (view.right - view.left), y: view.top - Math.random() * 300, vx: spread(60), vy: 180 + Math.random() * 160, fall: 40, life: 4, r: 9 + Math.random() * 6, color: pick(['#ee3b53', '#ffd84d', '#3aa5e6', '#58bb84', '#ffffff']) }));
  }
  word(text, x, y, { size = 60, life = 1, color = '#ffffff' } = {}) {
    this.words.push({ text, x, y, size, life, color, age: 0 });
  }
  update(dt) {
    this.shake = Math.max(0, this.shake - dt);
    for (const b of this.bits) {
      b.age += dt;
      b.vy += b.fall * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.spin * dt;
    }
    this.bits = this.bits.filter((b) => b.age < b.life);
    for (const w of this.words) w.age += dt;
    this.words = this.words.filter((w) => w.age < w.life);
  }
  draw(ctx) {
    for (const b of this.bits) {
      const k = 1 - b.age / b.life;
      ctx.globalAlpha = Math.min(1, k * 2) * (b.kind === 'puff' ? 0.75 : 1);
      if (b.kind === 'star') star(ctx, b.x, b.y, b.r * (0.5 + k * 0.5), b.color);
      else {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        if (b.kind === 'paper') {
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.angle);
          ctx.fillRect(-b.r / 2, -b.r / 2, b.r, b.r * Math.abs(Math.cos(b.angle * 2)));
          ctx.restore();
        } else {
          ctx.arc(b.x, b.y, b.kind === 'puff' ? b.r * (1.6 - k * 0.6) : b.r * k, 0, 7);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  drawWords(ctx) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const w of this.words) {
      const p = w.age / w.life;
      const pop = this.calm ? 1 : Math.min(1, 0.4 + w.age * 6);
      ctx.globalAlpha = Math.min(1, (1 - p) * 3);
      ctx.font = `${w.size * pop}px "Titan One", sans-serif`;
      ctx.lineWidth = w.size * 0.22;
      ctx.strokeStyle = INK;
      const y = w.y - p * 60;
      ctx.strokeText(w.text, w.x, y);
      ctx.fillStyle = w.color;
      ctx.fillText(w.text, w.x, y);
    }
    ctx.globalAlpha = 1;
  }
}
