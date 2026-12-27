// A pretend player for tests, in the form BodyTracker gives. Sizes are those of a child of six.
/**
 * x: middle of the shoulders in picture heights. size: shoulders to hips.
 * arms: 'out', 'down', 'up' or 'point' (one hand up). tilt: degrees, right hand down is more than 0. droop: degrees.
 */
export function person({ x = 0.667, top = 0.4, size = 0.2, aspect = 4 / 3, arms = 'out', tilt = 0, droop = 0, reach = 1.05, jitter = 0, hide = [] } = {}) {
  const shake = () => (Math.random() - 0.5) * 2 * jitter;
  const at = (dx, down) => [x + dx * size, top + down * size];
  // Degrees below level for each hand
  const angle = { out: [-tilt + droop, tilt + droop], down: [82, 82], up: [-70, -70], point: [-40, 82] }[arms];
  const hand = (side, deg) => {
    const a = (deg * Math.PI) / 180;
    return at(side * (0.36 + Math.cos(a) * reach), Math.sin(a) * reach);
  };
  const pts = {
    nose: at(0, -0.45), shoulderL: at(-0.36, 0), shoulderR: at(0.36, 0), wristL: hand(-1, angle[0]), wristR: hand(1, angle[1]),
    hipL: at(-0.2, 1), hipR: at(0.2, 1), kneeL: at(-0.2, 1.75), kneeR: at(0.2, 1.75), ankleL: at(-0.2, 2.5), ankleR: at(0.2, 2.5),
  };
  [pts.handL, pts.handR] = [pts.wristL, pts.wristR];
  const body = { aspect };
  for (const [name, [px, py]] of Object.entries(pts)) {
    const inside = px > 0 && px < aspect && py > 0 && py < 1;
    body[name] = { x: px + shake(), y: py + shake(), sure: inside && !hide.includes(name) ? 0.95 : 0.05 };
  }
  return body;
}
