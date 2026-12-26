// Where the bear sleeps, what it guards and who is after it. Worlds change the look and the music, never the rules.
export const WORLDS = [
  {
    id: 'woods', name: 'Honey Woods', treat: ['honey pot', 'honey pots'], shout: 'Honey!',
    sky: ['#1b1f52', '#3d4a8f', '#8c7fb5'], ground: '#2f6b55', edge: '#3f8464',
    bear: { fur: '#9a5f38', back: '#8a5230', paw: '#754325', snout: '#e2b083', brow: '#5c331b' },
    hero: { name: 'Rocky', fur: '#a9adc4', dark: '#3a3a55', light: '#e6e8f2', mask: true, tail: 'rings', ears: 'point' },
    music: { bpm: 104, bass: [40, 0, 0, 47, 0, 0, 43, 0, 40, 0, 0, 47, 0, 46, 45, 0], tune: [0, 0, 64, 0, 67, 0, 0, 0, 0, 0, 70, 0, 71, 0, 0, 67, 0, 0, 64, 0, 62, 0, 0, 0, 59, 0, 62, 0, 64, 0, 0, 0], wave: 'triangle', lead: 'sine' },
  },
  {
    id: 'snow', name: 'Snowy Peak', treat: ['ice lolly', 'ice lollies'], shout: 'Ice lolly!',
    sky: ['#3f7fc4', '#7fb8e6', '#d3ecfa'], ground: '#dcebf7', edge: '#ffffff',
    bear: { fur: '#fbfcff', back: '#e8eef8', paw: '#cfdaea', snout: '#d6deea', brow: '#7587a3', hat: 'nightcap' },
    hero: { name: 'Pip', fur: '#2f3f66', dark: '#f39a2d', light: '#ffffff', beak: true },
    music: { bpm: 96, bass: [48, 0, 0, 0, 55, 0, 0, 0, 45, 0, 0, 0, 53, 0, 55, 0], tune: [84, 0, 79, 0, 0, 0, 83, 0, 84, 0, 0, 0, 76, 0, 0, 0, 81, 0, 77, 0, 0, 0, 79, 0, 83, 0, 0, 0, 86, 0, 0, 0], wave: 'sine', lead: 'sine' },
  },
  {
    id: 'bamboo', name: 'Bamboo Garden', treat: ['dumpling', 'dumplings'], shout: 'Dumpling!',
    sky: ['#d9617a', '#f59a7c', '#ffdca0'], ground: '#5b8f3e', edge: '#7fb350',
    bear: { fur: '#fff9ee', back: '#2e2a3a', paw: '#2e2a3a', snout: '#eadfce', brow: '#2e2a3a', ears: '#2e2a3a', patches: true },
    hero: { name: 'Maple', fur: '#d8632f', dark: '#5a2a22', light: '#fff1dc', tail: 'rings', ears: 'point', cheeks: true },
    music: { bpm: 100, bass: [38, 0, 0, 0, 45, 0, 0, 42, 0, 0, 47, 0, 45, 0, 0, 0], tune: [74, 0, 0, 78, 0, 81, 0, 0, 83, 0, 81, 0, 78, 0, 0, 0, 76, 0, 0, 78, 0, 74, 0, 0, 71, 0, 0, 74, 0, 0, 0, 0], wave: 'triangle', lead: 'triangle' },
  },
  {
    id: 'pirate', name: 'Pirate Beach', treat: ['gold coin', 'gold coins'], shout: 'Treasure!',
    sky: ['#0f9fb8', '#48c9c9', '#c9f3dc'], ground: '#efcf86', edge: '#fbe5aa', sea: '#1787a8',
    bear: { fur: '#b5763f', back: '#a2652f', paw: '#885122', snout: '#f0c890', brow: '#5c331b', hat: 'pirate' },
    hero: { name: 'Coco', fur: '#8a5a3c', dark: '#5c3825', light: '#f3cfa4', tail: 'curl', ears: 'round', face: true },
    // A jig: twelve steps to a bar instead of sixteen.
    music: { bpm: 128, bass: [38, 0, 0, 45, 0, 0, 38, 0, 0, 45, 0, 0, 36, 0, 0, 43, 0, 0, 45, 0, 0, 33, 0, 0], tune: [74, 0, 77, 81, 0, 0, 79, 0, 77, 76, 0, 0, 72, 0, 76, 79, 0, 0, 77, 0, 76, 74, 0, 0], wave: 'triangle', lead: 'square' },
  },
];
export const worldById = (id) => WORLDS.find((w) => w.id === id);
export function anotherWorld(now) {
  const rest = WORLDS.filter((w) => w !== now);
  return rest[Math.floor(Math.random() * rest.length)];
}
