import { AudioEngine, Sequencer, midi } from '../../../shared/audio/audio-engine.js';

// Four original tunes, one for each world. Chords are a bass note and three notes above it. Two names in one
// place share the bar. Tunes have eight eighth-notes in a bar, and 0 is a rest.
const chord = {
  F: [41, 65, 69, 72], Dm: [38, 65, 69, 74], Bb: [46, 65, 70, 74], C: [36, 64, 67, 72], C7: [36, 64, 70, 72], G7: [43, 65, 67, 71],
  G: [43, 62, 67, 71], D: [38, 62, 66, 69], Em: [40, 64, 67, 71], D7: [38, 60, 66, 69], Am: [45, 64, 69, 72], CC: [48, 64, 67, 72], Gm: [43, 62, 67, 70], A: [45, 61, 64, 69],
};
const song = (names, tune) => ({ chords: names.split('|').map((bar) => bar.trim().split(' ').map((n) => chord[n])), tune });

const SONGS = {
  // "Syrup Shuffle", F major with a swing: ukulele, tuba and a whistle
  breakfast: {
    bpm: 116, swing: 0.16, shift: 0, lead: 'whistle', comp: 'ukulele',
    ...song('F|Dm|Bb|C|F|Dm|Bb C|F|Bb|F|C7|F|Bb|F|G7|C7', [
      [72, 0, 69, 72, 0, 69, 65, 0], [74, 0, 69, 74, 0, 69, 65, 0], [70, 0, 74, 77, 0, 74, 70, 0], [72, 0, 76, 79, 0, 0, 76, 0],
      [77, 0, 72, 69, 0, 72, 77, 0], [74, 0, 77, 74, 0, 69, 74, 0], [70, 74, 0, 70, 72, 76, 0, 79], [77, 0, 0, 0, 0, 72, 77, 0],
      [74, 0, 77, 0, 74, 0, 70, 0], [72, 0, 69, 0, 65, 0, 0, 0], [76, 0, 79, 0, 76, 0, 72, 0], [81, 0, 77, 0, 72, 0, 0, 0],
      [74, 0, 74, 77, 0, 77, 74, 0], [72, 0, 72, 77, 0, 81, 77, 0], [79, 0, 77, 74, 0, 71, 74, 0], [76, 0, 74, 0, 72, 0, 0, 0],
    ]),
  },
  // "Bubble Calypso", G major: steel drums over a lazy beat
  sea: {
    bpm: 104, swing: 0, shift: 2, lead: 'steel', comp: 'steel',
    ...song('G|CC|D7|G|G|CC|D7|G|Em|CC|G|D|Em|CC|G D7|G', [
      [71, 0, 74, 71, 0, 74, 0, 79], [76, 0, 0, 72, 0, 76, 0, 0], [78, 0, 74, 72, 0, 69, 0, 72], [71, 0, 0, 67, 0, 0, 0, 0],
      [71, 0, 74, 71, 0, 74, 0, 79], [76, 0, 79, 76, 0, 72, 0, 0], [74, 0, 78, 0, 81, 78, 0, 74], [79, 0, 0, 0, 0, 0, 0, 0],
      [79, 0, 76, 0, 71, 0, 76, 0], [79, 0, 76, 0, 72, 0, 0, 0], [74, 0, 71, 0, 67, 0, 71, 0], [74, 0, 0, 78, 0, 0, 0, 0],
      [83, 0, 79, 76, 0, 79, 0, 0], [84, 0, 79, 76, 0, 79, 0, 0], [83, 0, 79, 0, 81, 0, 78, 0], [79, 0, 0, 79, 79, 0, 0, 0],
    ]),
  },
  // "Moon Hopper", A minor: bouncing synthesiser
  space: {
    bpm: 126, swing: 0, shift: -5, lead: 'synth', comp: 'pulse',
    ...song('Am|Am|F|G|Am|Am|F G|Am|F|C|G|Am|F|C|Dm|Em', [
      [69, 0, 0, 72, 0, 0, 76, 0], [81, 0, 79, 0, 76, 0, 72, 0], [77, 0, 0, 72, 0, 0, 69, 0], [74, 0, 0, 71, 0, 0, 67, 0],
      [69, 0, 0, 72, 0, 0, 76, 0], [81, 0, 84, 0, 81, 0, 76, 0], [77, 0, 81, 0, 79, 0, 74, 0], [76, 0, 0, 0, 69, 0, 0, 0],
      [84, 0, 81, 0, 77, 0, 0, 0], [83, 0, 79, 0, 76, 0, 0, 0], [83, 0, 79, 0, 74, 0, 0, 0], [81, 0, 0, 76, 0, 0, 72, 0],
      [84, 0, 81, 0, 77, 0, 81, 0], [79, 0, 76, 0, 72, 0, 76, 0], [77, 0, 74, 0, 81, 0, 77, 0], [76, 0, 79, 0, 83, 0, 0, 0],
    ]),
  },
  // "Ember's March", D minor: a flute, a lute and a drum
  castle: {
    bpm: 120, swing: 0, shift: 0, lead: 'flute', comp: 'lute',
    ...song('Dm|C|Dm|A|Dm|C|Bb C|Dm|F|C|Gm|Dm|F|C|Bb A|Dm', [
      [74, 0, 74, 76, 77, 0, 74, 0], [76, 0, 72, 0, 67, 0, 72, 0], [74, 0, 74, 76, 77, 0, 81, 0], [79, 0, 76, 0, 73, 0, 69, 0],
      [74, 0, 74, 76, 77, 0, 74, 0], [79, 0, 76, 0, 72, 0, 76, 0], [77, 0, 74, 0, 76, 0, 72, 0], [74, 0, 0, 0, 74, 0, 0, 0],
      [81, 0, 81, 79, 77, 0, 81, 0], [79, 0, 79, 77, 76, 0, 72, 0], [82, 0, 79, 0, 74, 0, 79, 0], [81, 0, 77, 0, 74, 0, 0, 0],
      [81, 0, 81, 82, 84, 0, 81, 0], [79, 0, 76, 0, 72, 0, 76, 0], [77, 0, 74, 0, 73, 0, 76, 0], [74, 0, 0, 0, 74, 0, 0, 0],
    ]),
  },
};
const LADDER = [77, 79, 81, 84, 86, 89, 91, 93, 96];

export class Sound {
  constructor(engine = new AudioEngine()) {
    this.e = engine;
    this.energy = 0; // 0 menu and waiting, 1 flying, 2 warmed up, 3 on a roll
    this.song = SONGS.breakfast;
    this.sequencer = new Sequencer(engine.ctx, this.song.bpm, (s, t) => this.beat(s, t));
  }

  /** Every world has its own tune. The bells and cheers move to the same key. */
  setWorld(id) {
    if (this.song === SONGS[id]) return;
    this.song = SONGS[id];
    this.sequencer.stepLength = 60 / this.song.bpm / 4;
    this.sequencer.step = 0;
  }

  /** One sixteenth note of music at time t. */
  beat(step, time) {
    const { e, energy, song } = this;
    const bus = e.music;
    const s = step % 16;
    const bar = Math.floor(step / 16) % 16;
    const t = time + (s % 4 === 2 ? (60 / song.bpm) * song.swing : 0);
    const names = song.chords[bar];
    const now = names[names.length > 1 && s >= 8 ? 1 : 0];

    this.#comp(s, now, t);
    // Bass
    if (s === 0 || s === 8) {
      const n = s === 0 || names.length > 1 ? now[0] : now[0] + (now[0] > 42 ? -5 : 7);
      e.tone({ freq: midi(n), type: 'triangle', t, dur: 0.34, gain: energy ? 0.42 : 0.26, attack: 0.015, bus });
      e.tone({ freq: midi(n + 12), t, dur: 0.22, gain: 0.12, attack: 0.015, bus });
    }
    // The tune. In the menu it only plays the first half, quietly.
    const n = s % 2 === 0 ? song.tune[bar][s / 2] : 0;
    if (n && (energy || bar < 8)) {
      this.#lead(n, t, energy ? 0.17 : 0.1);
      if (energy >= 3) e.tone({ freq: midi(n + 24), t, dur: 0.35, gain: 0.05, bus, pan: 0.4, space: 0.5 });
    }
    if (energy >= 1) {
      if (s === 0 || s === 8) e.tone({ freq: 125, to: 48, t, dur: 0.16, glide: 0.08, gain: 0.45, bus });
      if (s === 4 || s === 12) e.noise({ filter: 'bandpass', freq: 1500, q: 1.3, t, dur: 0.09, gain: 0.26, bus, space: 0.15 });
    }
    if (energy >= 2 && s % 2 === 0) e.noise({ filter: 'highpass', freq: 6500, t, dur: 0.05, gain: s % 4 ? 0.1 : 0.05, bus, pan: 0.3 });
    // Spoons
    if (energy >= 3 && (s === 6 || s === 7 || s === 14)) e.tone({ freq: 1900, to: 1500, t: time, dur: 0.04, gain: 0.1, bus, pan: 0.35 });
  }

  #lead(n, t, g) {
    const { e } = this;
    const bus = e.music;
    const play = {
      whistle: () => {
        e.tone({ freq: midi(n + 12) * 0.97, to: midi(n + 12), glide: 0.05, t, dur: 0.3, gain: g, attack: 0.02, bus, pan: 0.15, space: 0.3 });
        e.tone({ freq: midi(n), type: 'triangle', t, dur: 0.24, gain: g * 0.6, bus, pan: 0.15 });
      },
      steel: () => {
        e.tone({ freq: midi(n), t, dur: 0.5, gain: g * 1.2, bus, pan: 0.15, space: 0.4 });
        e.tone({ freq: midi(n) * 2.01, t, dur: 0.32, gain: g * 0.6, bus, pan: 0.15, space: 0.3 });
        e.tone({ freq: midi(n) * 3.02, t, dur: 0.12, gain: g * 0.3, bus, pan: 0.15 });
      },
      synth: () => {
        e.tone({ freq: midi(n), type: 'square', t, dur: 0.22, gain: g * 0.34, attack: 0.006, bus, pan: 0.15, space: 0.4 });
        e.tone({ freq: midi(n) * 1.006, type: 'triangle', t, dur: 0.34, gain: g * 0.9, bus, pan: -0.1, space: 0.3 });
        e.tone({ freq: midi(n), t: t + (60 / this.song.bpm) * 0.75, dur: 0.2, gain: g * 0.3, bus, pan: 0.5, space: 0.4 });
      },
      flute: () => {
        e.tone({ freq: midi(n + 12), t, dur: 0.36, gain: g * 0.95, attack: 0.035, bus, pan: 0.15, space: 0.45 });
        e.tone({ freq: midi(n + 12) * 2, t, dur: 0.2, gain: g * 0.16, attack: 0.03, bus, pan: 0.15 });
        e.noise({ filter: 'bandpass', freq: midi(n + 24), q: 3, t, dur: 0.07, gain: g * 0.35, attack: 0.01, bus, pan: 0.15 });
      },
    };
    play[this.song.lead]();
  }

  #comp(s, now, t) {
    const { e, energy } = this;
    const bus = e.music;
    const strum = (length, gain, gap) =>
      now.slice(1).forEach((n, i) => {
        e.tone({ freq: midi(n), type: 'triangle', t: t + i * gap, dur: length, gain, bus, pan: -0.3 });
        e.tone({ freq: midi(n) * 2, t: t + i * gap, dur: length * 0.45, gain: gain * 0.4, bus, pan: -0.3 });
      });
    const calmer = energy === 0;
    const play = {
      ukulele: () => s % 4 === 2 && !(calmer && s === 14) && strum(0.16, 0.13, 0.012),
      steel: () => (s === 3 || s === 6 || s === 11 || (s === 14 && !calmer)) && strum(0.26, 0.085, 0.004),
      pulse: () => {
        if (s % 2 && calmer) return;
        const n = now[1 + [0, 1, 2, 1][s % 4]] + (s % 8 >= 4 ? 12 : 0);
        e.tone({ freq: midi(n), type: 'square', t, dur: 0.1, gain: 0.032, bus, pan: s % 4 < 2 ? -0.35 : 0.35, space: 0.25 });
      },
      lute: () => {
        const at = [0, 4, 6, 8, 12, 14].indexOf(s);
        if (at < 0 || (calmer && at % 2)) return;
        const n = now[1 + (at % 3)];
        e.tone({ freq: midi(n), type: 'triangle', t, dur: 0.3, gain: 0.2, bus, pan: -0.3, space: 0.2 });
        e.tone({ freq: midi(n) * 2, t, dur: 0.12, gain: 0.08, bus, pan: -0.3 });
      },
    };
    play[this.song.comp]();
  }

  flap() {
    const v = 0.94 + Math.random() * 0.12;
    this.e.noise({ filter: 'bandpass', freq: 500 * v, to: 1500, q: 0.9, dur: 0.17, gain: 0.4, attack: 0.015 });
    this.e.tone({ freq: 480 * v, to: 980 * v, dur: 0.15, gain: 0.2, attack: 0.01, glide: 0.1 });
  }
  pass(streak) {
    const n = LADDER[Math.min(streak, LADDER.length) - 1] + this.song.shift;
    const t = this.e.ctx.currentTime;
    this.e.tone({ freq: midi(n), t, dur: 0.45, gain: 0.2, space: 0.4 });
    this.e.tone({ freq: midi(n) * 3, t, dur: 0.1, gain: 0.05 });
    this.e.tone({ freq: midi(n + (streak >= 5 ? 12 : 0)), type: 'triangle', t: t + 0.09, dur: 0.35, gain: 0.12, space: 0.4 });
  }
  berry() {
    const t = this.e.ctx.currentTime;
    this.e.tone({ freq: 420, to: 1250, dur: 0.09, gain: 0.3, glide: 0.07 });
    this.e.tone({ freq: midi(89 + this.song.shift), t: t + 0.07, dur: 0.25, gain: 0.13, space: 0.4 });
  }
  bump() {
    this.e.tone({ freq: 210, to: 75, type: 'triangle', dur: 0.4, gain: 0.55 });
    this.e.noise({ freq: 900, to: 150, dur: 0.22, gain: 0.5 });
    const t = this.e.ctx.currentTime;
    for (let i = 0; i < 3; i++) this.e.tone({ freq: 330 - i * 50, to: 240 - i * 40, t: t + 0.12 + i * 0.12, dur: 0.12, gain: 0.16 });
  }
  land() {
    this.e.tone({ freq: 150, to: 80, dur: 0.1, gain: 0.25 });
  }
  cheer() {
    this.#run([77, 81, 84, 89, 93], 0.06, 0.15);
  }
  heart() {
    this.#run([77, 84], 0.1, 0.2);
  }
  ready() {
    this.#run([72, 77], 0.12, 0.2);
  }
  finish(best) {
    if (best) this.#run([72, 77, 81, 84, 81, 84, 89, 93], 0.12, 0.2, 'triangle');
    else this.#run([84, 81, 77, 72, 77], 0.15, 0.2, 'triangle');
  }
  #run(notes, gap, gain, type = 'sine') {
    const t = this.e.ctx.currentTime;
    notes.forEach((n, i) => this.e.tone({ freq: midi(n + this.song.shift), type, t: t + i * gap, dur: 0.5, gain, space: 0.5 }));
  }
}
