// Castle: green hills at golden hour, and Ember the baby dragon.
import { dot, eye, ink, land, rand, sprite, wave } from '../art.js';

const TILE = 2400;
const LINE = '#33223f';
const ROW = 40;
const GATE = 100;

function stones(ctx, x, y, look) {
  const kind = look % 2;
  sprite(ctx, 'castle-row' + kind, x - 80, y, 160, ROW + 1, (g) => {
    g.fillStyle = '#6f6684';
    g.fillRect(8, 0, 144, ROW + 1);
    const cuts = kind ? [8, 44, 98, 152] : [8, 66, 116, 152];
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.roundRect(cuts[i] + 3, 2, cuts[i + 1] - cuts[i] - 6, ROW - 5, 6);
      g.fillStyle = ['#b9b1c9', '#a79fba', '#c6bfd3'][(i + kind) % 3];
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.fillRect(cuts[i] + 8, 5, cuts[i + 1] - cuts[i] - 18, 4);
    }
    g.strokeStyle = LINE;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(8, 0);
    g.lineTo(8, ROW + 1);
    g.moveTo(152, 0);
    g.lineTo(152, ROW + 1);
    g.stroke();
  });
}

function low(ctx, x, y, floor, look) {
  for (let i = Math.ceil((floor - y - 58) / ROW) - 1; i >= 0; i--) stones(ctx, x, y + 58 + i * ROW, look + i);
  // Battlements
  sprite(ctx, 'castle-top', x - 95, y - 4, 190, 70, (g) => {
    g.beginPath();
    g.moveTo(12, 62);
    g.lineTo(12, 4);
    for (const a of [12, 71, 130]) {
      g.lineTo(a, 4);
      g.lineTo(a + 48, 4);
      g.lineTo(a + 48, 24);
      if (a < 130) g.lineTo(a + 59, 24);
    }
    g.lineTo(178, 62);
    g.closePath();
    ink(g, '#c6bfd3', LINE);
    g.fillStyle = '#e4573d';
    g.beginPath();
    g.moveTo(68, 34);
    g.lineTo(122, 34);
    g.lineTo(122, 50);
    g.lineTo(95, 62);
    g.lineTo(68, 50);
    g.closePath();
    ink(g, '#e4573d', LINE, 3);
    dot(g, 95, 45, 6, '#ffd23f');
    g.fillStyle = 'rgba(255,255,255,.4)';
    for (const a of [18, 77, 136]) g.fillRect(a, 9, 34, 5);
  });
}

/** An iron gate that hangs on chains. */
function high(ctx, x, y, top, look) {
  for (let i = 0, at = y - GATE; at > top - GATE; i++, at -= GATE) {
    sprite(ctx, i ? 'castle-gate' : 'castle-spikes', x - 80, at, 160, GATE + 4, (g) => {
      const bars = [16, 48, 80, 112, 144];
      const end = i ? GATE + 4 : GATE - 26;
      for (const [w, color] of [[20, LINE], [12, '#8a7fa6']]) {
        g.strokeStyle = color;
        g.lineWidth = w;
        g.lineCap = 'butt';
        for (const b of bars) {
          g.beginPath();
          g.moveTo(b, 0);
          g.lineTo(b, end);
          g.stroke();
        }
      }
      for (const [w, color] of [[24, LINE], [16, '#a99fc0']]) {
        g.strokeStyle = color;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(w === 24 ? 4 : 8, 44);
        g.lineTo(w === 24 ? 156 : 152, 44);
        g.stroke();
      }
      for (const b of bars) dot(g, b, 44, 4, LINE);
      if (i) return;
      g.lineJoin = 'round';
      for (const b of bars) {
        g.beginPath();
        g.moveTo(b - 12, GATE - 30);
        g.lineTo(b + 12, GATE - 30);
        g.lineTo(b, GATE);
        g.closePath();
        ink(g, '#ffd23f', LINE);
      }
    });
  }
}

function treat(ctx, x, y, clock, calm) {
  ctx.save();
  ctx.translate(x, y + (calm ? 0 : Math.sin(clock * 3 + x * 0.002) * 6));
  sprite(ctx, 'castle-gem', -42, -38, 84, 80, (g) => {
    g.translate(42, 38);
    g.beginPath();
    g.moveTo(-22, -28);
    g.lineTo(22, -28);
    g.lineTo(37, -8);
    g.lineTo(0, 36);
    g.lineTo(-37, -8);
    g.closePath();
    ink(g, '#2fc6e8', LINE);
    g.fillStyle = '#8eeaff';
    g.beginPath();
    g.moveTo(-22, -28);
    g.lineTo(0, -28);
    g.lineTo(-13, -8);
    g.lineTo(-37, -8);
    g.fill();
    g.fillStyle = '#16a1d0';
    g.beginPath();
    g.moveTo(13, -8);
    g.lineTo(37, -8);
    g.lineTo(0, 36);
    g.fill();
    g.strokeStyle = LINE;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-37, -8);
    g.lineTo(37, -8);
    g.moveTo(-13, -8);
    g.lineTo(0, 36);
    g.lineTo(13, -8);
    g.lineTo(0, -28);
    g.lineTo(-13, -8);
    g.moveTo(-22, -28);
    g.lineTo(22, -28);
    g.lineTo(37, -8);
    g.lineTo(0, 36);
    g.lineTo(-37, -8);
    g.closePath();
    g.stroke();
  });
  ctx.restore();
}

function hero(ctx, x, y, { size = 1, tilt = 0, flap = 0, face = 'fly', walk = null, blink = false, squash = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size * (1 + squash * 0.18), size * (1 - squash * 0.18));
  ctx.rotate(tilt);
  ctx.lineJoin = ctx.lineCap = 'round';
  // Tail with an arrow tip
  ctx.beginPath();
  ctx.moveTo(-30, 24);
  ctx.quadraticCurveTo(-62, 30, -66, 4);
  for (const [w, c] of [[17, LINE], [9, '#58b947']]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-66, -16);
  ctx.lineTo(-52, 6);
  ctx.lineTo(-80, 6);
  ctx.closePath();
  ink(ctx, '#ff8a3c', LINE);
  // Far wing
  const wing = (dx, color) => {
    ctx.save();
    ctx.translate(-10 + dx, -10);
    ctx.rotate(0.75 - flap * 1.6);
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.quadraticCurveTo(-20, -34, -58, -26);
    ctx.quadraticCurveTo(-48, -14, -50, -2);
    ctx.quadraticCurveTo(-36, -8, -30, 8);
    ctx.quadraticCurveTo(-18, -2, 6, 10);
    ctx.closePath();
    ink(ctx, color, LINE);
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(2, 2);
    ctx.lineTo(-48, -4);
    ctx.moveTo(2, 2);
    ctx.lineTo(-54, -24);
    ctx.stroke();
    ctx.restore();
  };
  wing(16, '#d9622c');
  // Feet
  for (const side of [-15, 13]) {
    const step = walk ? Math.max(0, Math.sin(walk + side)) * 7 : 0;
    dot(ctx, side, 41 - step, 13, null, 8);
    ink(ctx, '#4aa83c', LINE);
  }
  // Back plates and horns
  for (const [a, b, r] of [[-38, -26, -0.9], [-22, -40, -0.45]]) {
    ctx.save();
    ctx.translate(a, b);
    ctx.rotate(r);
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.lineTo(0, -13);
    ctx.lineTo(10, 6);
    ink(ctx, '#ff8a3c', LINE);
    ctx.restore();
  }
  for (const [a, turn] of [[2, -0.35], [25, 0.25]]) {
    ctx.save();
    ctx.translate(a, -39);
    ctx.rotate(turn);
    ctx.beginPath();
    ctx.moveTo(-7, 6);
    ctx.quadraticCurveTo(-7, -12, 1, -21);
    ctx.quadraticCurveTo(8, -10, 7, 6);
    ink(ctx, '#fff0c9', LINE);
    ctx.restore();
  }
  // Body
  dot(ctx, 0, 0, 46, null, 43);
  ink(ctx, '#6fcf57', LINE);
  ctx.save();
  ctx.clip();
  dot(ctx, 12, 32, 32, '#fdf0b8', 30);
  ctx.strokeStyle = '#e8cf7e';
  ctx.lineWidth = 3;
  for (const b of [20, 30, 40]) {
    ctx.beginPath();
    ctx.moveTo(-12, b);
    ctx.quadraticCurveTo(12, b + 6, 38, b);
    ctx.stroke();
  }
  for (const [a, b, r] of [[-26, -10, 6], [-32, 8, 5], [-14, -24, 4.5]]) dot(ctx, a, b, r, '#4aa83c');
  ctx.restore();
  // Snout
  dot(ctx, 42, 4, 17, null, 13);
  ink(ctx, '#86dc6c', LINE);
  dot(ctx, 48, -1, 2.4, LINE);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  if (face === 'fly') {
    ctx.moveTo(32, 8);
    ctx.quadraticCurveTo(42, 14, 54, 7);
    ctx.stroke();
  } else {
    ctx.moveTo(31, 7);
    ctx.lineTo(54, 6);
    ctx.quadraticCurveTo(44, 24, 31, 7);
    ink(ctx, '#e4476a', LINE, 3.5);
  }
  dot(ctx, 17, 10, 8, 'rgba(238,84,84,.45)', 5);
  eye(ctx, 19, -13, { face, blink, line: LINE });
  wing(0, '#ff8a3c');
  ctx.restore();
}

function sun(g) {
  for (const [r, c] of [[150, 'rgba(255,240,180,.35)'], [116, 'rgba(255,236,160,.6)'], [84, '#fff3b0']]) dot(g, 190, 165, r, c);
}

function cloud(g) {
  g.fillStyle = '#ffffff';
  for (const [x, y, w] of [[30, 84, 270], [78, 56, 170], [120, 30, 84]]) {
    g.beginPath();
    g.roundRect(x, y, w, 34, 17);
    g.fill();
  }
  g.fillStyle = 'rgba(255,190,150,.35)';
  g.beginPath();
  g.roundRect(30, 104, 270, 14, 7);
  g.fill();
}

function far(g) {
  const F = 330;
  g.fillStyle = '#c3b4e0';
  for (const [x, w, h] of [[180, 300, 210], [620, 380, 270], [1130, 340, 200], [1560, 420, 280], [2080, 340, 230]]) {
    g.beginPath();
    g.moveTo(x - w * 0.62, F);
    g.lineTo(x - 18, F - h);
    g.quadraticCurveTo(x, F - h - 12, x + 18, F - h);
    g.lineTo(x + w * 0.62, F);
    g.fill();
  }
  g.fillStyle = '#efe6fa';
  for (const [x, h] of [[180, 210], [620, 270], [1130, 200], [1560, 280], [2080, 230]]) {
    g.beginPath();
    g.moveTo(x - 46, F - h + 36);
    g.lineTo(x - 18, F - h);
    g.quadraticCurveTo(x, F - h - 12, x + 18, F - h);
    g.lineTo(x + 46, F - h + 36);
    g.lineTo(x + 20, F - h + 26);
    g.lineTo(x, F - h + 44);
    g.lineTo(x - 22, F - h + 26);
    g.fill();
  }
  const castle = (x, s) => {
    g.save();
    g.translate(x, F);
    g.scale(s, s);
    g.fillStyle = '#a894cf';
    g.fillRect(-120, -110, 240, 110);
    for (let i = 0; i < 6; i++) g.fillRect(-120 + i * 43, -128, 25, 20);
    for (const [a, w, h] of [[-120, 56, 190], [120, 56, 190], [0, 70, 240]]) {
      g.fillStyle = '#a894cf';
      g.fillRect(a - w / 2, -h, w, h);
      g.fillStyle = '#d98aa8';
      g.beginPath();
      g.moveTo(a - w * 0.7, -h);
      g.lineTo(a, -h - 72);
      g.lineTo(a + w * 0.7, -h);
      g.fill();
      g.fillStyle = '#c9b8e6';
      g.beginPath();
      g.roundRect(a - 9, -h + 28, 18, 34, 9);
      g.fill();
    }
    g.restore();
  };
  castle(400, 0.95);
  castle(1340, 0.8);
  castle(1840, 0.62);
}

function near(g) {
  const tree = (x, y, s, c) => {
    g.fillStyle = c;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(x - (34 - i * 7) * s, y - i * 24 * s);
      g.lineTo(x, y - (54 + i * 24) * s);
      g.lineTo(x + (34 - i * 7) * s, y - i * 24 * s);
      g.fill();
    }
  };
  const back = wave(TILE, 96, 30, 3, 2);
  for (let i = 0; i < 12; i++) tree(80 + i * 200, back(80 + i * 200) + 12, 0.75 + (i % 3) * 0.15, '#6fae62');
  land(g, TILE, 200, back, '#9ccf6a');
  const front = wave(TILE, 140, 18, 4, 0.8);
  for (let i = 0; i < 9; i++) tree(150 + i * 262, front(150 + i * 262) + 12, 0.9 + (i % 2) * 0.2, '#4f9a5b');
  land(g, TILE, 200, front, '#7fbf58');
  for (let i = 0; i < 60; i++) dot(g, rand(i) * TILE, 172 + rand(i + 90) * 24, 4, ['#ffffff', '#ffd23f', '#ff9ab5'][i % 3]);
}

function ground(g, hem) {
  g.fillStyle = '#b98a5c';
  g.fillRect(0, 0, TILE, 160);
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 30; i++) {
      const x = i * 80 + (row % 2) * 40;
      g.fillStyle = ['#cfa273', '#c59667', '#d9b083'][(i + row) % 3];
      for (const at of x > TILE - 80 ? [x, x - TILE] : [x]) {
        g.beginPath();
        g.roundRect(at + 4, row * 40 + 4, 72, 32, 13);
        g.fill();
      }
    }
  }
  if (!hem) return;
  g.fillStyle = '#5fae3f';
  g.fillRect(0, 0, TILE, 16);
  for (let i = 0; i < 80; i++) dot(g, i * 30 + 15, 16, 16, '#5fae3f', 9);
  g.fillStyle = '#8fd860';
  g.fillRect(0, 2, TILE, 5);
}

export const castle = {
  id: 'castle',
  name: 'Dragon Castle',
  heroName: 'Ember',
  treats: ['gem', 'gems'],
  day: [
    { top: [150, 160, 236], low: [255, 226, 176], light: [255, 255, 255] },
    { top: [92, 170, 226], low: [222, 240, 200], light: [255, 252, 232] },
    { top: [176, 84, 140], low: [255, 164, 98], light: [255, 206, 176] },
    { top: [32, 30, 84], low: [106, 88, 164], light: [146, 142, 214] },
    { top: [136, 126, 206], low: [255, 200, 186], light: [240, 214, 226] },
  ],
  bits: { crumbs: ['#b9b1c9', '#c6bfd3', '#8a7fa6'], juice: ['#2fc6e8', '#8eeaff', '#ffffff'], dust: '#e6c79c', puff: '#ffffff' },
  sun, cloud, far, near, ground, low, high, treat, hero, perch: 12,
};
