// Breakfast: a sunny table that goes on for ever, and Flapjack the pancake bird.
import { INK, rand, sprite } from '../art.js';

const TILE = 2400;
const CAKE = 42; // height of one pancake
const WAFFLE = 146;

function pancake(ctx, x, y, look) {
  const kind = look % 3;
  sprite(ctx, 'cake' + kind, x - 90, y - 4, 180, CAKE + 10, (g) => {
    const box = [8, 4, 164, CAKE, 20];
    g.beginPath();
    g.roundRect(...box);
    g.fillStyle = '#f8d58c';
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = ['#d98b35', '#cf7f2c', '#e0963f'][kind];
    g.fillRect(0, 0, 180, 15);
    g.fillRect(0, CAKE - 6, 180, 14);
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.fillRect(0, 16, 180, 4);
    g.fillStyle = 'rgba(190,116,38,.35)';
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.ellipse(22 + i * 23 + rand(i + kind * 9) * 10, 25 + rand(i * 3 + kind) * 6, 3.5, 2.2, 0, 0, 7);
      g.fill();
    }
    g.restore();
    g.beginPath();
    g.roundRect(...box);
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.stroke();
  });
}

function syrup(ctx, x, y, look) {
  const kind = look % 2;
  sprite(ctx, 'syrup' + kind, x - 90, y - 34, 180, 150, (g) => {
    const drips = kind ? [44, 84, 30, 62] : [70, 34, 58, 92];
    g.beginPath();
    g.moveTo(12, 52);
    g.quadraticCurveTo(12, 32, 40, 32);
    g.lineTo(140, 32);
    g.quadraticCurveTo(168, 32, 168, 52);
    let right = 168;
    for (const d of drips) {
      g.lineTo(right, 50 + d * 0.75);
      g.arc(right - 13, 50 + d * 0.75, 13, 0, Math.PI);
      g.lineTo(right - 26, 60);
      g.arc(right - 32.5, 60, 6.5, 0, Math.PI, true);
      right -= 39;
    }
    g.closePath();
    g.fillStyle = '#9c3d10';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.stroke();
    g.strokeStyle = 'rgba(255,205,140,.75)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(30, 43);
    g.lineTo(62, 41);
    g.stroke();
    // A pat of butter
    g.save();
    g.translate(94, 26);
    g.rotate(kind ? -0.12 : 0.1);
    g.beginPath();
    g.roundRect(-30, -14, 60, 28, 8);
    g.fillStyle = '#ffe071';
    g.fill();
    g.stroke();
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = '#fff3b8';
    g.beginPath();
    g.roundRect(-23, -9, 38, 7, 3.5);
    g.fill();
    g.restore();
  });
}

function waffle(ctx, x, y, look) {
  const kind = look % 2;
  sprite(ctx, 'waffle' + kind, x - 80, y - 4, 160, WAFFLE + 10, (g) => {
    g.beginPath();
    g.roundRect(7, 4, 146, WAFFLE, 26);
    g.fillStyle = kind ? '#e8a94e' : '#efb45a';
    g.fill();
    g.fillStyle = '#c67c2b';
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const [cx, cy] = [20 + i * 31, 17 + j * 31];
        g.fillStyle = '#c0752a';
        g.beginPath();
        g.roundRect(cx, cy, 25, 25, 6);
        g.fill();
        g.fillStyle = '#d98f3c';
        g.beginPath();
        g.roundRect(cx + 4, cy + 7, 21, 18, 5);
        g.fill();
      }
    }
    g.beginPath();
    g.roundRect(7, 4, 146, WAFFLE, 26);
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.stroke();
  });
}

/** Pancakes with syrup on top, from y down to the table. */
function low(ctx, x, y, floor, look) {
  for (let i = Math.ceil((floor - y) / CAKE) - 1; i >= 0; i--) {
    const lean = (rand(look + i * 7) - 0.5) * 10;
    pancake(ctx, x + (i ? lean : 0), y + i * CAKE, look + i);
  }
  syrup(ctx, x, y, look);
}

/** A string of waffles, from the top of the screen down to y. */
function high(ctx, x, y0, top, look, clock, calm) {
  const step = WAFFLE + 12;
  ctx.strokeStyle = '#e8344e';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x - 38, y0 - 20);
  ctx.lineTo(x - 38, top);
  ctx.moveTo(x + 38, y0 - 20);
  ctx.lineTo(x + 38, top);
  ctx.stroke();
  for (let i = 0, y = y0 - WAFFLE; y > top - WAFFLE; i++, y -= step) {
    const sway = calm ? 0 : Math.sin(clock * 1.3 + look + i) * 1.5;
    waffle(ctx, x + sway, y, look + i);
  }
}

function treat(ctx, x, y, clock, calm) {
  ctx.save();
  ctx.translate(x, y + (calm ? 0 : Math.sin(clock * 3 + x * 0.002) * 6));
  ctx.rotate(calm ? 0 : Math.sin(clock * 2) * 0.12);
  sprite(ctx, 'berry', -40, -42, 80, 88, (g) => {
    g.translate(40, 42);
    g.beginPath();
    g.moveTo(0, 38);
    g.bezierCurveTo(-26, 26, -36, 2, -30, -12);
    g.bezierCurveTo(-24, -26, -8, -24, 0, -18);
    g.bezierCurveTo(8, -24, 24, -26, 30, -12);
    g.bezierCurveTo(36, 2, 26, 26, 0, 38);
    g.fillStyle = '#ee3b53';
    g.fill();
    g.strokeStyle = '#7d1230';
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = '#ffd9a0';
    for (const [a, b] of [[-15, -4], [0, 2], [15, -4], [-9, 13], [9, 13], [0, 24]]) {
      g.beginPath();
      g.ellipse(a, b, 2.2, 3.6, 0, 0, 7);
      g.fill();
    }
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + (i * Math.PI) / 4;
      g.moveTo(0, -20);
      g.quadraticCurveTo(Math.cos(a - 0.3) * 18, -20 + Math.sin(a - 0.3) * 12, Math.cos(a) * 27, -15 + Math.sin(a) * 17);
      g.quadraticCurveTo(Math.cos(a + 0.3) * 18, -16 + Math.sin(a + 0.3) * 8, 0, -16);
    }
    g.fillStyle = '#3f9d4b';
    g.fill();
    g.strokeStyle = '#1d5c33';
    g.lineWidth = 3;
    g.stroke();
  });
  ctx.restore();
}

/**
 * Flapjack: a round pancake-coloured bird with a pat of butter for a hat.
 * flap 0..1 is how far the wing is down, face is 'fly', 'cheer' or 'dizzy', walk moves the feet.
 */
function hero(ctx, x, y, { size = 1, tilt = 0, flap = 0, face = 'fly', walk = null, blink = false, squash = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size * (1 + squash * 0.18), size * (1 - squash * 0.18));
  ctx.rotate(tilt);
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  const fillStroke = (color) => {
    ctx.fillStyle = color;
    ctx.fill();
    ctx.stroke();
  };
  // Feet
  ctx.strokeStyle = '#c2541b';
  ctx.lineWidth = 6;
  for (const side of [-1, 1]) {
    const swing = walk === null ? -0.7 : Math.sin(walk + (side > 0 ? Math.PI : 0)) * 0.7;
    const len = walk === null ? 13 : 15;
    const fx = side * 11 + Math.sin(swing) * len;
    const fy = 40 + Math.cos(swing) * len * 0.7;
    ctx.beginPath();
    ctx.moveTo(side * 11, 36);
    ctx.lineTo(fx, fy);
    ctx.lineTo(fx + 10, fy + 1);
    ctx.stroke();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  // Tail
  for (const a of [0.35, 0, -0.35]) {
    ctx.save();
    ctx.translate(-38, 4);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(-14, 0, 20, 8, 0, 0, 7);
    fillStroke('#c9772b');
    ctx.restore();
  }
  // Body: browned edge, golden middle, cream tummy
  ctx.beginPath();
  ctx.ellipse(0, 0, 46, 43, 0, 0, 7);
  fillStroke('#e39a3b');
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#f9c65c';
  ctx.beginPath();
  ctx.ellipse(3, -4, 41, 37, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#fff0c9';
  ctx.beginPath();
  ctx.ellipse(12, 27, 30, 22, -0.2, 0, 7);
  ctx.fill();
  ctx.restore();
  // Cheek
  ctx.fillStyle = 'rgba(238,84,84,.5)';
  ctx.beginPath();
  ctx.ellipse(12, 9, 9, 6, 0, 0, 7);
  ctx.fill();
  // Beak
  ctx.beginPath();
  if (face === 'fly') {
    ctx.moveTo(38, -8);
    ctx.quadraticCurveTo(58, -6, 63, 3);
    ctx.quadraticCurveTo(50, 10, 37, 7);
  } else {
    ctx.moveTo(37, -9);
    ctx.quadraticCurveTo(56, -14, 63, -5);
    ctx.lineTo(45, 0);
    ctx.lineTo(57, 10);
    ctx.quadraticCurveTo(46, 15, 36, 8);
  }
  ctx.closePath();
  fillStroke('#ff7a33');
  // Eye
  const ex = 22;
  const ey = -12;
  if (face === 'dizzy') {
    ctx.beginPath();
    for (let a = 0; a < 11; a += 0.4) ctx.lineTo(ex + Math.cos(a) * a * 1.1, ey + Math.sin(a) * a * 1.1);
    ctx.lineWidth = 3.5;
    ctx.stroke();
  } else if (face === 'cheer' || blink) {
    ctx.beginPath();
    ctx.arc(ex, ey + 4, 10, Math.PI * 1.1, Math.PI * 1.9);
    ctx.lineWidth = 5;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(ex, ey, 13, 15, 0, 0, 7);
    ctx.lineWidth = 3.5;
    fillStroke('#ffffff');
    ctx.fillStyle = '#23160e';
    ctx.beginPath();
    ctx.ellipse(ex + 4, ey + 1, 7, 9, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(ex + 6.5, ey - 3, 3, 0, 7);
    ctx.fill();
  }
  // Butter hat with a trickle of syrup
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-32, -26);
  ctx.quadraticCurveTo(-8, -52, 21, -36);
  ctx.quadraticCurveTo(14, -27, 6, -33);
  ctx.quadraticCurveTo(2, -20, -5, -21);
  ctx.quadraticCurveTo(-11, -22, -11, -32);
  ctx.quadraticCurveTo(-20, -18, -32, -26);
  fillStroke('#9c3d10');
  ctx.save();
  ctx.translate(-6, -46);
  ctx.rotate(-0.22);
  ctx.beginPath();
  ctx.roundRect(-18, -9, 36, 18, 5);
  fillStroke('#ffe071');
  ctx.fillStyle = '#fff6c9';
  ctx.beginPath();
  ctx.roundRect(-13, -5, 22, 5, 2.5);
  ctx.fill();
  ctx.restore();
  // Wing
  ctx.save();
  ctx.translate(-8, 4);
  ctx.rotate(0.55 - flap * 1.5);
  ctx.beginPath();
  ctx.moveTo(6, -8);
  ctx.quadraticCurveTo(-20, -22, -46, -8);
  ctx.quadraticCurveTo(-42, 0, -34, 2);
  ctx.quadraticCurveTo(-34, 9, -23, 10);
  ctx.quadraticCurveTo(-20, 17, -8, 15);
  ctx.quadraticCurveTo(8, 12, 6, -8);
  fillStroke('#d98430');
  ctx.restore();
  ctx.restore();
}

function egg(g) {
  g.translate(190, 165);
  g.beginPath();
  g.moveTo(-150, 10);
  g.bezierCurveTo(-170, -70, -90, -90, -60, -120);
  g.bezierCurveTo(-10, -165, 60, -140, 90, -100);
  g.bezierCurveTo(130, -80, 180, -40, 160, 20);
  g.bezierCurveTo(150, 80, 100, 80, 70, 120);
  g.bezierCurveTo(20, 155, -40, 140, -70, 105);
  g.bezierCurveTo(-110, 95, -145, 70, -150, 10);
  g.fillStyle = 'rgba(255,255,255,.86)';
  g.fill();
  g.beginPath();
  g.arc(4, -4, 72, 0, 7);
  g.fillStyle = '#ffc531';
  g.fill();
  g.beginPath();
  g.arc(8, 2, 60, 0, 7);
  g.fillStyle = '#ffd65a';
  g.fill();
  g.beginPath();
  g.ellipse(-22, -34, 20, 11, -0.6, 0, 7);
  g.fillStyle = 'rgba(255,255,255,.75)';
  g.fill();
}

function cloud(g) {
  g.fillStyle = '#c9e6f2';
  g.beginPath();
  g.roundRect(20, 78, 290, 46, 23);
  g.fill();
  g.fillStyle = '#ffffff';
  for (const [x, y, r] of [[70, 82, 36], [130, 58, 50], [195, 66, 46], [255, 86, 32]]) {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
  g.beginPath();
  g.roundRect(20, 72, 290, 42, 21);
  g.fill();
}

const FLOOR = 330;
function crockery(g) {
  const pot = (x, s, color, dark) => {
    g.save();
    g.translate(x, FLOOR);
    g.scale(s, s);
    g.strokeStyle = color;
    g.lineWidth = 20;
    g.beginPath();
    g.arc(112, -92, 40, -1.5, 1.7);
    g.stroke();
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-92, -60);
    g.quadraticCurveTo(-150, -76, -158, -142);
    g.lineTo(-132, -146);
    g.quadraticCurveTo(-120, -108, -84, -112);
    g.fill();
    g.beginPath();
    g.ellipse(0, -80, 112, 88, 0, 0, 7);
    g.fill();
    g.fillRect(-70, -12, 140, 12);
    g.fillStyle = dark;
    g.beginPath();
    g.ellipse(0, -156, 58, 15, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.arc(0, -178, 14, 0, 7);
    g.fill();
    g.beginPath();
    g.roundRect(-108, -92, 216, 22, 11);
    g.fill();
    g.restore();
  };
  const mug = (x, s, color, dark) => {
    g.save();
    g.translate(x, FLOOR);
    g.scale(s, s);
    g.strokeStyle = color;
    g.lineWidth = 17;
    g.beginPath();
    g.arc(68, -70, 32, -1.6, 1.6);
    g.stroke();
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(-70, -138, 140, 160, 20);
    g.fill();
    g.fillStyle = dark;
    for (const [a, b] of [[-36, -96], [6, -70], [38, -104], [-30, -40], [36, -34]]) {
      g.beginPath();
      g.arc(a, b, 11, 0, 7);
      g.fill();
    }
    g.restore();
  };
  const jug = (x, s, color, dark) => {
    g.save();
    g.translate(x, FLOOR);
    g.scale(s, s);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-60, 0);
    g.lineTo(-60, -120);
    g.quadraticCurveTo(-60, -160, -28, -180);
    g.lineTo(-28, -226);
    g.lineTo(28, -226);
    g.lineTo(28, -180);
    g.quadraticCurveTo(60, -160, 60, -120);
    g.lineTo(60, 0);
    g.fill();
    g.fillStyle = dark;
    g.beginPath();
    g.roundRect(-36, -246, 72, 26, 8);
    g.fill();
    g.fillRect(-60, -104, 120, 54);
    g.restore();
  };
  const [c1, d1, c2, d2] = ['#8ccbe6', '#a6daee', '#6db7da', '#8bcae5'];
  jug(130, 1.15, c1, d1); pot(520, 1.35, c1, d1); mug(900, 1.35, c1, d1); jug(1240, 1.3, c1, d1); pot(1640, 1.2, c1, d1); mug(2060, 1.5, c1, d1);
  mug(320, 0.95, c2, d2); jug(730, 0.75, c2, d2); pot(1090, 0.8, c2, d2); mug(1440, 0.85, c2, d2); jug(1870, 0.8, c2, d2); pot(2230, 0.72, c2, d2);
}

function hills(g) {
  // Whole waves, so the left and right edges meet.
  const line = (base, amp, waves, shift) => (x) => base - Math.sin((x / TILE) * Math.PI * 2 * waves + shift) * amp - Math.sin((x / TILE) * Math.PI * 2 * (waves * 2 + 1)) * amp * 0.3;
  const back = line(80, 32, 3, 0.6);
  const front = line(124, 20, 4, 2.4);
  const fill = (f, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, 210);
    for (let x = 0; x <= TILE; x += 20) g.lineTo(x, f(x));
    g.lineTo(TILE, 210);
    g.fill();
  };
  fill(back, '#7ccf9a');
  for (let i = 0; i < 9; i++) bush(g, 130 + i * 262, back(130 + i * 262) + 8, 0.8 + (i % 3) * 0.14, '#55b37f');
  fill(front, '#58bb84');
  for (let i = 0; i < 8; i++) bush(g, 220 + i * 291, front(220 + i * 291) + 14, 1 + (i % 2) * 0.2, '#3f9f70');
}
function bush(g, x, y, s, color) {
  g.fillStyle = color;
  for (const [a, b, r] of [[-28, -12, 22], [0, -26, 28], [28, -12, 22]]) {
    g.beginPath();
    g.arc(x + a * s, y + b * s, r * s, 0, 7);
    g.fill();
  }
  g.fillStyle = '#4a5fc1';
  for (const [a, b] of [[-26, -18], [-6, -38], [10, -18], [30, -14]]) {
    g.beginPath();
    g.arc(x + a * s, y + b * s, 5.5 * s, 0, 7);
    g.fill();
  }
}

function tablecloth(g, hem) {
  const s = 40;
  g.fillStyle = '#fffaf0';
  g.fillRect(0, 0, TILE, 160);
  g.fillStyle = 'rgba(226,42,72,.5)';
  for (let x = 0; x < TILE; x += s * 2) g.fillRect(x, 0, s, 160);
  for (let y = 0; y < 160; y += s * 2) g.fillRect(0, y, TILE, s);
  if (!hem) return;
  g.fillStyle = '#c81f3c';
  g.fillRect(0, 0, TILE, 12);
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.fillRect(0, 2, TILE, 3);
}

export const breakfast = {
  id: 'breakfast',
  name: 'Breakfast Table',
  heroName: 'Flapjack',
  treats: ['strawberry', 'strawberries'],
  // Sky top, sky bottom, and the light that falls on the hills. The day moves on every 30 seconds.
  day: [
    { top: [64, 176, 232], low: [214, 243, 238], light: [255, 255, 255] },
    { top: [44, 142, 222], low: [176, 226, 246], light: [255, 250, 235] },
    { top: [116, 92, 196], low: [255, 178, 138], light: [255, 202, 188] },
    { top: [26, 36, 98], low: [92, 112, 190], light: [138, 148, 222] },
    { top: [96, 118, 206], low: [255, 206, 190], light: [232, 208, 232] },
  ],
  bits: { crumbs: ['#e39a3b', '#f8d58c', '#c9772b'], juice: ['#ee3b53', '#ff8a97', '#ffd9a0'], dust: '#fff3d6', puff: '#ffffff' },
  sun: egg, cloud, far: crockery, near: hills, ground: tablecloth,
  low, high, treat, hero, perch: 34,
};
