// The shapes in the walls, and how to tell whether a player is making one.
// Angles of a limb in degrees: 0 hangs down, 90 points out from the body, 180 is up, -90 points in.
export const ARMS = {
  down: { bend: [14, 8], hint: 'One arm down!' },
  wide: { bend: [88, 92], hint: 'Arm out wide!' },
  high: { bend: [128, 130], hint: 'Arms up and out!' },
  up: { bend: [170, 178], hint: 'Hand up high!' },
  strong: { bend: [88, 176], hint: 'Elbow out, hand up!' },
  hang: { bend: [88, 2], hint: 'Elbow out, hand down!' },
  hip: { bend: [50, -58], hint: 'Hand on your hip!' },
  head: { bend: [128, 228], hint: 'Hand on your head!' },
};
export const LEGS = {
  stand: { bend: [[5, 2], [5, 2]] },
  wide: { bend: [[27, 24], [27, 24]], hint: 'Feet wide apart!' },
  kick: { bend: [[4, 0], [72, -12]], hint: 'Lift one foot!' },
  small: { bend: [[72, -24], [72, -24]], hint: 'Crouch down low!' },
};
export const LEAN = 22;

// Arms are the one on the left of the screen, then the one on the right. The screen is a mirror.
export const POSES = {
  rocket: { ask: 'Be a rocket!', arms: ['up', 'up'] },
  plane: { ask: 'Be a plane!', arms: ['wide', 'wide'] },
  strong: { ask: 'Be super strong!', arms: ['strong', 'strong'] },
  disco: { ask: 'Disco time!', arms: ['down', 'up'] },
  teapot: { ask: 'Be a teapot!', arms: ['hip', 'wide'] },
  hero: { ask: 'Be a superhero!', arms: ['hip', 'hip'] },
  robot: { ask: 'Be a robot!', arms: ['hang', 'strong'] },
  scarecrow: { ask: 'Be a scarecrow!', arms: ['hang', 'hang'] },
  mushroom: { ask: 'Hands on your head!', arms: ['head', 'head'] },
  star: { ask: 'Be a star!', arms: ['high', 'high'], legs: 'wide' },
  flamingo: { ask: 'Be a flamingo!', arms: ['wide', 'wide'], legs: 'kick' },
  dancer: { ask: 'Be a ballerina!', arms: ['up', 'up'], legs: 'kick' },
  crab: { ask: 'Be a crab!', arms: ['strong', 'strong'], legs: 'small' },
  egg: { ask: 'Be an egg!', arms: ['head', 'head'], legs: 'small' },
  banana: { ask: 'Be a banana!', arms: ['up', 'up'], lean: LEAN },
};
export const EASY = ['rocket', 'plane', 'strong'];
export const needsFeet = (id) => !!POSES[id].legs;
const lopsided = ({ arms: [a, b], legs, lean }) => a !== b || legs === 'kick' || !!lean;
export const canFlip = (id) => lopsided(POSES[id]);

/** The body that fits a hole, in the same form as a reading of a real player. */
export function target(id, flip = false) {
  const p = POSES[id];
  const arms = p.arms.map((a) => [...ARMS[a].bend]);
  const legs = LEGS[p.legs ?? 'stand'].bend.map((l) => [...l, 1, 1]);
  if (flip) arms.reverse(), legs.reverse();
  return { arms, legs, lean: (p.lean ?? 0) * (flip ? -1 : 1) };
}

const turn = (a, b) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
const off = ([u, f], [u2, f2]) => Math.hypot(turn(u, u2), turn(f, f2) * 0.8);
/** Neighbours that are easily mixed up are both fine, except with snug holes. */
const ALSO = { wide: ['high'], high: ['wide', 'up'], up: ['high'] };
export const SIZES = {
  huge: { slack: 28, also: true, kick: 0.16, wide: 0.55, small: 0.82, lean: 8 },
  normal: { slack: 14, also: true, kick: 0.24, wide: 0.65, small: 0.75, lean: 11 },
  snug: { slack: 4, also: false, kick: 0.32, wide: 0.75, small: 0.68, lean: 14 },
};

function armFits(bend, want, { slack, also }) {
  if (!bend) return true; // out of the picture
  const all = Object.entries(ARMS).map(([name, a]) => [name, off(bend, a.bend)]);
  const nearest = Math.min(...all.map(([, d]) => d));
  const good = (name) => off(bend, ARMS[name].bend) <= nearest + slack && off(bend, ARMS[name].bend) < 75;
  return good(want) || (also && (ALSO[want] ?? []).some(good));
}

function oneWay(id, seen, flip, size) {
  const p = POSES[id];
  const s = SIZES[size];
  const arms = flip ? [...p.arms].reverse() : p.arms;
  const { feet } = seen;
  const side = flip ? -1 : 1;
  const parts = {
    // One arm out of the picture gets the benefit of the doubt, but not both.
    arms: arms.map((a, i) => (seen.arms[0] || seen.arms[1] ? armFits(seen.arms[i], a, s) : false)),
    legs: !p.legs || !feet || { wide: feet.apart > s.wide && Math.abs(feet.lift) < 0.28, small: feet.tall < s.small, kick: feet.lift * side > s.kick }[p.legs],
    lean: !p.lean || seen.lean * side > s.lean,
  };
  return { ...parts, flip, all: parts.arms.every(Boolean) && parts.legs && parts.lean };
}
const count = (f) => f.arms.filter(Boolean).length + f.legs + f.lean;

/**
 * Which parts of a player fit the hole: { arms: [left, right], legs, lean, all, flip }.
 * eitherWay: the mirrored shape is just as good, and `flip` says which one the player is doing.
 */
export function fits(id, seen, { flip = false, size = 'normal', eitherWay = false } = {}) {
  if (!seen) return { arms: [false, false], legs: false, lean: false, all: false, flip };
  const mine = oneWay(id, seen, flip, size);
  if (mine.all || !eitherWay || !canFlip(id)) return mine;
  const other = oneWay(id, seen, !flip, size);
  return other.all || count(other) > count(mine) + 1 ? other : mine;
}

/** The one most useful thing to say to somebody who is nearly there. */
export function hint(id, fit) {
  const p = POSES[id];
  if (!fit.legs) return LEGS[p.legs].hint;
  if (!fit.lean) return 'Lean to the side!';
  const i = fit.arms.indexOf(false);
  if (i < 0) return 'Hold it!';
  const want = (fit.flip ? [...p.arms].reverse() : p.arms)[i];
  return fit.arms[0] === fit.arms[1] && want === 'up' ? 'Hands up high!' : ARMS[want].hint;
}
