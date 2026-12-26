import { AudioEngine, Sequencer, midi } from '../../../shared/audio/audio-engine.js';

/** A new instrument joins for every part of the body that fits, so the shape can be heard coming together. */
export class Sound {
  constructor(world) {
    this.e = new AudioEngine();
    this.level = 0; // 0 menu, 1 play, 2 the shape fits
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
    if (b) this.e.tone({ freq: midi(b), type: wave, t, dur: 0.28, gain: 0.5, bus });
    if (m && (this.level > 0 || step % 64 < 32)) this.e.tone({ freq: midi(m), type: lead, t, dur: 0.22, gain: lead === 'square' ? 0.06 : 0.18, bus, space: 0.35 });
    if (!this.level) return;
    if (step % 8 === 4) this.e.noise({ filter: 'bandpass', freq: 1800, t, dur: 0.09, gain: 0.2, bus });
    if (step % 8 === 0) this.e.tone({ freq: 120, to: 45, t, dur: 0.14, gain: 0.5, bus });
    if (drums && [3, 6, 11, 14].includes(step % 16)) this.e.tone({ freq: 260, to: 170, t, dur: 0.1, gain: 0.25, bus });
    if (this.level > 1 && step % 2 === 0) this.e.noise({ filter: 'highpass', freq: 7000, t, dur: 0.04, gain: 0.12, bus });
  }

  #notes(list, gap, opts) {
    list.forEach((n, i) => this.e.tone({ freq: midi(n), t: this.e.ctx.currentTime + i * gap, dur: 0.3, gain: 0.3, space: 0.3, ...opts }));
  }
  ready() { this.#notes([67, 72], 0.09); }
  wall() { this.e.noise({ freq: 120, to: 340, q: 2, dur: 0.9, gain: 0.3, attack: 0.3 }); }
  cover() { this.e.tone({ freq: 520, to: 130, type: 'triangle', dur: 0.25, gain: 0.35 }); }
  part(n) { this.#notes([72 + n * 4], 0, { type: 'triangle', dur: 0.14, gain: 0.22 }); }
  fits() { this.#notes([79, 84, 88], 0.05, { dur: 0.16, gain: 0.22 }); }
  through() {
    this.e.tone({ freq: 180, to: 900, dur: 0.22, gain: 0.35 }); // a cork leaving a bottle
    this.e.noise({ filter: 'bandpass', freq: 900, to: 3200, t: this.e.ctx.currentTime + 0.16, dur: 0.35, gain: 0.25 });
    this.#notes([72, 76, 79, 84], 0.07);
  }
  splat() {
    this.e.noise({ freq: 900, to: 150, dur: 0.3, gain: 0.6 });
    this.e.tone({ freq: 160, to: 55, type: 'triangle', dur: 0.4, gain: 0.5 });
    this.e.tone({ freq: 300, to: 620, t: this.e.ctx.currentTime + 0.95, dur: 0.35, gain: 0.25 }); // peeling off
  }
  won() { this.#notes([67, 72, 76, 79, 84, 88, 91], 0.12); }
  lost() { this.#notes([67, 72, 76, 79], 0.16); }
}
