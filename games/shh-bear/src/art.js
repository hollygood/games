// Everything is drawn here, on a scene 1600 wide and 900 tall.
export const FLOOR = 760;
const LINE = '#1a1430';
const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;

function blob(c, x, y, rx, ry, fill, turn = 0, line = 7) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, TAU);
  if (fill) (c.fillStyle = fill), c.fill();
  if (line) (c.lineWidth = line), (c.strokeStyle = LINE), c.stroke();
}
/** A shape from points, filled, with an outline unless line is 0. */
function shape(c, points, fill, line = 6) {
  c.beginPath();
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.lineJoin = 'round';
  if (line) (c.lineWidth = line), (c.strokeStyle = LINE), c.stroke();
}
function limb(c, points, color, width, line = 13) {
  c.lineCap = c.lineJoin = 'round';
  for (const [style, w] of [[LINE, width + line], [color, width]]) {
    c.beginPath();
    points.forEach(([x, y]) => c.lineTo(x, y));
    c.strokeStyle = style;
    c.lineWidth = w;
    if (w > width || style === color) c.stroke();
  }
}

// ---------- Places. Each is drawn once for each window size ----------
function fir(c, x, base, size, color, snow) {
  c.fillStyle = color;
  c.fillRect(x - size * 0.06, base - size * 0.3, size * 0.12, size * 0.3);
  for (let i = 0; i < 3; i++) {
    const y = base - size * (0.18 + i * 0.25);
    const w = size * (0.36 - i * 0.08);
    shape(c, [[x - w, y], [x, y - size * 0.42], [x + w, y]], color, 0);
    if (snow) shape(c, [[x - w * 0.42, y - size * 0.24], [x, y - size * 0.42], [x + w * 0.42, y - size * 0.24], [x, y - size * 0.2]], '#fff', 0);
  }
}
const along = (view, step, draw) => {
  for (let i = Math.floor(view.left / step); i * step < view.right + step; i++) draw(i * step, Math.abs(i));
};
const disc = (c, x, y, r, color, glow) => (blob(c, x, y, r * 1.6, r * 1.6, glow, 0, 0), blob(c, x, y, r, r, color, 0, 0));

const PLACES = {
  woods: {
    far(c, view) {
      c.fillStyle = '#fff3c9';
      for (let i = 0; i < 70; i++) c.fillRect(mix(view.left, view.right, (i * 0.618) % 1), view.top + ((i * 97) % 380), 2 + (i % 3), 2 + (i % 3));
      disc(c, 230, 170, 76, '#fff0be', 'rgba(255,240,190,.13)');
      along(view, 190, (x, i) => fir(c, x + ((i * 53) % 60), FLOOR - 10, 260 + ((i * 71) % 130), '#4a5696'));
      along(view, 310, (x, i) => fir(c, x + ((i * 53) % 60), FLOOR + 10, 370 + ((i * 71) % 130), '#2f3a75'));
    },
    home(c) {
      for (const [x, y, r] of [[40, 690, 90], [130, 650, 95], [215, 700, 75]]) blob(c, x, y, r, r, '#23583f', 0, 0);
    },
  },
  snow: {
    far(c, view) {
      disc(c, 240, 170, 66, '#fffbe0', 'rgba(255,255,255,.3)');
      along(view, 520, (x, i) => {
        const h = 330 + ((i * 83) % 130);
        shape(c, [[x - 330, FLOOR], [x, FLOOR - h], [x + 330, FLOOR]], '#8aa9d6', 0);
        shape(c, [[x - 100, FLOOR - h * 0.7], [x, FLOOR - h], [x + 100, FLOOR - h * 0.7], [x + 40, FLOOR - h * 0.76], [x, FLOOR - h * 0.66], [x - 45, FLOOR - h * 0.76]], '#fff', 0);
      });
      along(view, 360, (x, i) => fir(c, x + ((i * 61) % 110), FLOOR + 5, 220 + ((i * 47) % 90), '#4d7fae', true));
    },
    home(c) {
      c.beginPath();
      c.arc(90, FLOOR + 10, 165, Math.PI, 0);
      c.closePath();
      c.fillStyle = '#f7fbff', c.fill();
      c.lineWidth = 6, (c.strokeStyle = '#9db9da'), c.stroke();
      c.beginPath();
      for (const y of [55, 110]) c.moveTo(90 - Math.sqrt(165 ** 2 - y ** 2), FLOOR + 10 - y), c.lineTo(90 + Math.sqrt(165 ** 2 - y ** 2), FLOOR + 10 - y);
      for (const [x, y] of [[20, 0], [-30, 55], [60, 55], [150, 55], [20, 110], [120, 110]]) c.moveTo(x, FLOOR + 10 - y), c.lineTo(x, FLOOR - 45 - y);
      c.stroke();
      c.beginPath(), c.arc(150, FLOOR + 12, 58, Math.PI, 0), (c.fillStyle = '#3c5f96'), c.fill();
    },
  },
  bamboo: {
    far(c, view) {
      disc(c, 230, 190, 84, '#fff2c4', 'rgba(255,240,190,.25)');
      along(view, 560, (x, i) => blob(c, x, FLOOR + 40, 420, 230 + ((i * 67) % 90), '#e0806f', 0, 0));
      along(view, 92, (x, i) => {
        const X = x + ((i * 37) % 50);
        const w = 17 + (i % 3) * 5;
        c.fillStyle = i % 2 ? '#4f8a56' : '#79a85c';
        const top = view.top + ((i * 131) % 330);
        for (let y = FLOOR; y > top; y -= 78) c.beginPath(), c.roundRect(X - w / 2, y - 74, w, 74, 5), c.fill();
        for (let y = top + 90, n = 0; y < 520; y += 170, n++) for (const s of [1, 0.4]) blob(c, X + (n % 2 ? -38 : 38) * s, y - 20 * s, 34, 9, c.fillStyle, n % 2 ? 0.5 : -0.5, 0);
      });
    },
    home(c) {
      for (const [x, y, r] of [[30, 690, 92], [130, 655, 92], [218, 702, 72]]) blob(c, x, y, r, r, '#3c7043', 0, 0);
      for (let i = 0; i < 16; i++) blob(c, 125 + Math.cos(i * 2.4) * Math.sqrt(i + 1) * 34, 678 + Math.sin(i * 2.4) * Math.sqrt(i + 1) * 17, 11, 11, '#ffc2d1', 0, 0);
    },
  },
  pirate: {
    far(c, view, w) {
      disc(c, 230, 170, 74, '#fff6c0', 'rgba(255,255,220,.3)');
      for (const [x, y] of [[620, 150], [1120, 90], [view.left + 60, 260]]) for (const d of [-60, 0, 58]) blob(c, x + d, y - (d ? 0 : 18), 62, 36, 'rgba(255,255,255,.8)', 0, 0);
      c.fillStyle = w.sea;
      c.fillRect(view.left, 560, view.right - view.left, 240);
      c.fillStyle = 'rgba(255,255,255,.35)';
      along(view, 170, (x, i) => c.fillRect(x + ((i * 57) % 90), 590 + ((i * 41) % 110), 70, 5));
      shape(c, [[560, 545], [780, 545], [740, 600], [600, 600]], '#6b4027', 0);
      shape(c, [[665, 535], [665, 390], [760, 520]], '#fff4dc', 0);
      shape(c, [[655, 535], [655, 420], [585, 525]], '#e4573d', 0);
    },
    home(c) {
      limb(c, [[60, FLOOR + 10], [75, 600], [120, 440]], '#8f6236', 34, 0);
      for (const [a, l] of [[-2.9, 170], [-2.3, 150], [-0.9, 150], [-0.25, 180], [0.35, 150], [2.7, 140]]) blob(c, 120 + Math.cos(a) * l * 0.55, 440 + Math.sin(a) * l * 0.55, l * 0.6, 23, '#2f9a5c', a, 0);
      for (const x of [104, 138]) blob(c, x, 456, 19, 19, '#6b4027', 0, 0);
    },
  },
};

export function drawPlace(c, view, world) {
  const sky = c.createLinearGradient(0, view.top, 0, FLOOR);
  [0, 0.6, 1].forEach((at, i) => sky.addColorStop(at, world.sky[i]));
  c.fillStyle = sky;
  c.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
  PLACES[world.id].far(c, view, world);
  c.fillStyle = world.ground;
  c.fillRect(view.left, FLOOR - 40, view.right - view.left, view.bottom - FLOOR + 40);
  c.fillStyle = world.edge;
  c.fillRect(view.left, FLOOR - 40, view.right - view.left, 16);
  PLACES[world.id].home(c);
}

// ---------- Treats ----------
const TREATS = {
  woods(c) {
    blob(c, 0, -38, 42, 38, '#e8963a');
    blob(c, 0, -70, 34, 11, '#ffcf4a');
    c.fillStyle = '#ffcf4a';
    c.beginPath(), c.roundRect(-22, -70, 14, 34, 7), c.fill();
    c.beginPath(), c.roundRect(4, -70, 12, 22, 6), c.fill();
  },
  snow(c) {
    limb(c, [[0, -4], [0, -30]], '#e5bd86', 9);
    c.beginPath(), c.roundRect(-27, -100, 54, 74, [27, 27, 8, 8]);
    c.fillStyle = '#ff5d8f', c.fill();
    c.save(), c.clip(), (c.fillStyle = '#ffd34d'), c.fillRect(-30, -56, 60, 40), c.restore();
    c.lineWidth = 7, (c.strokeStyle = LINE), c.stroke();
    c.fillStyle = 'rgba(255,255,255,.7)';
    c.beginPath(), c.roundRect(-15, -86, 9, 28, 5), c.fill();
  },
  bamboo(c) {
    c.beginPath();
    c.moveTo(-46, -12);
    c.quadraticCurveTo(-46, -62, 0, -76);
    c.quadraticCurveTo(46, -62, 46, -12);
    c.quadraticCurveTo(0, 4, -46, -12);
    c.fillStyle = '#fff3dc', c.fill();
    c.lineWidth = 7, (c.strokeStyle = LINE), c.stroke();
    c.lineWidth = 5;
    for (const x of [-18, 0, 18]) c.beginPath(), c.moveTo(x * 0.3, -68), c.lineTo(x, -44), c.stroke();
  },
  pirate(c) {
    blob(c, 0, -42, 42, 42, '#ffc531');
    blob(c, 0, -42, 28, 28, '#ffe07a', 0, 4);
    const star = Array.from({ length: 10 }, (_, i) => [Math.sin((i * TAU) / 10) * (i % 2 ? 8 : 18), -42 - Math.cos((i * TAU) / 10) * (i % 2 ? 8 : 18)]);
    shape(c, star, '#e8963a', 0);
  },
};
export function drawTreat(c, world, x, y, s = 1) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  TREATS[world.id](c);
  c.restore();
}

// ---------- The bear ----------
export function drawBear(c, world, { bear, since, clock, stack = 3, x = 1330, calm = false }) {
  const look = world.bear;
  const up = bear === 'awake' || bear === 'grumpy' ? Math.min(1, since * 6) : bear === 'stirring' ? 0.25 + (calm ? 0 : Math.sin(since * 16) * 0.08) : 0;
  const breath = Math.sin(clock * 1.7) * (up ? 3 : 9);
  c.save();
  c.translate(x, FLOOR);
  blob(c, 90, -130 - breath / 2, 235, 140 + breath, look.back);
  if (look.patches) blob(c, 150, -120 - breath / 2, 150, 118 + breath, look.fur, 0, 0);
  blob(c, 245, -30, 70, 36, look.paw);
  blob(c, -30, -26, 80, 32, look.paw);
  for (let i = 0; i < stack; i++) drawTreat(c, world, -215 + i * 26, 14 + (i % 2) * 22, 0.95);
  c.translate(-105, -120 - up * 95 - breath * 0.4);
  if (bear === 'grumpy' && !calm) c.rotate(Math.sin(since * 26) * 0.05);
  const twitch = bear === 'stirring' && !calm ? Math.sin(since * 22) * 9 : 0;
  for (const s of [-1, 1]) {
    blob(c, 62 * s, -84 - twitch * s, 34, 34, look.ears ?? look.back);
    if (!look.ears) blob(c, 62 * s, -84 - twitch * s, 16, 16, look.snout, 0, 0);
  }
  blob(c, 0, 0, 122, 104, look.fur);
  if (look.patches) for (const s of [-1, 1]) blob(c, -14 + 49 * s, -22, 38, 44, look.brow, -0.5 * s, 0);
  blob(c, -14, 38, 58, 42, look.snout);
  blob(c, -16, 16, 21, 14, LINE, 0, 0);
  for (const ex of [-62, 34]) {
    if (up > 0.5) {
      blob(c, ex, -26, 25, 27, '#fff');
      blob(c, ex - 10, -20, 11, 13, LINE, 0, 0);
      if (bear === 'grumpy') limb(c, [[ex - 28, ex < 0 ? -66 : -50], [ex + 26, ex < 0 ? -50 : -66]], look.brow, 5);
    } else {
      c.beginPath();
      c.arc(ex, -30, 21, 0.15 * Math.PI, 0.85 * Math.PI);
      c.lineWidth = 8;
      c.lineCap = 'round';
      c.strokeStyle = look.patches ? '#fff' : LINE;
      c.stroke();
    }
  }
  c.beginPath();
  c.strokeStyle = LINE;
  if (bear === 'grumpy') c.ellipse(-16, 58, 20, 13, 0, 0, TAU), (c.fillStyle = LINE), c.fill();
  else c.arc(-16, 44, 15, 0.1 * Math.PI, 0.9 * Math.PI), (c.lineWidth = 6), c.stroke();
  if (look.hat === 'nightcap') {
    shape(c, [[-72, -84], [72, -84], [120, -178], [30, -152]], '#e4405f', 7);
    c.beginPath(), c.roundRect(-84, -104, 168, 34, 17), (c.fillStyle = '#fff'), c.fill(), (c.lineWidth = 7), c.stroke();
    blob(c, 126, -176, 21, 21, '#fff');
  } else if (look.hat === 'pirate') {
    c.beginPath(), c.moveTo(-122, -72), c.quadraticCurveTo(-60, -186, 0, -166), c.quadraticCurveTo(60, -186, 122, -72), c.quadraticCurveTo(0, -112, -122, -72);
    c.fillStyle = '#2b2440', c.fill(), (c.lineWidth = 7), c.stroke();
    limb(c, [[-20, -140], [20, -112]], '#fff', 7, 0), limb(c, [[20, -140], [-20, -112]], '#fff', 7, 0);
    blob(c, 0, -134, 15, 14, '#fff', 0, 0);
  }
  c.restore();
  if (bear !== 'asleep' && bear !== 'carrying') return;
  c.lineWidth = 9;
  c.lineJoin = 'round';
  c.strokeStyle = LINE;
  c.fillStyle = '#fff8e4';
  for (let i = 0; i < 3; i++) {
    const p = ((calm ? 0.2 : clock * 0.35) + i / 3) % 1;
    c.globalAlpha = Math.sin(p * Math.PI);
    c.font = `${34 + p * 50}px "Titan One", sans-serif`;
    c.strokeText('z', x - 150 - p * 70, 500 - p * 170);
    c.fillText('z', x - 150 - p * 70, 500 - p * 170);
  }
  c.globalAlpha = 1;
}

// ---------- The hero ----------
const HANDS = { up: [84, -238], wide: [136, -108], down: [78, -34] };

/**
 * walk counts up with every step. mood: 'sneak', 'statue', 'oops' or 'happy'. pose: a disguise from poses.js,
 * or null. arms: that pose's two arms.
 */
export function drawHero(c, world, x, { walk = 0, mood = 'sneak', clock = 0, carry = false, facing = 1, pose = null, arms = null, size = 1, y = FLOOR + 30, calm = false } = {}) {
  const look = world.hero;
  const still = mood === 'statue' || pose;
  const step = still ? 0 : Math.sin(walk);
  const hop = calm ? 0 : mood === 'happy' ? Math.abs(Math.sin(clock * 6)) * 45 : mood === 'oops' ? 18 : Math.abs(step) * 10;
  c.save();
  c.translate(x, y - hop);
  c.scale(facing * size, size);
  if (mood === 'oops' && !calm) c.rotate(Math.sin(clock * 40) * 0.05);
  const wag = still || calm ? 0 : Math.sin(clock * 5) * 10;
  if (look.tail === 'rings') for (let i = 5; i >= 0; i--) blob(c, -52 - i * 17, -62 - i * i * 2.4 + wag * (i / 5), 24 - i * 1.4, 21, i % 2 ? look.dark : look.fur, 0, 5);
  if (look.tail === 'curl') limb(c, [[-40, -46], [-82, -40 + wag / 2], [-112, -70 + wag], [-104, -106 + wag], [-82, -98 + wag]], look.fur, 11);
  limb(c, [[-20, -40], [-22 + step * 16, -8 - Math.max(0, step) * 26]], look.dark, 18);
  limb(c, [[20, -40], [22 - step * 16, -8 - Math.max(0, -step) * 26]], look.dark, 18);
  if (pose) arms.forEach((a, i) => limb(c, [[i ? 40 : -40, -96], [HANDS[a][0] * (i ? 1 : -1), HANDS[a][1]]], look.fur, 15));
  blob(c, 0, -76, 52, 56, look.fur);
  blob(c, pose ? 0 : 12, -68, look.beak ? 38 : 30, look.beak ? 44 : 38, look.light, 0, 0);
  const high = mood === 'happy' || mood === 'oops';
  if (!pose) limb(c, high ? [[46, -92], [78, -140]] : [[38, -92], [68, -86 + step * 6]], look.fur, 15);
  if (carry) drawTreat(c, world, 82, high ? -140 : -62, 0.75);

  c.save();
  c.translate(pose ? 0 : 14, -158);
  if (look.ears === 'point') for (const e of [-42, 40]) blob(c, e, -42, 21, 24, look.fur), blob(c, e, -40, 9, 12, look.cheeks ? look.light : look.dark, 0, 0);
  if (look.ears === 'round') for (const e of [-68, 68]) blob(c, e, -4, 23, 23, look.fur), blob(c, e, -4, 11, 11, look.light, 0, 0);
  blob(c, 0, 0, 68, 54, look.fur);
  if (look.mask) blob(c, 8, -2, 57, 21, look.dark, 0, 0);
  if (look.face || look.beak) for (const e of [-16, 32]) blob(c, e, 0, 29, 31, look.light, 0, 0);
  if (look.cheeks) for (const e of [-34, 50]) blob(c, e, 10, 16, 19, look.light, 0, 0);
  if (look.beak) shape(c, [[8, 8], [48, 18], [10, 28]], look.dark, 6);
  else blob(c, 18, 26, 31, 19, look.light, 0, 0), blob(c, 26, 15, 9, 7, LINE, 0, 0);
  const wide = still || mood === 'oops';
  for (const e of [-16, 32]) blob(c, e, -4, wide ? 16 : 12, wide ? 17 : 12, '#fff', 0, look.mask ? 0 : 3), blob(c, e + 3, -3, wide ? 5 : 7, wide ? 5 : 7, LINE, 0, 0);
  if (pose === 'scarecrow') {
    blob(c, 0, -46, 92, 15, '#e9c15a');
    shape(c, [[-46, -50], [-26, -112], [28, -106], [46, -50]], '#e9c15a', 7);
    c.fillStyle = '#c4412f', c.fillRect(-42, -66, 85, 13);
  }
  if (pose === 'tree') for (const [bx, by, r] of [[-38, -52, 30], [38, -52, 30], [0, -70, 38]]) blob(c, bx, by, r, r, '#3f9a4e', 0, 6);
  c.restore();
  if (pose === 'tree') for (const s of [-1, 1]) for (const [dx, dy, r] of [[-20, 8, 26], [22, 4, 28], [0, -20, 32]]) blob(c, 84 * s + dx, -238 + dy, r, r, '#4fae5c', 0, 5);
  if (pose === 'scarecrow') for (const s of [-1, 1]) for (const d of [-14, 0, 14]) limb(c, [[132 * s, -108], [164 * s, -108 + d]], '#e9c15a', 6, 8);
  if (pose === 'signpost') shape(c, [[-150, -292], [-46, -292], [-20, -262], [-46, -232], [-150, -232]], '#c98f52', 7);
  c.restore();
}

/** A big picture of what to do with the body: a pose, or 'step' for tiptoeing. A tick appears once it is done. */
export function drawCoach(c, x, y, { arms = null, clock = 0, done = false, calm = false }) {
  c.save();
  c.translate(x, y);
  c.scale(0.88, 0.88);
  c.beginPath(), c.roundRect(-125, -130, 250, 260, 34);
  c.fillStyle = done ? '#c9f7cf' : '#fff8e4', c.fill();
  c.lineWidth = done ? 14 : 8, (c.strokeStyle = done ? '#1f8a4c' : LINE), c.stroke();
  const lift = arms || calm ? (arms ? 0 : 0.8) : Math.sin(clock * 7);
  const [l, r] = [Math.max(0, -lift) * 26, Math.max(0, lift) * 26];
  const ends = { up: [62, -78], wide: [92, -14], down: [40, 46] };
  const [a, b] = arms ?? ['down', 'down'];
  limb(c, [[-12, 40], [-20 - l * 0.5, 74 - l], [-20, 108 - l * 1.3]], '#4a6fd6', 17, 9);
  limb(c, [[12, 40], [20 + r * 0.5, 74 - r], [20, 108 - r * 1.3]], '#4a6fd6', 17, 9);
  limb(c, [[-14, -14], [-ends[a][0], ends[a][1]]], '#f0a97a', 14, 9);
  limb(c, [[14, -14], [ends[b][0], ends[b][1]]], '#f0a97a', 14, 9);
  limb(c, [[0, -6], [0, 34]], '#e4573d', 38, 9);
  blob(c, 0, -62, 33, 33, '#f0a97a', 0, 5);
  c.beginPath(), c.arc(0, -58, 14, 0.15 * Math.PI, 0.85 * Math.PI), (c.lineWidth = 5), (c.strokeStyle = LINE), c.stroke();
  for (const e of [-11, 11]) blob(c, e, -68, 4, 4, LINE, 0, 0);
  if (done) blob(c, 104, 104, 34, 34, '#1f8a4c', 0, 5), limb(c, [[90, 105], [101, 117], [119, 93]], '#fff', 9, 0);
  c.restore();
}

export function drawConfetti(c, view, since) {
  const colors = ['#ffcf4a', '#ff8a7a', '#8df0b4', '#7fb8ff', '#fff8e4'];
  for (let i = 0; i < 90; i++) {
    const y = view.top - 60 - ((i * 137) % 700) + since * (260 + ((i * 31) % 170));
    if (y > view.bottom) continue;
    c.save();
    c.translate(mix(view.left, view.right, (i * 0.618) % 1) + Math.sin(since * 2 + i) * 40, y);
    c.rotate(since * 3 + i);
    c.fillStyle = colors[i % 5];
    c.fillRect(-11, -7, 22, 14);
    c.restore();
  }
}
