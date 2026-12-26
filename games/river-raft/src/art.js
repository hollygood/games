// Everything is drawn here. The look is a paper theatre: cut-out layers with soft shadows, on a river that runs
// to the horizon. The scene is 900 high; its middle is 0, so left is below 0.
import { FRIENDS, VIEW } from './raft.js';

const TAU = Math.PI * 2;
export const HORIZON = 262;
export const RAFT_Y = 742;
export const LANE = 285;
const RIVER = 530; // from the middle to the bank, at the raft
export const INK = '#1d2b3a';
const DEEP = 5;

/** z: 0 at the raft, 1 as far as the player can see. Gives the size of things there. */
const scale = (z) => 1 / (1 + DEEP * Math.max(-0.17, z));
const height = (s) => HORIZON + (RAFT_Y - HORIZON) * s;
/** The river winds: far away it swings to one side. */
const swing = (pos, z) => (Math.sin(pos * 0.07) * 0.7 + Math.sin(pos * 0.031 + 1) * 0.5) * 250 * (z > 0 ? z * z / (0.4 + z * z) : 0);
const noise = (n) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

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
/** A picture drawn once and used often. (0, 0) is the middle of its bottom edge. Shapes get a paper shadow. */
function cutout(w, h, draw, { below = 30, shadow = true, sharp = 1 } = {}) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w * sharp, (h + below) * sharp];
  const c = canvas.getContext('2d');
  c.scale(sharp, sharp);
  c.translate(w / 2, h);
  if (shadow) c.shadowColor = 'rgba(20,20,45,.28)', (c.shadowBlur = 9), (c.shadowOffsetY = 5);
  draw(c);
  return { canvas, w, h: h + below, top: h };
}
const stamp = (c, pic, x, y, s = 1) => c.drawImage(pic.canvas, x - (pic.w / 2) * s, y - pic.top * s, pic.w * s, pic.h * s);

// ---------- Animals. Each head is about 100 wide, around (0, 0) ----------
const eyes = (c, x, y, r = 8, shut = false) => {
  for (const s of [-1, 1]) {
    if (shut) curve(c, x * s, y, r, 0.1, 0.9, INK, 4);
    else ball(c, x * s, y, r, r * 1.1, INK), ball(c, x * s + r * 0.3, y - r * 0.4, r * 0.33, r * 0.33, '#fff');
  }
};
const smile = (c, y, r = 10) => curve(c, 0, y, r, 0.15, 0.85, INK, 4);
export const HEADS = {
  bunny(c) {
    for (const s of [-1, 1]) ball(c, 20 * s, -66, 14, 42, '#fbf4ee', 0.16 * s), ball(c, 20 * s, -62, 6, 28, '#ffb3bf', 0.16 * s);
    ball(c, 0, 0, 48, 43, '#fbf4ee'), eyes(c, 18, -4), ball(c, 0, 10, 7, 5, '#ff8296'), smile(c, 14);
  },
  mouse(c) {
    for (const s of [-1, 1]) ball(c, 38 * s, -36, 27, 27, '#a9b0c4'), ball(c, 38 * s, -36, 16, 16, '#ffc1cd');
    ball(c, 0, 0, 46, 40, '#b8bfd2'), eyes(c, 17, -6), ball(c, 0, 9, 8, 6, '#ff7d95'), smile(c, 14);
  },
  monkey(c) {
    for (const s of [-1, 1]) ball(c, 49 * s, -4, 17, 18, '#8a5537'), ball(c, 49 * s, -4, 9, 10, '#f4cfa3');
    ball(c, 0, -2, 48, 45, '#8a5537');
    for (const s of [-1, 1]) ball(c, 16 * s, -8, 20, 21, '#f4cfa3');
    ball(c, 0, 16, 34, 24, '#f4cfa3'), eyes(c, 15, -8), smile(c, 16, 14);
  },
  dog(c) {
    ball(c, 0, 0, 47, 44, '#f7e3c1'), ball(c, -20, -12, 23, 24, '#c98a4b');
    for (const s of [-1, 1]) ball(c, 46 * s, 2, 16, 35, '#a4652f', -0.2 * s);
    eyes(c, 19, -8), ball(c, 0, 9, 12, 9, INK), smile(c, 18), ball(c, 0, 33, 8, 10, '#ff7d95');
  },
  bee(c) {
    for (const s of [-1, 1]) line(c, [[14 * s, -36], [24 * s, -62]], INK, 5), ball(c, 25 * s, -65, 8, 8, INK), ball(c, 56 * s, -14, 26, 18, '#dff5ff', -0.5 * s);
    ball(c, 0, 0, 47, 43, '#ffd034'), c.save(), c.beginPath(), c.ellipse(0, 0, 47, 43, 0, 0, TAU), c.clip();
    c.shadowColor = 'transparent', (c.fillStyle = INK), c.fillRect(-50, -34, 100, 12), c.fillRect(-50, 26, 100, 12), c.restore();
    eyes(c, 18, -4), smile(c, 6);
  },
  cat(c) {
    for (const s of [-1, 1]) poly(c, [[14 * s, -34], [48 * s, -66], [48 * s, -8]], '#f0903f'), poly(c, [[24 * s, -34], [42 * s, -51], [42 * s, -18]], '#ffc7b0');
    ball(c, 0, 0, 49, 42, '#f0903f'), ball(c, 0, 16, 24, 17, '#fff0dd'), eyes(c, 20, -6), ball(c, 0, 8, 6, 5, '#ff6f86'), smile(c, 13, 9);
    for (const s of [-1, 1]) for (const d of [0, 9]) line(c, [[28 * s, 12 + d], [56 * s, 8 + d * 1.6]], INK, 3);
  },
  squirrel(c) {
    for (const s of [-1, 1]) poly(c, [[14 * s, -34], [36 * s, -74], [46 * s, -18]], '#b5552b');
    ball(c, 0, 0, 45, 42, '#cc6a37'), ball(c, 0, 14, 28, 22, '#ffe6c9'), eyes(c, 19, -7), ball(c, 0, 5, 7, 5, INK), smile(c, 10), box(c, -7, 20, 6, 10, 2, '#fff'), box(c, 1, 20, 6, 10, 2, '#fff');
  },
  frog(c) {
    for (const s of [-1, 1]) ball(c, 26 * s, -34, 20, 20, '#5fbf4a');
    ball(c, 0, 0, 52, 40, '#5fbf4a'), ball(c, 0, 16, 38, 20, '#d5f2a8');
    for (const s of [-1, 1]) ball(c, 26 * s, -35, 13, 13, '#fff'), ball(c, 26 * s, -34, 7, 8, INK);
    curve(c, 0, -8, 32, 0.2, 0.8, INK, 4);
  },
};
export const THINGS = {
  carrot(c) {
    for (const a of [-0.5, 0, 0.5]) ball(c, 26 + a * 26, -42 + Math.abs(a) * 8, 9, 24, '#4aa84a', 0.5 + a);
    poly(c, [[2, -40], [40, -8], [24, 6], [-46, 52], [-52, 46], [-12, -28]], '#ff7f27');
    for (const [x, y] of [[-8, -12], [8, 4], [-24, 14]]) line(c, [[x, y], [x + 12, y + 9]], '#d95d10', 4);
  },
  cheese(c) {
    poly(c, [[-54, 10], [34, -40], [54, 0], [54, 40], [-54, 40]], '#ffcb2f'), poly(c, [[-54, 10], [54, 2], [54, 40], [-54, 40]], '#f7b500');
    ball(c, -22, 26, 9, 8, '#c98500'), ball(c, 14, 20, 12, 10, '#c98500'), ball(c, 38, 32, 7, 6, '#c98500');
  },
  banana(c) {
    c.beginPath(), c.moveTo(-48, -26), c.quadraticCurveTo(-30, 52, 50, 22), c.quadraticCurveTo(58, 14, 48, 6), c.quadraticCurveTo(2, 12, -32, -38), c.closePath();
    c.fillStyle = '#ffd92e', c.fill(), line(c, [[-41, -32], [-46, -46]], '#6b4a1d', 10), ball(c, 52, 14, 6, 8, '#6b4a1d');
  },
  bone(c) {
    c.save(), c.rotate(-0.5), line(c, [[-34, 0], [34, 0]], '#fff8ea', 22);
    for (const x of [-40, 40]) for (const y of [-12, 12]) ball(c, x, y, 15, 15, '#fff8ea');
    c.restore();
  },
  flower(c) {
    line(c, [[0, 10], [0, 56]], '#3d9a4b', 9), ball(c, 17, 42, 17, 8, '#3d9a4b', -0.5);
    for (let i = 0; i < 6; i++) ball(c, Math.cos((i * TAU) / 6) * 25, Math.sin((i * TAU) / 6) * 25 - 14, 18, 18, '#ff6fa5');
    ball(c, 0, -14, 15, 15, '#ffd034');
  },
  fish(c) {
    poly(c, [[24, 0], [58, -28], [58, 28]], '#2f7fd6'), ball(c, -8, 0, 44, 27, '#4aa3f0'), ball(c, -8, 10, 30, 14, '#bfe2ff');
    ball(c, -32, -6, 7, 7, '#fff'), ball(c, -33, -6, 4, 4, INK), curve(c, 0, -2, 14, -0.4, 0.4, '#2f7fd6', 4);
  },
  acorn(c) {
    ball(c, 0, 14, 32, 38, '#d98b3a'), poly(c, [[-8, 48], [8, 48], [0, 60]], '#a8621f'), ball(c, 0, -14, 42, 23, '#7a4a28'), line(c, [[0, -34], [6, -52]], '#7a4a28', 9);
  },
  fly(c) {
    for (const s of [-1, 1]) ball(c, 24 * s, -22, 29, 16, '#cfeaff', 0.6 * s);
    ball(c, 0, 14, 21, 30, '#4b4f66'), ball(c, 0, -18, 19, 16, '#363a4e');
    for (const s of [-1, 1]) ball(c, 11 * s, -21, 9, 10, '#ff5a4d');
  },
};
function duckling(c) {
  ball(c, 0, -20, 34, 22, '#ffd42e'), poly(c, [[-28, -26], [-50, -40], [-34, -12]], '#ffd42e'), ball(c, -6, -20, 17, 11, '#f7b71c');
  ball(c, 18, -52, 21, 20, '#ffd42e'), poly(c, [[34, -56], [56, -48], [34, -42]], '#ff7f27'), ball(c, 24, -57, 4, 5, INK);
}

// ---------- Rocks ----------
const ROCKS = {
  boulder(c, w) {
    poly(c, [[-108, 0], [-92, -62], [-50, -104], [-6, -92], [30, -118], [82, -78], [108, 0]], w.stone);
    c.shadowColor = 'transparent';
    poly(c, [[-108, 0], [-92, -62], [-62, -30], [-30, 0]], w.stone2), poly(c, [[30, -118], [82, -78], [108, 0], [60, 0], [48, -60]], w.stone2);
    poly(c, [[-50, -104], [-6, -92], [-30, -74]], '#a7a2ad');
  },
  ice(c, w) {
    poly(c, [[-106, 0], [-84, -80], [-40, -70], [-12, -146], [40, -100], [66, -112], [106, 0]], w.stone);
    c.shadowColor = 'transparent';
    poly(c, [[-12, -146], [40, -100], [26, 0], [-20, 0]], '#e9f9ff'), poly(c, [[66, -112], [106, 0], [60, 0]], w.stone2), poly(c, [[-84, -80], [-106, 0], [-64, 0]], w.stone2);
  },
  hippo(c, w) {
    for (const s of [-1, 1]) ball(c, 52 * s, -112, 17, 19, w.stone2), ball(c, 52 * s, -110, 9, 11, '#d99ab8');
    ball(c, 0, -58, 88, 62, w.stone), ball(c, 0, -24, 104, 44, '#b3a4cd');
    for (const s of [-1, 1]) ball(c, 36 * s, -42, 10, 8, w.stone2), curve(c, 42 * s, -86, 13, 0.1, 0.9, INK, 6);
    curve(c, 0, -34, 34, 0.2, 0.8, w.stone2, 6);
  },
  turtle(c, w) {
    ball(c, 0, -34, 108, 34, '#c4d98c'), ball(c, 0, -62, 92, 62, w.stone);
    c.shadowColor = 'transparent';
    for (const [x, y, r] of [[0, -82, 24], [-46, -60, 18], [46, -60, 18], [-20, -40, 14], [24, -40, 14]]) ball(c, x, y, r * 1.15, r, w.stone2);
    c.shadowColor = 'rgba(20,20,45,.28)', ball(c, 0, -24, 38, 31, '#c4d98c');
    for (const s of [-1, 1]) curve(c, 15 * s, -30, 8, 0.1, 0.9, INK, 5);
    smile(c, -20, 9);
  },
};
/** White water in front of anything standing in the river. */
function foam(c, width, w) {
  c.shadowColor = 'transparent';
  for (let i = -3; i <= 3; i++) ball(c, (i * width) / 3.4, 2 + Math.abs(i) * -1.5, width / 5.2, 12, w.foam);
}

// ---------- Trees and other things on the banks ----------
const TREES = {
  round(c, w, i) {
    const color = w.leaf[i % 4];
    line(c, [[0, 0], [0, -120]], w.wood2, 24);
    for (const [x, y, r] of [[-46, -140, 56], [48, -146, 54], [0, -200, 66]]) ball(c, x, y, r, r, color);
    c.shadowColor = 'transparent';
    for (const [x, y] of [[-30, -160], [40, -170], [6, -224], [-6, -140]]) ball(c, x, y, 14, 9, 'rgba(255,255,255,.22)', -0.5);
  },
  fir(c, w, i) {
    line(c, [[0, 0], [0, -50]], w.wood2, 24);
    for (const [y, r] of [[-40, 92], [-110, 74], [-172, 54]]) poly(c, [[-r, y], [0, y - 108], [r, y]], w.leaf[i % 4]), poly(c, [[-r * 0.44, y - 60], [0, y - 108], [r * 0.44, y - 60], [r * 0.16, y - 50], [-r * 0.12, y - 62]], '#fff');
  },
  blossom(c, w, i) {
    line(c, [[10, 0], [-6, -70], [14, -140]], w.wood2, 20), line(c, [[-4, -76], [-54, -140]], w.wood2, 12), line(c, [[4, -96], [60, -150]], w.wood2, 12);
    for (const [x, y, r] of [[-66, -150, 44], [66, -160, 48], [10, -190, 58], [-26, -214, 40], [40, -216, 40]]) ball(c, x, y, r, r * 0.82, w.leaf[(i + (x > 0 ? 1 : 0)) % 4]);
  },
  mushroom(c, w, i) {
    line(c, [[0, 0], [0, -110]], '#d9d0ef', 40);
    c.beginPath(), c.ellipse(0, -110, 104, 92, 0, Math.PI, TAU), c.closePath(), (c.fillStyle = w.leaf[i % 4]), c.fill();
    c.shadowColor = 'transparent';
    for (const [x, y, r] of [[-54, -138, 13], [0, -168, 18], [52, -136, 12]]) ball(c, x, y, r * 1.2, r, 'rgba(255,255,255,.75)');
  },
};
const BUSH = {
  autumn: (c, w) => { for (const [x, r] of [[-38, 32], [38, 30], [0, 44]]) ball(c, x, -r * 0.6, r, r * 0.8, '#9aa03a'); },
  ice: (c) => { ball(c, 0, -8, 70, 32, '#fff'), ball(c, 30, -22, 34, 28, '#eaf5fc'); },
  lotus: (c) => { for (let i = -2; i < 3; i++) line(c, [[i * 13, 0], [i * 22, -70 - (i % 2 ? 0 : 26)]], '#4d8f45', 9); ball(c, -44, -78, 9, 22, '#8a5a3a'), ball(c, 0, -112, 9, 22, '#8a5a3a'); },
  lantern: (c) => { line(c, [[0, 0], [0, -100], [34, -118]], '#1d1840', 9), box(c, 16, -112, 38, 46, 14, '#ffc34d'), box(c, 26, -100, 18, 24, 8, '#fff2b8'); },
};

// ---------- The branch over the river ----------
function branch(c, w) {
  const { id } = w;
  for (const s of [-1, 1]) line(c, [[640 * s, 20], [628 * s, -300], [600 * s, -430]], w.wood2, 74);
  c.beginPath(), c.moveTo(-640, -330), c.bezierCurveTo(-300, -262, 240, -330, 640, -276);
  c.lineWidth = 62, (c.strokeStyle = w.wood), (c.lineCap = 'round'), c.stroke();
  c.shadowColor = 'transparent';
  c.beginPath(), c.moveTo(-600, -338), c.bezierCurveTo(-300, -276, 240, -344, 600, -292), (c.lineWidth = 8), (c.strokeStyle = 'rgba(255,255,255,.2)'), c.stroke();
  c.shadowColor = 'rgba(20,20,45,.28)';
  for (let i = 0; i < 25; i++) {
    const x = -590 + i * 49;
    const y = -300 + Math.sin(i * 0.5) * 12;
    const drop = 26 + noise(i) * 38;
    if (id === 'ice') {
      ball(c, x, y - 30, 36, 17, '#fff');
      if (i % 2) poly(c, [[x - 13, y + 18], [x + 13, y + 18], [x, y + 34 + drop]], '#d8f3ff');
    } else {
      ball(c, x, y + 20, 13, drop, w.leaf[i % 4], (noise(i + 9) - 0.5) * 0.7);
      ball(c, x + 18, y - 32, 30, 20, w.leaf[(i + 1) % 4]);
    }
  }
  // Somebody is asleep up there.
  c.save(), c.translate(-140, -372), ball(c, 34, 14, 58, 34, '#8f7a66'), ball(c, -22, 4, 34, 31, '#a8927c'), ball(c, -26, 8, 24, 20, '#efe0c8');
  for (const s of [-1, 1]) curve(c, -26 + 11 * s, 4, 6, 0.1, 0.9, INK, 4);
  ball(c, -26, 13, 5, 4, INK), c.restore();
}

// ---------- Homes at the end of a ferry ride ----------
function dock(c, w, thing) {
  for (const x of [-92, 92]) line(c, [[x, 14], [x, -48]], w.wood2, 20);
  box(c, -122, -58, 244, 30, 8, w.wood);
  for (const x of [-62, 0, 62]) box(c, x - 2, -58, 4, 30, 0, w.wood2);
  // The sign is high up, so the captain never stands in front of it.
  box(c, -76, -160, 152, 104, 12, '#fff4dc'), box(c, -24, -122, 48, 66, [24, 24, 0, 0], w.wood2), poly(c, [[-104, -150], [0, -226], [104, -150]], w.hat);
  line(c, [[0, -190], [0, -260]], w.wood2, 16), box(c, -84, -404, 168, 158, 26, w.wood), box(c, -73, -393, 146, 136, 18, '#ffffff');
  c.save(), c.translate(0, -325), THINGS[thing](c), c.restore();
}

/** All the pictures of one world. */
export function makeSet(w) {
  const trees = [0, 1, 2, 3].map((i) => cutout(300, 310, (c) => TREES[w.tree](c, w, i)));
  return {
    world: w, trees,
    bush: cutout(200, 150, (c) => BUSH[w.id](c, w)),
    rock: cutout(280, 180, (c) => (ROCKS[w.rock](c, w), foam(c, 116, w)), { sharp: 1.5 }),
    branch: cutout(1460, 480, (c) => branch(c, w)),
    duckling: cutout(140, 90, (c) => (duckling(c), foam(c, 34, w)), { sharp: 1.5 }),
    rider: cutout(140, 90, duckling),
    pad: cutout(180, 50, (c) => ball(c, 0, 0, 78, 22, w.id === 'ice' ? '#f4fbff' : '#58b35c')),
    heart: cutout(140, 120, (c) => {
      c.beginPath(), c.moveTo(0, -8), c.bezierCurveTo(-84, -60, -44, -124, 0, -84), c.bezierCurveTo(44, -124, 84, -60, 0, -8);
      c.fillStyle = '#ff3d5e', c.fill(), ball(c, -22, -78, 9, 14, 'rgba(255,255,255,.6)', 0.7);
    }),
    heads: Object.fromEntries(Object.entries(HEADS).map(([id, draw]) => [id, cutout(180, 120, (c) => draw(c), { below: 70, sharp: 1.5 })])),
    docks: Object.fromEntries(Object.values(FRIENDS).map((t) => [t, cutout(280, 420, (c) => dock(c, w, t), { sharp: 1.2 })])),
  };
}

// ---------- The captain ----------
/** pose: { low: 0 standing to 1 crouching, tilt: leaning into a turn, paddle: which side and how far }.
 * back: seen from behind, as while steering. The feet are at (x, y). */
export function drawCaptain(c, w, { x = 0, y = 0, size = 1, low = 0, tilt = 0, stroke = 0, side = 1, back = false, mood = 'smile', clock = 1 } = {}) {
  c.save();
  c.translate(x, y), c.scale(size * (1 + low * 0.1), size), c.rotate(tilt);
  const { kind, body, light, dark, hat } = w;
  const hip = -44 + low * 14;
  const chest = -128 + low * 62;
  const head = -204 + low * 96;
  const outline = kind === 'penguin' ? '#46557c' : null;
  // Tail
  if (back) {
    if (kind === 'otter') c.beginPath(), c.moveTo(-14, hip), c.quadraticCurveTo(-70, -10, -84, 16), c.quadraticCurveTo(-30, 26, 16, hip), (c.fillStyle = dark), c.fill();
    if (kind === 'tiger' || kind === 'cat') line(c, [[0, hip], [54, hip + 16], [82, hip - 18], [74, hip - 58]], body, 19), line(c, [[82, hip - 28], [74, hip - 58]], dark, 19);
  }
  for (const s of [-1, 1]) line(c, [[25 * s, hip], [(29 + low * 20) * s, hip + 22 - low * 4], [30 * s, -8]], kind === 'penguin' ? '#ff9a2b' : dark, 27), ball(c, 34 * s, -5, 25, 13, kind === 'penguin' ? '#ff9a2b' : dark);
  if (outline) ball(c, 0, (hip + chest) / 2, 68, (hip - chest) / 2 + 42, outline);
  ball(c, 0, (hip + chest) / 2, 63, (hip - chest) / 2 + 37, body);
  if (!back) ball(c, 0, (hip + chest) / 2 + 8, 42, (hip - chest) / 2 + 24, light);
  else if (kind === 'tiger') for (const d of [-0.3, 0.2, 0.7]) curve(c, 0, chest + (hip - chest) * d, 46, 0.32, 0.68, dark, 9);
  // Life jacket
  c.save(), c.beginPath(), c.ellipse(0, (hip + chest) / 2, 66, (hip - chest) / 2 + 39, 0, 0, TAU), c.clip();
  c.fillStyle = '#ff7a1a', c.fillRect(-80, chest - 8, 160, (hip - chest) * 0.72 + 8), (c.fillStyle = '#ffe14d'), c.fillRect(-80, chest + (hip - chest) * 0.36, 160, 13);
  if (!back) c.fillStyle = light, c.fillRect(-9, chest - 8, 18, (hip - chest) * 0.72 + 8);
  c.restore();
  // Paddle and arms
  const sweep = Math.sin(stroke) * 26;
  const top = [30 * side, chest - 12 + low * 20];
  const grip = [84 * side + sweep * 0.4, chest + 50 - low * 26];
  const blade = [128 * side + sweep, 26];
  line(c, [top, blade], w.wood2, 12);
  c.save(), c.translate(...blade), c.rotate(-0.32 * side), box(c, -17, -34, 34, 66, 15, w.hat), c.restore();
  for (const [from, to] of [[[-46 * side, chest + 12], top], [[46 * side, chest + 12], grip]]) line(c, [from, [(from[0] + to[0]) / 2 + 12 * side, (from[1] + to[1]) / 2 + 12], to], outline ?? body, 25), ball(c, ...to, 16, 16, dark);
  // Head
  c.translate(0, head);
  if (kind === 'otter') for (const s of [-1, 1]) ball(c, 54 * s, -26, 16, 16, dark);
  if (kind === 'tiger') for (const s of [-1, 1]) ball(c, 48 * s, -42, 22, 22, body), ball(c, 48 * s, -42, 11, 11, back ? dark : light);
  if (kind === 'cat') for (const s of [-1, 1]) poly(c, [[18 * s, -42], [58 * s, -82], [62 * s, -14]], body), back || poly(c, [[30 * s, -42], [52 * s, -64], [54 * s, -26]], '#ffb8c4');
  if (outline) ball(c, 0, 0, 66, 58, outline);
  ball(c, 0, 0, 62, 54, body);
  if (kind === 'tiger') for (const s of [-1, 1]) for (const d of [-8, 12]) line(c, [[(back ? 22 : 42) * s, d], [58 * s, d - 3]], dark, 8);
  if (kind === 'cat' && back) for (const d of [-10, 8, 26]) line(c, [[-16, d], [16, d]], dark, 7);
  if (!back) {
    if (kind === 'penguin') for (const s of [-1, 1]) ball(c, 21 * s, 2, 28, 33, light);
    ball(c, 0, 20, 36, 25, light);
    const shut = mood === 'happy' || clock % 3.7 < 0.12;
    if (shut) for (const s of [-1, 1]) curve(c, 23 * s, 0, 10, 1.1, 1.9, INK, 6);
    else eyes(c, 23, -4, 9);
    if (kind === 'penguin') poly(c, [[-15, 8], [15, 8], [0, 26]], '#ff9a2b');
    else ball(c, 0, 9, 11, 8, kind === 'cat' ? '#ff8296' : INK), mood === 'happy' ? (c.beginPath(), c.arc(0, 20, 14, 0, Math.PI), c.closePath(), (c.fillStyle = '#8d2740'), c.fill()) : smile(c, 17, 12);
    for (const s of [-1, 1]) ball(c, 44 * s, 17, 9, 6, 'rgba(255,80,110,.4)');
  }
  // Captain's hat
  ball(c, 0, -36, 58, 16, w.wood2), box(c, -42, -82, 84, 46, [26, 26, 6, 6], hat), box(c, -42, -52, 84, 12, 0, '#fff');
  c.restore();
}

/** The raft with everybody on it. Its middle is at (x, y). */
export function drawRaft(c, set, { x, y = RAFT_Y, pose, ducklings = 0, rider = null, clock = 0, calm = false, tilt = 0, blink = false, flip = false }) {
  const w = set.world;
  c.save();
  c.translate(x, y + (calm ? 0 : Math.sin(clock * 2.3) * 5)), c.rotate(tilt);
  if (blink && Math.floor(clock * 9) % 2) c.globalAlpha = 0.55;
  ball(c, 0, 48, 205, 28, 'rgba(10,30,50,.25)');
  for (let i = 0; i < 6; i++) ball(c, -170 + i * 68, 52 + (calm ? 0 : Math.sin(clock * 6 + i) * 4), 34, 11, w.foam);
  // The far edge, then six logs seen from their ends
  poly(c, [[-138, -34], [138, -34], [176, 26], [-176, 26]], w.wood);
  for (let i = 1; i < 6; i++) line(c, [[-138 + i * 46, -34], [-176 + i * 58.6, 26]], w.wood2, 5);
  line(c, [[-146, -20], [146, -20]], '#e9cf9c', 9);
  // The flag
  line(c, [[-124, -26], [-124, -232]], w.wood2, 9);
  const wave = calm ? 0 : Math.sin(clock * 5) * 9;
  c.beginPath(), c.moveTo(-124, -230), c.quadraticCurveTo(-166, -238 + wave, -204, -208 + wave), c.quadraticCurveTo(-166, -190 + wave, -124, -178), (c.fillStyle = w.hat), c.fill();
  if (rider) stamp(c, set.heads[rider], 108, -34 + (calm ? 0 : Math.abs(Math.sin(clock * 4)) * -5), 0.74), box(c, 80, -34, 56, 40, 18, '#ffb347');
  drawCaptain(c, w, { ...pose, y: 6, clock, back: !flip });
  const rows = Math.min(ducklings, 15);
  for (let i = 0; i < rows; i++) {
    const back = i >= 8;
    stamp(c, set.rider, (back ? -132 + (i - 8) * 44 : -152 + i * 43.5), (back ? 12 : 30) + (calm ? 0 : Math.max(0, Math.sin(clock * 5 + i * 1.3)) * -5), 0.6);
  }
  line(c, [[-172, 34], [172, 34]], w.wood2, 34);
  for (let i = 0; i < 6; i++) ball(c, -152 + i * 61, 36, 30, 21, w.wood), ball(c, -152 + i * 61, 36, 20, 14, '#e2b47c'), ball(c, -152 + i * 61, 36, 9, 6, w.wood);
  c.restore();
}

// ---------- The place ----------
export function drawPlace(c, view, w) {
  const sky = c.createLinearGradient(0, view.top, 0, HORIZON);
  w.sky.forEach((color, i) => sky.addColorStop(i, color));
  c.fillStyle = sky, c.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
  if (w.id === 'lantern') {
    for (let i = 0; i < 80; i++) ball(c, view.left + noise(i) * (view.right - view.left), view.top + noise(i + 99) * (HORIZON - 40 - view.top), 1.4 + noise(i + 7) * 2, 1.4 + noise(i + 7) * 2, '#ffeec2');
    ball(c, 330, 90, 52, 52, '#ffe9b0'), ball(c, 352, 76, 46, 46, '#372c68');
  } else {
    ball(c, 330, 104, 76, 76, 'rgba(255,255,255,.35)'), ball(c, 330, 104, 54, 54, w.id === 'ice' ? '#fffbe0' : '#fff3b5');
    for (const [x, y, s] of [[-420, 92, 1], [-60, 58, 0.7], [560, 150, 0.9], [-760, 150, 0.8]]) for (const d of [-46, 0, 46]) ball(c, x + d * s, y - (d ? 0 : 16) * s, 48 * s, 27 * s, 'rgba(255,255,255,.75)');
  }
  c.save();
  c.shadowColor = 'rgba(30,30,60,.18)', (c.shadowBlur = 16), (c.shadowOffsetY = -3);
  w.far.forEach((color, n) => {
    const base = HORIZON - 74 + n * 40;
    c.beginPath(), c.moveTo(view.left - 20, HORIZON + 90);
    for (let x = view.left - 20; x <= view.right + 40; x += 20) {
      const u = x / (190 - n * 30) + n * 9;
      const peak = w.id === 'ice' || w.id === 'autumn' ? Math.abs(((u % 2) + 2) % 2 - 1) * 84 * (0.7 + 0.5 * Math.sin(u * 0.7)) : (Math.sin(u) + Math.sin(u * 0.47 + 2)) * 34 + 30;
      c.lineTo(x, base - peak * (1 - n * 0.22));
    }
    c.lineTo(view.right + 40, HORIZON + 90), c.closePath(), (c.fillStyle = color), c.fill();
  });
  c.restore();
}

/** Banks and water. Drawn from the horizon down in strips, so the river can wind. */
export function drawRiver(c, view, w, pos, clock, calm) {
  c.fillStyle = w.bank, c.fillRect(view.left, HORIZON + 4, view.right - view.left, view.bottom - HORIZON);
  const edge = (half) => {
    const [left, right] = [[], []];
    for (let i = 0; i <= 26; i++) {
      const s = 0.075 + ((view.bottom + 30 - HORIZON) / (RAFT_Y - HORIZON) - 0.075) * (i / 26) ** 1.7;
      const z = (1 / s - 1) / DEEP;
      const mid = calm ? 0 : swing(pos, Math.min(z, 1.7));
      const rough = 16 * Math.sin((pos + z * VIEW) * 1.9);
      left.push([mid - (half + rough) * s, height(s)]), right.push([mid + (half - rough) * s, height(s)]);
    }
    return [...left, ...right.reverse()];
  };
  poly(c, edge(RIVER + 74), w.bank2), poly(c, edge(RIVER + 24), w.foam), poly(c, edge(RIVER), w.water[0]), poly(c, edge(RIVER * 0.8), w.water[1]);
  // Ripples that run towards the player
  for (let i = 0; i < 44; i++) {
    const n = Math.floor(pos * 2.6) + i;
    const z = (n / 2.6 - pos) / VIEW;
    if (z < -0.12 || z > 1.4) continue;
    const s = scale(z);
    const at = (noise(n) * 2 - 1) * (RIVER - 60);
    const long = (36 + noise(n + 5) * 70) * s;
    const x = (calm ? 0 : swing(pos, z)) + at * s;
    const y = height(s);
    c.globalAlpha = 0.55 * Math.min(1, (1.4 - z) * 3);
    c.beginPath(), c.moveTo(x - long, y), c.quadraticCurveTo(x, y - 13 * s, x + long, y), (c.lineWidth = Math.max(1, 7 * s)), (c.lineCap = 'round'), (c.strokeStyle = w.foam), c.stroke();
  }
  c.globalAlpha = 1;
}

/** Everything standing on the river and its banks, far things first. `raft` is called at the right moment to draw itself. */
export function drawThings(c, set, game, view, { pos, clock, calm, raft, items = [] }) {
  const list = [];
  for (let n = Math.floor((pos - 1.6) / 0.62); n * 0.62 < pos + VIEW * 1.5; n++) {
    for (const side of [-1, 1]) {
      const pick = noise(n * 2 + side);
      const at = n * 0.62 + noise(n * 3 + side) * 0.4;
      const out = RIVER + 150 + noise(n * 5 + side) * 420;
      list.push({ at, bank: side * out, pic: pick < 0.62 ? set.trees[Math.floor(pick * 97) % 4] : set.bush, size: 0.95 + noise(n * 7 + side) * 0.4 });
    }
  }
  for (const item of items) list.push({ at: item.at, item });
  list.sort((a, b) => b.at - a.at);
  let done = false;
  for (const { at, bank, pic, size, item } of list) {
    if (!done && at < pos) raft?.(), (done = true);
    const z = (at - pos) / VIEW;
    if (z < -0.165 || z > 1.5) continue;
    const s = scale(z);
    const [mid, y] = [calm ? 0 : swing(pos, z), height(s)];
    const seen = Math.min(1, (1.5 - z) * 3);
    c.globalAlpha = z < 0 ? Math.max(0, 1 + z * (item ? 9 : 5)) : seen;
    if (pic) {
      const x = mid + bank * s;
      if (x > view.left - 200 * s && x < view.right + 200 * s) stamp(c, pic, x, y, s * size);
    } else drawItem(c, set, item, mid, y, s, { clock, calm, z });
  }
  c.globalAlpha = 1;
  if (!done) raft?.();
}

function drawItem(c, set, item, mid, y, s, { clock, calm }) {
  const bob = calm ? 0 : Math.sin(clock * 3 + item.id) * 6 * s;
  const x = mid + (item.lane ?? 0) * LANE * s;
  if (item.kind === 'rocks') for (const l of item.lanes) stamp(c, set.rock, mid + l * LANE * s, y, s * 1.04);
  else if (item.kind === 'branch') {
    // When the river has waited long enough, the branch is lifted out of the way.
    const lift = item.lift ?? 0;
    stamp(c, set.branch, mid, y - lift * 220 * s, s);
  } else if (item.kind === 'duckling' && !item.got) stamp(c, set.duckling, x, y + bob, s * 1.15);
  else if (item.kind === 'heart' && !item.got) stamp(c, set.heart, x, y - 14 * s + bob, s * 1.1);
  else if (item.kind === 'friend') {
    stamp(c, set.pad, x, y, s * 1.3);
    if (!item.ok) box(c, x - 34 * s, y - 62 * s, 68 * s, 56 * s, 24 * s, '#ffb347'), stamp(c, set.heads[item.who], x, y - 82 * s + bob, s);
  } else if (item.kind === 'docks') {
    item.signs.forEach((t, i) => {
      const at = mid + (i - 1) * LANE * s;
      const home = item.home && i - 1 === item.lane;
      stamp(c, set.docks[t], at + (item.no === i - 1 && !calm ? Math.sin(clock * 30) * 5 * s : 0), y, s);
      if (home) stamp(c, set.heads[item.who], at + 66 * s, y - 88 * s - (calm ? 0 : Math.abs(Math.sin(clock * 7)) * 26 * s), s * 0.72);
      if (item.no === i - 1) line(c, [[at - 54 * s, y - 379 * s], [at + 54 * s, y - 271 * s]], '#e0263f', 18 * s), line(c, [[at + 54 * s, y - 379 * s], [at - 54 * s, y - 271 * s]], '#e0263f', 18 * s);
    });
  } else if (item.kind === 'end') {
    for (const side of [-1, 1]) line(c, [[mid + side * (RIVER + 30) * s, y], [mid + side * (RIVER + 30) * s, y - 470 * s]], set.world.wood2, 34 * s);
    for (let i = 0; i < 12; i++) {
      const a = mid + (-1 + i / 6) * (RIVER + 30) * s;
      const wide = ((RIVER + 30) / 6) * s;
      poly(c, [[a, y - 460 * s + Math.sin((i / 12) * Math.PI) * 60 * s], [a + wide, y - 460 * s + Math.sin(((i + 1) / 12) * Math.PI) * 60 * s], [a + wide / 2, y - 350 * s + Math.sin(((i + 0.5) / 12) * Math.PI) * 60 * s]], ['#ff5a5f', '#ffd034', '#38b6a0', '#4a90e8'][i % 4]);
    }
  }
}

// ---------- Signs ----------
/** Big arrow over the water: which way to go, or down. dir: -1, 1 or 0 for down. */
export function drawArrow(c, x, y, dir, clock, calm) {
  c.save();
  c.translate(x + (calm ? 0 : dir * Math.sin(clock * 7) * 12), y + (calm || dir ? 0 : Math.sin(clock * 7) * 12));
  c.rotate(dir ? (dir > 0 ? 0 : Math.PI) : Math.PI / 2);
  const shape = [[-70, -26], [4, -26], [4, -66], [78, 0], [4, 66], [4, 26], [-70, 26]];
  c.beginPath(), shape.forEach((p) => c.lineTo(...p)), c.closePath();
  c.lineJoin = 'round', (c.lineWidth = 26), (c.strokeStyle = INK), c.stroke(), (c.lineWidth = 10), (c.strokeStyle = '#fff'), c.stroke(), (c.fillStyle = '#ffd034'), c.fill();
  c.restore();
}
/** Who is on board and what their home looks like. */
export function drawWish(c, set, who, x, y, clock, calm) {
  c.save(), c.translate(x, y), c.rotate(calm ? 0 : Math.sin(clock * 1.6) * 0.02);
  box(c, -150, -92, 300, 196, 30, 'rgba(20,20,45,.25)'), box(c, -150, -100, 300, 196, 30, '#fff8ea');
  stamp(c, set.heads[who], -72, 22, 0.94);
  line(c, [[-6, 4], [16, 4]], INK, 9), poly(c, [[14, -12], [34, 4], [14, 20]], INK);
  c.translate(88, 2), THINGS[FRIENDS[who]](c), c.restore();
}
/** t: seconds since the splash. */
export function drawSplash(c, x, y, t, color, calm) {
  if (t > 0.7) return;
  c.globalAlpha = 1 - t / 0.7;
  for (let i = 0; i < (calm ? 6 : 14); i++) {
    const a = Math.PI * (1.08 + (i / 13) * 0.84);
    const r = 60 + 360 * t * (0.6 + noise(i) * 0.7);
    ball(c, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9 + 420 * t * t, 15 * (1 - t), 19 * (1 - t), color);
  }
  c.globalAlpha = 1;
}
export function drawConfetti(c, view, since) {
  const colors = ['#ff5a5f', '#ffd034', '#38b6a0', '#4a90e8', '#ff9dbb'];
  for (let i = 0; i < 80; i++) {
    const y = view.top - 60 - ((i * 137) % 700) + since * (250 + ((i * 31) % 170));
    if (y < view.bottom) {
      c.save(), c.translate(view.left + ((i * 0.618) % 1) * (view.right - view.left) + Math.sin(since * 2 + i) * 40, y), c.rotate(since * 2 + i), c.scale(1, Math.sin(since * 4 + i));
      c.fillStyle = colors[i % 5], c.fillRect(-11, -8, 22, 16), c.restore();
    }
  }
}
/** The picture on a button that chooses a world. */
export function drawBadge(c, w, W, H) {
  c.fillStyle = w.water[0], c.fillRect(0, 0, W, H);
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, w.sky[0]), sky.addColorStop(1, w.sky[1]), (c.fillStyle = sky), c.fillRect(0, 0, W, H * 0.72);
  ball(c, W * 0.2, H * 0.78, W * 0.4, H * 0.24, w.far[1]), ball(c, W * 0.85, H * 0.8, W * 0.36, H * 0.3, w.far[2]);
  c.fillStyle = w.water[0], c.fillRect(0, H * 0.76, W, H);
  drawCaptain(c, w, { x: W / 2, y: H * 1.36, size: H / 215 });
}
