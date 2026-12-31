// The four places of the lagoon. They change the look and the music, never the rules.
export const WORLDS = [
  {
    id: 'shallows', name: 'Sunny Shallows', prop: 'reeds',
    water: ['#e6f59a', '#58c9a4', '#157a7c'], hills: ['#2f9a6a', '#176a55'], floor: '#e9bf62', deep: ['#155e6c', '#0c3a50'], extra: ['#8fd14f', '#4c9a3c', '#a65f2c'],
    music: { bpm: 104, bass: [48, 0, 0, 0, 55, 0, 0, 0, 53, 0, 0, 0, 55, 0, 0, 0], tune: [76, 0, 79, 0, 0, 84, 0, 0, 81, 0, 79, 0, 76, 0, 0, 0, 74, 0, 76, 0, 0, 79, 0, 0, 72, 0, 0, 74, 0, 0, 0, 0] },
  },
  {
    id: 'teahouse', name: 'Sunken Teahouse', prop: 'pots',
    water: ['#ffd39a', '#e07a83', '#6b2f6e'], hills: ['#a2487c', '#5f2a63'], floor: '#4c9a94', deep: ['#5a2a62', '#331645'], extra: ['#f7f0dc', '#3f7fc0', '#e8a23c'],
    music: { bpm: 92, bass: [45, 0, 0, 52, 0, 0, 57, 0, 43, 0, 0, 50, 0, 0, 55, 0], tune: [69, 0, 0, 72, 0, 76, 0, 0, 74, 0, 72, 0, 0, 0, 67, 0, 69, 0, 0, 72, 0, 79, 0, 0, 76, 0, 0, 74, 0, 0, 0, 0] },
  },
  {
    id: 'cave', name: 'Lantern Cave', prop: 'lanterns',
    water: ['#3a4fa8', '#27307a', '#161a4c'], hills: ['#43338a', '#2a1f60'], floor: '#6a57b5', deep: ['#1b2460', '#0f1238'], extra: ['#ffb63d', '#ff7a3c', '#3fd0c9'],
    music: { bpm: 84, bass: [41, 0, 0, 0, 0, 0, 48, 0, 44, 0, 0, 0, 0, 0, 51, 0], tune: [72, 0, 0, 0, 77, 0, 0, 80, 0, 0, 79, 0, 0, 0, 0, 0, 75, 0, 0, 0, 80, 0, 0, 84, 0, 0, 82, 0, 0, 0, 0, 0] },
  },
  {
    id: 'ice', name: 'Ice Pond', prop: 'crystals',
    water: ['#fdf3ff', '#a8dcf0', '#4f8fc7'], hills: ['#d6ecf6', '#7fb4da'], floor: '#f3faff', deep: ['#2a5f96', '#1b3d70'], extra: ['#c8f1ff', '#7cc6ee', '#b9a6f0'],
    music: { bpm: 112, bass: [50, 0, 0, 0, 57, 0, 0, 0, 55, 0, 0, 0, 57, 0, 0, 0], tune: [81, 0, 86, 0, 85, 0, 81, 0, 78, 0, 0, 0, 79, 0, 81, 0, 83, 0, 0, 81, 0, 0, 78, 0, 74, 0, 0, 0, 0, 0, 0, 0] },
  },
];
export const worldById = (id) => WORLDS.find((w) => w.id === id);
export function anotherWorld(now) {
  const rest = WORLDS.filter((w) => w !== now);
  return rest[Math.floor(Math.random() * rest.length)];
}
