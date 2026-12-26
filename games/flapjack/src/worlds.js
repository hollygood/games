// Every world the game can be played in. To add one, copy a file in worlds/ and list it here.
import { breakfast } from './worlds/breakfast.js';
import { sea } from './worlds/sea.js';
import { space } from './worlds/space.js';
import { castle } from './worlds/castle.js';

export const WORLDS = [breakfast, sea, space, castle];
export const worldById = (id) => WORLDS.find((w) => w.id === id);

/** A surprise, but never the same world twice in a row. */
export function anotherWorld(last, random = Math.random) {
  const others = WORLDS.filter((w) => w !== last);
  return others[Math.floor(random() * others.length)];
}
