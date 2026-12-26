import { AudioEngine, Sequencer, midi } from '../../../shared/audio/audio-engine.js';

/** A drum band and a small crowd. Drums fill up while the ball is on its way. */
export class Sound {
  constructor(world) {
    this.e = new AudioEngine();
    this.level = 0; // 0 menu, 1 a gentle match, 2 the cup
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
    const { bass, tune, lead } = this.music;
    const bus = this.e.music;
    const [b, m, s] = [bass[step % bass.length], tune[step % tune.length], step % 16];
    if (b) this.e.tone({ freq: midi(b), type: 'triangle', t, dur: 0.24, gain: 0.55, bus });
    if (m) this.e.tone({ freq: midi(m), type: lead, t, dur: 0.18, gain: lead === 'square' ? 0.07 : 0.17, bus, space: 0.3 });
    if (step % 2 === 0) this.e.noise({ filter: 'highpass', freq: 6500, t, dur: 0.04, gain: s % 4 ? 0.04 : 0.08, bus }); // shaker
    if (!this.level) return;
    if (s % 8 === 0 || s === 11) this.e.tone({ freq: 105, to: 46, t, dur: 0.18, gain: 0.5, bus }); // the big drum
    if ([4, 12].includes(s)) this.e.noise({ filter: 'bandpass', freq: 1500, t, dur: 0.09, gain: 0.2, bus }); // clap
    if (this.level > 1 && [3, 6, 10, 14, 15].includes(s)) this.e.tone({ freq: 330, to: 250, t, dur: 0.07, gain: 0.18, bus });
  }

  #notes(list, gap, opts) {
    list.forEach((n, i) => this.e.tone({ freq: midi(n), t: this.e.ctx.currentTime + i * gap, dur: 0.26, gain: 0.28, space: 0.3, ...opts }));
  }
  #crowd(gain, dur, from, to) { this.e.noise({ filter: 'bandpass', freq: from, to, q: 0.5, dur, attack: 0.12, gain, space: 0.3 }); }
  ready() { this.#notes([67, 74], 0.09); }
  whistle() {
    const now = this.e.ctx.currentTime;
    for (const [at, dur] of [[0, 0.1], [0.14, 0.26]]) for (const f of [2350, 2420]) this.e.tone({ freq: f, t: now + at, dur, attack: 0.02, gain: 0.07 });
  }
  kick() { this.e.tone({ freq: 190, to: 55, type: 'triangle', dur: 0.16, gain: 0.55 }), this.e.noise({ freq: 1800, to: 300, dur: 0.07, gain: 0.3 }); }
  save(by) {
    if (by === 'head') this.e.tone({ freq: 520, to: 260, type: 'triangle', dur: 0.12, gain: 0.45 });
    else this.e.noise({ filter: 'bandpass', freq: 900, to: 400, dur: 0.09, gain: 0.6 }), this.e.tone({ freq: 160, to: 80, dur: 0.12, gain: 0.5 });
    this.#notes([72, 79, 84], 0.06, { gain: 0.18 }), this.#crowd(0.2, 0.9, 700, 1300);
  }
  helped() { this.#notes([67, 72], 0.1, { gain: 0.18 }); }
  goal() { this.e.noise({ filter: 'highpass', freq: 2500, to: 900, dur: 0.25, gain: 0.16 }), this.#notes([62, 58], 0.16, { type: 'triangle', gain: 0.22 }), this.#crowd(0.12, 0.8, 600, 320); }
  wrong() { this.#notes([64, 60], 0.15, { type: 'triangle', gain: 0.22 }); }
  rival() { this.whistle(), this.#notes([60, 67, 72, 76], 0.1, { type: 'triangle' }); }
  won() { this.#notes([67, 71, 74, 79, 78, 79, 83], 0.12), this.#crowd(0.28, 2.4, 600, 1500); }
  lost() { this.#notes([67, 72, 71, 74], 0.16), this.#crowd(0.16, 1.4, 700, 900); }
}
