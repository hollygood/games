// A pretend player for tests: the 33 points the camera library would find for a body in this shape.
const RAD = Math.PI / 180;

/** size: shoulders to hips in picture heights. x, y: the middle of the hips. Lengths are those of a child of six. */
export function landmarks({ arms, legs, lean }, { size = 0.2, x = 0.66, y = 0.56, aspect = 4 / 3, jitter = 0, hide = [], noise = Math.random } = {}) {
  const go = ([px, py], bend, length, out) => [px + Math.sin(bend * RAD) * length * out, py + Math.cos(bend * RAD) * length];
  const pts = {};
  const spine = (a, b) => [a * Math.cos(lean * RAD) + b * Math.sin(lean * RAD), a * Math.sin(lean * RAD) - b * Math.cos(lean * RAD)];
  // Side 0 is on the left of the mirrored screen, which is the player's own left.
  for (const i of [0, 1]) {
    const out = i ? 1 : -1;
    const s = spine(0.36 * out, 1);
    const e = go(s, arms[i][0], 0.55, out);
    const w = go(e, arms[i][1], 0.5, out);
    const h = [0.2 * out, 0];
    const [thigh, shin, a = 1, b = 1] = legs[i];
    const k = go(h, thigh, 0.75 * a, out);
    Object.assign(pts, { [11 + i]: s, [13 + i]: e, [15 + i]: w, [19 + i]: w, [23 + i]: h, [25 + i]: k, [27 + i]: go(k, shin, 0.75 * b, out) });
  }
  pts[0] = spine(0, 1.45);
  return Array.from({ length: 33 }, (_, i) => {
    const [px, py] = pts[i] ?? pts[0];
    const shake = () => (noise() - 0.5) * 2 * jitter;
    return { x: 1 - (x + px * size) / aspect + shake(), y: y + py * size + shake(), visibility: hide.includes(i) ? 0.05 : 0.95 };
  });
}
const NAMES = { nose: 0, shoulderL: 11, shoulderR: 12, elbowL: 13, elbowR: 14, wristL: 15, wristR: 16, handL: 19, handR: 20, hipL: 23, hipR: 24, kneeL: 25, kneeR: 26, ankleL: 27, ankleR: 28 };
export function bodyOf(points, aspect = 4 / 3) {
  const body = { aspect };
  for (const [name, i] of Object.entries(NAMES)) body[name] = { x: (1 - points[i].x) * aspect, y: points[i].y, sure: points[i].visibility };
  return body;
}
