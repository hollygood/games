// Drawing tools that every world uses.
export const INK = '#4a2410';

let scale = 1;
let sheet = new Map();
export function setScale(k) {
  if (k === scale) return;
  scale = k;
  sheet = new Map();
}
/** Draws once into its own little picture, then reuses it. */
export function sprite(ctx, key, x, y, w, h, paint) {
  let c = sheet.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = Math.ceil(w * scale);
    c.height = Math.ceil(h * scale);
    const g = c.getContext('2d');
    g.scale(scale, scale);
    g.lineJoin = g.lineCap = 'round';
    paint(g);
    sheet.set(key, c);
  }
  ctx.drawImage(c, x, y, w, h);
}
export const rand = (seed) => {
  const s = Math.sin(seed * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/** Fills the current path and draws its outline. */
export function ink(ctx, fill, line, width = 4) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.lineWidth = width;
  ctx.stroke();
}
export function dot(ctx, x, y, r, color, ry = r, turn = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, ry, turn, 0, 7);
  if (color) {
    ctx.fillStyle = color;
    ctx.fill();
  }
}
/** A friendly eye. mood is 'fly', 'cheer' or 'dizzy'. */
export function eye(ctx, x, y, { face, blink, line, size = 1 }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.strokeStyle = line;
  ctx.beginPath();
  if (face === 'dizzy') {
    for (let a = 0; a < 11; a += 0.4) ctx.lineTo(Math.cos(a) * a * 1.1, Math.sin(a) * a * 1.1);
    ctx.lineWidth = 3.5;
    ctx.stroke();
  } else if (face === 'cheer' || blink) {
    ctx.arc(0, 4, 10, Math.PI * 1.1, Math.PI * 1.9);
    ctx.lineWidth = 5;
    ctx.stroke();
  } else {
    dot(ctx, 0, 0, 13, null, 15);
    ink(ctx, '#ffffff', line, 3.5);
    dot(ctx, 4, 1, 7, '#1a1420', 9);
    dot(ctx, 6.5, -3, 3, '#ffffff');
  }
  ctx.restore();
}
/** A line of hills or dunes whose left and right edges meet. */
export const wave = (width, base, amp, waves, shift) => (x) =>
  base - Math.sin((x / width) * Math.PI * 2 * waves + shift) * amp - Math.sin((x / width) * Math.PI * 2 * (waves * 2 + 1)) * amp * 0.3;
export function land(g, width, height, line, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, height + 10);
  for (let x = 0; x <= width; x += 20) g.lineTo(x, line(x));
  g.lineTo(width, height + 10);
  g.fill();
}

/** Small stars that circle a dizzy bird. */
export function drawDizzy(ctx, x, y, clock) {
  for (let i = 0; i < 3; i++) {
    const a = clock * 5 + (i * Math.PI * 2) / 3;
    star(ctx, x + Math.cos(a) * 48, y - 62 + Math.sin(a) * 12, 11, '#fff3a6');
  }
}
export function star(ctx, x, y, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const d = i % 2 ? r * 0.48 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();
}
