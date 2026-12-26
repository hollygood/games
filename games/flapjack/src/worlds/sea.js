// Under the sea: a warm bay with coral, a sunken ship, and Puff the pufferfish.
import { dot, eye, ink, land, rand, sprite, wave } from '../art.js';

const TILE = 2400;
const LINE = '#143a5c';
const ROCK = 46;
const CRATE = 146;

const TUBES = [[10, '#f2798f'], [46, '#ff9aa6'], [82, '#e8638a'], [118, '#f58a9b']]; // left edge, colour

/** Tube coral. The mouths are level with each other, so the edge of the gap is easy to judge. */
function low(ctx, x, y, floor, look) {
  const kind = look % 2;
  for (let i = Math.ceil((floor - y - 60) / ROCK) - 1; i >= 0; i--) {
    const ring = (look + i) % 2;
    sprite(ctx, 'sea-tube' + kind + ring, x - 82, y + 60 + i * ROCK, 164, ROCK + 1, (g) => {
      for (const [n, [a, color]] of TUBES.entries()) {
        g.fillStyle = color;
        g.fillRect(a, 0, 38, ROCK + 1);
        g.fillStyle = 'rgba(255,255,255,.35)';
        g.fillRect(a + 8, 0, 6, ROCK + 1);
        g.fillStyle = 'rgba(130,25,85,.25)';
        g.fillRect(a + 28, 0, 9, ROCK + 1);
        if ((n + ring + kind) % 2) dot(g, a + 19, 22, 8, 'rgba(140,35,90,.45)', 5);
        g.strokeStyle = LINE;
        g.lineWidth = 4;
        for (const edge of [a, a + 38]) {
          g.beginPath();
          g.moveTo(edge, 0);
          g.lineTo(edge, ROCK + 1);
          g.stroke();
        }
      }
    });
  }
  sprite(ctx, 'sea-mouths' + kind, x - 92, y - 6, 184, 68, (g) => {
    for (const [a, color] of TUBES) {
      g.beginPath();
      g.moveTo(a + 5, 8);
      g.lineTo(a + 53, 8);
      g.quadraticCurveTo(a + 50, 34, a + 48, 67);
      g.lineTo(a + 10, 67);
      g.quadraticCurveTo(a + 8, 34, a + 5, 8);
      ink(g, color, LINE);
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.fillRect(a + 18, 24, 6, 44);
      dot(g, a + 29, 13, 25, null, 9);
      ink(g, '#ffd3cf', LINE);
      dot(g, a + 29, 14, 15, '#7c2352', 4.5);
    }
    // Small friends that live on the coral
    for (const [a, b, c] of kind ? [[52, 48, '#ffb13d'], [128, 38, '#38c9b4']] : [[90, 44, '#38c9b4'], [150, 50, '#ffb13d']]) {
      dot(g, a, b, 9, null);
      ink(g, c, LINE, 3);
      dot(g, a, b, 3, '#ffffff');
    }
  });
}

function crate(ctx, x, y, look) {
  const kind = look % 2;
  sprite(ctx, 'sea-crate' + kind, x - 80, y - 4, 160, CRATE + 10, (g) => {
    g.beginPath();
    g.roundRect(7, 4, 146, CRATE, 12);
    ink(g, '#b9793f', LINE);
    g.save();
    g.clip();
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? '#c98a4b' : '#b9793f';
      g.fillRect(7, 4 + i * 36.5, 146, 36.5);
      g.fillStyle = 'rgba(70,35,20,.45)';
      g.fillRect(7, 38 + i * 36.5, 146, 4);
    }
    g.restore();
    g.strokeStyle = '#8d5527';
    g.lineWidth = 20;
    g.beginPath();
    if (kind) {
      g.moveTo(30, 130);
      g.lineTo(130, 24);
    } else {
      g.moveTo(30, 24);
      g.lineTo(130, 130);
    }
    g.stroke();
    g.lineWidth = 16;
    g.strokeStyle = '#d79a59';
    g.strokeRect(17, 14, 126, CRATE - 20);
    for (const [a, b] of [[17, 14], [143, 14], [17, CRATE - 6], [143, CRATE - 6]]) dot(g, a, b, 4, LINE);
    // Weed that has settled in
    g.fillStyle = '#2fa57c';
    for (const [a, h] of [[26, 26], [40, 40], [56, 22]]) {
      g.beginPath();
      g.ellipse(a + kind * 72, 10 + h / 2, 7, h / 2, 0, 0, 7);
      g.fill();
    }
    g.beginPath();
    g.roundRect(7, 4, 146, CRATE, 12);
    g.strokeStyle = LINE;
    g.lineWidth = 4;
    g.stroke();
  });
}

function high(ctx, x, y, top, look, clock, calm) {
  ctx.strokeStyle = '#e9dcae';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x - 40, y - 20);
  ctx.lineTo(x - 40, top);
  ctx.moveTo(x + 40, y - 20);
  ctx.lineTo(x + 40, top);
  ctx.stroke();
  for (let i = 0, at = y - CRATE; at > top - CRATE; i++, at -= CRATE + 14) crate(ctx, x + (calm ? 0 : Math.sin(clock + look + i * 0.7) * 2.5), at, look + i);
}

function treat(ctx, x, y, clock, calm) {
  ctx.save();
  ctx.translate(x, y + (calm ? 0 : Math.sin(clock * 2.4 + x * 0.002) * 7));
  sprite(ctx, 'sea-shell', -44, -42, 88, 84, (g) => {
    g.translate(44, 40);
    g.beginPath();
    g.roundRect(-15, 20, 30, 17, 7);
    ink(g, '#ffcf6b', LINE);
    g.beginPath();
    g.moveTo(-9, 28);
    g.quadraticCurveTo(-40, 14, -37, -10);
    for (const a of [-37, -22, -7, 8, 23]) g.quadraticCurveTo(a + 7, -18 - (22 - Math.abs(a + 7) * 0.5), a + 14.6, a === 23 ? -10 : -24);
    g.quadraticCurveTo(40, 14, 9, 28);
    g.closePath();
    ink(g, '#ffe07a', LINE);
    g.strokeStyle = '#e59a2f';
    g.lineWidth = 4;
    for (const a of [-23, -9, 7, 22]) {
      g.beginPath();
      g.moveTo(a * 0.3, 22);
      g.quadraticCurveTo(a * 0.8, 4, a, -16);
      g.stroke();
    }
    dot(g, -20, -8, 4, '#ffffff', 7, 0.4);
  });
  ctx.restore();
}

/** Puff puffs up with every jump. */
function hero(ctx, x, y, { size = 1, tilt = 0, flap = 0, face = 'fly', blink = false, squash = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.rotate(tilt);
  ctx.lineJoin = ctx.lineCap = 'round';
  const puff = 1 + Math.max(0, -squash) * 0.12;
  // Tail
  ctx.save();
  ctx.translate(-40, 2);
  ctx.rotate((flap - 0.5) * 0.7);
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.quadraticCurveTo(-18, -26, -32, -22);
  ctx.quadraticCurveTo(-24, 0, -32, 24);
  ctx.quadraticCurveTo(-16, 24, 4, 0);
  ink(ctx, '#ff7d3c', LINE);
  ctx.restore();
  ctx.scale(puff * (1 + Math.max(0, squash) * 0.18), puff * (1 - Math.max(0, squash) * 0.18));
  // Spikes
  for (let i = 0; i < 15; i++) {
    const a = 0.45 + (i / 14) * (Math.PI * 2 - 0.9);
    const long = 57 + Math.max(0, -squash) * 7;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.13) * 42, Math.sin(a - 0.13) * 40);
    ctx.lineTo(Math.cos(a) * long, Math.sin(a) * (long - 3));
    ctx.lineTo(Math.cos(a + 0.13) * 42, Math.sin(a + 0.13) * 40);
    ink(ctx, '#ffd15c', LINE, 3);
  }
  dot(ctx, 0, 0, 46, null, 43);
  ink(ctx, '#ff9a4d', LINE);
  ctx.save();
  ctx.clip();
  dot(ctx, 6, 30, 46, '#fff4dc', 28);
  for (const [a, b, r] of [[-22, -22, 8], [-4, -32, 6], [-32, -4, 6], [-12, -8, 5]]) dot(ctx, a, b, r, '#e8692b');
  ctx.restore();
  dot(ctx, 14, 11, 9, 'rgba(238,70,100,.45)', 6);
  // Mouth
  if (face === 'fly') {
    dot(ctx, 42, 7, 7, null, 6);
    ink(ctx, '#e4476a', LINE, 3.5);
  } else {
    ctx.beginPath();
    ctx.arc(34, 6, 11, -0.1, Math.PI * 0.85);
    ctx.closePath();
    ink(ctx, '#e4476a', LINE, 3.5);
  }
  eye(ctx, 22, -12, { face, blink, line: LINE });
  // Side fin
  ctx.save();
  ctx.translate(-10, 8);
  ctx.rotate(0.5 - flap * 1.3);
  ctx.beginPath();
  ctx.moveTo(4, -7);
  ctx.quadraticCurveTo(-18, -20, -36, -10);
  ctx.quadraticCurveTo(-28, -2, -36, 6);
  ctx.quadraticCurveTo(-24, 8, -26, 18);
  ctx.quadraticCurveTo(-6, 18, 4, -7);
  ink(ctx, '#ff7d3c', LINE);
  ctx.restore();
  ctx.restore();
}

/** The sun as it looks from below the water. */
function sun(g) {
  for (const [r, a] of [[160, 0.16], [122, 0.24], [86, 0.45]]) dot(g, 190, 165, r, `rgba(255,255,255,${a})`, r * 0.8);
  dot(g, 190, 165, 56, '#fffbe0', 46);
}

/** A few bubbles instead of a cloud. */
function cloud(g) {
  for (const [x, y, r] of [[60, 80, 26], [112, 48, 16], [150, 92, 20], [214, 56, 34], [272, 96, 18], [288, 40, 11]]) {
    dot(g, x, y, r, 'rgba(255,255,255,.25)');
    g.strokeStyle = 'rgba(255,255,255,.75)';
    g.lineWidth = 4;
    g.stroke();
    dot(g, x - r * 0.35, y - r * 0.4, r * 0.22, '#ffffff');
  }
}

function far(g) {
  const F = 330;
  const [a, b] = ['#4fb9c9', '#6ccad3'];
  const arch = (x, s) => {
    g.fillStyle = a;
    g.beginPath();
    g.moveTo(x - 170 * s, F);
    g.quadraticCurveTo(x - 160 * s, F - 230 * s, x, F - 235 * s);
    g.quadraticCurveTo(x + 165 * s, F - 225 * s, x + 170 * s, F);
    g.lineTo(x + 85 * s, F);
    g.quadraticCurveTo(x + 90 * s, F - 130 * s, x, F - 135 * s);
    g.quadraticCurveTo(x - 90 * s, F - 130 * s, x - 85 * s, F);
    g.fill();
    dot(g, x - 118 * s, F - 120 * s, 16 * s, b);
    dot(g, x + 60 * s, F - 185 * s, 20 * s, b);
  };
  const ship = (x) => {
    g.save();
    g.translate(x, F - 20);
    g.rotate(-0.12);
    g.fillStyle = a;
    g.beginPath();
    g.moveTo(-210, -110);
    g.lineTo(-150, -96);
    g.lineTo(130, -96);
    g.lineTo(210, -140);
    g.quadraticCurveTo(190, 20, 100, 40);
    g.lineTo(-130, 40);
    g.quadraticCurveTo(-190, 0, -210, -110);
    g.fill();
    g.fillRect(-60, -290, 14, 200);
    g.fillRect(60, -250, 12, 160);
    g.fillStyle = b;
    g.beginPath();
    g.moveTo(-44, -280);
    g.quadraticCurveTo(20, -230, -44, -150);
    g.fill();
    for (let i = 0; i < 4; i++) dot(g, -110 + i * 70, -50, 15, b);
    g.restore();
  };
  arch(250, 1);
  ship(760);
  arch(1290, 0.8);
  arch(1500, 0.55);
  g.save();
  g.translate(0, 0);
  ship(2000);
  g.restore();
}

function near(g) {
  land(g, TILE, 200, wave(TILE, 100, 24, 3, 1), '#3fae9b');
  for (let i = 0; i < 26; i++) {
    const x = 50 + i * 92;
    const tall = 60 + rand(i) * 60;
    g.strokeStyle = i % 2 ? '#35a08f' : '#5cc39c';
    g.lineWidth = 13;
    g.beginPath();
    g.moveTo(x, 200);
    g.bezierCurveTo(x - 26, 200 - tall * 0.5, x + 26, 200 - tall, x + 4, 190 - tall * 1.3);
    g.stroke();
  }
  land(g, TILE, 200, wave(TILE, 158, 13, 4, 2.6), '#6fc7a0');
  for (let i = 0; i < 9; i++) {
    const x = 140 + i * 262;
    for (const [d, r] of [[-22, 17], [0, 24], [24, 16]]) dot(g, x + d, 156 - r * 0.6, r, i % 2 ? '#dd86b0' : '#e8a26e');
  }
}

function ground(g, hem) {
  g.fillStyle = '#f3d797';
  g.fillRect(0, 0, TILE, 160);
  for (let i = 0; i < 110; i++) dot(g, rand(i) * TILE, 22 + rand(i + 400) * 130, 3 + rand(i + 9) * 4, i % 3 ? '#e2bd74' : '#fbe9bd');
  g.strokeStyle = '#e2bd74';
  g.lineWidth = 6;
  for (let i = 0; i < 20; i++) {
    const [x, y] = [40 + i * 119, 46 + (i % 3) * 36];
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 22, y - 13, x + 44, y);
    g.quadraticCurveTo(x + 66, y + 13, x + 80, y);
    g.stroke();
  }
  if (!hem) return;
  g.fillStyle = '#c99a4c';
  g.fillRect(0, 0, TILE, 11);
  g.fillStyle = 'rgba(255,255,255,.5)';
  g.fillRect(0, 2, TILE, 3);
}

export const sea = {
  id: 'sea',
  name: 'Bubble Bay',
  heroName: 'Puff',
  treats: ['shell', 'shells'],
  day: [
    { top: [72, 206, 214], low: [188, 244, 226], light: [255, 255, 255] },
    { top: [34, 160, 204], low: [140, 226, 224], light: [235, 250, 255] },
    { top: [70, 92, 186], low: [246, 172, 178], light: [240, 200, 226] },
    { top: [14, 40, 98], low: [38, 124, 160], light: [128, 160, 224] },
    { top: [58, 142, 200], low: [214, 230, 214], light: [226, 236, 246] },
  ],
  bits: { crumbs: ['#f2798f', '#ff9aa6', '#b9793f'], juice: ['#ffe07a', '#ffffff', '#ffcf6b'], dust: '#f3d797', puff: '#ffffff' },
  sun, cloud, far, near, ground, low, high, treat, hero, perch: 14,
};
