// A lantern-lit orchard at dusk. Still parts are painted once; clouds, lanterns and fireflies move.
const TAU = Math.PI * 2;
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;

function hill(g, W, base, height, seed, color) {
  const r = seeded(seed);
  const p1 = r() * TAU, p2 = r() * TAU;
  const y = (x) => base - height * (0.5 + 0.35 * Math.sin((x / 1000) * 2.6 + p1) + 0.15 * Math.sin((x / 1000) * 6.1 + p2));
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, 1000);
  for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, y(x));
  g.lineTo(W + 20, 1000);
  g.fill();
  return y;
}

function tree(g, x, y, s, dark, light, fruit, r) {
  g.fillStyle = dark;
  g.fillRect(x - s * 0.07, y - s * 0.5, s * 0.14, s * 0.55);
  for (const [dx, dy, rad, c] of [[-0.3, -0.62, 0.32, dark], [0.3, -0.6, 0.32, dark], [0, -0.85, 0.4, dark], [-0.12, -0.92, 0.24, light], [-0.36, -0.68, 0.17, light], [0.24, -0.7, 0.18, light]]) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x + dx * s, y + dy * s, rad * s, 0, TAU);
    g.fill();
  }
  if (!fruit) return;
  g.fillStyle = fruit;
  for (let i = 0; i < 7; i++) {
    g.beginPath();
    g.arc(x + (r() - 0.5) * s * 0.9, y - (0.5 + r() * 0.55) * s, s * 0.035, 0, TAU);
    g.fill();
  }
}

function paint(W, scale) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(W * scale);
  c.height = Math.ceil(1000 * scale);
  const g = c.getContext('2d');
  g.scale(scale, scale);
  const sky = g.createLinearGradient(0, 0, 0, 800);
  [[0, '#0b2530'], [0.4, '#12424a'], [0.68, '#2f7268'], [0.86, '#c98f55'], [1, '#f0b765']].forEach(([s, k]) => sky.addColorStop(s, k));
  g.fillStyle = sky;
  g.fillRect(0, 0, W, 1000);

  const r = seeded(42);
  g.fillStyle = '#fff3cf';
  for (let i = 0; i < 70; i++) {
    g.globalAlpha = 0.15 + r() * 0.5;
    const s = 1 + r() * 1.8;
    g.fillRect(r() * W, r() ** 1.6 * 430, s, s);
  }
  g.globalAlpha = 1;

  const sx = W * 0.7, sy = 660;
  const halo = g.createRadialGradient(sx, sy, 40, sx, sy, 420);
  halo.addColorStop(0, 'rgba(255,205,120,.65)');
  halo.addColorStop(1, 'rgba(255,190,110,0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, W, 1000);
  g.fillStyle = '#ffdf9c';
  g.beginPath();
  g.arc(sx, sy, 88, 0, TAU);
  g.fill();

  hill(g, W, 800, 130, 5, '#2b6a62');
  const mid = hill(g, W, 870, 120, 9, '#1d5250');
  for (let x = 40; x < W; x += 74) tree(g, x + r() * 30, mid(x) + 14, 46 + r() * 16, '#17443f', '#215a50', null, r);
  const near = hill(g, W, 960, 110, 14, '#123a3b');
  for (let x = 10; x < W + 60; x += 190) tree(g, x + r() * 70, near(x) + 26, 112 + r() * 44, '#0c2c2d', '#174643', '#e8894a', r);
  hill(g, W, 1040, 90, 23, '#0a2528');
  return c;
}

export class Background {
  resize(W, scale) {
    this.W = W;
    this.still = paint(W, scale);
    const r = seeded(77);
    const count = Math.max(3, Math.round(W / 260));
    this.lanterns = Array.from({ length: count }, (_, i) => ({ x: (0.17 + (0.66 * i) / (count - 1)) * W, drop: 40 + r() * 70, phase: r() * TAU, color: i % 2 ? '#ff8f4f' : '#ffc95c' }));
    this.flies = Array.from({ length: 16 }, () => ({ x: r() * W, y: 620 + r() * 330, phase: r() * TAU, v: 0.4 + r() * 0.6 }));
    this.clouds = Array.from({ length: 5 }, () => ({ x: r() * W, y: 90 + r() * 330, w: 130 + r() * 150, v: 5 + r() * 9 }));
  }

  /** storm: 0 calm to 1 dark. */
  draw(ctx, time, storm) {
    const { W } = this;
    ctx.drawImage(this.still, 0, 0, W, 1000);
    ctx.fillStyle = 'rgba(150,196,190,.13)';
    for (const c of this.clouds) {
      const x = ((c.x + time * c.v) % (W + c.w * 2)) - c.w;
      ctx.beginPath();
      ctx.ellipse(x, c.y, c.w * 0.6, c.w * 0.1, 0, 0, TAU);
      ctx.ellipse(x + c.w * 0.22, c.y - c.w * 0.07, c.w * 0.34, c.w * 0.1, 0, 0, TAU);
      ctx.fill();
    }
    if (storm > 0) {
      ctx.fillStyle = `rgba(8,14,34,${storm * 0.42})`;
      ctx.fillRect(0, 0, W, 1000);
    }

    ctx.strokeStyle = 'rgba(6,20,24,.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(W / 2, 74, W + 10, -4);
    ctx.stroke();
    for (const l of this.lanterns) {
      const u = l.x / W;
      const y0 = 4 * 39 * u * (1 - u) - 4;
      const sway = Math.sin(time * 0.9 + l.phase) * (0.06 + storm * 0.12);
      ctx.save();
      ctx.translate(l.x, y0);
      ctx.rotate(sway);
      ctx.beginPath();
      ctx.lineWidth = 2;
      ctx.moveTo(0, 0);
      ctx.lineTo(0, l.drop);
      ctx.stroke();
      ctx.translate(0, l.drop + 20);
      ctx.globalAlpha = 0.16 + 0.03 * Math.sin(time * 6 + l.phase);
      ctx.fillStyle = l.color;
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.ellipse(0, 0, 19, 23, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#5b3520';
      ctx.fillRect(-9, -26, 18, 5);
      ctx.fillRect(-9, 21, 18, 5);
      ctx.restore();
    }
    ctx.fillStyle = '#ffe9a0';
    for (const f of this.flies) {
      ctx.globalAlpha = Math.max(0, Math.sin(time * f.v * 2 + f.phase)) * 0.8;
      ctx.beginPath();
      ctx.arc(f.x + Math.sin(time * f.v + f.phase) * 40, f.y + Math.cos(time * f.v * 0.7 + f.phase) * 24, 3, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
