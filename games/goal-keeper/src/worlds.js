// Where the match is and who is in goal. Worlds change the look and the music, never the rules.
export const WORLDS = [
  {
    id: 'park', name: 'Biscuit', place: 'Sunny Park', kind: 'dog',
    sky: '#9fdcf0', ray: '#c4ecf5', back: ['#2f8f6b', '#1f7560'], grass: ['#5fbf5a', '#4cad50'], line: '#fdf6e3', shade: '#1d4a4a',
    fur: '#f0b56a', light: '#fff0d6', dark: '#a85d2c', shirt: '#ff5a3c', shorts: '#fdf6e3', glove: '#ffd23f',
    music: { bpm: 116, bass: [40, 0, 0, 40, 0, 0, 47, 0, 45, 0, 0, 45, 0, 0, 47, 0], tune: [64, 0, 68, 71, 0, 68, 0, 71, 73, 0, 71, 0, 69, 0, 66, 0, 64, 0, 68, 71, 0, 76, 0, 73, 71, 0, 69, 0, 68, 0, 0, 0], lead: 'square' },
  },
  {
    id: 'beach', name: 'Rio', place: 'Beach Cup', kind: 'parrot',
    sky: '#ffcf70', ray: '#ffdf98', back: ['#1fa9b5', '#0f8b9c'], grass: ['#f6dca0', '#efcf88'], line: '#ffffff', shade: '#7a4a3a',
    fur: '#e8343f', light: '#fff6e8', dark: '#1f6fd1', shirt: '#2456c9', shorts: '#fff6e8', glove: '#5fd35f',
    music: { bpm: 108, bass: [45, 0, 0, 45, 0, 0, 52, 0, 50, 0, 0, 50, 0, 0, 52, 0], tune: [76, 0, 0, 73, 0, 0, 69, 0, 71, 0, 73, 0, 74, 0, 0, 0, 73, 0, 0, 71, 0, 0, 69, 0, 71, 0, 0, 0, 69, 0, 0, 0], lead: 'triangle' },
  },
  {
    id: 'roof', name: 'Pepper', place: 'Rooftop Court', kind: 'fox',
    sky: '#ff8a5c', ray: '#ffa173', back: ['#8a3a68', '#5c2756'], grass: ['#3f7fc4', '#3570b3'], line: '#ffe9cf', shade: '#2b1840',
    fur: '#f47a2a', light: '#fff3e2', dark: '#3a2233', shirt: '#fff3e2', shorts: '#3a2233', glove: '#ffe14d',
    music: { bpm: 96, bass: [38, 0, 0, 0, 0, 38, 0, 41, 0, 0, 43, 0, 0, 0, 45, 0], tune: [62, 0, 0, 65, 0, 67, 0, 0, 69, 0, 67, 0, 65, 0, 0, 0, 62, 0, 0, 65, 0, 72, 0, 0, 69, 0, 0, 0, 67, 0, 0, 0], lead: 'square' },
  },
  {
    id: 'moon', name: 'Zib', place: 'Moon Stadium', kind: 'alien',
    sky: '#241a52', ray: '#2f2366', back: ['#5b4bb0', '#43379a'], grass: ['#a9a4d6', '#9a94cb'], line: '#ffffff', shade: '#1a1240',
    fur: '#7be08a', light: '#e2ffd9', dark: '#2f9c63', shirt: '#ff4fa0', shorts: '#fff2fb', glove: '#4fe3ff',
    music: { bpm: 100, bass: [41, 0, 0, 0, 48, 0, 0, 0, 39, 0, 0, 0, 46, 0, 0, 0], tune: [77, 0, 80, 0, 84, 0, 0, 82, 0, 0, 80, 0, 77, 0, 0, 0, 75, 0, 79, 0, 82, 0, 0, 87, 0, 0, 84, 0, 82, 0, 0, 0], lead: 'sine' },
  },
];
/** Who takes the shots. In Super Cup they come in this order. */
export const RIVALS = [
  { kind: 'bull', name: 'Bruno', fur: '#8a5a44', dark: '#5e382a', light: '#f0cfae' },
  { kind: 'elephant', name: 'Ella', fur: '#8fa3bd', dark: '#6b7f9c', light: '#ffc3cf' },
  { kind: 'croc', name: 'Snap', fur: '#5a9e3e', dark: '#3b7a2c', light: '#dcefa0' },
];
export const worldById = (id) => WORLDS.find((w) => w.id === id);
export function anotherWorld(now) {
  const rest = WORLDS.filter((w) => w !== now);
  return rest[Math.floor(Math.random() * rest.length)];
}
