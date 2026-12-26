// A pretend player for tests, in the form BodyTracker gives, made from the same joints the game draws.
import { poseAt } from '../src/pose.js';

/** at, how: see poseAt. x: middle of the player in picture heights. size: shoulders to hips. top: height of the shoulders. */
export function person(at, how, { x = 0.667, size = 0.17, top = 0.38, aspect = 4 / 3, jitter = 0, hide = [] } = {}) {
  const { joints: j } = poseAt(at, how);
  const shake = () => (Math.random() - 0.5) * 2 * jitter;
  const body = { aspect };
  const names = { nose: 'head', shoulderL: 'shL', shoulderR: 'shR', wristL: 'handL', wristR: 'handR', handL: 'handL', handR: 'handR', hipL: 'hipL', hipR: 'hipR', kneeL: 'kneeL', kneeR: 'kneeR', ankleL: 'footL', ankleR: 'footR' };
  for (const [name, from] of Object.entries(names)) {
    const px = x + j[from].x * size + shake();
    const py = top - (j[from].y - (name === 'nose' ? 0.08 : 0)) * size + shake();
    const inside = px > -0.1 * aspect && px < 1.1 * aspect && py > -0.2 && py < 1.1;
    body[name] = { x: px, y: py, sure: inside && !hide.includes(name) ? 0.95 : 0.05 };
  }
  return body;
}
