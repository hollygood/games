import { AudioEngine, Sequencer, midi } from '../../../shared/audio/audio-engine.js';

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

/** Plucked glass and drips. A soft beat joins in while playing, and more of it in Bubble Rain. */
export class Sound {
  constructor(world) {
    this.e = new AudioEngine();
    this.level = 0; // 0 menu, 1 the calm games, 2 Bubble Rain
    this.setWorld(world);
  }

  setWorld({ music }) {
    if (music === this.music) return;
    this.music = music;
    const playing = !!this.sequencer?.timer;
    this.sequencer?.stop();
    this.sequencer = new Sequencer(this.e.ctx, music.bpm, (step, t) => this.#beat(step, t));
    if (playing) this.sequencer.start();
  }

  #beat(step, t) {
    const { bass, tune } = this.music;
    const bus = this.e.music;
    const [b, m, s] = [bass[step % bass.length], tune[step % tune.length], step % 16];
    if (b) this.e.tone({ freq: midi(b), type: 'triangle', t, dur: 0.5, gain: 0.5, bus });
    if (m) {
      this.e.tone({ freq: midi(m), t, dur: 0.7, gain: 0.2, bus, space: 0.5 });
      this.e.tone({ freq: midi(m) * 3.01, t, dur: 0.12, gain: 0.05, bus, space: 0.4 }); // the tap on the glass
    }
    if ([6, 13].includes(s) && step % 64 > 20) this.e.tone({ freq: 900, to: 1700, t, dur: 0.06, gain: 0.05, bus, space: 0.6 }); // a drip
    if (!this.level) return;
    if (s % 8 === 0) this.e.tone({ freq: 95, to: 48, t, dur: 0.18, gain: 0.4, bus });
    if (s % 4 === 2) this.e.noise({ filter: 'highpass', freq: 7000, t, dur: 0.035, gain: 0.07, bus });
    if (this.level > 1 && (s === 4 || s === 12 || s === 15)) this.e.noise({ filter: 'bandpass', freq: 1900, t, dur: 0.07, gain: 0.18, bus });
    if (this.level > 1 && s % 2) this.e.noise({ filter: 'highpass', freq: 8000, t, dur: 0.025, gain: 0.05, bus });
  }

  #notes(list, gap, opts) {
    list.forEach((n, i) => this.e.tone({ freq: midi(n), t: this.e.ctx.currentTime + i * gap, dur: 0.35, gain: 0.26, space: 0.4, ...opts }));
  }
  ready() { this.#notes([72, 79], 0.09); }
  start() { this.#notes([67, 72, 76], 0.09); }
  /** The hiccup itself: up and stop. */
  shoot() {
    const wobble = 0.93 + Math.random() * 0.14;
    this.e.tone({ freq: 240 * wobble, to: 830 * wobble, type: 'triangle', dur: 0.1, gain: 0.5 });
    this.e.noise({ filter: 'bandpass', freq: 1300, to: 2600, dur: 0.05, gain: 0.25 });
  }
  stick() { this.e.tone({ freq: 300, to: 220, dur: 0.09, gain: 0.32 }); }
  /** One small pop for every bubble, higher and higher. */
  pop(count) {
    const now = this.e.ctx.currentTime;
    for (let i = 0; i < Math.min(11, count); i++) {
      const t = now + i * 0.05;
      this.e.noise({ filter: 'bandpass', freq: 1500 + i * 180, t, dur: 0.035, gain: 0.35 });
      this.e.tone({ freq: midi(67 + SCALE[i]), t, dur: 0.16, gain: 0.2, space: 0.3 });
    }
  }
  free() { this.#notes([79, 84, 88, 91], 0.07, { type: 'triangle', gain: 0.2 }); }
  melt() { this.#notes([96, 91, 88], 0.05, { gain: 0.12 }); }
  lamp() { this.e.noise({ freq: 700, to: 120, dur: 0.35, gain: 0.5 }), this.#notes([55, 62, 67], 0.03, { type: 'sawtooth', gain: 0.08 }); }
  big() { this.e.tone({ freq: 130, to: 620, type: 'triangle', dur: 0.3, gain: 0.6 }), this.e.noise({ freq: 500, to: 2500, dur: 0.35, gain: 0.3 }); }
  splash() { this.e.noise({ filter: 'lowpass', freq: 2600, to: 300, dur: 0.6, gain: 0.45, space: 0.4 }), this.#notes([64, 60, 57], 0.13, { type: 'triangle', gain: 0.2 }); }
  wave() { this.#notes([72, 76, 79, 84], 0.1, { type: 'triangle' }); }
  wheel() { this.wave(); }
  won() { this.#notes([67, 72, 76, 79, 76, 79, 84, 88], 0.12, { type: 'triangle', gain: 0.24 }); }
  lost() { this.#notes([72, 76, 74, 79], 0.16, { gain: 0.24 }); }
}
