// A pretend player for tests, in the form BodyTracker gives. Sizes are those of a child of six.
/** x: middle of the hips in picture heights. low: 0 standing, 1 a deep crouch. size: shoulders to hips. */
export function person({ x = 0.667, low = 0, size = 0.2, floor = 0.85, aspect = 4 / 3, lean = 0, nod = 0, jitter = 0, hide = [], wristUp = false } = {}) {
  const shake = () => (Math.random() - 0.5) * 2 * jitter;
  const legs = 1.5 * (1 - low * 0.55);
  const hipY = floor - legs * size;
  const back = 1 - low * 0.12;
  const at = (dx, up) => [x + dx * size + lean * up * size, hipY - up * size];
  const pts = {
    nose: at(0, back + 0.45 - nod), shoulderL: at(-0.36, back), shoulderR: at(0.36, back),
    wristL: wristUp ? at(-0.6, back + 0.3) : at(-0.5, back - 0.95), wristR: at(0.5, back - 0.95),
    hipL: at(-0.2, 0), hipR: at(0.2, 0),
    kneeL: [x - 0.22 * size, floor - legs * size * 0.5], kneeR: [x + 0.22 * size, floor - legs * size * 0.5],
    ankleL: [x - 0.2 * size, floor], ankleR: [x + 0.2 * size, floor],
  };
  [pts.handL, pts.handR] = [pts.wristL, pts.wristR];
  const body = { aspect };
  for (const [name, [px, py]] of Object.entries(pts)) {
    const inside = px > -0.1 * aspect && px < 1.1 * aspect && py > -0.2 && py < 1.1;
    body[name] = { x: px + shake(), y: py + shake(), sure: inside && !hide.includes(name) ? 0.95 : 0.05 };
  }
  return body;
}
