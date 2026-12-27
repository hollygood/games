// Where to fly and who is the pilot. Places change the look and the music, never the rules.
export const WORLDS = [
  {
    id: 'farm', name: 'Truffle', place: 'Patchwork Farm',
    sky: ['#5fb4ee', '#dff3ff'], hills: ['#a9d6b4', '#86c496'], haze: '#dff1e6', cloud: '#ffffff', seam: 'rgba(255,255,255,.75)',
    patch: ['#8fcf5a', '#6fb84a', '#f3d35b', '#b7dd6c', '#e0a552', '#7cc36a', '#f7e58a'],
    peak: '#9a86c9', peak2: '#7f6bb2', cap: '#ffffff', decor: ['tree', 'barn', 'tree', 'hay'], leaf: ['#3f9a52', '#5aae45', '#e8784a'],
    plane: '#e8384f', trim: '#fff3d6', hat: '#8a5a34', kind: 'pig', fur: '#ffb3c1', face: '#ffd0d8', dark: '#f0839a',
    music: { bpm: 112, bass: [43, 0, 0, 50, 0, 0, 47, 0, 48, 0, 0, 55, 0, 0, 52, 0, 43, 0, 0, 50, 0, 0, 47, 0, 50, 0, 0, 45, 0, 0, 50, 0], tune: [74, 0, 0, 71, 0, 0, 67, 0, 76, 0, 0, 72, 0, 74, 76, 0, 79, 0, 0, 74, 0, 0, 71, 0, 69, 0, 71, 0, 74, 0, 0, 0], wave: 'triangle', lead: 'triangle' },
  },
  {
    id: 'bay', name: 'Kiko', place: 'Button Bay',
    sky: ['#38b8d8', '#e2fbf6'], hills: ['#8fdcd6', '#63c4c9'], haze: '#d3f4f0', cloud: '#ffffff', seam: 'rgba(255,255,255,.6)',
    patch: ['#1f94b8', '#2aa6c4', '#1b86ad', '#37b3c6', '#2497bd', '#46bfc9', '#1f94b8'],
    peak: '#f4c95d', peak2: '#dba63c', cap: '#5fbf6a', decor: ['island', 'boat', 'island', 'button'], leaf: ['#2f9e63', '#48b56a', '#ff8d5c'],
    plane: '#ff8a2b', trim: '#ffffff', hat: '#2f5fb3', kind: 'koala', fur: '#9fa9bd', face: '#dfe4ee', dark: '#6f7a92',
    music: { bpm: 104, bass: [41, 0, 0, 0, 48, 0, 0, 45, 0, 0, 46, 0, 0, 0, 48, 0, 41, 0, 0, 0, 48, 0, 0, 45, 0, 0, 43, 0, 48, 0, 0, 0], tune: [77, 0, 81, 0, 0, 79, 0, 77, 0, 0, 74, 0, 72, 0, 0, 0, 77, 0, 81, 0, 0, 84, 0, 81, 0, 0, 79, 0, 0, 0, 76, 0], wave: 'sine', lead: 'triangle' },
  },
  {
    id: 'desert', name: 'Rusty', place: 'Pincushion Desert',
    sky: ['#ff9a76', '#ffe9c2'], hills: ['#e79a86', '#cf7672'], haze: '#ffe0bd', cloud: '#fff4e4', seam: 'rgba(255,248,230,.7)',
    patch: ['#f0a55a', '#e98b52', '#f7c777', '#d97a56', '#f3b466', '#e79a6a', '#f9d58e'],
    peak: '#b8567a', peak2: '#983f64', cap: '#ffd166', decor: ['cactus', 'pin', 'cactus', 'tent'], leaf: ['#3f9c7a', '#57b088', '#8b5fc0'],
    plane: '#1f9e94', trim: '#fff0cf', hat: '#5b3a78', kind: 'panda', fur: '#d2622f', face: '#fff1df', dark: '#5a2a22',
    music: { bpm: 100, bass: [38, 0, 0, 45, 0, 0, 50, 0, 38, 0, 0, 45, 0, 48, 0, 0, 43, 0, 0, 50, 0, 0, 55, 0, 45, 0, 0, 52, 0, 45, 0, 0], tune: [74, 0, 77, 0, 79, 0, 0, 81, 0, 79, 77, 0, 74, 0, 0, 0, 79, 0, 82, 0, 81, 0, 0, 79, 0, 77, 76, 0, 73, 0, 0, 0], wave: 'triangle', lead: 'sine', drums: true },
  },
  {
    id: 'night', name: 'Bramble', place: 'Moonlight Town',
    sky: ['#1b1f55', '#6a5bb0'], hills: ['#4a4690', '#3a3878'], haze: '#5f56a6', cloud: '#a9a5e6', seam: 'rgba(200,205,255,.42)', night: true,
    patch: ['#33407f', '#3d3a80', '#2b4a80', '#4a438f', '#2f3a74', '#35568a', '#43397c'],
    peak: '#7f8fd6', peak2: '#6272bd', cap: '#f4f1ff', decor: ['house', 'fir', 'house', 'fir'], leaf: ['#2f6f7c', '#3a8288', '#7a5cc0'],
    plane: '#ffc53d', trim: '#fff7e0', hat: '#c8425f', kind: 'hedgehog', fur: '#a9785a', face: '#f3d9b8', dark: '#6b4638',
    music: { bpm: 92, bass: [40, 0, 0, 0, 47, 0, 0, 0, 45, 0, 0, 0, 0, 0, 47, 0, 36, 0, 0, 0, 43, 0, 0, 0, 38, 0, 0, 0, 0, 0, 47, 0], tune: [83, 0, 0, 0, 79, 0, 0, 0, 81, 0, 0, 83, 0, 0, 0, 0, 79, 0, 0, 0, 76, 0, 0, 0, 78, 0, 0, 0, 74, 0, 0, 0], wave: 'sine', lead: 'sine' },
  },
];
export const worldById = (id) => WORLDS.find((w) => w.id === id);
export function anotherWorld(now) {
  const rest = WORLDS.filter((w) => w !== now);
  return rest[Math.floor(Math.random() * rest.length)];
}
