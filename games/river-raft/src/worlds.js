// Where the river runs and who is captain. Worlds change the look and the music, never the rules.
export const WORLDS = [
  {
    id: 'autumn', name: 'Skip', place: 'Maple River', rock: 'boulder', tree: 'round',
    sky: ['#ffd9a8', '#fff0d0'], far: ['#f2b98a', '#e59a6c', '#cf7b52'], bank: '#d9a04c', bank2: '#c78836', water: ['#1f8a94', '#17727e'], foam: '#d6f5ee',
    leaf: ['#d8482f', '#f08a24', '#f5b52e', '#b83a3a'], wood: '#8a5232', wood2: '#6d3d24', stone: '#8c8791', stone2: '#6d6874',
    body: '#96603a', light: '#efd3ac', dark: '#6e4326', hat: '#e63f3f', kind: 'otter',
    music: { bpm: 108, bass: [43, 0, 0, 0, 50, 0, 0, 0, 48, 0, 0, 0, 43, 0, 0, 0, 40, 0, 0, 0, 47, 0, 0, 0, 48, 0, 0, 0, 50, 0, 0, 0], tune: [67, 0, 71, 0, 74, 0, 0, 71, 72, 0, 76, 0, 74, 0, 0, 0, 71, 0, 74, 0, 79, 0, 0, 76, 74, 0, 72, 0, 69, 0, 0, 0], wave: 'triangle', lead: 'triangle' },
  },
  {
    id: 'ice', name: 'Flip', place: 'Snowmelt Bay', rock: 'ice', tree: 'fir',
    sky: ['#8fc9f0', '#e8f6ff'], far: ['#c9e4f7', '#a9d0ec', '#86b7dc'], bank: '#f4fbff', bank2: '#d5e8f5', water: ['#2c67b8', '#22549c'], foam: '#e4f6ff',
    leaf: ['#3f8f86', '#2f766f', '#57a699', '#2b6a72'], wood: '#7c5a4a', wood2: '#5e4236', stone: '#bfe8fa', stone2: '#8fcbe9',
    body: '#2b3550', light: '#ffffff', dark: '#1b2238', hat: '#ff8a1f', kind: 'penguin',
    music: { bpm: 100, bass: [48, 0, 0, 0, 55, 0, 0, 0, 53, 0, 0, 0, 48, 0, 0, 0, 45, 0, 0, 0, 52, 0, 0, 0, 53, 0, 0, 0, 55, 0, 0, 0], tune: [84, 0, 0, 79, 0, 0, 76, 0, 77, 0, 0, 81, 0, 0, 79, 0, 84, 0, 0, 88, 0, 0, 84, 0, 81, 0, 83, 0, 79, 0, 0, 0], wave: 'sine', lead: 'sine' },
  },
  {
    id: 'lotus', name: 'Mango', place: 'Lotus Valley', rock: 'hippo', tree: 'blossom',
    sky: ['#ffc4d0', '#fff1e4'], far: ['#c9d9c0', '#a4c7a4', '#7fb08c'], bank: '#8cc35c', bank2: '#74ab47', water: ['#2fa27f', '#24876a'], foam: '#e0fbe9',
    leaf: ['#ff9dbb', '#ffc0d2', '#f57ba1', '#ffd9e2'], wood: '#75504a', wood2: '#573934', stone: '#9b8bb8', stone2: '#7a6a9a',
    body: '#ff9b30', light: '#fff1d8', dark: '#4a2a20', hat: '#2f6fd0', kind: 'tiger',
    music: { bpm: 104, bass: [45, 0, 0, 52, 0, 0, 57, 0, 43, 0, 0, 50, 0, 0, 55, 0, 41, 0, 0, 48, 0, 0, 53, 0, 43, 0, 0, 50, 0, 0, 55, 0], tune: [69, 0, 72, 0, 74, 0, 76, 0, 79, 0, 0, 76, 0, 74, 0, 0, 72, 0, 74, 0, 76, 0, 81, 0, 79, 0, 0, 76, 74, 0, 0, 0], wave: 'triangle', lead: 'triangle', drums: true },
  },
  {
    id: 'lantern', name: 'Moss', place: 'Lantern Creek', rock: 'turtle', tree: 'mushroom',
    sky: ['#231b4f', '#5d4a94'], far: ['#4a3c82', '#3b2f6e', '#2e2458'], bank: '#33406b', bank2: '#293459', water: ['#1b6d97', '#15587e'], foam: '#a9f0ff',
    leaf: ['#ff7d9c', '#ffb43d', '#59d6c1', '#c58bff'], wood: '#6b4a78', wood2: '#4f345c', stone: '#5fb06a', stone2: '#3d8550',
    body: '#8d93a8', light: '#e8e6f2', dark: '#5b6079', hat: '#8fd14f', kind: 'cat',
    music: { bpm: 96, bass: [45, 0, 0, 0, 0, 0, 52, 0, 50, 0, 0, 0, 0, 0, 45, 0, 41, 0, 0, 0, 0, 0, 48, 0, 43, 0, 0, 0, 0, 0, 50, 0], tune: [81, 0, 0, 0, 84, 0, 83, 0, 81, 0, 0, 0, 77, 0, 0, 0, 76, 0, 0, 0, 81, 0, 79, 0, 74, 0, 0, 0, 76, 0, 0, 0], wave: 'sine', lead: 'triangle' },
  },
];
export const worldById = (id) => WORLDS.find((w) => w.id === id);
export function anotherWorld(now) {
  const rest = WORLDS.filter((w) => w !== now);
  return rest[Math.floor(Math.random() * rest.length)];
}
