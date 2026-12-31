// Everything is drawn here. The look is a stained glass window: panes of coloured light in dark lead.
// The picture is 900 high; its middle is 0, so left is below 0.
import { R } from './cluster.js';
import { FROM, HUB, LINE, SIDE } from './game.js';

const TAU = Math.PI * 2;
export const LEAD = '#171126';
const HONEY = '#ffd44f'; // only for what to do now
export const COLORS = [
  { name: 'heart', c: '#e8364f', light: '#ff8c8f', dark: '#9a1238' },
  { name: 'star', c: '#ffb81f', light: '#ffe68a', dark: '#c26a00' },
  { name: 'drop', c: '#2f86e8', light: '#93d0ff', dark: '#1a3fa0' },
  { name: 'leaf', c: '#37ab4d', light: '#a8ec84', dark: '#0f6238' },
  { name: 'moon', c: '#9353dd', light: '#d8b0ff', dark: '#54219c' },
];

// ---------- Small tools ----------
const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, s) => {
  const [p, q] = [rgb(a), rgb(b)];
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * s).toString(16).padStart(2, '0')).join('')}`;
};
const shade = (hex, s) => mix(hex, s < 0 ? '#0b0820' : '#ffffff', Math.min(1, Math.abs(s)));
const blend = (list, u) => {
  const at = Math.max(0, Math.min(0.9999, u)) * (list.length - 1);
  return mix(list[Math.floor(at)], list[Math.floor(at) + 1], at % 1);
};
const oval = (c, x, y, rx, ry, color, turn = 0) => {
  c.beginPath(), c.ellipse(x, y, rx, ry, turn, 0, TAU), (c.fillStyle = color), c.fill();
};
const line = (c, points, color, width) => {
  c.beginPath(), points.forEach((p) => c.lineTo(...p));
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = width, (c.strokeStyle = color), c.stroke();
};
/** A pane of glass: a path in one colour with lead around it. */
const glass = (c, path, color, width = 6) => {
  c.fillStyle = color, c.fill(path);
  c.lineJoin = c.lineCap = 'round';
  c.lineWidth = width, (c.strokeStyle = LEAD), c.stroke(path);
};
const shape = (build) => {
  const p = new Path2D();
  build(p);
  return p;
};
const round = (x, y, rx, ry = rx, turn = 0) => shape((p) => p.ellipse(x, y, rx, ry, turn, 0, TAU));
const poly = (points) => shape((p) => (points.forEach((q) => p.lineTo(...q)), p.closePath()));

/** Fills a path with small panes. color(x, y, random) gives the colour of each. */
function panes(c, path, { left, right, top, bottom }, size, color, seed, lead = 2.6) {
  const random = dice(seed);
  const [cols, rows] = [Math.ceil((right - left) / size) + 2, Math.ceil((bottom - top) / size) + 2];
  const at = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 1 }, (_, i) => [left + (i - 1 + (j % 2) * 0.4 + (random() - 0.5) * 0.62) * size, top + (j - 1 + (random() - 0.5) * 0.62) * size]));
  c.save(), c.clip(path);
  c.lineJoin = 'round', (c.lineWidth = lead), (c.strokeStyle = LEAD);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const [a, b, d, e] = [at[j][i], at[j][i + 1], at[j + 1][i + 1], at[j + 1][i]];
      for (const piece of random() < 0.4 ? [[a, b, d], [a, d, e]] : [[a, b, d, e]]) {
        const [x, y] = [0, 1].map((n) => piece.reduce((s, p) => s + p[n], 0) / piece.length);
        const p = poly(piece);
        c.fillStyle = color(x, y, random), c.fill(p), c.stroke(p);
      }
    }
  }
  c.restore();
}

// ---------- The places ----------
const PROPS = {
  reeds(c, w, s, seed) {
    const random = dice(seed);
    for (let i = 0; i < 6; i++) {
      const [x, h, b] = [(i - 2.5) * 34, 260 + random() * 260, (random() - 0.4) * 90];
      glass(c, shape((p) => (p.moveTo(x - 13, 0), p.quadraticCurveTo(x - 10, -h * 0.6, x + b, -h), p.quadraticCurveTo(x + 16, -h * 0.5, x + 14, 0), p.closePath())), i % 2 ? w.extra[0] : w.extra[1], 5);
      if (i % 3 === 1) line(c, [[x + 30, 0], [x + 34, -h * 0.8]], LEAD, 9), line(c, [[x + 30, 0], [x + 34, -h * 0.8]], w.extra[1], 4), glass(c, round(x + 34, -h * 0.8 - 40, 15, 46), w.extra[2], 5);
    }
  },
  pots(c, w) {
    glass(c, shape((p) => (p.moveTo(92, -120), p.bezierCurveTo(190, -130, 160, -10, 84, -34))), 'rgba(0,0,0,0)', 26);
    line(c, [[96, -118], [140, -112], [146, -74], [120, -44], [88, -38]], w.extra[2], 14);
    glass(c, poly([[-84, -60], [-176, -146], [-150, -160], [-70, -116]]), shade(w.extra[0], -0.08));
    glass(c, round(0, -84, 104, 88), w.extra[0]);
    glass(c, shape((p) => (p.moveTo(-104, -92), p.quadraticCurveTo(0, -56, 104, -92), p.quadraticCurveTo(100, -40, 84, -30), p.quadraticCurveTo(0, 0, -84, -30), p.closePath())), w.extra[1], 5);
    for (const x of [-48, 0, 48]) glass(c, round(x, -116 + Math.abs(x) * 0.12, 13), w.extra[2], 4);
    glass(c, shape((p) => (p.moveTo(-54, -160), p.quadraticCurveTo(0, -200, 54, -160), p.closePath())), w.extra[1], 5), glass(c, round(0, -194, 14), w.extra[2], 5);
    glass(c, shape((p) => (p.moveTo(-206, -58), p.lineTo(-118, -58), p.quadraticCurveTo(-122, 0, -162, 0), p.quadraticCurveTo(-202, 0, -206, -58))), w.extra[2], 5);
  },
  lanterns(c, w, s, seed) {
    const random = dice(seed);
    for (const [x, y, r] of [[-70, -560, 44], [58, -420, 56], [-40, -270, 38]]) {
      line(c, [[x, -1000], [x, y - r]], LEAD, 7);
      const g = c.createRadialGradient(x, y, 0, x, y, r * 3.4);
      g.addColorStop(0, 'rgba(255,190,80,.55)'), g.addColorStop(1, 'rgba(255,150,60,0)');
      c.fillStyle = g, c.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8);
      for (let i = 0; i < 3; i++) glass(c, shape((p) => (p.ellipse(x, y, r * (1 - i * 0.36), r * 1.12, 0, 0, TAU))), [w.extra[1], w.extra[0], '#fff0b8'][i], 5);
      glass(c, poly([[x - r * 0.5, y - r], [x + r * 0.5, y - r], [x + r * 0.3, y - r - 16], [x - r * 0.3, y - r - 16]]), w.hills[0], 5), glass(c, poly([[x - r * 0.4, y + r], [x + r * 0.4, y + r], [x, y + r + 20]]), w.hills[0], 5);
    }
    for (let i = 0; i < 3; i++) {
      const [x, h] = [(i - 1) * 78, 50 + random() * 60];
      glass(c, poly([[x - 11, 0], [x - 8, -h], [x + 8, -h], [x + 11, 0]]), '#cfe8f5', 5);
      glass(c, shape((p) => (p.moveTo(x - 44, -h), p.quadraticCurveTo(x, -h - 74, x + 44, -h), p.closePath())), w.extra[2], 5);
      for (const [a, b] of [[-14, -16], [12, -24]]) glass(c, round(x + a, -h + b, 6), '#d9fffb', 3);
    }
  },
  crystals(c, w, s, seed) {
    const random = dice(seed);
    for (let i = 0; i < 5; i++) {
      const [x, h, t, b] = [(i - 2) * 58, 150 + random() * 250 * (i % 2 ? 1 : 0.6), (i - 2) * 26, 34];
      const top = [x + t, -h];
      const mid = [x + t * 0.75 + 5, -h * 0.76];
      glass(c, poly([[x - b, 0], [x - b * 0.8 + t * 0.7, -h * 0.72], top, mid, [x + 6, 0]]), w.extra[i % 3], 5);
      glass(c, poly([[x + 6, 0], mid, top, [x + b * 0.9 + t * 0.7, -h * 0.68], [x + b, 0]]), shade(w.extra[i % 3], -0.2), 5);
    }
  },
};
/** Everything that never moves. bare: without the window, for the menu. */
export function drawPlace(c, view, w, { bare = false, seed = 7 } = {}) {
  const { left, right, top, bottom } = view;
  const all = { left: left - 20, right: right + 20, top: top - 20, bottom: bottom + 20 };
  const big = bottom - top;
  const sun = { x: left + (right - left) * 0.2, y: top - 160 };
  const whole = shape((p) => p.rect(all.left, all.top, all.right - all.left, all.bottom - all.top));
  panes(c, whole, all, 96, (x, y, random) => {
    const ray = Math.floor((Math.atan2(x - sun.x, y - sun.y) + 2) * 7) % 2;
    return shade(blend(w.water, (y - top) / (big * 0.86)), (random() - 0.5) * 0.16 + (ray ? 0.17 : 0));
  }, seed);
  const hill = (base, high, wave, shift, color, n) => {
    const y = (x) => base - Math.sin(x / wave + shift) * high - Math.sin(x / (wave * 0.41) + shift * 2) * high * 0.35;
    const p = shape((q) => {
      q.moveTo(all.left, all.bottom);
      for (let x = all.left; x <= all.right + 20; x += 20) q.lineTo(x, y(x));
      q.lineTo(all.right + 20, all.bottom), q.closePath();
    });
    panes(c, p, { ...all, top: base - high * 1.5 }, 74, (x, h, random) => shade(color, (random() - 0.5) * 0.22 + 0.1 - ((h - base) / 900) * 0.4), seed + n);
    c.lineWidth = 7, (c.strokeStyle = LEAD), c.stroke(p);
    return y;
  };
  hill(610, 66, 210, 1, w.hills[0], 1);
  const near = hill(730, 38, 260, 3.4, w.hills[1], 2);
  for (const [x, s] of [[-560, 0.86], [555, -0.86], [-850, 0.7], [870, -0.7]]) {
    if (x - 200 > right || x + 200 < left) continue;
    c.save(), c.translate(x, near(x) + 44), c.scale(s, Math.abs(s)), PROPS[w.prop](c, w, s, 11 + Math.abs(Math.round(x))), c.restore();
  }
  const floor = shape((p) => (p.moveTo(all.left, 822), p.quadraticCurveTo(-300, 768, 0, 806), p.quadraticCurveTo(320, 838, all.right, 790), p.lineTo(all.right, all.bottom), p.lineTo(all.left, all.bottom), p.closePath()));
  panes(c, floor, { ...all, top: 760 }, 62, (x, y, random) => shade(w.floor, (random() - 0.5) * 0.24 - (y - 800) / 900), seed + 3);
  c.lineWidth = 7, (c.strokeStyle = LEAD), c.stroke(floor);
  if (!bare) drawWindow(c, w);
}
/** The calm dark window behind the bubbles, so that they always stand out. */
function drawWindow(c, w) {
  const e = SIDE + 9;
  const p = shape((q) => (q.moveTo(-e, 14), q.lineTo(e, 14), q.lineTo(e, 640), q.quadraticCurveTo(e - 30, 716, 120, 722), q.lineTo(-120, 722), q.quadraticCurveTo(-e + 30, 716, -e, 640), q.closePath()));
  panes(c, p, { left: -e, right: e, top: 0, bottom: 730 }, 132, (x, y, random) => shade(blend(w.deep, y / 720), (random() - 0.5) * 0.07), 5, 1.6);
  c.lineJoin = 'round';
  c.lineWidth = 17, (c.strokeStyle = LEAD), c.stroke(p);
  c.lineWidth = 5, (c.strokeStyle = shade(w.water[1], 0.3)), c.stroke(p);
}
/** The bar the bubbles hang from. */
export function drawBar(c, w) {
  const p = shape((q) => q.roundRect(-SIDE - 26, 2, SIDE * 2 + 52, 25, 10));
  glass(c, p, shade(w.floor, -0.1), 6);
  for (let i = -4; i <= 4; i++) glass(c, round(i * 84, 14.5, 6), shade(w.floor, 0.4), 3);
}
/** The water in Bubble Rain that bubbles must not reach. */
export function drawWater(c, w, clock, near, calm) {
  const y = LINE + 8;
  const wave = (x) => y + (calm ? 0 : Math.sin(x / 38 + clock * 2.4) * 5);
  const p = shape((q) => {
    for (let x = -SIDE; x <= SIDE; x += 12) q.lineTo(x, wave(x));
    q.quadraticCurveTo(SIDE - 26, 712, 120, 717), q.lineTo(-120, 717), q.quadraticCurveTo(-SIDE + 26, 712, -SIDE, wave(-SIDE)), q.closePath();
  });
  c.fillStyle = near ? 'rgba(255,90,90,.42)' : 'rgba(160,240,255,.3)', c.fill(p);
  c.save(), c.setLineDash([26, 16]), line(c, [[-SIDE + 8, y - 2], [SIDE - 8, y - 2]], LEAD, 12), line(c, [[-SIDE + 8, y - 2], [SIDE - 8, y - 2]], near ? '#ff9a8a' : '#d9fbff', 5), c.restore();
}
/** Spokes behind the big wheel, so its turning shows. */
export function drawSpokes(c, w, turn) {
  c.save(), c.translate(HUB.x, HUB.y);
  c.beginPath(), c.rect(-SIDE, -HUB.y + 26, SIDE * 2, 660), c.clip();
  c.rotate(turn);
  for (let i = 0; i < 12; i++) {
    const p = shape((q) => (q.moveTo(0, 0), q.arc(0, 0, 284, (i * TAU) / 12, ((i + 1) * TAU) / 12), q.closePath()));
    c.globalAlpha = i % 2 ? 0.2 : 0.08, (c.fillStyle = w.water[0]), c.fill(p);
    c.globalAlpha = 0.75, (c.lineWidth = 4), (c.strokeStyle = LEAD), c.stroke(p);
  }
  c.globalAlpha = 1;
  c.lineWidth = 15, (c.strokeStyle = LEAD), c.beginPath(), c.arc(0, 0, 284, 0, TAU), c.stroke();
  c.lineWidth = 6, (c.strokeStyle = shade(w.floor, 0.1)), c.stroke();
  for (let i = 0; i < 12; i++) c.rotate(TAU / 12), glass(c, round(284, 0, 10), i % 3 ? w.floor : '#fff', 4);
  c.restore();
}

// ---------- Bubbles ----------
const SIGNS = {
  heart: (p) => (p.moveTo(0, 17), p.bezierCurveTo(-27, 0, -19, -19, -8, -16), p.quadraticCurveTo(-2, -15, 0, -8), p.quadraticCurveTo(2, -15, 8, -16), p.bezierCurveTo(19, -19, 27, 0, 0, 17)),
  star: (p) => {
    for (let i = 0; i < 10; i++) p.lineTo(Math.sin((i * TAU) / 10) * (i % 2 ? 8.5 : 19), -Math.cos((i * TAU) / 10) * (i % 2 ? 8.5 : 19));
  },
  drop: (p) => (p.moveTo(0, -20), p.bezierCurveTo(5, -9, 14, -3, 14, 6), p.bezierCurveTo(14, 23, -14, 23, -14, 6), p.bezierCurveTo(-14, -3, -5, -9, 0, -20)),
  leaf: (p) => (p.moveTo(-16, 16), p.bezierCurveTo(-22, -10, 0, -18, 18, -17), p.bezierCurveTo(18, 4, 8, 20, -16, 16)),
  moon: (p) => (p.arc(0, 0, 18, -0.9, 3.6, false), p.bezierCurveTo(-6, 3, 11, 2, Math.cos(-0.9) * 18, Math.sin(-0.9) * 18)),
};
const SIGN = Object.fromEntries(Object.entries(SIGNS).map(([name, build]) => [name, shape((p) => (build(p), p.closePath()))]));
const RIM = R - 3;
const shine = (c) => {
  c.beginPath(), c.arc(0, 0, RIM - 8, 3.45, 4.35), (c.lineCap = 'round'), (c.lineWidth = 5.5), (c.strokeStyle = 'rgba(255,255,255,.85)'), c.stroke();
  oval(c, RIM * 0.55, RIM * 0.56, 4, 3, 'rgba(255,255,255,.5)', -0.8);
};
const rim = (c) => (c.beginPath(), c.arc(0, 0, RIM, 0, TAU), (c.lineWidth = 5), (c.strokeStyle = LEAD), c.stroke());
function paintBall(c, ball) {
  if (ball.c !== undefined) {
    const { c: base, light, dark, name } = COLORS[ball.c];
    // Eight panes around the sign, lighter where the light comes from.
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 + 0.2;
      const up = (1 - Math.sin(a + TAU / 16) * 0.8 - Math.cos(a + TAU / 16) * 0.6) / 2;
      c.beginPath(), c.moveTo(0, 0), c.arc(0, 0, RIM, a, a + TAU / 8), c.closePath();
      c.fillStyle = up > 0.5 ? mix(base, light, (up - 0.5) * 0.9) : mix(base, dark, (0.5 - up) * 0.9), c.fill();
      c.lineWidth = 1.6, (c.strokeStyle = dark), c.stroke();
    }
    c.fillStyle = '#fffbea', (c.strokeStyle = dark), (c.lineWidth = 7), (c.lineJoin = 'round'), c.stroke(SIGN[name]), c.fill(SIGN[name]);
    rim(c), shine(c);
    if (ball.ice) {
      c.save(), c.beginPath(), c.arc(0, 0, RIM + 1, 0, TAU), c.clip();
      c.fillStyle = 'rgba(214,243,255,.3)', c.fillRect(-R, -R, R * 2, R * 2);
      for (const p of [[[-40, -8], [-12, -20], [4, -40]], [[-12, -20], [-2, 4], [40, -6]], [[-2, 4], [-16, 40]], [[14, 1], [24, 34]]]) line(c, p, '#ffffff', 5), line(c, p, '#6fb6dc', 1.6);
      c.restore(), rim(c);
      for (let i = 0; i < 6; i++) c.save(), c.rotate((i * TAU) / 6), glass(c, poly([[-7, -RIM + 5], [0, -RIM - 7], [7, -RIM + 5]]), '#f2fcff', 3), c.restore();
    }
  } else if (ball.t === 'wild') {
    COLORS.forEach((k, i) => (c.beginPath(), c.moveTo(0, 0), c.arc(0, 0, RIM, (i * TAU) / 5 - 1.6, ((i + 1) * TAU) / 5 - 1.6), c.closePath(), (c.fillStyle = k.c), c.fill(), (c.lineWidth = 3), (c.strokeStyle = LEAD), c.stroke()));
    glass(c, round(0, 0, 13), '#fffbea', 4), rim(c), shine(c);
  } else if (ball.t === 'cup') {
    oval(c, 0, 0, RIM, RIM, '#b9c4d6'), rim(c);
    line(c, [[17, -6], [27, -3], [25, 9], [14, 12]], LEAD, 10), line(c, [[17, -6], [27, -3], [25, 9], [14, 12]], '#fdfaf0', 4.5);
    glass(c, shape((p) => (p.moveTo(-23, -14), p.lineTo(18, -14), p.quadraticCurveTo(18, 19, -2, 20), p.quadraticCurveTo(-23, 19, -23, -14))), '#fdfaf0', 4);
    line(c, [[-17, -3], [-9, 4], [-2, -3], [5, 4], [12, -3]], '#3f7fc0', 4);
  } else if (ball.t === 'lamp') {
    oval(c, 0, 0, RIM, RIM, '#3b2a6b'), rim(c);
    for (let i = 0; i < 8; i++) c.save(), c.rotate((i * TAU) / 8), glass(c, poly([[-7, -20], [0, -34], [7, -20]]), '#ff8a3c', 2.5), c.restore();
    glass(c, round(0, 0, 20), '#ffb63d', 4), glass(c, round(0, 0, 10), '#fff6cf', 3);
  }
}
const FRIENDS = [
  function turtle(c, happy) {
    for (const [x, y, a] of [[-19, 13, 0.5], [17, 14, -0.5], [-20, -9, -0.6]]) glass(c, round(x, y, 9, 6, a), '#8fd66a', 3);
    glass(c, round(20, -6, 11, 10), '#8fd66a', 3.5);
    glass(c, round(-3, 1, 21, 17), '#2f9a7a', 3.5);
    glass(c, poly([[-13, -5], [-3, -12], [7, -5], [5, 7], [-11, 7]]), '#ffd467', 3);
    eye(c, 23, -8, 2.8, happy);
  },
  function snail(c, happy) {
    glass(c, shape((p) => (p.moveTo(-24, 18), p.quadraticCurveTo(-8, 8, 8, 10), p.quadraticCurveTo(10, -8, 19, -12), p.quadraticCurveTo(30, -10, 25, 6), p.quadraticCurveTo(24, 19, 8, 19), p.closePath())), '#ffd9b0', 3.5);
    line(c, [[18, -11], [14, -22]], LEAD, 3.5), line(c, [[24, -10], [27, -21]], LEAD, 3.5);
    glass(c, round(-5, 0, 16), '#ff7fa8', 3.5), glass(c, round(-4, 1, 9), '#ffc9d8', 3), oval(c, -3, 1, 3.5, 3.5, LEAD);
    eye(c, 20, -3, 2.8, happy);
  },
  function duck(c, happy) {
    glass(c, shape((p) => (p.moveTo(-26, -2), p.quadraticCurveTo(-14, 4, -2, 0), p.quadraticCurveTo(22, 2, 16, 14), p.quadraticCurveTo(6, 24, -12, 19), p.quadraticCurveTo(-25, 14, -26, -2))), '#ffe14d', 3.5);
    glass(c, poly([[19, -12], [32, -7], [19, -2]]), '#ff8a2c', 3);
    glass(c, round(9, -9, 13), '#ffe14d', 3.5), glass(c, round(-7, 9, 9, 6, 0.2), '#ffc21f', 3);
    eye(c, 12, -11, 3, happy);
  },
  function fish(c, happy) {
    glass(c, poly([[-12, 0], [-29, -14], [-24, 0], [-29, 14]]), '#ff8a2c', 3.5);
    glass(c, shape((p) => (p.moveTo(-6, -12), p.quadraticCurveTo(4, -28, 13, -10), p.closePath())), '#ff8a2c', 3);
    glass(c, round(4, 0, 21, 15), '#ff6b4a', 3.5);
    glass(c, shape((p) => (p.moveTo(-3, -14), p.quadraticCurveTo(5, 0, -3, 14), p.lineTo(-10, 11), p.quadraticCurveTo(-4, 0, -10, -11), p.closePath())), '#fff4e0', 2.5);
    eye(c, 15, -4, 3, happy);
  },
];
function eye(c, x, y, r, happy) {
  if (happy) c.beginPath(), c.arc(x, y + r * 0.4, r * 1.2, Math.PI, TAU), (c.lineCap = 'round'), (c.lineWidth = r * 0.9), (c.strokeStyle = LEAD), c.stroke();
  else oval(c, x, y, r, r * 1.15, LEAD), oval(c, x + r * 0.35, y - r * 0.4, r * 0.36, r * 0.36, '#fff');
}
export function drawFriend(c, who, x, y, s = 1, { happy = false, flip = false, turn = 0 } = {}) {
  c.save(), c.translate(x, y), c.rotate(turn), c.scale(flip ? -s : s, s), FRIENDS[(((who ?? 0) % 4) + 4) % 4](c, happy), c.restore();
}

/** Bubbles are painted once for each window size and then stamped. */
export class Stamps {
  constructor(k) {
    this.k = k;
    this.done = new Map();
  }
  #get(ball) {
    const name = ball.c !== undefined ? ball.c + (ball.ice ? 'i' : '') : ball.t;
    let p = this.done.get(name);
    if (!p) {
      p = document.createElement('canvas');
      p.width = p.height = Math.ceil((R * 2 + 14) * this.k);
      const g = p.getContext('2d');
      g.setTransform(this.k, 0, 0, this.k, p.width / 2, p.height / 2);
      paintBall(g, ball);
      this.done.set(name, p);
    }
    return p;
  }
  draw(c, ball, x, y, s = 1, { clock = 0, calm = true } = {}) {
    if (ball.t === 'friend' || ball.t === 'hub') {
      const big = ball.t === 'hub' ? 1.16 : 1;
      oval(c, x, y, RIM * big * s, RIM * big * s, ball.t === 'hub' ? '#fff3c4' : '#c9f3f0');
      drawFriend(c, ball.who, x, y + 1, 0.98 * big * s, { turn: calm ? 0 : Math.sin(clock * 2.2 + x * 0.05) * 0.16 });
      c.save(), c.translate(x, y), c.scale(big * s, big * s), rim(c), shine(c);
      if (ball.t === 'hub') c.beginPath(), c.arc(0, 0, RIM + 1, 0, TAU), (c.lineWidth = 3), (c.strokeStyle = HONEY), c.stroke();
      return c.restore();
    }
    const p = this.#get(ball);
    const w = (p.width / this.k) * s;
    c.drawImage(p, x - w / 2, y - w / 2, w, w);
  }
}

// ---------- What to do now ----------
/** The dots a shot will follow and the ring where it will stay. */
export function drawGuide(c, stamps, guide, ball, at, clock, calm) {
  if (!guide?.cell) return;
  const { path, good } = guide;
  let gap = calm ? 20 : 20 + ((clock * 60) % 34);
  const color = good ? HONEY : '#ffffff';
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]];
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    for (; gap < long - (i === path.length - 1 ? R : 0); gap += 34) {
      const [x, y] = [a.x + ((b.x - a.x) * gap) / long, a.y + ((b.y - a.y) * gap) / long];
      if (Math.hypot(x - path[0].x, y - path[0].y) < R + 8) continue;
      oval(c, x, y, 9, 9, LEAD), oval(c, x, y, 5.8, 5.8, color);
    }
    gap -= long;
  }
  c.save(), (c.globalAlpha = 0.5), stamps.draw(c, ball, at.x, at.y, 0.9), c.restore();
  const beat = good && !calm ? 1 + Math.sin(clock * 9) * 0.06 : 1;
  for (const [w, k] of [[12, LEAD], [6, color]]) c.beginPath(), c.arc(at.x, at.y, (R + 1) * beat, 0, TAU), (c.lineWidth = w), (c.strokeStyle = k), c.stroke();
}
/** Which way to go, beside Fig. */
export function drawArrow(c, x, side, clock, calm, turning) {
  const push = calm ? 0 : Math.sin(clock * 7) * 8;
  c.save(), c.translate(x + side * (150 + push), turning ? 742 : FROM), c.scale(side, 1);
  if (turning) c.rotate(0.35);
  glass(c, poly([[-34, -15], [4, -15], [4, -40], [48, 0], [4, 40], [4, 15], [-34, 15]]), HONEY, 8);
  c.restore();
}

// ---------- Fig ----------
/** apart: 0 when the hands meet, 1 when they are wide open. look: where Fig aims. hic: 1 at a hiccup, then down to 0. */
export function drawFig(c, x, { look = 0, apart = 0.6, tilt = 0, hic = 0, clock = 0, calm = false, happy = false, ball = true }) {
  const bob = calm ? 0 : Math.sin(clock * 2.4) * 3;
  const wide = 1 + hic * 0.08;
  c.save(), c.translate(x, 868 + bob - hic * 10);
  // The tail and the tummy
  glass(c, shape((p) => (p.moveTo(-30, 26), p.quadraticCurveTo(-120, 40, -128, -8), p.quadraticCurveTo(-96, 12, -30, -8), p.closePath())), '#ff7f9f', 5);
  glass(c, round(0, 34, 56, 40), '#ffb3c4', 5), glass(c, round(0, 40, 32, 28), '#ffe9e4', 4);
  c.save(), c.rotate(look * 0.22), c.scale(wide, 1 / wide);
  // Three feathers on each side
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const sway = calm ? 0 : Math.sin(clock * 2 + i + s) * 0.08;
      c.save(), c.translate(s * 60, -20 + i * 15), c.scale(s, 1), c.rotate(-0.75 + i * 0.52 + sway - hic * 0.3);
      glass(c, shape((p) => {
        p.moveTo(0, -9);
        for (let j = 0; j < 4; j++) p.quadraticCurveTo(14 + j * 15, -25 + j * 3, 18 + j * 15, -9 + j * 1.5);
        for (let j = 3; j >= 0; j--) p.quadraticCurveTo(14 + j * 15, 25 - j * 3, 6 + j * 15, 9 - j * 1.5);
        p.closePath();
      }), ['#e8364f', '#f0567a', '#c92a6a'][i], 4.5);
      c.restore();
    }
  }
  glass(c, shape((p) => (p.moveTo(-76, -8), p.bezierCurveTo(-78, -58, -34, -60, 0, -60), p.bezierCurveTo(34, -60, 78, -58, 76, -8), p.bezierCurveTo(72, 34, 34, 36, 0, 36), p.bezierCurveTo(-34, 36, -72, 34, -76, -8))), '#ffa9bd', 6);
  glass(c, shape((p) => (p.moveTo(-26, -58), p.quadraticCurveTo(0, -30, 26, -58), p.quadraticCurveTo(0, -62, -26, -58))), '#ffcbd6', 3.5);
  const gaze = Math.max(-1, Math.min(1, look)) * 4;
  for (const s of [-1, 1]) {
    oval(c, s * 52, 6, 12, 8, '#ff7f9f');
    if (happy) c.beginPath(), c.arc(s * 40, -10, 9, Math.PI, TAU), (c.lineCap = 'round'), (c.lineWidth = 5.5), (c.strokeStyle = LEAD), c.stroke();
    else oval(c, s * 40 + gaze, -14 - hic * 4, 9, 10.5 + hic * 3, LEAD), oval(c, s * 40 + gaze + 3, -18 - hic * 4, 3.4, 3.4, '#fff');
  }
  if (hic > 0.25) glass(c, round(0, 8, 9 + hic * 4, 11 + hic * 5), '#8d1f45', 4);
  else c.beginPath(), c.arc(0, 0, 17, 0.35, Math.PI - 0.35), (c.lineCap = 'round'), (c.lineWidth = 5), (c.strokeStyle = LEAD), c.stroke();
  c.restore();
  // The arms copy the player: open around the bubble, or together
  const open = (ball ? 47 : 40) + Math.max(0, Math.min(1.3, apart)) * 40;
  const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)];
  for (const s of [-1, 1]) {
    const hand = [s * open * cos, FROM - 868 + 6 + s * open * sin];
    const from = [s * 60, 24];
    const elbow = [s * (open * 0.5 + 72), (hand[1] + 24) / 2 + 8];
    const arm = shape((p) => (p.moveTo(...from), p.quadraticCurveTo(...elbow, ...hand)));
    c.lineCap = 'round', (c.lineWidth = 27), (c.strokeStyle = LEAD), c.stroke(arm), (c.lineWidth = 16), (c.strokeStyle = '#ffa9bd'), c.stroke(arm);
    glass(c, round(...hand, 15), '#ffcbd6', 5);
  }
  c.restore();
}
/** The bubble after this one waits in a small ring. */
export function drawNext(c, stamps, ball, x) {
  c.save(), c.globalAlpha = 0.95;
  oval(c, x, 862, 29, 29, LEAD), stamps.draw(c, ball, x, 862, 0.6), c.restore();
}

// ---------- Pictures for the buttons ----------
export function paintMode(c, id, w, width, height) {
  const k = width / 330;
  const stamps = new Stamps(k * 1.2);
  c.setTransform(k, 0, 0, k, width / 2, 0);
  const tall = height / k;
  const all = { left: -170, right: 170, top: -5, bottom: tall + 5 };
  panes(c, shape((p) => p.rect(-170, -5, 340, tall + 10)), all, 64, (x, y, random) => shade(blend(id === 'trail' ? w.water : w.deep.concat(w.water[1]), y / tall), (random() - 0.5) * 0.16), 21, 2);
  if (id === 'trail') {
    [[0, 1, 1, 'f', 2], [3, 3, 'f', 2]].forEach((row, r) => row.forEach((b, i) => stamps.draw(c, b === 'f' ? { t: 'friend', who: r ? 2 : 0 } : { c: b }, (i - 2 + r / 2) * 66, 78 + r * 57, 0.82)));
  } else if (id === 'wheel') {
    c.save(), c.translate(0, 128);
    for (let i = 0; i < 12; i++) c.rotate(TAU / 12), line(c, [[0, 0], [118, 0]], LEAD, 5);
    c.beginPath(), c.arc(0, 0, 118, 0, TAU), (c.lineWidth = 15), (c.strokeStyle = LEAD), c.stroke(), (c.lineWidth = 6), (c.strokeStyle = w.floor), c.stroke();
    for (let i = 0; i < 6; i++) stamps.draw(c, { c: [0, 0, 1, 4, 4, 2][i] }, Math.cos((i * TAU) / 6 + 0.25) * 64, Math.sin((i * TAU) / 6 + 0.25) * 64, 0.78);
    stamps.draw(c, { t: 'hub', who: 3 }, 0, 0, 0.72), c.restore();
  } else {
    [[2, 30, 92], [2, 30, 154], [0, -36, 60], [1, 96, 48], [3, -102, 116], [3, -102, 178], [0, -36, 122], [4, 96, 200]].forEach(([b, x, y]) => {
      line(c, [[x - 14, y - 66], [x - 14, y - 40]], 'rgba(255,255,255,.55)', 5), line(c, [[x + 14, y - 58], [x + 14, y - 42]], 'rgba(255,255,255,.55)', 5);
      stamps.draw(c, { c: b }, x, y, 0.76);
    });
  }
}
