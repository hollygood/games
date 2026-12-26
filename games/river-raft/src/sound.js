import { AudioEngine, Sequencer, midi } from '../../../shared/audio/audio-engine.js';

/** Music that fills up while the raft moves, over the soft rush of the river. */
export class Sound {
  constructor(world) {
    this.e = new AudioEngine();
    this.level = 0; // 0 menu or waiting, 1 on the way, 2 wild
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
    const { bass, tune, wave, lead, drums } = this.music;
    const bus = this.e.music;
    const [b, m] = [bass[step % bass.length], tune[step % tune.length]];
    if (b) this.e.tone({ freq: midi(b), type: wave, t, dur: 0.4, gain: 0.5, bus });
    if (m) this.e.tone({ freq: midi(m), type: lead, t, dur: 0.26, gain: 0.17, bus, space: 0.4 });
    if (step % 8 === 0) this.e.noise({ filter: 'bandpass', freq: 500, to: 800, q: 0.6, t, dur: 1.1, attack: 0.4, gain: 0.05 + this.level * 0.04, bus });
    if (!this.level) return;
    if (step % 8 === 0) this.e.tone({ freq: 110, to: 48, t, dur: 0.14, gain: 0.45, bus });
    if (step % 8 === 4) this.e.tone({ freq: 760, to: 700, t, dur: 0.05, gain: 0.16, bus }); // a wood block
    if ((drums || this.level > 1) && [3, 6, 11, 14].includes(step % 16)) this.e.tone({ freq: 240, to: 160, t, dur: 0.1, gain: 0.25, bus });
    if (this.level > 1 && step % 2 === 0) this.e.noise({ filter: 'highpass', freq: 7000, t, dur: 0.04, gain: 0.1, bus });
  }

  #notes(list, gap, opts) {
    list.forEach((n, i) => this.e.tone({ freq: midi(n), t: this.e.ctx.currentTime + i * gap, dur: 0.3, gain: 0.3, space: 0.3, ...opts }));
  }
  ready() { this.#notes([67, 74], 0.09); }
  step() { this.e.noise({ filter: 'bandpass', freq: 700, to: 1500, dur: 0.16, gain: 0.16 }); }
  duckling() {
    const now = this.e.ctx.currentTime;
    for (const t of [0, 0.13]) this.e.tone({ freq: 620 + Math.random() * 60, to: 420, type: 'sawtooth', t: now + t, dur: 0.09, gain: 0.12 });
    this.#notes([79, 86], 0.07, { gain: 0.2 });
  }
  heart() { this.#notes([72, 76, 79, 84], 0.06); }
  warn() { this.#notes([55, 50], 0.13, { type: 'triangle', dur: 0.2, gain: 0.32 }); } // down, as the player should go
  under() { this.e.noise({ filter: 'bandpass', freq: 2200, to: 500, dur: 0.35, gain: 0.3 }), this.#notes([74, 79], 0.08, { gain: 0.18 }); }
  bump() {
    this.e.tone({ freq: 130, to: 60, type: 'triangle', dur: 0.25, gain: 0.55 });
    this.e.tone({ freq: 260, to: 520, t: this.e.ctx.currentTime + 0.08, dur: 0.25, gain: 0.2 });
    this.e.noise({ freq: 1400, to: 300, dur: 0.4, gain: 0.35 });
  }
  bonk() { this.e.tone({ freq: 420, to: 180, type: 'triangle', dur: 0.18, gain: 0.5 }), this.e.noise({ filter: 'highpass', freq: 3000, dur: 0.4, gain: 0.2 }); }
  friend() { this.#notes([72, 79, 76, 84], 0.08, { type: 'triangle', dur: 0.16, gain: 0.24 }); }
  home() { this.#notes([67, 71, 74, 79, 83], 0.09); }
  wrong() { this.#notes([64, 60], 0.15, { type: 'triangle', gain: 0.25 }); }
  won() { this.#notes([67, 71, 74, 79, 83, 86, 91], 0.12); }
  lost() { this.#notes([67, 72, 71, 74], 0.16); }
}
