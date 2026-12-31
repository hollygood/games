// What flies about: bursting bubbles, falling ones, sparks. Only for the eyes, it changes no rule.
import { COLORS, LEAD } from './art.js';

const TAU = Math.PI * 2;
const lightOf = (b) => (b.c === undefined ? '#fff6cf' : COLORS[b.c].light);

export class Effects {
  constructor({ calm = false } = {}) {
    this.calm = calm;
    this.list = [];
  }
  clear() {
    this.list = [];
  }
  #add(kind, x, y, life, more = {}) {
    if (this.list.length < 260) this.list.push({ kind, x, y, vx: 0, vy: 0, t: 0, life, ...more });
  }
  #shards(x, y, color, count, speed = 330, t = 0) {
    if (this.calm) return;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + Math.random();
      const v = speed * (0.5 + Math.random() * 0.7);
      this.#add('shard', x + Math.cos(a) * 18, y + Math.sin(a) * 18, 0.5, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, color, turn: a, spin: (Math.random() - 0.5) * 14, size: 7 + Math.random() * 8, t });
    }
  }
  /** One after the other, starting where the shot landed. */
  pop(list) {
    for (const b of list) {
      const wait = -b.far * 0.05;
      this.#add('hold', b.x, b.y, 0, { ball: b, t: wait });
      this.#add('ring', b.x, b.y, 0.32, { color: lightOf(b), t: wait });
      this.#shards(b.x, b.y, lightOf(b), 6, 330, wait);
    }
  }
  fall(list) {
    for (const b of list) this.#add('fall', b.x, b.y, 0.95, { ball: b, vx: (Math.random() - 0.5) * 130, vy: -120 - Math.random() * 90, t: -b.far * 0.02 });
  }
  flash(list) {
    for (const b of list) this.#add('flash', b.x, b.y, 0.45), this.#shards(b.x, b.y, '#ffb63d', 12, 560);
  }
  melt(list) {
    for (const b of list) this.#shards(b.x, b.y, '#e2f8ff', 7, 240);
  }
  free(x, y) {
    this.#add('ring', x, y, 0.45, { color: '#ffffff' });
    this.#shards(x, y, '#ffe68a', 10, 300);
  }
  drift(x, y, c) {
    this.#add('drift', x, y, 2.6, { ball: { c }, vx: (Math.random() - 0.5) * 240, vy: -320 });
  }
  /** Coloured panes come down when somebody wins. */
  rain({ left, right, top }) {
    if (this.calm) return;
    for (let i = 0; i < 70; i++) this.#add('pane', left + Math.random() * (right - left), top - Math.random() * 300, 5, { vx: (Math.random() - 0.5) * 70, vy: 230 + Math.random() * 180, color: COLORS[i % 5].light, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 6, size: 12 + Math.random() * 12 });
  }

  update(dt) {
    for (const p of this.list) {
      p.t += dt;
      if (p.t < 0) continue;
      p.x += p.vx * dt, (p.y += p.vy * dt);
      if (p.kind === 'fall') p.vy += 1500 * dt;
      if (p.spin) p.turn += p.spin * dt;
    }
    this.list = this.list.filter((p) => p.t < p.life);
  }
  draw(c, stamps) {
    for (const p of this.list) {
      const u = Math.max(0, p.t / p.life);
      if (p.t < 0) {
        if (p.kind === 'hold' || p.kind === 'fall') stamps.draw(c, p.ball, p.x, p.y);
        continue;
      }
      if (p.kind === 'fall' || p.kind === 'drift') {
        c.globalAlpha = Math.min(1, (1 - u) * 4), stamps.draw(c, p.ball, p.x, p.y, p.kind === 'drift' ? 0.75 : 1);
      } else if (p.kind === 'ring' || p.kind === 'flash') {
        c.globalAlpha = 1 - u;
        c.beginPath(), c.arc(p.x, p.y, p.kind === 'flash' ? 40 + u * 110 : 36 + u * 26, 0, TAU);
        c.lineWidth = (p.kind === 'flash' ? 34 : 11) * (1 - u) + 1, (c.strokeStyle = p.color ?? '#ffd98a'), c.stroke();
      } else if (p.kind === 'shard' || p.kind === 'pane') {
        c.save(), (c.globalAlpha = p.kind === 'pane' ? 0.95 : 1 - u * u), c.translate(p.x, p.y), c.rotate(p.turn);
        c.beginPath(), c.moveTo(-p.size, -p.size * 0.5), c.lineTo(p.size * 0.8, -p.size * 0.7), c.lineTo(p.size * 0.2, p.size), c.closePath();
        c.fillStyle = p.color, c.fill(), (c.lineWidth = 2.5), (c.strokeStyle = LEAD), c.stroke(), c.restore();
      }
      c.globalAlpha = 1;
    }
  }
}
