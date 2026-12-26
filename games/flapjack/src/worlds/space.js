// Space: a violet moon under a ringed planet, and Zip the little robot.
import { dot, eye, ink, land, rand, sprite, star, wave } from '../art.js';

const TILE = 2400;
const LINE = '#0e0b2e';
const DRUM = 58;
const PANEL = 146;

function drum(ctx, x, y, look) {
  const kind = look % 3;
  sprite(ctx, 'space-drum' + kind, x - 90, y - 4, 180, DRUM + 10, (g) => {
    g.beginPath();
    g.roundRect(8, 4, 164, DRUM, 12);
    ink(g, '#dfe6f5', LINE);
    g.save();
    g.clip();
    g.fillStyle = '#ffffff';
    g.fillRect(0, 6, 180, 9);
    g.fillStyle = 'rgba(70,80,150,.35)';
    g.fillRect(0, DRUM - 8, 180, 14);
    g.fillStyle = ['#ff5f8f', '#35d0d6', '#ffb52e'][kind];
    g.fillRect(0, 22, 180, 20);
    g.restore();
    for (let i = 0; i < 4; i++) {
      dot(g, 36 + i * 36, 32, 6.5, null);
      ink(g, (i + kind) % 2 ? '#fff6c2' : '#3a3f7a', LINE, 3);
    }
  });
}

function low(ctx, x, y, floor, look) {
  for (let i = Math.ceil((floor - y - 26) / DRUM) - 1; i >= 0; i--) drum(ctx, x, y + 26 + i * DRUM, look + i);
  // Landing pad: a flat top that is easy to judge
  sprite(ctx, 'space-pad', x - 95, y - 6, 190, 50, (g) => {
    g.beginPath();
    g.moveTo(8, 6);
    g.lineTo(182, 6);
    g.lineTo(160, 36);
    g.lineTo(30, 36);
    g.closePath();
    ink(g, '#ffd23f', LINE);
    g.save();
    g.clip();
    g.fillStyle = '#2c2a5e';
    for (let i = -1; i < 7; i++) {
      g.beginPath();
      g.moveTo(i * 32, 40);
      g.lineTo(i * 32 + 24, 4);
      g.lineTo(i * 32 + 38, 4);
      g.lineTo(i * 32 + 14, 40);
      g.fill();
    }
    g.restore();
    g.beginPath();
    g.moveTo(8, 6);
    g.lineTo(182, 6);
    g.lineTo(160, 36);
    g.lineTo(30, 36);
    g.closePath();
    g.stroke();
  });
}

function panel(ctx, x, y, look) {
  const kind = look % 2;
  sprite(ctx, 'space-panel' + kind, x - 80, y - 4, 160, PANEL + 10, (g) => {
    g.beginPath();
    g.roundRect(7, 4, 146, PANEL, 14);
    ink(g, '#e6ebf8', LINE);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        g.beginPath();
        g.roundRect(18 + i * 43, 15 + j * 43, 38, 38, 5);
        g.fillStyle = (i + j + kind) % 2 ? '#2f7df0' : '#4596ff';
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.4)';
        g.beginPath();
        g.moveTo(22 + i * 43, 40 + j * 43);
        g.lineTo(42 + i * 43, 18 + j * 43);
        g.lineTo(50 + i * 43, 18 + j * 43);
        g.lineTo(22 + i * 43, 48 + j * 43);
        g.fill();
      }
    }
  });
}

function high(ctx, x, y, top, look) {
  ctx.lineWidth = 26;
  ctx.strokeStyle = LINE;
  ctx.beginPath();
  ctx.moveTo(x, y - 20);
  ctx.lineTo(x, top);
  ctx.stroke();
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#aab4dc';
  ctx.stroke();
  for (let i = 0, at = y - PANEL; at > top - PANEL; i++, at -= PANEL + 18) panel(ctx, x, at, look + i);
}

function treat(ctx, x, y, clock, calm) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(calm ? 0 : Math.sin(clock * 2.2 + x * 0.002) * 0.3);
  dot(ctx, 0, 0, 46, 'rgba(255,226,110,.25)');
  star(ctx, 0, 0, 36, '#ffdf4f');
  dot(ctx, -8, -5, 4, '#ffffff');
  ctx.restore();
}

/** Zip flies on two small rockets. */
function hero(ctx, x, y, { size = 1, tilt = 0, flap = 0, face = 'fly', walk = null, blink = false, squash = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size * (1 + squash * 0.12), size * (1 - squash * 0.12));
  ctx.rotate(tilt);
  ctx.lineJoin = ctx.lineCap = 'round';
  // Flames burn brightest just after a jump
  if (walk === null) {
    const burn = 14 + flap * 16 + Math.max(0, -squash) * 34;
    for (const side of [-22, 14]) {
      for (const [w, len, color] of [[11, burn, '#ff7a33'], [6, burn * 0.6, '#ffe071']]) {
        ctx.beginPath();
        ctx.moveTo(side - w, 42);
        ctx.quadraticCurveTo(side - w * 0.6, 42 + len * 0.7, side, 44 + len);
        ctx.quadraticCurveTo(side + w * 0.6, 42 + len * 0.7, side + w, 42);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }
  }
  for (const side of [-22, 14]) {
    const lift = walk ? Math.max(0, Math.sin(walk + side)) * 7 : 0;
    ctx.beginPath();
    ctx.roundRect(side - 12, 30 - lift, 24, 17, 6);
    ink(ctx, '#6a5cff', LINE);
  }
  // Antenna
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-6, -38);
  ctx.quadraticCurveTo(-8, -52, -18, -58);
  ctx.stroke();
  dot(ctx, -19, -60, 8, null);
  ink(ctx, '#ff5f8f', LINE);
  // Body
  ctx.beginPath();
  ctx.roundRect(-46, -41, 92, 80, 34);
  ink(ctx, '#f4f7ff', LINE);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#c5cef0';
  ctx.fillRect(-50, 20, 100, 30);
  ctx.fillStyle = '#ff5f8f';
  ctx.fillRect(-50, 14, 100, 8);
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(-46, -41, 92, 80, 34);
  ctx.strokeStyle = LINE;
  ctx.stroke();
  // Window with a face
  ctx.beginPath();
  ctx.roundRect(-14, -30, 58, 40, 19);
  ink(ctx, '#8ff0f2', LINE);
  eye(ctx, 6, -11, { face, blink, line: LINE, size: 0.82 });
  eye(ctx, 29, -11, { face, blink, line: LINE, size: 0.82 });
  // Arm
  ctx.save();
  ctx.translate(-22, 2);
  ctx.rotate(0.6 - flap * 1.5);
  ctx.beginPath();
  ctx.roundRect(-34, -9, 40, 18, 9);
  ink(ctx, '#6a5cff', LINE);
  dot(ctx, -34, 0, 10, null);
  ink(ctx, '#ffd23f', LINE);
  ctx.restore();
  ctx.restore();
}

/** A ringed planet. */
function sun(g) {
  g.translate(190, 165);
  g.rotate(-0.35);
  const ring = (from, to) => {
    for (const [r, w, c] of [[158, 16, '#ffd9a0'], [138, 10, '#f6a5c0']]) {
      g.beginPath();
      g.ellipse(0, 0, r, r * 0.26, 0, from, to);
      g.strokeStyle = c;
      g.lineWidth = w;
      g.stroke();
    }
  };
  ring(Math.PI, Math.PI * 2);
  dot(g, 0, 0, 92, '#ff8f7a');
  g.save();
  g.clip();
  g.fillStyle = '#ffb08a';
  g.fillRect(-100, -50, 200, 24);
  g.fillRect(-100, 16, 200, 14);
  g.fillStyle = '#e8687a';
  g.fillRect(-100, 46, 200, 60);
  dot(g, -44, -40, 26, 'rgba(255,255,255,.3)', 16, -0.5);
  g.restore();
  ring(0, Math.PI);
}

/** Far stars and a little space dust. */
function cloud(g) {
  for (let i = 0; i < 18; i++) dot(g, 10 + rand(i + 3) * 310, 8 + rand(i + 70) * 114, 1.6 + rand(i) * 2.6, i % 4 ? '#ffffff' : '#ffe9a8');
  for (const [x, y, s] of [[90, 50, 13], [236, 84, 10]]) {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(x, y - s);
    g.quadraticCurveTo(x, y, x + s, y);
    g.quadraticCurveTo(x, y, x, y + s);
    g.quadraticCurveTo(x, y, x - s, y);
    g.quadraticCurveTo(x, y, x, y - s);
    g.fill();
  }
}

function far(g) {
  const F = 330;
  const dome = (x, s) => {
    g.fillStyle = '#5a4aa8';
    g.beginPath();
    g.arc(x, F, 110 * s, Math.PI, 0);
    g.fill();
    g.fillStyle = '#7663c8';
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.roundRect(x - 72 * s + i * 39 * s, F - 52 * s, 24 * s, 30 * s, 6);
      g.fill();
    }
    g.fillStyle = '#5a4aa8';
    g.fillRect(x - 4, F - 168 * s, 8, 62 * s);
    dot(g, x, F - 170 * s, 10 * s, '#7663c8');
  };
  const rocket = (x, s) => {
    g.save();
    g.translate(x, F);
    g.scale(s, s);
    g.fillStyle = '#5a4aa8';
    g.beginPath();
    g.moveTo(-46, 0);
    g.lineTo(-46, -160);
    g.quadraticCurveTo(-40, -240, 0, -278);
    g.quadraticCurveTo(40, -240, 46, -160);
    g.lineTo(46, 0);
    g.fill();
    g.beginPath();
    g.moveTo(-46, -100);
    g.lineTo(-88, -30);
    g.lineTo(-88, 0);
    g.lineTo(88, 0);
    g.lineTo(88, -30);
    g.lineTo(46, -100);
    g.fill();
    dot(g, 0, -170, 21, '#7663c8');
    g.fillStyle = '#7663c8';
    g.fillRect(-46, -110, 92, 14);
    g.restore();
  };
  dome(190, 1.2);
  rocket(520, 1.05);
  dome(800, 0.8);
  dome(1060, 1.3);
  rocket(1480, 0.8);
  dome(1760, 1);
  rocket(2100, 1.1);
  dome(2290, 0.65);
}

function near(g) {
  land(g, TILE, 200, wave(TILE, 92, 28, 3, 0.4), '#8a76d6');
  for (let i = 0; i < 9; i++) {
    const x = 110 + i * 265;
    dot(g, x, 128 + (i % 3) * 8, 40, '#7462c0', 11);
  }
  land(g, TILE, 200, wave(TILE, 142, 17, 4, 2.2), '#a893ea');
  for (let i = 0; i < 11; i++) {
    const x = 60 + i * 217;
    dot(g, x, 176, 30 + (i % 3) * 8, '#8f7ad8', 8);
  }
}

function ground(g, hem) {
  g.fillStyle = '#cfc4f4';
  g.fillRect(0, 0, TILE, 160);
  for (let i = 0; i < 17; i++) {
    const [x, y, r] = [70 + i * 140, 44 + (i % 3) * 42, 24 + rand(i) * 20];
    dot(g, x, y, r, '#b0a2e2', r * 0.34);
    dot(g, x, y + 4, r * 0.8, '#9e8fd6', r * 0.2);
  }
  if (!hem) return;
  g.fillStyle = '#7d6cc6';
  g.fillRect(0, 0, TILE, 11);
  g.fillStyle = 'rgba(255,255,255,.45)';
  g.fillRect(0, 2, TILE, 3);
}

export const space = {
  id: 'space',
  name: 'Moon Station',
  heroName: 'Zip',
  treats: ['star', 'stars'],
  dark: true,
  day: [
    { top: [30, 24, 86], low: [122, 84, 190], light: [255, 255, 255] },
    { top: [24, 34, 108], low: [70, 132, 206], light: [230, 240, 255] },
    { top: [62, 20, 88], low: [228, 96, 146], light: [255, 214, 232] },
    { top: [10, 14, 48], low: [54, 58, 132], light: [168, 172, 236] },
    { top: [18, 48, 92], low: [82, 178, 178], light: [220, 244, 246] },
  ],
  bits: { crumbs: ['#dfe6f5', '#ffd23f', '#35d0d6'], juice: ['#ffdf4f', '#fff6c2', '#ffffff'], dust: '#cfc4f4', puff: '#ffe9a8' },
  sun, cloud, far, near, ground, low, high, treat, hero, perch: 6,
};
