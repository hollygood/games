// Everything is drawn here. The look is a quilt: felt, buttons and stitches, seen from just behind a little plane.
// The picture is 900 high and its middle is 0, so left is below 0.
import { STRIP, VIEW } from './flight.js';

const TAU = Math.PI * 2;
export const HORIZON = 330;
export const WIDE = 620; // from the middle of the sky to its edge, at the plane
export const INK = '#3a2140';
const HIGH = 640; // how high the plane flies
const WHEELS = 62;
const OVER = 260; // the eye is this far above the plane
const FAR = 38;

const noise = (n) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ease = (v) => v * v * (3 - 2 * v);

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
/** Sews along whatever path `draw` makes. */
const sew = (c, draw, color = 'rgba(255,255,255,.8)', width = 3.5, dash = [11, 8]) => {
  c.save(), (c.shadowColor = 'transparent');
  c.beginPath(), draw(c);
  c.setLineDash(dash), (c.lineCap = 'round'), (c.lineWidth = width), (c.strokeStyle = color), c.stroke(), c.restore();
};
/** A picture drawn once and used often. (0, 0) is the middle of its bottom edge. Shapes get a soft shadow. */
function cutout(w, h, draw, { below = 30, sharp = 1 } = {}) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w * sharp, (h + below) * sharp];
  const c = canvas.getContext('2d');
  c.scale(sharp, sharp);
  c.translate(w / 2, h);
  c.shadowColor = 'rgba(50,20,60,.28)', (c.shadowBlur = 8), (c.shadowOffsetY = 5);
  draw(c);
  return { canvas, w, h: h + below, top: h };
}
const stamp = (c, pic, x, y, s = 1) => c.drawImage(pic.canvas, x - (pic.w / 2) * s, y - pic.top * s, pic.w * s, pic.h * s);

// ---------- Where things are ----------
/** The eye for this moment. x, h and alt are those of the plane. */
export function eyeFor({ x = 0, h = 0, alt = 1, hop = 0, low = 0 }) {
  const high = HIGH - low * 330; // Peak Dash flies low, where the ground rushes by
  const up = WHEELS + ease(alt) * (high + 110 * h);
  const eye = { x: x * WIDE * 0.5, y: WHEELS + ease(alt) * (high + 55 * h) + OVER, plane: up + hop, high };
  eye.at = spot(eye, x * WIDE, eye.plane, 0);
  return eye;
}
/** Where something is on the screen, and how big. d: how far ahead of the plane. */
function spot(eye, x, h, d) {
  const s = 1 / (1 + 0.5 * Math.max(-1.55, d));
  return { x: (x - eye.x) * s, y: HORIZON + (eye.y - h) * s, s };
}
const thingHeight = (eye, h) => WHEELS + eye.high + 110 * h;

// ---------- The place ----------
const MORE = 170; // the picture tilts, so it has to be bigger than the window
export function drawPlace(c, view, w) {
  const [l, r, top] = [view.left - MORE, view.right + MORE, view.top - MORE];
  const sky = c.createLinearGradient(0, view.top, 0, HORIZON);
  w.sky.forEach((color, i) => sky.addColorStop(i, color));
  c.fillStyle = sky, c.fillRect(l, top, r - l, HORIZON - top + 60);
  if (w.night) {
    for (let i = 0; i < 90; i++) {
      const [x, y, n] = [l + noise(i) * (r - l), top + noise(i + 99) * (HORIZON - 60 - top), 3 + noise(i + 7) * 5];
      line(c, [[x - n, y], [x + n, y]], '#ffeec2', 1.8), line(c, [[x, y - n], [x, y + n]], '#ffeec2', 1.8);
    }
    ball(c, 380, 120, 60, 60, '#ffe9b0'), sew(c, () => c.arc(380, 120, 48, 0, TAU), '#e9c274');
  } else {
    ball(c, 380, 120, 66, 66, '#ffe169'), sew(c, () => c.arc(380, 120, 53, 0, TAU), '#fff8d8');
    for (let i = 0; i < 12; i++) line(c, [78, 98].map((q) => [380 + Math.cos((i * TAU) / 12) * q, 120 + Math.sin((i * TAU) / 12) * q]), '#ffe169', 9);
  }
  w.hills.forEach((color, n) => {
    const at = (x) => HORIZON - 44 + n * 26 - (Math.sin(x / (210 - n * 60) + n * 2) + Math.sin(x / 97 + n)) * (17 - n * 5);
    const edge = (off) => { for (let x = l; x <= r + 20; x += 20) c.lineTo(x, at(x) + off); };
    c.beginPath(), c.moveTo(l, HORIZON + 40), edge(0), c.lineTo(r + 20, HORIZON + 40), (c.fillStyle = color), c.fill();
    sew(c, () => edge(9), 'rgba(255,255,255,.55)', 2.5, [8, 7]);
  });
}

const DEEP = 2; // one patch is this long
const ACROSS = 880; // and this wide
/** The quilt below: rows of patches, far ones first. */
export function drawGround(c, view, w, eye, pos) {
  const floor = (d) => spot(eye, 0, 0, d);
  const haze = c.createLinearGradient(0, HORIZON - 1, 0, HORIZON + 34);
  haze.addColorStop(0, w.hills[1]), haze.addColorStop(1, w.haze);
  c.fillStyle = haze, c.fillRect(view.left - MORE, HORIZON - 1, view.right - view.left + MORE * 2, view.bottom - HORIZON + MORE);
  const first = Math.floor((pos - 1.4) / DEEP);
  for (let n = first + Math.ceil(FAR / DEEP); n >= first; n--) {
    const [near, far] = [Math.max(-1.5, n * DEEP - pos), (n + 1) * DEEP - pos].map(floor);
    if (far.y > view.bottom + MORE || near.y - far.y < 0.4) continue;
    const reach = (view.right + MORE) / far.s;
    const from = Math.floor((eye.x - reach) / ACROSS - 0.5);
    const to = Math.ceil((eye.x + reach) / ACROSS + 0.5);
    const x = (i, p) => ((i - 0.5) * ACROSS - eye.x) * p.s;
    // Far away the patches melt into the haze.
    c.globalAlpha = clamp((FAR - (n * DEEP - pos)) / 26, 0, 1);
    for (let i = from; i < to; i++) {
      const color = w.patch[Math.floor(noise(n * 3.7 + i * 17.3) * w.patch.length)];
      poly(c, [[x(i, far), far.y - 0.5], [x(i + 1, far) + 0.5, far.y - 0.5], [x(i + 1, near) + 0.5, near.y + 0.5], [x(i, near), near.y + 0.5]], color);
    }
    if (near.s < 0.13) continue;
    c.lineCap = 'round', (c.strokeStyle = w.seam), (c.lineWidth = Math.min(8, 9 * near.s));
    const s = near.s;
    c.setLineDash([44 * s, 34 * s]), (c.lineDashOffset = 0);
    c.beginPath(), c.moveTo(x(from, near), near.y - 12 * s), c.lineTo(x(to, near), near.y - 12 * s);
    for (let i = from; i <= to; i++) c.moveTo(x(i, near) + 14 * s, near.y), c.lineTo(x(i, far) + 14 * far.s, far.y);
    c.stroke(), c.setLineDash([]);
  }
  c.globalAlpha = 1;
}

/** A runway: from `at`, `long` units further. */
function drawRunway(c, eye, pos, at, long, w) {
  const half = 230;
  const [a, b] = [Math.max(-1.5, at - pos), Math.min(FAR, at + long - pos)];
  if (b <= a) return;
  const side = (x, d) => { const p = spot(eye, x, 0, d); return [p.x, p.y]; };
  const strip = (l, r, from, to, color) => poly(c, [side(l, from), side(l, to), side(r, to), side(r, from)], color);
  c.globalAlpha = clamp((FAR - a) / 14, 0, 1);
  strip(-half - 34, half + 34, a, b, w.trim), strip(-half, half, a, b, '#6d6480');
  const part = (l, r, from, to, color) => {
    const [f, t] = [Math.max(a, from - pos), Math.min(b, to - pos)];
    if (t > f) strip(l, r, f, t, color);
  };
  for (const end of [at + 0.4, at + long - 1.6]) for (let i = -3; i <= 3; i++) part(i * 58 - 16, i * 58 + 16, end, end + 1.2, '#fff8ea');
  for (let q = at + 2.4; q < at + long - 2.2; q += 1.5) part(-11, 11, q, q + 0.8, '#ffd44a');
  c.globalAlpha = 1;
}

// ---------- Things on the ground, about 200 high ----------
const eyes = (c, x, y, r = 8, color = INK) => {
  for (const s of [-1, 1]) ball(c, x * s, y, r, r * 1.1, color), ball(c, x * s + r * 0.3, y - r * 0.4, r * 0.33, r * 0.33, '#fff');
};
const smile = (c, y, r = 10, width = 4) => curve(c, 0, y, r, 0.15, 0.85, INK, width);
const button = (c, x, y, r, color) => {
  ball(c, x, y, r, r, color), curve(c, x, y, r * 0.72, 0, 2, 'rgba(50,20,60,.22)', r * 0.1);
  for (const a of [0.25, 0.75, 1.25, 1.75]) ball(c, x + Math.cos(a * Math.PI) * r * 0.28, y + Math.sin(a * Math.PI) * r * 0.28, r * 0.1, r * 0.1, 'rgba(50,20,60,.6)');
};
const DECOR = {
  tree(c, w, i) {
    box(c, -13, -70, 26, 74, 6, '#8a5a34');
    ball(c, 0, -128, 72, 76, w.leaf[i % 3]), sew(c, () => c.ellipse(0, -128, 58, 62, 0, 0, TAU));
    button(c, 20, -146, 13, '#ffd44a'), button(c, -24, -112, 11, '#fff3d6');
  },
  fir(c, w, i) {
    box(c, -12, -40, 24, 44, 5, '#6b4638');
    for (const [y, r] of [[-34, 84], [-96, 64], [-150, 44]]) poly(c, [[-r, y], [0, y - 92], [r, y]], w.leaf[i % 2]), sew(c, () => (c.moveTo(-r + 20, y - 9), c.lineTo(r - 20, y - 9)), 'rgba(255,255,255,.6)');
  },
  barn(c) {
    box(c, -92, -104, 184, 108, 6, '#d94a4a'), poly(c, [[-112, -98], [-62, -168], [62, -168], [112, -98]], '#7b4b3a');
    sew(c, () => (c.moveTo(-88, -110), c.lineTo(88, -110))), box(c, -32, -72, 64, 76, 6, '#fff3d6'), line(c, [[-28, -68], [28, 0]], '#d94a4a', 7), line(c, [[28, -68], [-28, 0]], '#d94a4a', 7);
  },
  hay(c) { for (const [x, y] of [[-52, -36], [52, -36], [0, -100]]) ball(c, x, y, 52, 42, '#f0c24a'), curve(c, x, y, 27, 0, 1.6, '#c9952c', 6), curve(c, x, y, 12, 0.4, 1.8, '#c9952c', 5); },
  house(c, w, i) {
    box(c, -70, -120, 140, 124, 8, ['#e59ab8', '#8fb7e8', '#f0b878'][i % 3]), poly(c, [[-90, -114], [0, -196], [90, -114]], '#a8456a');
    sew(c, () => (c.moveTo(-64, -122), c.lineTo(0, -180), c.lineTo(64, -122)));
    for (const [x, y] of [[-46, -96], [14, -96], [-46, -48]]) box(c, x, y, 32, 34, 7, '#ffe27a');
    box(c, 12, -50, 38, 54, [16, 16, 0, 0], '#6d3a68');
  },
  island(c, w, i) {
    ball(c, 0, -6, 150, 34, '#eafcf6'), ball(c, 0, -14, 126, 32, '#ffe3a0'), sew(c, () => c.ellipse(0, -14, 108, 23, 0, 0, TAU), '#d9ae5e');
    c.beginPath(), c.moveTo(-14, -22), c.quadraticCurveTo(-8, -110, 26, -160), (c.lineWidth = 19), (c.lineCap = 'round'), (c.strokeStyle = '#a06a3c'), c.stroke();
    for (const a of [-2.9, -2.2, -1.2, -0.4, 0.3]) ball(c, 26 + Math.cos(a) * 46, -164 + Math.sin(a) * 34, 50, 15, w.leaf[i % 2], a);
    button(c, 24, -150, 12, '#8a5a34');
  },
  boat(c) {
    ball(c, 0, 2, 104, 15, '#eafcf6'), poly(c, [[-86, -36], [86, -36], [56, 4], [-56, 4]], '#e8384f'), sew(c, () => (c.moveTo(-68, -24), c.lineTo(68, -24)));
    line(c, [[0, -36], [0, -176]], '#8a5a34', 9), poly(c, [[10, -172], [78, -52], [10, -52]], '#fff8ea'), poly(c, [[-10, -148], [-62, -52], [-10, -52]], '#ffd44a');
  },
  button(c, w, i) { c.save(), c.translate(0, -16), c.scale(1, 0.42), button(c, 0, 0, 100, ['#ff8d5c', '#ffd44a', '#ff7fa2'][i % 3]), c.restore(); },
  cactus(c, w, i) {
    const color = w.leaf[i % 2];
    line(c, [[0, -14], [0, -160]], color, 54), line(c, [[0, -66], [-60, -76], [-62, -120]], color, 31), line(c, [[0, -84], [56, -94], [58, -136]], color, 31);
    sew(c, () => (c.moveTo(0, -12), c.lineTo(0, -166))), button(c, 0, -190, 20, '#ff7fa2');
  },
  pin(c, w, i) {
    ball(c, 0, -34, 94, 46, ['#d9456b', '#8b5fc0'][i % 2]), sew(c, () => c.ellipse(0, -34, 78, 33, 0, 0, TAU));
    for (const [x, y, color] of [[-46, -132, '#ffd44a'], [4, -166, '#6fd0c8'], [48, -124, '#fff3d6']]) line(c, [[x * 0.6, -58], [x, y]], '#e9e4ee', 5), ball(c, x, y, 16, 16, color);
  },
  tent(c) {
    poly(c, [[-104, 4], [0, -150], [104, 4]], '#fff0cf'), poly(c, [[-62, 4], [0, -150], [-20, 4]], '#8b5fc0'), poly(c, [[62, 4], [0, -150], [20, 4]], '#8b5fc0'), poly(c, [[-22, 4], [0, -66], [22, 4]], INK), line(c, [[0, -150], [0, -186]], '#8a5a34', 7), poly(c, [[2, -188], [40, -176], [2, -162]], '#e8384f');
  },
};
const cloud = (c, color) => {
  for (const [x, y, r] of [[-86, -48, 48], [82, -46, 50], [-30, -84, 62], [38, -76, 54], [0, -42, 64]]) ball(c, x, y, r, r * 0.86, color);
  sew(c, () => (c.arc(-34, -80, 44, Math.PI * 1.05, Math.PI * 1.85), c.moveTo(100, -72), c.arc(80, -46, 34, Math.PI * 1.7, Math.PI * 2.3)), 'rgba(90,80,150,.32)', 4, [12, 10]);
};
/** A sleepy mountain of felt. Its foot is on the ground and its top above the plane. */
function peak(c, w) {
  const shape = () => (c.moveTo(-320, 0), c.quadraticCurveTo(-190, -470, -132, -860), c.quadraticCurveTo(-96, -1090, 0, -1096), c.quadraticCurveTo(96, -1090, 132, -860), c.quadraticCurveTo(190, -470, 320, 0));
  c.beginPath(), shape(), (c.fillStyle = w.peak), c.fill();
  c.save(), c.beginPath(), shape(), c.clip(), (c.shadowColor = 'transparent');
  poly(c, [[60, -1100], [60, -800], [130, -400], [150, 0], [400, 0], [400, -1100]], w.peak2);
  c.beginPath(), c.moveTo(-200, -930);
  for (let i = 0; i < 6; i++) c.quadraticCurveTo(-167 + i * 66, -880 + (i % 2) * 30, -134 + i * 66, -930);
  c.lineTo(200, -1200), c.lineTo(-200, -1200), (c.fillStyle = w.cap), c.fill(), c.restore();
  sew(c, () => (c.moveTo(-290, -20), c.quadraticCurveTo(-166, -470, -112, -850)), 'rgba(255,255,255,.7)', 7, [24, 18]);
  sew(c, () => (c.moveTo(290, -20), c.quadraticCurveTo(166, -470, 112, -850)), 'rgba(255,255,255,.7)', 7, [24, 18]);
  for (const s of [-1, 1]) curve(c, 46 * s, -790, 19, 0.1, 0.9, INK, 9), ball(c, 80 * s, -752, 19, 12, 'rgba(255,90,120,.45)');
  c.beginPath(), c.ellipse(0, -738, 12, 15, 0, 0, TAU), (c.fillStyle = INK), c.fill();
}
const BRIGHT = ['#ff5a6e', '#ffc53d', '#37b6a8', '#8b6fe0'];
function balloon(c, i) {
  c.save(), c.translate(0, -250);
  c.beginPath(), c.arc(0, 0, 165, Math.PI * 0.86, Math.PI * 2.14), c.quadraticCurveTo(80, 150, 42, 186), c.lineTo(-42, 186), c.quadraticCurveTo(-80, 150, -147, 70), c.closePath();
  c.fillStyle = BRIGHT[i], c.fill(), c.clip(), (c.shadowColor = 'transparent');
  for (const [rx, color] of [[104, BRIGHT[(i + 1) % 4]], [44, '#fff3d6']]) ball(c, 0, 10, rx, 180, color);
  for (const rx of [165, 104, 44]) sew(c, () => c.ellipse(0, 10, rx - 9, 176, 0, 0, TAU), 'rgba(255,255,255,.85)', 5, [15, 11]);
  c.restore();
  for (const s of [-1, 1]) line(c, [[40 * s, -66], [32 * s, -24]], '#8a5a34', 6);
  box(c, -44, -28, 88, 62, 13, '#c98a4b'), sew(c, () => (c.moveTo(-34, -8), c.lineTo(34, -8)), '#fff3d6', 5), eyes(c, 16, 8, 6), smile(c, 12, 8);
}
const starPath = (c, r, y = 0) => {
  for (let i = 0; i < 10; i++) {
    const [a, q] = [(i * TAU) / 10 - Math.PI / 2, i % 2 ? r * 0.52 : r];
    c.lineTo(Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
};

/** All the pictures of one place. */
export function makeSet(w) {
  return {
    world: w,
    decor: w.decor.map((name, i) => cutout(320, 230, (c) => DECOR[name](c, w, i), { below: 50 })),
    decor2: w.decor.map((name, i) => cutout(320, 230, (c) => DECOR[name](c, w, i + 1), { below: 50 })),
    cloud: cutout(320, 170, (c) => cloud(c, w.cloud)),
    peak: cutout(680, 1120, (c) => peak(c, w), { sharp: 0.8 }),
    balloons: BRIGHT.map((_, i) => cutout(380, 440, (c) => balloon(c, i), { below: 60 })),
    star: cutout(150, 140, (c) => {
      c.lineJoin = 'round', c.beginPath(), starPath(c, 58, -66), (c.lineWidth = 16), (c.strokeStyle = INK), c.stroke(), (c.shadowColor = 'transparent'), (c.fillStyle = '#ffd44a'), c.fill();
      sew(c, () => starPath(c, 42, -66), '#fffbe6', 4, [9, 7]);
    }),
    heart: cutout(170, 150, (c) => {
      c.beginPath(), c.moveTo(0, -12), c.bezierCurveTo(-102, -74, -54, -150, 0, -102), c.bezierCurveTo(54, -150, 102, -74, 0, -12);
      c.lineJoin = 'round', (c.lineWidth = 14), (c.strokeStyle = INK), c.stroke(), (c.shadowColor = 'transparent'), (c.fillStyle = '#ff4d6d'), c.fill();
      ball(c, -28, -94, 10, 15, 'rgba(255,255,255,.65)', 0.7);
    }),
  };
}

// ---------- The pilot. The head is about 100 wide, around (0, 0) ----------
function drawPilot(c, w, { back, mood = 'smile', clock = 1 }) {
  const { kind, fur, face, dark, hat } = w;
  if (kind === 'hedgehog') for (let i = 0; i < 13; i++) { const a = Math.PI * (0.86 + i * 0.107); line(c, [[0, 0], [Math.cos(a) * 70, Math.sin(a) * 64]], dark, 15); }
  for (const s of [-1, 1]) {
    if (kind === 'koala') ball(c, 54 * s, -18, 29, 28, fur), ball(c, 55 * s, -16, 17, 16, back ? dark : '#f6c9d4');
    if (kind === 'panda') poly(c, [[24 * s, -34], [62 * s, -62], [58 * s, -4]], back ? dark : face), back || poly(c, [[36 * s, -34], [55 * s, -49], [53 * s, -18]], dark);
    if (kind === 'pig') poly(c, [[24 * s, -36], [64 * s, -56], [56 * s, -2]], dark);
    if (kind === 'hedgehog') ball(c, 45 * s, -26, 14, 14, face);
  }
  ball(c, 0, 0, 52, 47, fur);
  if (back) {
    ball(c, 0, -6, 53, 47, hat), sew(c, () => (c.moveTo(0, -46), c.lineTo(0, 34)), 'rgba(255,255,255,.75)', 4), box(c, -53, -14, 106, 15, 5, INK), ball(c, 0, -7, 9, 9, '#ffd44a');
    return;
  }
  if (kind === 'panda') for (const s of [-1, 1]) ball(c, 28 * s, 10, 21, 21, face), line(c, [[28 * s, 14], [38 * s, 30]], dark, 7);
  if (kind === 'hedgehog') ball(c, 0, 10, 43, 35, face);
  if (kind === 'koala') ball(c, 0, 24, 27, 17, face);
  // The cap, with goggles pushed up on it
  c.save(), c.beginPath(), c.rect(-70, -80, 140, 64), c.clip(), ball(c, 0, -4, 55, 50, hat), c.restore();
  line(c, [[-52, -20], [52, -20]], INK, 9);
  for (const s of [-1, 1]) ball(c, 21 * s, -28, 20, 17, INK), ball(c, 21 * s, -28, 14, 11, '#bfeaff'), ball(c, 21 * s - 4, -32, 5, 3, '#fff', -0.5);
  if (mood === 'happy' || clock % 3.9 < 0.13) for (const s of [-1, 1]) curve(c, 21 * s, 4, 8, 1.1, 1.9, INK, 5);
  else eyes(c, 21, 0, 7.5);
  if (kind === 'pig') ball(c, 0, 14, 19, 13, dark), ball(c, -7, 14, 4, 6, '#b84a66'), ball(c, 7, 14, 4, 6, '#b84a66');
  else if (kind === 'koala') ball(c, 0, 10, 12, 17, INK);
  else ball(c, 0, 10, 9, 7, INK);
  if (mood === 'happy') c.beginPath(), c.arc(0, 26, 12, 0, Math.PI), c.closePath(), (c.fillStyle = '#8d2740'), c.fill();
  else smile(c, kind === 'koala' ? 24 : 22, 9);
  for (const s of [-1, 1]) ball(c, 39 * s, 18, 8, 5, 'rgba(255,80,110,.45)');
}

/** The plane around (0, 0), about 400 wide. roll: how far it tilts, in radians. back: seen from behind, as in play. */
export function drawPlane(c, w, { x = 0, y = 0, size = 1, roll = 0, back = true, clock = 0, calm = false, mood, wheels = true, blink = false, turn = 0 } = {}) {
  c.save();
  c.translate(x, y), c.scale(size, size), c.rotate(roll);
  if (blink && Math.floor(clock * 9) % 2) c.globalAlpha *= 0.5;
  const dark = 'rgba(58,33,64,.24)';
  const nose = () => {
    const a = calm ? 0.6 : clock * 23;
    ball(c, 0, 0, 96, 96, `rgba(255,255,255,${back ? 0.26 : 0.13})`);
    for (const q of [0, Math.PI]) c.save(), c.rotate(a + q), box(c, -10, -94, 20, 90, 10, '#c98a4b'), c.restore();
    ball(c, 0, 0, 20, 20, '#ffd44a');
  };
  const tail = () => {
    box(c, -92, -20, 184, 25, 12, w.plane), sew(c, () => (c.moveTo(-80, -8), c.lineTo(80, -8)));
    c.beginPath(), c.moveTo(-12, -4), c.lineTo(-9, -58), c.quadraticCurveTo(0, -72, 9, -58), c.lineTo(12, -4), (c.fillStyle = w.trim), c.fill();
  };
  const scarf = () => {
    const wave = (i) => (calm ? 0 : Math.sin(clock * 9 - i * 1.1) * 7);
    const pts = [0, 1, 2, 3].map((i) => [16 + i * 27 - turn * i * 14, -58 - i * 5 + wave(i)]);
    line(c, pts, INK, 25), line(c, pts, '#ffd44a', 18);
  };
  const wings = () => {
    if (wheels) for (const s of [-1, 1]) line(c, [[30 * s, 26], [50 * s, 46]], INK, 9), ball(c, 53 * s, 46, 13, 19, INK), ball(c, 53 * s, 46, 5, 8, '#cfc6da');
    // Wings bend up a little towards the tips.
    for (const s of [-1, 1]) {
      const wing = () => (c.moveTo(0, -2), c.lineTo(176 * s, -26), c.quadraticCurveTo(206 * s, -26, 204 * s, -8), c.quadraticCurveTo(200 * s, 8, 172 * s, 9), c.lineTo(0, 36));
      c.beginPath(), wing(), c.closePath(), (c.lineWidth = 10), (c.lineJoin = 'round'), (c.strokeStyle = INK), c.stroke(), (c.fillStyle = w.plane), c.fill();
      c.save(), c.clip();
      poly(c, [[118 * s, -40], [150 * s, -40], [150 * s, 40], [118 * s, 40]], w.trim), poly(c, [[0, 40], [0, 20], [210 * s, -4], [210 * s, 40]], dark), c.restore();
      sew(c, () => (c.moveTo(60 * s, 2), c.lineTo(188 * s, -14)));
    }
  };
  const body = () => {
    ball(c, 0, 0, 67, 63, INK), ball(c, 0, 0, 62, 58, w.plane);
    c.save(), c.beginPath(), c.ellipse(0, 0, 62, 58, 0, 0, TAU), c.clip(), ball(c, 0, 62, 80, 42, dark), c.restore();
    curve(c, 0, 0, 47, 1.12, 1.88, 'rgba(255,255,255,.4)', 7);
  };
  const head = () => {
    c.save(), c.translate(-turn * 5, -86), c.rotate(-roll * 0.25);
    drawPilot(c, w, { back, mood, clock }), c.restore();
    c.beginPath(), c.ellipse(0, -47, 47, 13, 0, 0, Math.PI), (c.lineWidth = 9), (c.strokeStyle = INK), c.stroke();
  };
  if (back) nose(), wings(), body(), head(), scarf(), tail(), button(c, 0, 24, 15, w.trim);
  else tail(), scarf(), wings(), body(), head(), nose();
  c.restore();
}

/** The goose from behind. */
function drawGoose(c, x, y, s, clock, calm, lean) {
  c.save(), c.translate(x, y), c.scale(s, s), c.rotate(lean);
  const flap = calm ? -0.25 : Math.sin(clock * 8) * 0.55 - 0.15;
  for (const side of [-1, 1]) {
    c.save(), c.scale(side, 1), c.rotate(flap);
    c.beginPath(), c.moveTo(16, -22), c.quadraticCurveTo(120, -58, 212, -14), c.quadraticCurveTo(130, 14, 20, 26), c.closePath();
    c.lineWidth = 11, (c.lineJoin = 'round'), (c.strokeStyle = INK), c.stroke(), (c.fillStyle = '#ffffff'), c.fill(), poly(c, [[150, -34], [212, -14], [150, 4]], '#c9c3dc');
    sew(c, () => (c.moveTo(34, 2), c.quadraticCurveTo(110, -22, 146, -16)), '#a79fc4', 5), c.restore();
  }
  line(c, [[0, -20], [0, -84]], INK, 42), line(c, [[0, -20], [0, -84]], '#ffffff', 31), ball(c, 0, -94, 33, 30, INK), ball(c, 0, -94, 27, 25, '#ffffff');
  ball(c, 0, 0, 61, 53, INK), ball(c, 0, 0, 55, 47, '#ffffff'), poly(c, [[-24, 16], [0, -26], [24, 16], [0, 34]], '#e4dff0');
  for (const side of [-1, 1]) ball(c, 20 * side, 48, 14, 8, '#ff9a2b');
  line(c, [[-25, -68], [25, -68]], '#e8384f', 14);
  c.restore();
}

function drawHoop(c, p, item, { next, clock, calm, d }) {
  const { x, y, s } = p;
  const gone = item.got ? Math.min(1, -d * 0.9) : 0;
  const r = 200 * s * (1 + gone * 0.5);
  c.save(), (c.globalAlpha *= 1 - gone);
  const ring = (radius, color, width) => { c.beginPath(), c.arc(x, y, radius, 0, TAU), (c.lineWidth = width), (c.strokeStyle = color), c.stroke(); };
  if (next) c.save(), (c.globalAlpha *= 0.5), ring(r, '#fff6b8', (70 + (calm ? 0 : Math.sin(clock * 6) * 14)) * s), c.restore();
  ring(r, INK, 44 * s), ring(r, item.got || next ? '#ffd44a' : BRIGHT[item.color], 30 * s);
  c.setLineDash([26 * s, 21 * s]), (c.lineCap = 'round'), ring(r, '#fffaf0', 6 * s), c.setLineDash([]);
  box(c, x - 24 * s, y - r - 40 * s, 48 * s, 34 * s, 9 * s, INK), box(c, x - 15 * s, y - r - 33 * s, 30 * s, 20 * s, 6 * s, '#cfc6da');
  c.restore();
}

/** Everything in the sky and on the ground, far things first. `plane` is called at the right moment to draw itself. */
export function drawThings(c, set, game, view, eye, { pos, clock, calm, plane, start = 0, goose = null }) {
  const w = set.world;
  if (game) drawRunway(c, eye, pos, start - 3, 12, w), drawRunway(c, eye, pos, game.strip.at + start, STRIP, w);
  const list = [];
  for (let n = Math.floor((pos - 1.2) / 0.9); n * 0.9 < pos + 26; n++) {
    for (const side of [-1, 1]) {
      const pick = noise(n * 2 + side);
      const at = (n + noise(n * 3 + side) * 0.6) * 0.9;
      list.push({ at, ground: side * (560 + noise(n * 5 + side) * 3400), pic: (noise(n * 11 + side) > 0.5 ? set.decor : set.decor2)[Math.floor(pick * 4)], size: 0.9 + noise(n * 7 + side) * 0.4 });
      if (n % 3 === 0) list.push({ at: at + 0.4, ground: side * (980 + noise(n * 13 + side) * 2300), up: 420 + noise(n * 17 + side) * 1000, pic: set.cloud, size: 1.3 + noise(n) * 1.1 });
    }
  }
  const items = game ? game.items : [];
  const next = items.find((i) => !i.over && i.kind === 'hoop');
  for (const item of items) if (['hoop', 'star', 'heart', 'peaks', 'balloon'].includes(item.kind)) list.push({ at: item.at + start, item });
  if (goose !== null) list.push({ at: pos + 3, goose });
  list.sort((a, b) => b.at - a.at);
  let done = false;
  for (const { at, ground, up = 0, pic, size, item, goose: honk } of list) {
    if (!done && at < pos) plane?.(), (done = true);
    const d = at - pos;
    if (d < -1.3 || d > 26) continue;
    c.globalAlpha = d < 0 ? clamp(1 + d * (item ? 1.6 : 0.75), 0, 1) : clamp((26 - d) / 9, 0, 1);
    if (pic) {
      const p = spot(eye, ground, up, d);
      if (p.x > view.left - 320 * p.s - MORE && p.x < view.right + 320 * p.s + MORE && p.y < view.bottom + 900) stamp(c, pic, p.x, p.y, p.s * size);
      continue;
    }
    if (honk !== undefined) {
      const p = spot(eye, honk.x * WIDE, thingHeight(eye, honk.h) + (calm ? 0 : Math.sin(clock * 8) * 12) + 60, d);
      drawGoose(c, p.x, p.y, p.s * 1.15, clock, calm, honk.lean);
      continue;
    }
    if (item.kind === 'peaks') {
      for (const l of item.lanes) { const p = spot(eye, l * WIDE, 0, d); stamp(c, set.peak, p.x, p.y, p.s); }
      continue;
    }
    const p = spot(eye, (game.spot(item) ?? 0) * WIDE, thingHeight(eye, item.h), d);
    if (item.kind === 'hoop') drawHoop(c, p, item, { next: item === next && d < VIEW * 1.2, clock, calm, d });
    else if (item.kind === 'balloon') stamp(c, set.balloons[item.color], p.x, p.y + 200 * p.s, p.s);
    else if (!item.got) {
      // Stars only show once the goose has dropped them.
      if (item.kind === 'star' && d > 3) continue;
      const bob = calm ? 0 : Math.sin(clock * 4 + item.id) * 9;
      stamp(c, set[item.kind], p.x, p.y + (70 + bob) * p.s, p.s * (item.kind === 'star' ? 1.05 : 1.4));
    }
  }
  c.globalAlpha = 1;
  if (!done) plane?.();
}
/** The plane's shadow, for near the ground. */
export function drawShadow(c, eye, x, alt) {
  if (alt > 0.6) return;
  const p = spot(eye, x * WIDE, 0, 0);
  ball(c, p.x, p.y, 150 * (1 + alt), 17, `rgba(40,20,50,${0.3 * (1 - alt / 0.6)})`);
}

// ---------- Signs ----------
/** Big arrow beside the plane. dir: -1 or 1. */
export function drawArrow(c, x, y, dir, clock, calm) {
  c.save();
  c.translate(x + (calm ? 0 : dir * Math.sin(clock * 7) * 12), y), c.scale(dir, 1);
  c.beginPath();
  for (const p of [[-64, -24], [2, -24], [2, -62], [74, 0], [2, 62], [2, 24], [-64, 24]]) c.lineTo(...p);
  c.closePath(), (c.lineJoin = 'round'), (c.lineWidth = 26), (c.strokeStyle = INK), c.stroke(), (c.lineWidth = 11), (c.strokeStyle = '#fff'), c.stroke(), (c.fillStyle = '#ffd44a'), c.fill();
  c.restore();
}
/** Degrees below level for the left and right arm, as the player sees them. */
const POSES = { level: [0, 0], left: [30, -30], right: [-30, 30], up: [-68, -68], down: [78, 78] };
/** A small picture of what to do with the arms. */
export class PoseSign {
  constructor() {
    this.arms = [0, 0];
  }
  draw(c, w, x, y, pose, dt, clock, calm) {
    const want = POSES[pose] ?? POSES.level;
    const wag = calm || pose === 'level' ? 0 : Math.sin(clock * 5) * 5;
    this.arms = this.arms.map((a, i) => a + (want[i] + wag * Math.sign(want[i]) - a) * (1 - Math.exp(-dt / 0.1)));
    c.save(), c.translate(x, y);
    box(c, -130, -112, 260, 236, 30, 'rgba(58,33,64,.28)'), box(c, -130, -120, 260, 236, 30, '#fffaf0');
    sew(c, () => c.roundRect(-118, -108, 236, 212, 21), '#e8384f', 4, [12, 9]);
    [-1, 1].forEach((s, i) => {
      const a = (this.arms[i] * Math.PI) / 180;
      const [hx, hy] = [s * (24 + Math.cos(a) * 74), 14 + Math.sin(a) * 74];
      line(c, [[24 * s, 14], [hx, hy]], INK, 28), line(c, [[24 * s, 14], [hx, hy]], '#ffd44a', 19), ball(c, hx, hy, 14, 14, w.fur);
    });
    box(c, -37, -6, 74, 92, 25, INK), box(c, -32, -1, 64, 82, 21, w.plane);
    c.translate(0, -42), c.scale(0.68, 0.68), drawPilot(c, w, { back: false, clock });
    c.restore();
  }
}
/** Ribbons of air from the wing tips. trail: places of the plane, newest first: { x, y, roll }. */
export function drawTrail(c, trail, color) {
  for (const s of [-1, 1]) for (let i = 1; i < trail.length; i++) {
    const at = (p, n) => [p.x + Math.cos(p.roll) * 196 * s * (1 + n * 0.035), p.y - 12 + Math.sin(p.roll) * 196 * s + n * 15];
    c.globalAlpha = 0.7 * (1 - i / trail.length);
    c.beginPath(), c.moveTo(...at(trail[i - 1], i - 1)), c.lineTo(...at(trail[i], i));
    c.lineCap = 'butt', (c.lineWidth = 13 + i * 0.7), (c.strokeStyle = color), c.stroke();
  }
  c.globalAlpha = 1;
}
/** Buttons and stars that fly off. t: seconds since. */
export function drawBurst(c, x, y, t, colors, calm) {
  if (t > 0.8) return;
  c.globalAlpha = 1 - t / 0.8;
  for (let i = 0; i < (calm ? 6 : 14); i++) {
    const a = (i / 14) * TAU + noise(i) * 0.5;
    const r = 90 + 420 * t * (0.6 + noise(i + 3) * 0.7);
    button(c, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8 + 260 * t * t, 17 * (1 - t * 0.7), colors[i % colors.length]);
  }
  c.globalAlpha = 1;
}
/** Streaks of wind that rush out from far ahead. much: 0 to 1. */
export function drawWind(c, view, x, much, clock, color) {
  if (much <= 0) return;
  c.strokeStyle = color, (c.lineCap = 'round');
  const count = Math.round(14 + much * 26);
  for (let i = 0; i < count; i++) {
    const go = (clock * (1.1 + much * 1.3) + noise(i)) % 1;
    const a = noise(i + Math.floor(clock * (1.1 + much * 1.3) + noise(i)) * 7) * TAU;
    const [near, far] = [260 + go * go * 900, 260 + go * go * 900 + 60 + go * 260 * (0.5 + much)];
    c.globalAlpha = 0.9 * go * (0.5 + much * 0.5), (c.lineWidth = 2 + go * 6);
    c.beginPath(), c.moveTo(x + Math.cos(a) * near, HORIZON + Math.sin(a) * near * 0.8), c.lineTo(x + Math.cos(a) * far, HORIZON + Math.sin(a) * far * 0.8), c.stroke();
  }
  c.globalAlpha = 1;
}
export function drawConfetti(c, view, since) {
  for (let i = 0; i < 70; i++) {
    const y = view.top - 60 - ((i * 137) % 700) + since * (250 + ((i * 31) % 170));
    if (y < view.bottom) button(c, view.left + ((i * 0.618) % 1) * (view.right - view.left) + Math.sin(since * 2 + i) * 40, y, 9 + (i % 4) * 3, BRIGHT[i % 4]);
  }
}
/** The picture on a button that chooses a place. */
export function drawBadge(c, w, W, H) {
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, w.sky[0]), sky.addColorStop(1, w.sky[1]), (c.fillStyle = sky), c.fillRect(0, 0, W, H);
  for (let i = 0; i < 4; i++) c.fillStyle = w.patch[i], c.fillRect((i % 2) * W * 0.5, H * (i < 2 ? 0.62 : 0.82), W * 0.5, H * 0.2);
  sew(c, () => (c.moveTo(0, H * 0.82), c.lineTo(W, H * 0.82), c.moveTo(W / 2, H * 0.62), c.lineTo(W / 2, H)));
  c.save(), c.translate(W / 2, H * 0.56), c.scale(W / 145, W / 145), drawPilot(c, w, { back: false }), c.restore();
}
