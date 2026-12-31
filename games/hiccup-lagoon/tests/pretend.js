// A pretend player for tests, in the form BodyTracker gives.
/**
 * aim: middle of the two hands, apart: between them, tilt: radians, right hand down is above 0, high: of the hands. All in
 * body lengths from the shoulders. x: middle of the player in picture heights. size: shoulders to hips.
 */
export function person({ aim = 0, apart = 0.9, tilt = 0, high = -0.3, x = 0.667, size = 0.2, top = 0.4, aspect = 4 / 3, jitter = 0, hide = [], random = Math.random } = {}) {
  const shake = () => (random() - 0.5) * 2 * jitter;
  const at = (px, py) => ({ x: x + px * size + shake(), y: top - py * size + shake() });
  const [dx, dy] = [(Math.cos(tilt) * apart) / 2, (Math.sin(tilt) * apart) / 2];
  const hand = { L: at(aim - dx, high + dy), R: at(aim + dx, high - dy) };
  const body = { nose: at(0, 0.45), shoulderL: at(-0.37, 0), shoulderR: at(0.37, 0), wristL: hand.L, wristR: hand.R, handL: hand.L, handR: hand.R, hipL: at(-0.22, -1), hipR: at(0.22, -1), kneeL: at(-0.24, -1.8), kneeR: at(0.24, -1.8), ankleL: at(-0.25, -2.6), ankleR: at(0.25, -2.6) };
  for (const [name, p] of Object.entries(body)) body[name] = { ...p, sure: !hide.includes(name) && p.x > 0 && p.x < aspect && p.y > 0 && p.y < 1 ? 0.95 : 0.05 };
  return { aspect, ...body };
}
/** Hands of somebody who claps: how far apart they are `t` milliseconds after starting. 0.28 seconds in all. */
export const clapping = (t, apart = 0.9) => (t < 0 || t > 280 ? apart : t < 110 ? apart - (apart - 0.12) * (t / 110) : t < 150 ? 0.12 : 0.12 + (apart - 0.12) * ((t - 150) / 130));
