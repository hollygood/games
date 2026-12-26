import { AudioEngine, Sequencer, midi } from '../../../shared/audio/audio-engine.js';

// Original tune, "Lantern Orchard": D major, 108 beats a minute, eight bars.
export const BPM = 108;
const CHORDS = [
  [50, 62, 66, 69], [47, 59, 62, 66], [43, 59, 62, 67], [45, 61, 64, 69],
  [50, 62, 66, 69], [42, 61, 66, 69], [43, 62, 67, 71], [45, 61, 64, 67],
];
const ARP = { 0: 1, 2: 3, 3: 2, 6: 3, 8: 1, 10: 2, 11: 3, 14: 2 };
const LEAD = [
  { 0: 78, 3: 76, 6: 74, 10: 76, 12: 78 },
  { 0: 74, 3: 71, 6: 69, 12: 71, 14: 74 },
  { 0: 79, 3: 78, 6: 74, 8: 71, 12: 74 },
  { 0: 76, 6: 73, 8: 76, 12: 81 },
  { 0: 81, 3: 78, 6: 76, 10: 78, 12: 81 },
  { 0: 78, 3: 73, 6: 69, 10: 73, 12: 78 },
  { 0: 83, 3: 81, 6: 79, 8: 78, 12: 76 },
  { 0: 76, 4: 73, 8: 69 },
];
const LADDER = [74, 76, 78, 81, 83, 86, 88, 90, 93];

export class Sound {
  constructor(engine = new AudioEngine()) {
    this.e = engine;
    this.energy = 0; // 0 menu, 1 play, 2 busy, 3 storm
    this.sequencer = new Sequencer(engine.ctx, BPM, (s, t) => this.beat(s, t));
  }

  /** One sixteenth note of music at time t. */
  beat(step, t) {
    const { e, energy } = this;
    const bus = e.music;
    const s = step % 16;
    const bar = Math.floor(step / 16) % 8;
    const pass = Math.floor(step / 128);
    const chord = CHORDS[bar];
    const marimba = (n, gain, pan) => {
      e.tone({ freq: midi(n), t, dur: 0.45, gain, bus, pan, space: 0.25 });
      e.tone({ freq: midi(n) * 3.93, t, dur: 0.07, gain: gain * 0.3, bus, pan });
    };

    if (s === 0) for (const n of chord.slice(1)) e.tone({ freq: midi(n), type: 'triangle', t, dur: 2.3, gain: 0.035, attack: 0.5, bus, space: 0.5 });
    if (ARP[s]) marimba(chord[ARP[s]] + 12, 0.15, s % 4 ? 0.3 : -0.3);
    // The tune rests on every third pass so it does not wear out.
    const lead = LEAD[bar][s];
    if (lead && pass % 3 !== 2) {
      marimba(lead, energy ? 0.24 : 0.17, 0);
      if (energy >= 3) e.tone({ freq: midi(lead + 12), type: 'triangle', t, dur: 0.18, gain: 0.05, bus, space: 0.3 });
    }
    if (energy >= 1) {
      if (s === 0 || s === 6 || s === 10) e.tone({ freq: midi(chord[0]), type: 'triangle', t, dur: 0.32, gain: 0.34, bus });
      if (s === 0 || s === 8) e.tone({ freq: 130, to: 46, t, dur: 0.2, gain: 0.55, glide: 0.09, bus });
      if (s === 4 || s === 12) e.noise({ filter: 'bandpass', freq: 1900, q: 1.2, t, dur: 0.11, gain: 0.26, bus, space: 0.2 });
    }
    if (energy >= 2) {
      if (s % 2 === 0) e.noise({ filter: 'highpass', freq: 7500, t, dur: 0.045, gain: s % 4 ? 0.09 : 0.05, bus, pan: 0.2 });
      if (s === 3 || s === 7 || s === 11 || s === 14) e.tone({ freq: s === 14 ? 250 : 190, to: s === 14 ? 210 : 160, t, dur: 0.13, gain: 0.2, bus, pan: -0.25 });
    }
    if (energy >= 3 && s % 2) e.noise({ filter: 'highpass', freq: 9500, t, dur: 0.025, gain: 0.05, bus, pan: -0.3 });
  }

  swish(speed, pan) {
    const f = 700 + Math.min(1, speed / 5000) * 1500;
    this.e.noise({ filter: 'bandpass', freq: f, to: f * 2.4, q: 1.4, dur: 0.15, gain: 0.16, attack: 0.03, pan });
  }
  slice(combo, pan) {
    const { e } = this;
    const v = 0.9 + Math.random() * 0.25;
    e.noise({ filter: 'highpass', freq: 3200, dur: 0.045, gain: 0.3, pan });
    e.noise({ freq: 2100 * v, to: 260, dur: 0.2, gain: 0.55, pan });
    e.tone({ freq: 330 * v, to: 85, dur: 0.14, gain: 0.35, pan });
    const n = LADDER[Math.min(combo, LADDER.length) - 1];
    e.tone({ freq: midi(n), dur: 0.3, gain: 0.13, pan, space: 0.4 });
  }
  combo(count) {
    const t = this.e.ctx.currentTime;
    for (let i = 0; i < Math.min(count, 7); i++) {
      this.e.tone({ freq: midi(LADDER[i] + 5), type: 'triangle', t: t + i * 0.055, dur: 0.4, gain: 0.17, space: 0.5 });
    }
  }
  gold() {
    const t = this.e.ctx.currentTime;
    [81, 86, 90, 93, 98].forEach((n, i) => this.e.tone({ freq: midi(n), t: t + i * 0.06, dur: 0.6, gain: 0.14, space: 0.6 }));
  }
  frost() {
    const t = this.e.ctx.currentTime;
    [98, 93, 88, 86, 81].forEach((n, i) => this.e.tone({ freq: midi(n), t: t + i * 0.08, dur: 0.9, gain: 0.11, space: 0.8 }));
    this.e.noise({ filter: 'highpass', freq: 5000, to: 1800, dur: 0.8, gain: 0.09, attack: 0.1, space: 0.5 });
  }
  zap() {
    const { e } = this;
    e.noise({ filter: 'highpass', freq: 1400, dur: 0.12, gain: 0.6 });
    e.tone({ freq: 900, to: 60, type: 'sawtooth', dur: 0.25, gain: 0.22 });
    e.tone({ freq: 95, to: 34, dur: 0.9, gain: 0.6, attack: 0.01 });
    e.noise({ freq: 420, to: 60, dur: 1.5, gain: 0.9, attack: 0.02, space: 0.4 });
  }
  miss() {
    this.e.tone({ freq: 190, to: 95, type: 'triangle', dur: 0.3, gain: 0.35 });
  }
  heart() {
    this.e.tone({ freq: midi(74), dur: 0.25, gain: 0.18, space: 0.4 });
    this.e.tone({ freq: midi(81), t: this.e.ctx.currentTime + 0.1, dur: 0.4, gain: 0.18, space: 0.4 });
  }
  tick(last) {
    this.e.tone({ freq: midi(last ? 86 : 74), type: 'triangle', dur: last ? 0.5 : 0.16, gain: 0.25, space: 0.2 });
  }
  finish(best) {
    const t = this.e.ctx.currentTime;
    const notes = best ? [74, 78, 81, 86, 81, 86, 90] : [81, 78, 74, 69];
    notes.forEach((n, i) => this.e.tone({ freq: midi(n), type: 'triangle', t: t + i * 0.13, dur: 0.6, gain: 0.2, space: 0.5 }));
  }
}
