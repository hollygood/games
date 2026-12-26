// The disguises in Silly Disguise, and how to tell from a body whether the player is doing one.
import { torsoOf } from './wiggle.js';

const SURE = 0.3;
export const POSES = {
  tree: { ask: 'Be a tree!', oops: "That's no tree!", arms: ['up', 'up'] },
  scarecrow: { ask: 'Be a scarecrow!', oops: "That's no scarecrow!", arms: ['wide', 'wide'] },
  signpost: { ask: 'Be a signpost!', oops: "That's no signpost!", arms: ['up', 'down'] },
};

/** 'up', 'wide', 'down', 'between', or null when the hand cannot be seen. */
function arm(shoulder, wrist, middle, torso) {
  if (wrist.sure < SURE) return null;
  const low = (wrist.y - shoulder.y) / torso;
  const out = ((wrist.x - shoulder.x) * (Math.sign(shoulder.x - middle) || 1)) / torso;
  if (low < -0.4) return 'up';
  if (out > 0.5 && low < 0.5) return 'wide';
  return low > 0.35 ? 'down' : 'between';
}

/** A hand out of the picture gets the benefit of the doubt, but not both. */
export function isPose(name, body) {
  const torso = body && torsoOf(body);
  if (!torso) return false;
  const { shoulderL: a, shoulderR: b, wristL, wristR } = body;
  const middle = (a.x + b.x) / 2;
  const [l, r] = [arm(a, wristL, middle, torso), arm(b, wristR, middle, torso)];
  if (!l && !r) return false;
  const fits = (seen, want) => !seen || seen === want;
  const [one, two] = POSES[name].arms;
  return (fits(l, one) && fits(r, two)) || (fits(l, two) && fits(r, one));
}
