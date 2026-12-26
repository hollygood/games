// Every fruit is drawn in code once, then reused as a picture.
const TAU = Math.PI * 2;
export const RADIUS = 78;
const PX = 1.6; // sprite pixels per world unit
const BOX = 300; // world units per sprite side

// a, b: half width and half height as a share of RADIUS.
export const LOOKS = {
  watermelon: { a: 1.28, b: 1.08, juice: '#ff4d5e' },
  orange: { a: 0.98, b: 0.98, juice: '#ff9d1e' },
  lime: { a: 1.02, b: 0.84, juice: '#b9e34a' },
  kiwi: { a: 1.0, b: 0.86, juice: '#8fd13f' },
  apple: { a: 1.0, b: 0.96, juice: '#f7e7b0' },
  plum: { a: 0.86, b: 0.92, juice: '#e8557d' },
  dragonfruit: { a: 0.98, b: 1.08, juice: '#ff5fae' },
  coconut: { a: 1.05, b: 1.03, juice: '#f4f1e6' },
  peach: { a: 1.0, b: 0.98, juice: '#ffb35c' },
  gold: { a: 1.0, b: 1.0, juice: '#ffd83d' },
  frost: { a: 0.92, b: 0.92, juice: '#9fe8ff' },
  cloud: { a: 1.05, b: 0.95, juice: '#fff2a8' },
};

const cache = new Map();
function sprite(key, draw) {
  if (!cache.has(key)) {
    const c = document.createElement('canvas');
    c.width = c.height = BOX * PX;
    const g = c.getContext('2d');
    g.scale(PX, PX);
    g.translate(BOX / 2, BOX / 2);
    draw(g);
    cache.set(key, c);
  }
  return cache.get(key);
}
const stamp = (ctx, img) => ctx.drawImage(img, -BOX / 2, -BOX / 2, BOX, BOX);

const oval = (g, a, b, x = 0, y = 0, r = 0) => {
  g.beginPath();
  g.ellipse(x, y, a, b, r, 0, TAU);
};
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;

function ball(g, a, b, light, mid, dark) {
  const c = g.createRadialGradient(-a * 0.3, -b * 0.4, 0, 0, 0, Math.max(a, b) * 1.1);
  c.addColorStop(0, light);
  c.addColorStop(0.5, mid);
  c.addColorStop(1, dark);
  g.fillStyle = c;
  g.fill();
}
function leaf(g, x, y, len, angle, color = '#6fae3a') {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(len * 0.5, -len * 0.45, len, 0);
  g.quadraticCurveTo(len * 0.5, len * 0.3, 0, 0);
  g.fill();
  g.strokeStyle = 'rgba(20,50,20,.35)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(2, 0);
  g.lineTo(len * 0.8, -len * 0.04);
  g.stroke();
  g.restore();
}
function stem(g, b) {
  g.strokeStyle = '#6b4526';
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0, -b * 0.82);
  g.quadraticCurveTo(2, -b * 1.05, 10, -b * 1.2);
  g.stroke();
}

const BODY = {
  watermelon(g, a, b) {
    oval(g, a, b);
    ball(g, a, b, '#7cc65a', '#3f9a41', '#1c5c33');
    g.save();
    g.clip();
    g.strokeStyle = 'rgba(17,72,40,.85)';
    g.lineJoin = 'round';
    for (let i = -3; i <= 3; i++) {
      g.lineWidth = 11 - Math.abs(i) * 1.5;
      g.beginPath();
      for (let s = 0; s <= 12; s++) {
        const u = -1 + s / 6;
        const y = b * Math.sin(i * 0.42) * Math.sqrt(Math.max(0, 1 - u * u)) + (s % 2 ? 4 : -4);
        g.lineTo(u * a, y);
      }
      g.stroke();
    }
    g.restore();
  },
  orange(g, a, b) {
    oval(g, a, b);
    ball(g, a, b, '#ffc24a', '#ff9416', '#d9620a');
    const r = seeded(7);
    g.fillStyle = 'rgba(170,70,0,.28)';
    for (let i = 0; i < 70; i++) {
      const d = Math.sqrt(r()) * 0.92, t = r() * TAU;
      oval(g, 1.8, 1.8, Math.cos(t) * a * d, Math.sin(t) * b * d);
      g.fill();
    }
    leaf(g, 0, -b * 0.92, 46, -0.35);
    g.fillStyle = '#5c7a2a';
    oval(g, 8, 6, 0, -b * 0.92);
    g.fill();
  },
  lime(g, a, b) {
    g.fillStyle = '#7fae2b';
    oval(g, 14, 12, a * 0.98, 0);
    g.fill();
    oval(g, 11, 10, -a * 0.98, 0);
    g.fill();
    oval(g, a, b);
    ball(g, a, b, '#d4f06a', '#93c935', '#527f1c');
  },
  kiwi(g, a, b) {
    oval(g, a, b);
    ball(g, a, b, '#b98d55', '#8d6334', '#573a1d');
    const r = seeded(3);
    g.strokeStyle = 'rgba(235,205,150,.35)';
    g.lineWidth = 1.6;
    for (let i = 0; i < 150; i++) {
      const d = Math.sqrt(r()) * 0.97, t = r() * TAU;
      const x = Math.cos(t) * a * d, y = Math.sin(t) * b * d;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 5, y + 6 * r());
      g.stroke();
    }
    g.fillStyle = '#4b3118';
    oval(g, 6, 9, a * 0.95, 0);
    g.fill();
  },
  apple(g, a, b) {
    g.beginPath();
    g.moveTo(0, -b * 0.78);
    g.bezierCurveTo(a * 0.5, -b * 1.18, a * 1.12, -b * 0.75, a, 0);
    g.bezierCurveTo(a * 0.92, b * 0.75, a * 0.42, b * 1.12, 0, b * 0.92);
    g.bezierCurveTo(-a * 0.42, b * 1.12, -a * 0.92, b * 0.75, -a, 0);
    g.bezierCurveTo(-a * 1.12, -b * 0.75, -a * 0.5, -b * 1.18, 0, -b * 0.78);
    ball(g, a, b, '#ff7a5c', '#e2293a', '#8f1029');
    g.fillStyle = 'rgba(70,10,20,.4)';
    oval(g, 20, 7, 0, -b * 0.76);
    g.fill();
    stem(g, b);
    leaf(g, 6, -b * 1.02, 44, -0.2);
  },
  plum(g, a, b) {
    oval(g, a, b);
    ball(g, a, b, '#b07ad0', '#6d3596', '#351250');
    g.strokeStyle = 'rgba(40,10,60,.5)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, -b * 0.95);
    g.quadraticCurveTo(a * 0.45, 0, 4, b * 0.95);
    g.stroke();
    stem(g, b);
  },
  dragonfruit(g, a, b) {
    for (let i = 0; i < 9; i++) {
      const t = (i / 9) * TAU - 1.2;
      leaf(g, Math.cos(t) * a * 0.82, Math.sin(t) * b * 0.82, 44, t - 0.5, i % 2 ? '#a9d44a' : '#7fbf45');
    }
    oval(g, a * 0.94, b * 0.94);
    ball(g, a, b, '#ff8dc4', '#ec2f8c', '#a10f5e');
    for (const [x, y, t] of [[-34, -26, -2.2], [26, -34, -1.1], [-8, 14, -1.8], [38, 20, -0.7], [-38, 34, -2.5]]) {
      leaf(g, x, y, 32, t, '#ff9fcb');
      leaf(g, x + Math.cos(t) * 14, y + Math.sin(t) * 14, 19, t, '#a9d44a');
    }
  },
  coconut(g, a, b) {
    oval(g, a, b);
    ball(g, a, b, '#a9754a', '#74482a', '#3d2313');
    const r = seeded(11);
    for (let i = 0; i < 120; i++) {
      const y = (r() * 2 - 1) * b * 0.95;
      const half = a * Math.sqrt(1 - (y / b) ** 2);
      const x = (r() * 2 - 1) * half * 0.85;
      g.strokeStyle = r() < 0.5 ? 'rgba(220,175,120,.4)' : 'rgba(40,20,10,.4)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x - 9, y);
      g.quadraticCurveTo(x, y + r() * 5, x + 9, y);
      g.stroke();
    }
    g.fillStyle = '#28150b';
    for (const [x, y] of [[-14, -34], [14, -34], [0, -14]]) {
      oval(g, 7, 8, x, y);
      g.fill();
    }
  },
  peach(g, a, b) {
    oval(g, a, b);
    ball(g, a, b, '#ffd58a', '#ff9d62', '#d9564b');
    const blush = g.createRadialGradient(a * 0.45, b * 0.2, 0, a * 0.45, b * 0.2, a * 0.8);
    blush.addColorStop(0, 'rgba(235,60,70,.55)');
    blush.addColorStop(1, 'rgba(235,60,70,0)');
    oval(g, a, b);
    g.fillStyle = blush;
    g.fill();
    g.strokeStyle = 'rgba(170,50,50,.45)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, -b * 0.96);
    g.quadraticCurveTo(-a * 0.42, -b * 0.1, -4, b * 0.6);
    g.stroke();
    leaf(g, 0, -b * 0.95, 50, -0.4);
    leaf(g, 0, -b * 0.95, 40, -2.7);
  },
  gold(g, a, b) {
    g.beginPath();
    for (let i = 0; i <= 60; i++) {
      const t = (i / 60) * TAU;
      const r = 0.86 + 0.2 * Math.cos(t * 5 + Math.PI);
      g.lineTo(Math.sin(t) * a * r, Math.cos(t) * b * r);
    }
    ball(g, a, b, '#fffbd0', '#ffd22e', '#d98a00');
    g.strokeStyle = 'rgba(255,250,200,.8)';
    g.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      const t = (i / 5) * TAU + Math.PI / 5;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.sin(t) * a * 0.85, Math.cos(t) * b * 0.85);
      g.stroke();
    }
  },
  frost(g, a, b) {
    oval(g, a, b);
    ball(g, a, b, '#e9fbff', '#6fc4f2', '#2a62b8');
    g.strokeStyle = 'rgba(255,255,255,.85)';
    g.lineWidth = 5;
    g.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      g.save();
      g.rotate((i / 6) * TAU);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -b * 0.66);
      g.moveTo(-11, -b * 0.56);
      g.lineTo(0, -b * 0.4);
      g.lineTo(11, -b * 0.56);
      g.stroke();
      g.restore();
    }
  },
  cloud(g, a, b) {
    const lumps = [[-52, 8, 40], [52, 8, 40], [-28, -34, 42], [28, -36, 44], [0, 18, 56], [-30, 34, 34], [32, 34, 34]];
    const path = (grow) => {
      g.beginPath();
      for (const [x, y, r] of lumps) {
        g.moveTo(x + r + grow, y);
        g.arc(x, y, r + grow, 0, TAU);
      }
    };
    path(7);
    g.fillStyle = '#ffe45c'; // bright rim: danger must read at a glance
    g.fill();
    path(0);
    const c = g.createLinearGradient(0, -b, 0, b);
    c.addColorStop(0, '#5d6680');
    c.addColorStop(1, '#1d2233');
    g.fillStyle = c;
    g.fill();
    g.fillStyle = '#fff6c9';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 42, -24);
      g.lineTo(s * 11, -6);
      g.quadraticCurveTo(s * 20, 16, s * 38, 4);
      g.fill();
    }
    g.fillStyle = '#1d2233';
    for (const s of [-1, 1]) {
      oval(g, 5, 6, s * 25, -2);
      g.fill();
    }
    g.fillStyle = '#ffe45c';
    g.beginPath();
    for (const [x, y] of [[8, 20], [-16, 48], [-2, 48], [-12, 78], [20, 42], [5, 42], [18, 20]]) g.lineTo(x, y);
    g.fill();
  },
};

// Cut faces, drawn as circles of radius R and squashed when shown at an angle.
const R = RADIUS;
function rings(g, list) {
  for (const [r, color] of list) {
    oval(g, R * r, R * r);
    g.fillStyle = color;
    g.fill();
  }
}
function wedges(g, n, inner, outer, color) {
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    g.save();
    g.rotate((i / n) * TAU);
    g.beginPath();
    g.moveTo(0, -R * inner);
    g.quadraticCurveTo(R * 0.36, -R * outer * 0.8, R * 0.2, -R * outer);
    g.quadraticCurveTo(0, -R * outer * 1.05, -R * 0.2, -R * outer);
    g.quadraticCurveTo(-R * 0.36, -R * outer * 0.8, 0, -R * inner);
    g.fill();
    g.restore();
  }
}
function seeds(g, n, dist, w, h, color, wobble = 0) {
  const r = seeded(n * 13);
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    g.save();
    g.rotate((i / n) * TAU);
    oval(g, w, h, 0, -R * (dist + (r() - 0.5) * wobble));
    g.fill();
    g.restore();
  }
}
const FACE = {
  watermelon(g) {
    rings(g, [[1, '#2f8a3d'], [0.93, '#d9efb0'], [0.86, '#ff7a80'], [0.8, '#f5394c'], [0.4, '#ff5463']]);
    seeds(g, 11, 0.58, 4, 8, '#2a1418', 0.16);
  },
  orange(g) {
    rings(g, [[1, '#ff9416'], [0.92, '#ffe7bd']]);
    wedges(g, 9, 0.1, 0.84, '#ffa62b');
  },
  lime(g) {
    rings(g, [[1, '#7db02c'], [0.93, '#f2f9d2']]);
    wedges(g, 9, 0.1, 0.85, '#bfe356');
  },
  kiwi(g) {
    rings(g, [[1, '#80592f'], [0.95, '#6fb52c'], [0.74, '#96d645'], [0.34, '#f3f6cf']]);
    seeds(g, 26, 0.5, 2.6, 6, '#1d2410', 0.14);
  },
  apple(g) {
    rings(g, [[1, '#d3233a'], [0.94, '#fdf3cf'], [0.42, '#f3e2a8']]);
    seeds(g, 5, 0.22, 5, 10, '#5b3317');
  },
  plum(g) {
    rings(g, [[1, '#4d2170'], [0.94, '#e34a72'], [0.75, '#f58a4b'], [0.36, '#8a4a28'], [0.28, '#a9643a']]);
  },
  dragonfruit(g) {
    rings(g, [[1, '#d81f7d'], [0.88, '#ff9fcf'], [0.82, '#fffafc']]);
    const r = seeded(21);
    g.fillStyle = '#2b2030';
    for (let i = 0; i < 80; i++) {
      const d = Math.sqrt(r()) * 0.74 * R, t = r() * TAU;
      oval(g, 2.3, 2.9, Math.cos(t) * d, Math.sin(t) * d);
      g.fill();
    }
  },
  coconut(g) {
    rings(g, [[1, '#4d2d18'], [0.9, '#fffdf4'], [0.62, '#d9e2dc'], [0.55, '#eef5ef']]);
  },
  peach(g) {
    rings(g, [[1, '#f07f55'], [0.93, '#ffc45e'], [0.5, '#f7743f'], [0.38, '#7e3d22'], [0.3, '#9c5230']]);
  },
  gold(g) {
    rings(g, [[1, '#e89c00'], [0.92, '#ffe873'], [0.4, '#fffbd6']]);
    seeds(g, 5, 0.6, 7, 14, '#ffc21c');
  },
  frost(g) {
    rings(g, [[1, '#2f6fc6'], [0.92, '#c9f3ff'], [0.55, '#ffffff']]);
    seeds(g, 6, 0.7, 5, 11, '#6fc4f2');
  },
};

const size = (look) => ({ a: LOOKS[look].a * RADIUS, b: LOOKS[look].b * RADIUS });
const body = (look) => sprite(look, (g) => BODY[look](g, size(look).a, size(look).b));
const face = (look) => sprite(look + ':face', FACE[look]);
const gloss = (look) =>
  sprite(look + ':gloss', (g) => {
    const { a, b } = size(look);
    g.fillStyle = 'rgba(255,255,255,.42)';
    oval(g, a * 0.24, b * 0.13, -a * 0.38, -b * 0.52, -0.6);
    g.fill();
    oval(g, a * 0.06, b * 0.05, -a * 0.62, -b * 0.2);
    g.fill();
  });
const glow = (color) =>
  sprite('glow' + color, (g) => {
    const c = g.createRadialGradient(0, 0, 20, 0, 0, BOX / 2);
    c.addColorStop(0, color);
    c.addColorStop(1, 'transparent');
    g.fillStyle = c;
    g.fillRect(-BOX / 2, -BOX / 2, BOX, BOX);
  });

const GLOWS = { gold: 'rgba(255,214,60,.85)', frost: 'rgba(140,225,255,.85)', cloud: 'rgba(255,228,92,.4)' };

/** Draws an uncut item. time is only used for shimmer. */
export function drawWhole(ctx, look, x, y, angle, time = 0, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (GLOWS[look]) {
    const pulse = 1.05 + Math.sin(time * 9) * 0.09;
    ctx.save();
    ctx.scale(pulse, pulse);
    stamp(ctx, glow(GLOWS[look]));
    ctx.restore();
  }
  ctx.save();
  ctx.rotate(look === 'cloud' ? Math.sin(time * 5) * 0.1 : angle);
  stamp(ctx, body(look));
  ctx.restore();
  if (look !== 'cloud' && look !== 'kiwi' && look !== 'coconut') stamp(ctx, gloss(look));
  ctx.restore();
}

/** Radius of the look's outline in the direction t. */
function reach(look, t) {
  const { a, b } = size(look);
  return 1 / Math.hypot(Math.cos(t) / a, Math.sin(t) / b);
}

/**
 * Draws one half of a cut fruit, with the cut lying along the local x axis.
 * h: { look, x, y, angle, cut, side, tilt } where cut is the cut's angle in the fruit's own frame,
 * side is 1 (below the cut) or -1, and tilt 0..1 is how far the cut face is turned to the viewer.
 */
export function drawHalf(ctx, h) {
  const w = reach(h.look, h.cut);
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.rotate(h.angle);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-BOX / 2, h.side > 0 ? 0 : -BOX / 2, BOX, BOX / 2);
  ctx.clip();
  ctx.rotate(-h.cut);
  stamp(ctx, body(h.look));
  ctx.restore();
  ctx.scale(w / R, (w / R) * h.tilt);
  stamp(ctx, face(h.look));
  ctx.restore();
}

/** Draw every picture up front so the first throw does not stutter. */
export function preload() {
  for (const look of Object.keys(LOOKS)) {
    body(look);
    gloss(look);
    if (FACE[look]) face(look);
  }
}
