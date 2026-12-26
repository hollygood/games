// Everything is drawn here. The look is a printed match poster: flat inks, sun rays, dots for the shadows, and a second
// colour printed a little to one side. The scene is 900 high; its middle is 0, so left is below 0.
// The player looks out from inside the goal, over the shoulders of the keeper.
import { BALL, SIDE } from './keeper.js';

const TAU = Math.PI * 2;
export const INK = '#16213a';
export const B = 150; // one body length on screen
const SHOULDERS = 498;
const HORIZON = 232;
const SPOT = { x: 0, y: 322 }; // where the ball lies before a shot
const LIME = '#e8ff3d'; // only for the place where the ball will come
export const at = (p) => ({ x: p.x * B, y: SHOULDERS - p.y * B });

// ---------- Small tools ----------
const ball = (c, x, y, rx, ry, color, turn = 0) => {
  c.beginPath(), c.ellipse(x, y, rx, ry, turn, 0, TAU);
  c.fillStyle = color, c.fill();
};
const poly = (c, points, color) => {
  c.beginPath();
  points.forEach((p) => c.lineTo(...p));
  c.closePath(), (c.fillStyle = color), c.fill();
};
const line = (c, points, color, width) => {
  c.beginPath();
  points.forEach((p) => c.lineTo(...p));
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = width, (c.strokeStyle = color), c.stroke();
};
const box = (c, x, y, w, h, r, color) => {
  c.beginPath(), c.roundRect(x, y, w, h, r);
  c.fillStyle = color, c.fill();
};
const curve = (c, x, y, r, from, to, color, width) => {
  c.beginPath(), c.arc(x, y, r, from * Math.PI, to * Math.PI);
  c.lineCap = 'round', (c.lineWidth = width), (c.strokeStyle = color), c.stroke();
};
const noise = (n) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
const mix = (a, b, s) => a + (b - a) * s;
/** Printer's dots that grow from one side to the other. size(u, v) is 0..1 for a place in the box. */
function dots(c, x, y, w, h, step, color, size) {
  c.fillStyle = color;
  c.beginPath();
  for (let j = 0, n = 0; j < h; j += step * 0.5, n++) {
    for (let i = n % 2 ? step / 2 : 0; i < w; i += step) {
      const r = size(i / w, j / h) * step * 0.52;
      if (r > 0.6) c.moveTo(x + i + r, y + j), c.arc(x + i, y + j, r, 0, TAU);
    }
  }
  c.fill();
}

// ---------- Heads. Each is about 100 wide, around (0, 0). c.ink draws the whole shape in one colour ----------
const eyes = (c, x, y, r = 8, shut = false) => {
  for (const s of [-1, 1]) {
    if (shut) curve(c, x * s, y + r * 0.4, r, 1.1, 1.9, INK, 5);
    else ball(c, x * s, y, r, r * 1.15, INK), ball(c, x * s + r * 0.3, y - r * 0.4, r * 0.33, r * 0.33, '#fff');
  }
};
const smile = (c, y, r = 10, happy = false) => {
  if (!happy) return curve(c, 0, y, r, 0.15, 0.85, INK, 4);
  c.beginPath(), c.arc(0, y, r * 1.2, 0, Math.PI), c.closePath(), (c.fillStyle = '#8d2740'), c.fill();
};
const HEADS = {
  dog(c, w, back, mood) {
    ball(c, 0, 0, 52, 48, w.fur);
    if (!back) ball(c, -20, -10, 24, 26, w.light), ball(c, 0, 20, 30, 22, w.light);
    for (const s of [-1, 1]) ball(c, 48 * s, 2, 17, 38, w.dark, -0.22 * s);
    if (back) return ball(c, 0, -36, 20, 10, w.dark);
    eyes(c, 19, -8, 8, mood === 'happy'), ball(c, 0, 9, 12, 9, INK), smile(c, 19, 11, mood === 'happy');
  },
  parrot(c, w, back, mood) {
    for (const [x, a] of [[-14, -0.5], [0, 0], [14, 0.5]]) ball(c, x, -56, 9, 24, x ? w.fur : '#ffd23f', a);
    ball(c, 0, 0, 50, 50, w.fur);
    if (back) return ball(c, 0, 22, 34, 20, w.dark);
    for (const s of [-1, 1]) ball(c, 21 * s, -4, 23, 25, w.light);
    eyes(c, 21, -5, 8, mood === 'happy');
    c.beginPath(), c.moveTo(-18, 2), c.quadraticCurveTo(0, -12, 18, 2), c.quadraticCurveTo(16, 26, 0, 40), c.quadraticCurveTo(-16, 26, -18, 2), (c.fillStyle = '#ffb21a'), c.fill();
    line(c, [[-11, 17], [11, 17]], '#c97a00', 4);
  },
  fox(c, w, back, mood) {
    for (const s of [-1, 1]) poly(c, [[10 * s, -36], [50 * s, -78], [56 * s, -8]], w.fur), poly(c, [[30 * s, -44], [48 * s, -70], [51 * s, -34]], w.dark);
    ball(c, 0, 0, 54, 45, w.fur);
    if (back) return;
    for (const s of [-1, 1]) poly(c, [[0, 44], [50 * s, 8], [22 * s, 2], [0, 14]], w.light);
    eyes(c, 21, -8, 8, mood === 'happy'), ball(c, 0, 16, 9, 7, INK), smile(c, 25, 8, mood === 'happy');
  },
  alien(c, w, back, mood) {
    for (const s of [-1, 1]) line(c, [[16 * s, -36], [28 * s, -74]], w.dark, 7), ball(c, 28 * s, -78, 11, 11, w.glove);
    ball(c, 0, -4, 57, 47, w.fur);
    if (back) return void [[-20, -14, 9], [16, 4, 12], [22, -26, 6]].forEach(([x, y, r]) => ball(c, x, y, r, r, w.dark));
    for (const x of [-32, 0, 32]) mood === 'happy' ? curve(c, x, -6, 11, 1.1, 1.9, INK, 5) : (ball(c, x, -10, 14, 16, '#fff'), ball(c, x, -8, 7, 9, INK));
    smile(c, 18, 13, mood === 'happy');
  },
  bull(c, w) {
    for (const s of [-1, 1]) c.beginPath(), c.moveTo(34 * s, -30), c.quadraticCurveTo(82 * s, -34, 74 * s, -78), c.quadraticCurveTo(58 * s, -50, 22 * s, -50), (c.fillStyle = '#fff3d8'), c.fill(), ball(c, 58 * s, -12, 20, 11, w.dark, 0.3 * s);
    ball(c, 0, 0, 48, 47, w.fur), ball(c, 0, 25, 38, 24, w.light);
    for (const s of [-1, 1]) ball(c, 14 * s, 22, 6, 7, w.dark), line(c, [[10 * s, -20], [30 * s, -27]], w.dark, 6);
    eyes(c, 19, -8), smile(c, 32, 9);
  },
  elephant(c, w) {
    for (const s of [-1, 1]) ball(c, 58 * s, -4, 38, 44, w.fur), ball(c, 60 * s, -2, 25, 31, w.light);
    ball(c, 0, -4, 46, 46, w.dark), ball(c, 0, -8, 46, 44, w.fur);
    eyes(c, 20, -10), line(c, [[0, 8], [0, 40], [14, 58]], w.dark, 28), line(c, [[0, 6], [0, 38], [14, 56]], w.fur, 23);
  },
  croc(c, w) {
    for (const s of [-1, 1]) ball(c, 24 * s, -38, 19, 19, w.fur), ball(c, 24 * s, -40, 12, 12, '#fff'), ball(c, 24 * s, -38, 6, 8, INK);
    ball(c, 0, -8, 48, 36, w.fur), box(c, -42, -8, 84, 58, 28, w.fur), box(c, -36, 24, 72, 22, 10, w.light);
    for (let i = -2; i <= 2; i++) poly(c, [[i * 14 - 6, 23], [i * 14 + 6, 23], [i * 14, 35]], '#fff');
    for (const s of [-1, 1]) ball(c, 12 * s, 2, 4, 5, w.dark);
  },
};

// ---------- The keeper ----------
/** Where an elbow is, for an arm that is not stretched out: always bent away from the body. */
function elbow(a, b, side, long) {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const d = Math.hypot(dx, dy) || 1;
  const out = Math.sqrt(Math.max(0, long * long - d * d)) / 2;
  const way = Math.sign(-dy * side) || 1;
  return [(a.x + b.x) / 2 + (-dy / d) * out * way, (a.y + b.y) / 2 + (dx / d) * out * way];
}
function limbs(c, j, w, { back = true, mood = 'smile', glow = '' }) {
  const p = {};
  for (const [name, v] of Object.entries(j)) p[name] = at(v);
  const xy = (q) => [q.x, q.y];
  const mid = (a, b, s = 0.5) => ({ x: mix(a.x, b.x, s), y: mix(a.y, b.y, s) });
  // Legs. The camera may not see them, then they simply stand there.
  for (const [s, side] of [['L', -1], ['R', 1]]) {
    const hip = p[`hip${s}`];
    const knee = p[`knee${s}`] ?? { x: hip.x + 10 * side, y: hip.y + 108 };
    const foot = p[`foot${s}`] ?? { x: knee.x + 4 * side, y: knee.y + 104 };
    line(c, [xy(hip), xy(knee), xy(foot)], w.fur, 40);
    line(c, [xy(mid(knee, foot, 0.45)), xy(foot)], w.shirt, 42); // socks
    line(c, [xy(hip), xy(mid(hip, knee, 0.62))], w.shorts, 56);
    ball(c, foot.x + 7 * side, foot.y + 14, 34, 19, INK);
    if (glow === 'knee') ball(c, knee.x, knee.y, 27, 27, LIME);
  }
  const [hl, hr, sl, sr] = [p.hipL, p.hipR, p.shL, p.shR];
  c.lineJoin = 'round';
  const shirt = [[sl.x + 4, sl.y], [sr.x - 4, sr.y], [hr.x + 8, hr.y + 6], [hl.x - 8, hl.y + 6]];
  c.beginPath(), shirt.forEach((q) => c.lineTo(...q)), c.closePath();
  c.fillStyle = c.strokeStyle = w.shirt, (c.lineWidth = 42), c.fill(), c.stroke();
  line(c, [[hl.x - 12, hl.y + 14], [hr.x + 12, hr.y + 14]], w.shorts, 34);
  const chest = mid(mid(sl, sr), mid(hl, hr), 0.42);
  if (back) {
    c.save(), c.translate(chest.x, chest.y), c.rotate(Math.atan2(sr.y - sl.y, sr.x - sl.x));
    c.font = '92px Bowlby, sans-serif', (c.textAlign = 'center'), (c.textBaseline = 'middle'), (c.fillStyle = w.shorts), c.fillText('1', 0, 6);
    c.restore();
  } else line(c, [[sl.x + 26, sl.y - 14], [chest.x, sl.y + 22], [sr.x - 26, sr.y - 14]], w.shorts, 12);
  // Head under the arms, so gloves are always in front
  c.save(), c.translate(...xy(p.head)), c.rotate(Math.max(-0.4, Math.min(0.4, (p.head.x - (sl.x + sr.x) / 2) / 160)));
  line(c, [[0, 30], [0, 62]], w.fur, 36), c.scale(1.08, 1.08);
  if (glow === 'head') ball(c, 0, -2, 70, 68, LIME);
  HEADS[w.kind](c, w, back, mood);
  c.restore();
  for (const [s, side] of [['L', -1], ['R', 1]]) {
    const sh = p[`sh${s}`];
    const hand = p[`hand${s}`] ?? { x: sh.x + 34 * side, y: sh.y + 124 };
    const bend = elbow(sh, hand, side, 168);
    line(c, [xy(sh), bend, xy(hand)], w.fur, 34);
    line(c, [xy(sh), [mix(sh.x, bend[0], 0.75), mix(sh.y, bend[1], 0.75)]], w.shirt, 44);
    c.save(), c.translate(...xy(hand)), c.rotate(Math.atan2(hand.y - bend[1], hand.x - bend[0]) + Math.PI / 2);
    if (glow === 'hand') ball(c, 0, -8, 52, 52, LIME);
    box(c, -24, 12, 48, 24, 8, INK), box(c, -29, -30, 58, 48, 18, w.glove);
    for (let i = 0; i < 4; i++) line(c, [[-21 + i * 14, -28], [-23 + i * 15.4, -44 + Math.abs(i - 1.5) * 4]], w.glove, 14);
    line(c, [[-side * 26, 0], [-side * 40, -16]], w.glove, 15);
    for (let i = 0; i < 3; i++) line(c, [[-14 + i * 14, -28], [-14 + i * 14, -12]], 'rgba(22,33,58,.3)', 4);
    c.restore();
  }
}
/** Pretends to be a canvas that has only one ink, for the second colour printed beside the first. */
const oneInk = (c, ink) => new Proxy(c, {
  get: (o, k) => (typeof o[k] === 'function' ? o[k].bind(o) : o[k]),
  set: (o, k, v) => ((o[k] = k === 'fillStyle' || k === 'strokeStyle' ? ink : v), true),
});
/** glow: which part should touch the ball in Body Ball. */
export function drawKeeper(c, w, joints, look = {}) {
  const feet = Math.max(...['L', 'R'].map((s) => at(joints[`foot${s}`] ?? { x: 0, y: -2.45 }).y));
  const x = at(joints.hipL).x / 2 + at(joints.hipR).x / 2;
  ball(c, x, Math.min(SHOULDERS + 2.55 * B, Math.max(feet + 26, SHOULDERS + 2.5 * B)), 128, 15, 'rgba(22,33,58,.3)');
  c.save(), c.translate(9, 8), limbs(oneInk(c, w.shade), joints, w, { ...look, glow: '' }), c.restore();
  limbs(c, joints, w, look);
}
export function drawBadge(c, w, size) {
  c.fillStyle = w.sky, c.fillRect(0, 0, size, size);
  c.save(), c.translate(size / 2, size / 2);
  for (let i = 0; i < 10; i++) c.rotate(TAU / 10), poly(c, [[0, 0], [size, -size * 0.17], [size, size * 0.17]], w.ray);
  c.restore(), dots(c, 0, size * 0.55, size, size * 0.45, 11, w.back[0], (u, v) => v);
  c.save(), c.translate(size / 2, size * 0.58), c.scale(size / 150, size / 150);
  c.save(), c.translate(5, 5), HEADS[w.kind](oneInk(c, w.shade), w, false), c.restore();
  HEADS[w.kind](c, w, false, 'smile'), c.restore();
}

// ---------- The other team ----------
/** t: seconds since the kick, below 0 while running up. */
export function drawRival(c, w, rival, { t, runup, clock, calm, sad = false, happy = false }) {
  const far = Math.min(1, Math.max(0, -t / Math.max(0.6, runup - 0.2)));
  const run = t < -0.12 ? 1 : 0;
  const x = SPOT.x - 34 - far * 190;
  const y = SPOT.y - 8 - far * 14;
  const swing = t > -0.16 && t < 0.35 ? Math.sin(((t + 0.16) / 0.51) * Math.PI) : 0;
  const step = calm ? 0 : Math.sin(clock * 15) * run;
  const hop = calm ? 0 : happy ? Math.abs(Math.sin(clock * 9)) * 16 : Math.abs(step) * 7;
  const color = w.id === 'park' ? '#5a4bd1' : w.id === 'beach' ? '#ff5f8a' : w.id === 'roof' ? '#24c1a8' : '#ffb02e';
  const paint = (g) => {
    line(g, [[-15, -52], [-18 - step * 12, -28], [-18 - step * 18, -4]], rival.fur, 17);
    line(g, [[15, -52], [22 + swing * 20 + step * 12, -30 - swing * 6], [22 + swing * 46 + step * 18, -4 - swing * 26]], rival.fur, 17);
    ball(g, -20 - step * 18, -2, 14, 8, INK), ball(g, 26 + swing * 48 + step * 18, -3 - swing * 28, 14, 8, INK);
    line(g, [[-14, -56], [14, -56]], '#fff', 24);
    const arms = happy ? -46 : sad ? 28 : 6;
    for (const s of [-1, 1]) line(g, [[24 * s, -98], [44 * s, -92 + arms * 0.5], [(happy ? 40 : sad ? 30 : 56) * s, -88 + arms + step * 12 * s]], rival.fur, 14);
    line(g, [[-15, -92], [15, -92]], color, 34), line(g, [[-12, -72], [12, -72]], color, 34), line(g, [[-24, -78], [24, -78]], '#fff', 8);
    g.save(), g.translate(0, -138 + (sad ? 6 : 0)), g.scale(0.62, 0.62), HEADS[rival.kind](g, rival), g.restore();
  };
  ball(c, x, y + 4, 52, 8, 'rgba(22,33,58,.28)');
  c.save(), c.translate(x, y - hop), c.scale(0.93, 0.93), c.save(), c.translate(4, 4), paint(oneInk(c, w.shade)), c.restore(), paint(c), c.restore();
}

// ---------- The ball ----------
const FLAT = 2.4; // how much smaller the ball is at the start
/** Where a ball is on screen: { x, y, s }. */
export function ballPlace(b, shot) {
  if (!b) return { ...SPOT, s: 0.32 };
  const to = at(b);
  if (b.state === 'saved') {
    const a = b.age;
    const s = 1 / (1 + a * 1.7);
    const side = b.off * (170 + Math.abs(b.x) * 60);
    return { x: to.x + side * a, y: to.y - 330 * a * s + 420 * a * a * s, s };
  }
  if (b.state === 'goal') return { x: to.x * (1 + b.age * 0.5), y: to.y + 80 * b.age + 500 * b.age ** 2, s: 1 + Math.min(0.55, b.age * 1.8) };
  const u = Math.max(0, Math.min(1, shot.t / shot.flight));
  const s = 1 / (1 + FLAT * (1 - u));
  const first = 1 / (1 + FLAT);
  const e = (s - first) / (1 - first);
  const high = Math.sin(u * Math.PI);
  return { x: mix(SPOT.x, to.x, e) + high * (shot.curve ?? 0) * 150, y: mix(SPOT.y, to.y, e) - high * 70, s: Math.max(0.32, s) };
}
export function drawBall(c, w, { x, y, s }, turn) {
  const r = BALL * B * 1.12 * s;
  c.save(), c.translate(x, y);
  ball(c, 5 * s + 2, 5 * s + 2, r + 2, r + 2, w.shade), ball(c, 0, 0, r, r, '#fff');
  c.beginPath(), c.arc(0, 0, r, 0, TAU), c.clip(), c.rotate(turn);
  const five = (px, py, q, a) => poly(c, Array.from({ length: 5 }, (_, i) => [px + Math.cos((i * TAU) / 5 + a) * q, py + Math.sin((i * TAU) / 5 + a) * q]), INK);
  five(0, 0, r * 0.38, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5;
    line(c, [[Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36], [Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72]], INK, r * 0.08);
    five(Math.cos(a) * r * 1.0, Math.sin(a) * r * 1.0, r * 0.34, a + Math.PI);
  }
  c.restore();
  c.beginPath(), c.arc(x, y, r, 0, TAU), (c.lineWidth = Math.max(2, 6 * s)), (c.strokeStyle = INK), c.stroke();
}
/** The ring that shows where the ball will come. It closes as the ball arrives. */
export function drawTarget(c, b, shot, clock, calm) {
  if (b.state !== 'flying' && b.state !== 'hanging') return;
  const p = at(b);
  const left = Math.max(0, 1 - shot.t / shot.flight);
  const r = BALL * B * 1.12 + 16;
  const beat = calm || b.state !== 'hanging' ? 0 : Math.sin(clock * 5) * 6;
  ball(c, p.x, p.y, r, r, 'rgba(232,255,61,.28)');
  for (const [color, width] of [[INK, 17], [LIME, 9]]) {
    c.beginPath(), c.arc(p.x, p.y, r + beat, 0, TAU), (c.lineWidth = width), (c.strokeStyle = color), c.stroke();
    if (left > 0.02) c.beginPath(), c.arc(p.x, p.y, r + left * 95, 0, TAU), (c.lineWidth = width * 0.55), c.stroke();
  }
}
/** A big arrow that points at (x, y), from the side of the middle. */
export function drawArrow(c, x, y, clock, calm) {
  const side = Math.sign(x) || 0;
  c.save(), c.translate(x - side * 92, y - (side ? 0 : -92)), c.rotate(side > 0 ? 0 : side < 0 ? Math.PI : -Math.PI / 2);
  c.translate(calm ? 0 : Math.sin(clock * 7) * 10 - 20, 0);
  const shape = [[-50, -17], [0, -17], [0, -42], [48, 0], [0, 42], [0, 17], [-50, 17]];
  c.lineJoin = 'round', c.beginPath(), shape.forEach((q) => c.lineTo(...q)), c.closePath();
  c.lineWidth = 16, (c.strokeStyle = INK), c.stroke(), (c.fillStyle = LIME), c.fill(), c.restore();
}
/** A comic star behind a ball that was stopped. */
export function drawPow(c, x, y, age, calm) {
  if (age > 0.45) return;
  const r = calm ? 105 : 70 + 130 * Math.min(1, age * 5);
  c.globalAlpha = Math.min(1, (0.45 - age) * 5);
  for (const [size, color] of [[r + 12, INK], [r, '#fff'], [r * 0.72, '#ffd23f']]) poly(c, Array.from({ length: 22 }, (_, i) => [x + Math.cos((i * TAU) / 22) * size * (i % 2 ? 0.66 : 1), y + Math.sin((i * TAU) / 22) * size * (i % 2 ? 0.66 : 1)]), color);
  c.globalAlpha = 1;
}
export function drawConfetti(c, view, t, w) {
  for (let i = 0; i < 90; i++) {
    const x = view.left + noise(i) * (view.right - view.left) + Math.sin(t * 2 + i) * 24;
    const y = view.top - 40 + ((noise(i + 50) * 900 + t * (190 + noise(i + 9) * 170)) % (view.bottom - view.top + 60));
    c.save(), c.translate(x, y), c.rotate(t * 3 + i), (c.fillStyle = [w.shirt, w.glove, '#fff', '#4fe3ff'][i % 4]), c.fillRect(-9, -5, 18, 10), c.restore();
  }
}

// ---------- The place ----------
const BACKS = {
  park(c, v, w) {
    for (let x = v.left - 40; x < v.right + 80; x += 96) {
      const n = Math.round(x / 96);
      ball(c, x, 128 + noise(n) * 26, 74, 66, w.back[n & 1 ? 0 : 1]);
    }
    dots(c, v.left, 90, v.right - v.left, 140, 14, w.back[1], (u, q) => q * 0.9);
  },
  beach(c, v, w) {
    c.fillStyle = w.back[0], c.fillRect(v.left, 96, v.right - v.left, 160);
    dots(c, v.left, 96, v.right - v.left, 130, 14, w.back[1], (u, q) => 1 - q);
    for (const x of [-520, 470]) {
      poly(c, [[x - 60, 98], [x + 60, 98], [x + 40, 122], [x - 40, 122]], '#fff'), poly(c, [[x - 4, 92], [x - 4, 10], [x + 58, 92]], '#ff5f8a'), poly(c, [[x - 12, 92], [x - 12, 26], [x - 48, 92]], '#fff');
    }
    for (const [x, d] of [[v.left + 60, 1], [v.right - 60, -1]]) {
      line(c, [[x, 330], [x + 14 * d, 180], [x + 44 * d, 40]], '#9b5f3c', 26);
      for (const a of [-2.9, -2.3, -0.9, -0.2, 0.4, 2.7]) ball(c, x + 44 * d + Math.cos(a) * 66, 38 + Math.sin(a) * 40, 74, 18, '#1f9e6b', a);
    }
  },
  roof(c, v, w) {
    for (let layer = 1; layer >= 0; layer--) for (let x = v.left - 30, n = layer * 40; x < v.right; n++) {
      const wide = 70 + noise(n) * 70;
      const top = (layer ? 30 : 100) + noise(n + 5) * 70;
      c.fillStyle = w.back[layer ? 0 : 1], c.fillRect(x, top, wide - 6, 260 - top);
      c.fillStyle = layer ? 'rgba(255,225,77,.35)' : '#ffe14d';
      for (let i = x + 14; i < x + wide - 24; i += 22) for (let j = top + 16; j < 210; j += 26) if (noise(i * 0.7 + j) > 0.45) c.fillRect(i, j, 10, 13);
      x += wide;
    }
  },
  moon(c, v, w) {
    for (let i = 0; i < 90; i++) ball(c, v.left + noise(i) * (v.right - v.left), v.top + noise(i + 99) * (230 - v.top), 1.5 + noise(i + 7) * 2.5, 1.5 + noise(i + 7) * 2.5, '#fff');
    ball(c, 420, 70, 74, 74, '#3f8fe0'), ball(c, 396, 50, 34, 22, '#63d08a', 0.4), ball(c, 448, 96, 28, 18, '#63d08a', -0.3);
    for (const [x, r] of [[-560, 95], [-330, 62], [230, 70], [640, 100]]) {
      ball(c, x, 236, r, r, w.back[0]), dots(c, x - r, 236 - r * 0.5, r * 2, r * 0.5, 12, w.back[1], (u, q) => q * (Math.abs(u - 0.5) < 0.42 ? 1 : 0));
      for (const d of [-0.4, 0, 0.4]) box(c, x + d * r - 8, 196, 16, 22, 8, '#ffd23f');
    }
  },
};
const FANS = ['#ff5a3c', '#ffd23f', '#fff6e8', '#4fa8e8', '#ff86ad', '#6fd07a'];
export function drawPlace(c, v, w) {
  const wide = v.right - v.left;
  c.fillStyle = w.sky, c.fillRect(v.left, v.top, wide, v.bottom - v.top);
  c.save(), c.translate(0, HORIZON);
  const long = Math.hypot(wide, HORIZON - v.top);
  for (let i = 0; i < 24; i += 2) {
    const [a, b] = [Math.PI + (i / 24) * Math.PI, Math.PI + ((i + 1) / 24) * Math.PI];
    poly(c, [[0, 0], [Math.cos(a) * long, Math.sin(a) * long], [Math.cos(b) * long, Math.sin(b) * long]], w.ray);
  }
  c.restore();
  BACKS[w.id](c, v, w);
  // The crowd leans on a long board
  for (let row = 0; row < 2; row++) for (let x = v.left + row * 21; x < v.right + 20; x += 42) {
    const n = Math.round(x) + row * 77;
    const y = 196 + row * 20 - noise(n) * 9;
    box(c, x - 18, y + 12, 36, 40, 14, FANS[Math.floor(noise(n + 3) * 6)]), ball(c, x, y, 13, 14, ['#f3c9a0', '#8a5a3c', '#c98a5a', '#f7dcc0', '#7be08a'][Math.floor(noise(n + 8) * (w.id === 'moon' ? 5 : 4))]);
  }
  c.fillStyle = w.shade, c.fillRect(v.left, HORIZON + 2, wide, 30);
  for (let x = v.left, i = 0; x < v.right; x += 130, i++) c.fillStyle = i % 2 ? w.shirt : w.glove, c.fillRect(x, HORIZON + 7, 122, 20);
  // The pitch: stripes that run away from the goal
  const [top, low] = [HORIZON + 32, v.bottom];
  c.fillStyle = w.grass[0], c.fillRect(v.left, top, wide, low - top);
  for (let i = -14; i < 14; i += 2) poly(c, [[i * 48, top], [(i + 1) * 48, top], [(i + 1) * 230, low], [i * 230, low]], w.grass[1]);
  dots(c, v.left, low - 330, wide, 330, 17, w.grass[1], (u, q) => q ** 1.4 * 0.9);
  if (w.id === 'moon') for (const [x, y, r] of [[-420, 420, 60], [380, 390, 44], [520, 640, 90], [-560, 700, 80]]) ball(c, x, y, r, r * 0.34, '#8f88c2'), ball(c, x + 5, y + 5, r * 0.8, r * 0.24, '#b9b4e2');
  const paint = (points, width) => line(c, points, w.line, width);
  paint([[-250, top + 26], [250, top + 26], [660, 760], [v.right + 400, 760]], 9), paint([[-250, top + 26], [-660, 760], [v.left - 400, 760]], 9);
  c.beginPath(), c.ellipse(0, SPOT.y + 10, 22, 6, 0, 0, TAU), (c.fillStyle = w.line), c.fill();
  c.fillStyle = w.line, c.fillRect(v.left, SHOULDERS + 2.5 * B, wide, 12);
}
/** The goal around the player. bulge: 1 when a ball has just gone in, { x, y } where. */
export function drawGoal(c, v, bulge, spot) {
  const side = Math.min(SIDE * B + 60, v.right - 22);
  const top = Math.max(v.top + 14, 124);
  const push = (x, y) => {
    if (bulge < 0.02) return [x, y];
    const [dx, dy] = [x - spot.x, y - spot.y];
    const pull = Math.exp(-(dx * dx + dy * dy) / 26000) * bulge * 0.45;
    return [x - dx * pull, y - dy * pull];
  };
  c.strokeStyle = 'rgba(255,255,255,.5)', (c.lineWidth = 3), c.beginPath();
  // The net at both sides, and everywhere for a moment when a ball goes in.
  const net = (from, to) => {
    for (let x = from; x <= to; x += 34) for (let y = top; y < v.bottom; y += 34) c.moveTo(...push(x, y)), c.lineTo(...push(x, y + 34));
    for (let y = top; y < v.bottom; y += 34) for (let x = from; x < to; x += 34) c.moveTo(...push(x, y)), c.lineTo(...push(x + 34, y));
  };
  net(-side - 34 * 12, -side), net(side, side + 34 * 12);
  c.stroke();
  if (bulge > 0.02) c.globalAlpha = Math.min(1, bulge * 1.5), c.beginPath(), net(-side, side), c.stroke(), (c.globalAlpha = 1);
  const frame = [[-side, SHOULDERS + 2.55 * B], [-side, top], [side, top], [side, SHOULDERS + 2.55 * B]];
  line(c, frame.map(([x, y]) => [x + 7, y + 7]), INK, 24), line(c, frame, '#fff', 22);
}
