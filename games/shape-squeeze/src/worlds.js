// Where the walls come from, what they are made of and who squeezes through. Worlds change the look and the music, never the rules.
export const WORLDS = [
  {
    id: 'jelly', name: 'Wobble', place: 'Jelly Party',
    sky: ['#ffd6e8', '#fff1d6'], floor: ['#8fe3cf', '#74d3bd'], wall: '#ff5f93', rim: '#c22a63', deep: '#8e1c4d',
    body: '#8f6bf2', light: '#c9b5ff', dark: '#6a45d1', hands: '#ffd166',
    music: { bpm: 112, bass: [48, 0, 55, 0, 52, 0, 55, 0, 45, 0, 52, 0, 48, 0, 52, 0, 41, 0, 48, 0, 45, 0, 48, 0, 43, 0, 50, 0, 47, 0, 50, 0], tune: [76, 0, 0, 79, 0, 0, 84, 0, 83, 0, 79, 0, 76, 0, 0, 0, 77, 0, 0, 81, 0, 0, 84, 0, 86, 0, 83, 0, 79, 0, 0, 0], wave: 'triangle', lead: 'sine' },
  },
  {
    id: 'moon', name: 'Nib', place: 'Cheese Moon',
    sky: ['#1d2a6b', '#5a59b5'], floor: ['#e8c35a', '#d9b04a'], wall: '#ffd23f', rim: '#d98e13', deep: '#8a5207',
    body: '#b9c3d9', light: '#eef2fb', dark: '#8f9bb8', hands: '#ff8fab',
    music: { bpm: 96, bass: [45, 0, 0, 0, 0, 0, 52, 0, 41, 0, 0, 0, 0, 0, 48, 0, 48, 0, 0, 0, 0, 0, 55, 0, 43, 0, 0, 0, 50, 0, 47, 0], tune: [81, 0, 84, 0, 88, 0, 0, 0, 86, 0, 84, 0, 81, 0, 0, 0, 79, 0, 84, 0, 88, 0, 0, 0, 86, 0, 83, 0, 79, 0, 0, 0], wave: 'sine', lead: 'triangle' },
  },
  {
    id: 'toys', name: 'Button', place: 'Toy Town',
    sky: ['#9bdcff', '#e3f6ff'], floor: ['#ffb26b', '#f79f52'], wall: '#3f8cff', rim: '#1f57bd', deep: '#163a7d',
    body: '#fff4e3', light: '#ffc9d2', dark: '#e8cfae', hands: '#ff6b6b',
    music: { bpm: 126, bass: [43, 0, 50, 0, 43, 0, 50, 0, 48, 0, 55, 0, 48, 0, 55, 0, 45, 0, 52, 0, 45, 0, 52, 0, 50, 0, 45, 0, 50, 0, 42, 0], tune: [79, 0, 83, 0, 86, 0, 83, 0, 84, 0, 88, 0, 84, 0, 0, 0, 81, 0, 84, 0, 88, 0, 84, 0, 86, 86, 0, 84, 81, 0, 78, 0], wave: 'triangle', lead: 'square' },
  },
  {
    id: 'jungle', name: 'Hopper', place: 'Jungle Gym',
    sky: ['#fff2a8', '#c8f0c0'], floor: ['#c9935a', '#b98049'], wall: '#35a853', rim: '#1c6b35', deep: '#0f4724',
    body: '#ff9f2e', light: '#fff0c2', dark: '#e07a10', hands: '#38c6d9',
    music: { bpm: 104, bass: [50, 0, 0, 50, 0, 0, 57, 0, 53, 0, 0, 53, 0, 0, 48, 0, 50, 0, 0, 50, 0, 0, 57, 0, 55, 0, 0, 55, 57, 0, 48, 0], tune: [74, 0, 77, 0, 0, 79, 0, 81, 0, 0, 79, 0, 77, 0, 74, 0, 0, 0, 72, 0, 74, 0, 0, 0, 77, 0, 79, 0, 74, 0, 0, 0], wave: 'triangle', lead: 'triangle', drums: true },
  },
];
export const worldById = (id) => WORLDS.find((w) => w.id === id);
export function anotherWorld(now) {
  const rest = WORLDS.filter((w) => w !== now);
  return rest[Math.floor(Math.random() * rest.length)];
}
