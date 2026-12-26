// A keeper made up from one point, for playing with a mouse, a finger or the arrow keys, and for the menu.
const ARM = 1.08;

/** at: where the player points. part: what should get there ('hand', 'hands', 'head', 'knee'). star: both arms, one to each side. */
export function poseAt({ x = 0, y = -0.9 } = {}, { part = 'hand', star = false } = {}) {
  const j = {};
  let body = 0; // how far the whole keeper moves aside
  let drop = 0; // and down
  if (part === 'head') body = x;
  else if (part === 'knee') body = x - Math.sign(x || 1) * 0.4;
  else if (part === 'hands') body = Math.sign(x) * Math.max(0, Math.abs(x) - 0.3);
  else if (!star) body = Math.sign(x) * Math.max(0, Math.abs(x) - 1.3);
  if (part !== 'knee') drop = Math.max(0, Math.min(0.55, -1.05 - y));
  const lift = part !== 'knee' ? Math.max(0, Math.min(0.5, y - (part === 'head' ? 0.5 : 1.15))) : 0; // a small jump
  const lean = part === 'head' ? 0 : Math.max(-0.25, Math.min(0.25, x * 0.15));
  const up = lift - drop;
  Object.assign(j, {
    head: { x: body + lean * 1.4, y: up + 0.53 },
    shL: { x: body - 0.36 + lean, y: up }, shR: { x: body + 0.36 + lean, y: up },
    hipL: { x: body - 0.2, y: up - 1 }, hipR: { x: body + 0.2, y: up - 1 },
    footL: { x: body - 0.32, y: -2.45 + lift }, footR: { x: body + 0.32, y: -2.45 + lift },
  });
  for (const [s, side] of [['L', -1], ['R', 1]]) {
    j[`knee${s}`] = { x: body + side * (0.28 + drop * 0.3), y: (j[`hip${s}`].y + j[`foot${s}`].y) / 2 };
    j[`hand${s}`] = { x: body + side * 0.62, y: up - 0.85 };
  }
  const near = x - body < 0 ? 'L' : 'R';
  const stretch = (s, to) => {
    const from = j[`sh${s}`];
    const far = Math.hypot(to.x - from.x, to.y - from.y);
    const share = Math.min(1, ARM / far);
    j[`hand${s}`] = { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
  };
  if (star) stretch('L', { x: -Math.abs(x), y }), stretch('R', { x: Math.abs(x), y });
  else if (part === 'hand' && Math.abs(x) < 0.45 && y < -0.6) return { joints: j, x: body }; // at rest
  else if (part === 'hand' && Math.abs(x) > 0.45) stretch(near, { x, y });
  else if (part === 'hand' || part === 'hands') stretch('L', { x: x - 0.16, y }), stretch('R', { x: x + 0.16, y });
  else if (part === 'knee') {
    const s = x < 0 ? 'L' : 'R';
    j[`knee${s}`] = { x, y: Math.max(-1.75, Math.min(-0.8, y)) };
    j[`foot${s}`] = { x: x * 0.95, y: j[`knee${s}`].y - 0.6 };
  }
  return { joints: j, x: body };
}
