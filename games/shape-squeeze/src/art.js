// Everything is drawn here, on a scene 1600 wide and 900 tall. The look is a sticker book: soft shapes with a white edge.
export const GROUND = 806;
export const CENTRE = 800;
export const INK = '#2b1b4d';
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const VANISH = 300; // height of the point where the floor disappears
const WALL = { w: 1180, h: 640 };

// ---------- Bodies ----------
const SIZE = { arm: 96, leg: 84, torso: 140, shoulder: 58, hip: 32, head: 82 };

/** The joints of a hero whose lowest foot stands at (0, 0). `seen` is a reading or a target: { arms, legs, lean }. */
export function joints({ arms, legs, lean }) {
  const go = ([x, y], bend, length, out) => [x + Math.sin(bend * RAD) * length * out, y + Math.cos(bend * RAD) * length];
  const hip = [[-SIZE.hip, 0], [SIZE.hip, 0]];
  const leg = legs.map(([thigh, shin, a, b], i) => {
    const knee = go(hip[i], thigh, SIZE.leg * a, i ? 1 : -1);
    return [hip[i], knee, go(knee, shin, SIZE.leg * b, i ? 1 : -1)];
  });
  const tilt = lean * RAD;
  const spine = (x, y) => [x * Math.cos(tilt) + y * Math.sin(tilt), x * Math.sin(tilt) - y * Math.cos(tilt)];
  const arm = arms.map(([upper, fore], i) => {
    const out = i ? 1 : -1;
    const shoulder = spine(SIZE.shoulder * out, SIZE.torso);
    const elbow = go(shoulder, upper, SIZE.arm, out);
    return [shoulder, elbow, go(elbow, fore, SIZE.arm, out)];
  });
  const down = Math.max(leg[0][2][1], leg[1][2][1]) + 14;
  const lift = ([x, y]) => [x, y - down];
  return {
    arm: arm.map((a) => a.map(lift)), leg: leg.map((l) => l.map(lift)),
    chest: lift(spine(0, SIZE.torso * 0.86)), belly: lift(spine(0, SIZE.torso * 0.2)), head: lift(spine(0, SIZE.torso + SIZE.head)), tilt,
  };
}

/** Draws in colour, or everything in one colour and fatter: that makes the sticker edge and the hole. */
class Pen {
  constructor(c, { grow = 0, only = null } = {}) {
    Object.assign(this, { c, grow, only });
  }
  line(points, color, width) {
    const { c } = this;
    c.beginPath();
    points.forEach((p) => c.lineTo(...p));
    c.lineCap = c.lineJoin = 'round';
    c.lineWidth = width + this.grow * 2;
    c.strokeStyle = this.only ?? color;
    c.stroke();
  }
  ball(x, y, rx, ry, color, turn = 0) {
    const { c } = this;
    c.beginPath();
    c.ellipse(x, y, rx + this.grow, ry + this.grow, turn, 0, TAU);
    c.fillStyle = this.only ?? color;
    c.fill();
  }
}

/** What sticks out of each head. Drawn around (0, 0), the middle of the head. */
const EARS = {
  jelly(p, w) {
    for (const s of [-1, 1]) p.line([[40 * s, -50], [58 * s, -88]], w.dark, 14), p.ball(60 * s, -96, 15, 15, w.hands);
  },
  moon(p, w) {
    for (const s of [-1, 1]) p.ball(66 * s, -52, 40, 40, w.dark), p.ball(66 * s, -52, 24, 24, w.hands);
  },
  toys(p, w) {
    for (const s of [-1, 1]) p.ball(38 * s, -92, 21, 54, w.body, 0.2 * s), p.ball(38 * s, -88, 9, 36, w.light, 0.2 * s);
  },
  jungle(p, w) {
    for (const s of [-1, 1]) p.ball(42 * s, -58, 31, 31, w.body);
  },
};

function parts(p, world, j) {
  j.leg.forEach((l) => p.line(l, world.body, 40));
  j.leg.forEach(([, , [x, y]], i) => p.ball(x + (i ? 8 : -8), y, 32, 19, world.hands));
  j.arm.forEach((a) => p.line(a, world.body, 34));
  p.line([j.belly, j.chest], world.body, 112);
  const { c } = p;
  c.save();
  c.translate(...j.head);
  c.rotate(j.tilt);
  EARS[world.id](p, world);
  p.ball(0, 0, 80, 68, world.body);
  c.restore();
  j.arm.forEach(([, , hand]) => p.ball(...hand, 26, 26, world.hands));
}

function face(c, world, { mood, clock, look = 0 }) {
  const p = new Pen(c);
  const eyes = world.id === 'jungle' ? [[-42, -60], [42, -60]] : [[-28, -8], [28, -8]];
  if (world.id === 'jungle') p.ball(0, 30, 62, 33, world.light), p.ball(-9, -8, 4, 4, INK), p.ball(9, -8, 4, 4, INK);
  if (world.id === 'toys') p.ball(0, 24, 46, 28, world.light);
  if (world.id === 'moon') p.ball(0, 24, 40, 26, world.light);
  const blink = clock % 3.4 < 0.12;
  for (const [x, y] of eyes) {
    if (mood === 'splat') {
      p.line([[x - 11, y - 11], [x + 11, y + 11]], INK, 7), p.line([[x + 11, y - 11], [x - 11, y + 11]], INK, 7);
    } else if (mood === 'happy' || blink) {
      c.beginPath(), c.arc(x, y + 5, 13, Math.PI * 1.1, Math.PI * 1.9);
      c.lineWidth = 7, (c.strokeStyle = INK), (c.lineCap = 'round'), c.stroke();
    } else {
      p.ball(x, y, 20, 21, '#fff'), p.ball(x + look * 6, y + 2, 11, 12, INK), p.ball(x + look * 6 + 4, y - 3, 4, 4, '#fff');
    }
  }
  for (const s of [-1, 1]) p.ball(54 * s, 20, 12, 8, 'rgba(255,90,120,.45)');
  if (world.id === 'moon' || world.id === 'toys') p.ball(0, 10, 9, 7, world.hands);
  c.beginPath();
  if (mood === 'splat') c.ellipse(0, 36, 13, 10, 0, 0, TAU), (c.fillStyle = INK), c.fill();
  else if (mood === 'happy' || mood === 'fits') c.arc(0, 22, 21, 0, Math.PI), c.closePath(), (c.fillStyle = '#7a1840'), c.fill();
  else if (world.id === 'jungle') c.arc(0, -14, 52, 0.22 * Math.PI, 0.78 * Math.PI), (c.lineWidth = 6), (c.strokeStyle = INK), (c.lineCap = 'round'), c.stroke();
  else c.arc(0, 20, 16, 0.15 * Math.PI, 0.85 * Math.PI), (c.lineWidth = 6), (c.strokeStyle = INK), (c.lineCap = 'round'), c.stroke();
  if (world.id === 'toys') c.fillStyle = '#fff', c.fillRect(-9, 23, 8, 11), c.fillRect(1, 23, 8, 11);
  if (world.id === 'moon') for (const s of [-1, 1]) for (const d of [0, 9]) p.line([[34 * s, 18 + d], [66 * s, 12 + d * 1.8]], INK, 3);
}

/** glow: which hands and feet are where they should be: { arms: [bool, bool], legs: bool }. */
export function drawHero(c, world, seen, { x = CENTRE, y = GROUND, size = 1, mood = 'smile', clock = 1, squash = 1, glow = null, look = 0, shadow = true } = {}) {
  const j = joints(seen);
  c.save();
  c.translate(x, y);
  if (shadow) new Pen(c).ball(0, 6, 120 * size, 20 * size, 'rgba(43,27,77,.2)');
  c.scale(size * squash, size / squash);
  parts(new Pen(c, { grow: 9, only: '#fff' }), world, j);
  const p = new Pen(c);
  parts(p, world, j);
  p.line([[j.belly[0], j.belly[1] - 6], [j.chest[0] * 0.55 + j.belly[0] * 0.45, j.chest[1] * 0.55 + j.belly[1] * 0.45]], world.light, 62);
  c.save();
  c.translate(...j.head);
  c.rotate(j.tilt);
  face(c, world, { mood, clock, look });
  c.restore();
  if (glow) {
    const spots = [...j.arm.map((a, i) => glow.arms[i] && a[2]), ...j.leg.map((l) => glow.legs && l[2])];
    for (const at of spots) if (at) star(c, ...at, 27, '#fff'), star(c, ...at, 19, '#ffb800');
  }
  c.restore();
}
function star(c, x, y, r, color) {
  c.beginPath();
  for (let i = 0; i < 10; i++) c.lineTo(x + Math.sin((i * TAU) / 10) * r * (i % 2 ? 0.5 : 1), y - Math.cos((i * TAU) / 10) * r * (i % 2 ? 0.5 : 1));
  c.closePath();
  c.fillStyle = color, c.fill();
}

// ---------- Walls ----------
const spread = (n, draw) => {
  for (let i = 0; i < n; i++) draw(((i * 0.7549) % 1) * WALL.w, ((i * 0.5698 + 0.13) % 1) * WALL.h, i);
};
const FACE = {
  jelly(c) {
    const g = c.createLinearGradient(0, 0, 0, WALL.h);
    g.addColorStop(0, 'rgba(255,255,255,.4)'), g.addColorStop(0.4, 'rgba(255,255,255,0)'), g.addColorStop(1, 'rgba(120,0,60,.25)');
    c.fillStyle = g, c.fillRect(0, 0, WALL.w, WALL.h);
    spread(34, (x, y, i) => new Pen(c).ball(x, y, 9 + (i % 4) * 6, 9 + (i % 4) * 6, 'rgba(255,255,255,.22)'));
  },
  moon(c) {
    spread(26, (x, y, i) => {
      const r = 18 + (i % 5) * 11;
      new Pen(c).ball(x, y, r, r * 0.9, '#e9a820'), new Pen(c).ball(x + 3, y + 5, r * 0.86, r * 0.74, '#f6bd2c');
    });
  },
  toys(c) {
    const colors = ['#ff5a5f', '#ffc933', '#3f8cff', '#37c871', '#ff8f3f'];
    for (let row = 0; row * 80 < WALL.h; row++) for (let i = -1; i < 9; i++) {
      const x = i * 148 + (row % 2) * 74;
      c.fillStyle = colors[(i * 2 + row * 3 + 10) % 5], c.fillRect(x, row * 80, 146, 78);
      c.fillStyle = 'rgba(255,255,255,.3)', c.fillRect(x, row * 80, 146, 10);
      for (const d of [37, 109]) new Pen(c).ball(x + d, row * 80 + 44, 19, 19, 'rgba(0,0,0,.12)'), new Pen(c).ball(x + d, row * 80 + 41, 19, 19, 'rgba(255,255,255,.28)');
    }
  },
  jungle(c) {
    spread(230, (x, y, i) => new Pen(c).ball(x, y, 40, 17, ['#2f9a4b', '#45bb62', '#288441', '#58c96f'][i % 4], i * 1.7));
    spread(17, (x, y, i) => {
      for (let k = 0; k < 5; k++) new Pen(c).ball(x + Math.cos(k * 1.257) * 13, y + Math.sin(k * 1.257) * 13, 11, 11, i % 2 ? '#ff7eb6' : '#fff');
      new Pen(c).ball(x, y, 8, 8, '#ffcf33');
    });
  },
};

function outline(c) {
  const { w, h } = WALL;
  c.beginPath();
  c.moveTo(0, h), c.lineTo(0, 46);
  for (let i = 0; i < 10; i++) c.quadraticCurveTo((i + 0.5) * (w / 10), -34, (i + 1) * (w / 10), 46);
  c.lineTo(w, h), c.closePath();
}

/** A wall with a hole for this body. open: false gives the same wall with a lid on the hole. */
export function makeWall(world, hole, { open = true } = {}) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [WALL.w + 40, WALL.h + 40];
  const c = canvas.getContext('2d');
  c.translate(20, 20);
  outline(c);
  c.save();
  c.clip();
  c.fillStyle = world.wall, c.fillRect(0, 0, WALL.w, WALL.h);
  FACE[world.id](c);
  c.restore();
  outline(c), (c.lineWidth = 14), (c.lineJoin = 'round'), (c.strokeStyle = world.rim), c.stroke();
  c.save();
  c.translate(WALL.w / 2, WALL.h);
  if (!open) {
    for (const [x, y, s] of [[0, -300, 330], [-400, -330, 170], [400, -330, 170]]) {
      c.font = `${s}px Chango, sans-serif`, (c.textAlign = 'center'), (c.textBaseline = 'middle');
      c.lineWidth = 30, (c.strokeStyle = world.rim), c.strokeText('?', x, y), (c.fillStyle = '#fff'), c.fillText('?', x, y);
    }
  } else {
    const j = joints(hole);
    parts(new Pen(c, { grow: 36, only: '#fff' }), world, j);
    parts(new Pen(c, { grow: 28, only: world.rim }), world, j);
    c.globalCompositeOperation = 'destination-out';
    parts(new Pen(c, { grow: 17, only: '#000' }), world, j);
  }
  c.restore();
  return canvas;
}
/** The dark way through a hole. It makes the shape easy to see from far away. */
export function makeShade(world, hole) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [WALL.w + 40, WALL.h + 40];
  const c = canvas.getContext('2d');
  c.translate(20 + WALL.w / 2, 20 + WALL.h);
  parts(new Pen(c, { grow: 20, only: world.deep }), world, joints(hole));
  return canvas;
}

const near = (z) => 1 / (1 + 3.4 * z);
/** z: 1 is far away, 0 is at the player, below 0 has gone past. lid: 0 open to 1 closed. */
export function drawWall(c, { open, closed, shade }, z, { lid = 0, sway = 0 } = {}) {
  const s = near(z);
  c.save();
  c.globalAlpha = z < 0 ? Math.max(0, 1 + z * 4.6) : Math.min(1, (1.04 - z) * 6);
  if (z < 0) c.translate(CENTRE, 540), c.scale(s, s), c.translate(0, GROUND - 540);
  else c.translate(CENTRE, VANISH + (GROUND - VANISH) * s), c.scale(s, s);
  c.transform(1, 0, sway, 1, 0, 0);
  const at = [-WALL.w / 2 - 20, -WALL.h - 20];
  if (z >= 0) {
    const seen = c.globalAlpha;
    c.globalAlpha = seen * 0.66, c.drawImage(shade, ...at), (c.globalAlpha = seen);
  }
  if (lid < 1) c.drawImage(open, ...at);
  if (lid > 0) (c.globalAlpha *= lid), c.drawImage(closed, ...at);
  c.restore();
}

// ---------- Places. Each is drawn once for each window size ----------
const PLACES = {
  jelly(c, view) {
    const p = new Pen(c);
    for (let i = -3; i < 14; i++) {
      const [x, h] = [i * 150, 90 + ((i * i * 37) % 80)];
      const color = ['#ffb3cf', '#ffd9a0', '#bfe8ff', '#d8c6ff'][(i + 8) % 4];
      c.fillStyle = color, c.beginPath(), c.roundRect(x, VANISH + 50 - h, 128, h + 40, [60, 60, 0, 0]), c.fill();
      p.ball(x + 64, VANISH + 44 - h, 13, 13, '#ff5f93');
    }
    for (const [y, dip] of [[view.top + 40, 90], [view.top + 10, 150]]) for (let x = Math.floor(view.left / 90) * 90, i = 0; x < view.right; x += 45, i++) {
      const top = y + dip * Math.sin((((x + 400) % 800) / 800) * Math.PI) * 0.6;
      c.beginPath(), c.moveTo(x, top), c.lineTo(x + 38, top), c.lineTo(x + 19, top + 44), c.closePath();
      c.fillStyle = ['#ff7aa8', '#ffc94d', '#5cc8f2', '#8f6bf2'][Math.abs(i + (dip > 100)) % 4], c.fill();
    }
  },
  moon(c, view) {
    const p = new Pen(c);
    for (let i = 0; i < 90; i++) p.ball(view.left + ((i * 0.618) % 1) * (view.right - view.left), view.top + ((i * 97) % 520), 1.5 + (i % 3), 1.5 + (i % 3), '#fff6c9');
    p.ball(300, 150, 92, 92, '#6fd3ff'), p.ball(275, 130, 38, 26, '#7ee08a', 0.5), p.ball(335, 178, 30, 20, '#7ee08a', -0.4);
    p.ball(1330, 120, 58, 58, '#ff9d76'), p.line([[1235, 150], [1425, 92]], '#ffe0b8', 11);
    for (let i = -3; i < 12; i++) p.ball(i * 190, VANISH + 60, 150, 70 + ((i * i * 29) % 50), '#cfa23c');
  },
  toys(c, view) {
    const p = new Pen(c);
    for (const [x, y] of [[180, 110], [560, 60], [1080, 90], [1450, 150], [-150, 90], [1800, 80]]) for (const d of [-54, 0, 54]) p.ball(x + d, y - (d ? 0 : 20), 54, 34, '#fff');
    for (let i = -3; i < 13; i++) {
      const [x, h] = [i * 160, 110 + ((i * i * 41) % 110)];
      const color = ['#ff8a8d', '#ffd766', '#86b8ff', '#8be0ae'][(i + 8) % 4];
      c.fillStyle = color, c.fillRect(x, VANISH + 50 - h, 140, h + 40);
      if (i % 2) c.beginPath(), c.moveTo(x - 10, VANISH + 50 - h), c.lineTo(x + 70, VANISH - 30 - h), c.lineTo(x + 150, VANISH + 50 - h), c.fill();
      c.fillStyle = 'rgba(255,255,255,.65)';
      for (const a of [24, 82]) c.fillRect(x + a, VANISH + 78 - h, 34, 40);
    }
  },
  jungle(c, view) {
    const p = new Pen(c);
    p.ball(1250, 130, 80, 80, '#ffe14d');
    for (let i = -3; i < 13; i++) p.ball(i * 150, VANISH + 40, 125, 90 + ((i * i * 31) % 70), ['#8fd694', '#6cc47c', '#a7dfa0'][(i + 9) % 3]);
    for (const x of [view.left + 70, 210, 1400, view.right - 60]) {
      p.line([[x, VANISH + 130], [x + 14, view.top + 90]], '#a8713d', 38);
      for (const a of [-2.8, -2.2, -1, -0.4, 0.2, 2.9]) p.ball(x + 14 + Math.cos(a) * 95, view.top + 90 + Math.sin(a) * 62, 100, 27, '#2f9a4b', a);
    }
  },
};

export function drawPlace(c, view, world) {
  const sky = c.createLinearGradient(0, view.top, 0, VANISH + 60);
  world.sky.forEach((color, i) => sky.addColorStop(i, color));
  c.fillStyle = sky;
  c.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
  PLACES[world.id](c, view);
  c.fillStyle = world.floor[1];
  c.fillRect(view.left, VANISH + 56, view.right - view.left, view.bottom);
  // The track the walls slide along.
  const edge = (half, y) => (half * (y - VANISH)) / (GROUND - VANISH);
  for (const [half, color] of [[660, '#fff'], [635, world.floor[0]]]) {
    c.beginPath();
    c.moveTo(CENTRE - edge(half, VANISH + 56), VANISH + 56), c.lineTo(CENTRE + edge(half, VANISH + 56), VANISH + 56);
    c.lineTo(CENTRE + edge(half, view.bottom), view.bottom), c.lineTo(CENTRE - edge(half, view.bottom), view.bottom);
    c.fillStyle = color, c.fill();
  }
}

/** Stripes that slide along the track. They move only while a wall does. */
export function drawTrack(c, moved, bottom) {
  c.fillStyle = 'rgba(255,255,255,.28)';
  for (let i = 0; i < 14; i++) {
    const z = 2.4 - ((moved + i * 0.2) % 2.8);
    const [a, b] = [z + 0.09, z].map((v) => Math.min(bottom, VANISH + (GROUND - VANISH) / Math.max(0.05, 1 + 3.4 * v)));
    if (b <= VANISH + 57 || a >= bottom || 1 + 3.4 * z < 0.1) continue;
    const half = (y) => (635 * (y - VANISH)) / (GROUND - VANISH);
    const top = Math.max(a, VANISH + 57);
    c.beginPath(), c.moveTo(CENTRE - half(top), top), c.lineTo(CENTRE + half(top), top), c.lineTo(CENTRE + half(b), b), c.lineTo(CENTRE - half(b), b), c.fill();
  }
}

// ---------- Signs ----------
/** A card with the shape on it. It is the same picture as the hole, so it can be read before the wall is close. */
export function drawCard(c, world, shape, x, y, { size = 1, fit = null, hidden = false, clock = 0, calm = false } = {}) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  if (!calm) c.rotate(Math.sin(clock * 1.6) * 0.025 - 0.03);
  c.fillStyle = 'rgba(43,27,77,.22)', c.beginPath(), c.roundRect(-148, -168, 300, 350, 44), c.fill();
  c.fillStyle = '#fff', c.beginPath(), c.roundRect(-152, -178, 304, 350, 44), c.fill();
  c.fillStyle = fit?.all ? '#bff3cb' : '#ffeeb0', c.beginPath(), c.roundRect(-136, -162, 272, 318, 32), c.fill();
  if (hidden) {
    c.font = '210px Chango, sans-serif', (c.textAlign = 'center'), (c.textBaseline = 'middle'), (c.fillStyle = INK), c.fillText('?', 0, 6);
  } else figure(c, world, shape, fit);
  c.restore();
}
function figure(c, world, shape, fit) {
  c.save();
  c.translate(0, 138);
  c.scale(0.52, 0.52);
  drawHero(c, world, shape, { x: 0, y: 0, shadow: false, mood: fit?.all ? 'happy' : 'smile', glow: fit });
  c.restore();
}
export function drawChoice(c, world, shape, w, h) {
  c.save();
  c.translate(w / 2, h * 0.95);
  c.scale(h / 590, h / 590);
  drawHero(c, world, shape, { x: 0, y: 0, shadow: false });
  c.restore();
}

/** t: 0 to 1 */
export function drawBurst(c, x, y, t, color) {
  if (t >= 1) return;
  c.save();
  c.globalAlpha = 1 - t;
  for (let i = 0; i < 16; i++) {
    const [a, r] = [(i * TAU) / 16, 160 + 420 * (1 - (1 - t) ** 3)];
    if (i % 2) star(c, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, 30, '#ffb800');
    else new Pen(c).ball(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, 17, 17, color);
  }
  c.restore();
}
export function drawConfetti(c, view, since) {
  const colors = ['#ff5f93', '#ffc933', '#37c871', '#3f8cff', '#8f6bf2'];
  for (let i = 0; i < 80; i++) {
    const y = view.top - 60 - ((i * 137) % 700) + since * (260 + ((i * 31) % 170));
    if (y < view.bottom) new Pen(c).ball(view.left + ((i * 0.618) % 1) * (view.right - view.left) + Math.sin(since * 2 + i) * 40, y, 12, 5 + 7 * Math.abs(Math.sin(since * 4 + i)), colors[i % 5], i);
  }
}
