import { AudioEngine, Sequencer, midi } from '../../../shared/audio/audio-engine.js';

const LADDER = [72, 74, 76, 79, 81, 84]; // notes for things caught one after another

/** Plucked music over the soft hum of a little engine. */
export class Sound {
  constructor(world) {
    this.e = new AudioEngine();
    this.level = 0; // 0 menu or resting, 1 flying, 2 wild
    this.engine = 0; // 0 off, 1 flying
    this.row = 0;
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
    if (b) this.e.tone({ freq: midi(b), type: wave, t, dur: 0.3, gain: 0.5, bus });
    if (m) this.e.tone({ freq: midi(m), type: lead, t, dur: 0.22, gain: 0.18, bus, space: 0.35 }), this.e.tone({ freq: midi(m + 12), t, dur: 0.07, gain: 0.05, bus });
    if (this.engine && step % 2 === 0) this.e.tone({ freq: 62 + this.engine * 14, type: 'triangle', t, dur: 0.24, attack: 0.05, gain: 0.13, bus: this.e.sfx });
    if (!this.level) return;
    if (step % 8 === 0) this.e.tone({ freq: 105, to: 48, t, dur: 0.13, gain: 0.42, bus });
    if (step % 8 === 4) this.e.noise({ filter: 'bandpass', freq: 1900, q: 1.2, t, dur: 0.07, gain: 0.2, bus });
    if ((drums || this.level > 1) && step % 2) this.e.noise({ filter: 'highpass', freq: 7500, t, dur: 0.03, gain: 0.09, bus });
    if (this.level > 1 && [6, 11, 14].includes(step % 16)) this.e.tone({ freq: 210, to: 150, t, dur: 0.09, gain: 0.24, bus });
  }

  #notes(list, gap, opts) {
    list.forEach((n, i) => this.e.tone({ freq: midi(n), t: this.e.ctx.currentTime + i * gap, dur: 0.3, gain: 0.28, space: 0.3, ...opts }));
  }
  #whoosh(from, to, dur, gain = 0.28) { this.e.noise({ filter: 'bandpass', freq: from, to, dur, gain, attack: dur * 0.3 }); }
  ready() { this.#notes([69, 76], 0.09); }
  takeoff() { this.#whoosh(250, 1800, 1.8, 0.35), this.e.tone({ freq: 70, to: 190, type: 'triangle', dur: 1.8, attack: 0.2, gain: 0.3 }), this.#notes([67, 72, 76, 79], 0.16); }
  hoop() { const n = LADDER[this.row++ % LADDER.length]; this.#notes([n, n + 7, n + 12], 0.06), this.#whoosh(900, 2600, 0.25, 0.16); }
  star() { this.#notes([LADDER[this.row++ % LADDER.length] + 7], 0, { dur: 0.18, gain: 0.2, type: 'triangle' }); }
  miss() { this.row = 0; }
  heart() { this.#notes([72, 76, 79, 84], 0.06); }
  past() { this.#whoosh(500, 1700, 0.3, 0.2), this.#notes([79], 0, { gain: 0.13 }); }
  rest() { this.row = 0, this.#notes([79, 76, 72], 0.16, { gain: 0.18, dur: 0.5 }); }
  ask() { this.#notes([67, 72, 79], 0.1, { type: 'triangle', gain: 0.22 }); }
  spin() { this.#whoosh(400, 3000, 0.8, 0.34), this.e.tone({ freq: 330, to: 990, dur: 0.7, gain: 0.14 }); }
  trick() { this.spin(), this.#notes([72, 76, 79, 84, 88], 0.11); }
  bump() {
    this.row = 0;
    this.e.tone({ freq: 150, to: 60, type: 'triangle', dur: 0.25, gain: 0.55 });
    this.e.tone({ freq: 240, to: 480, t: this.e.ctx.currentTime + 0.1, dur: 0.22, gain: 0.18 });
    this.e.noise({ freq: 900, to: 250, dur: 0.3, gain: 0.3 });
  }
  land() { this.#notes([76, 72, 69, 67], 0.15, { gain: 0.2 }); }
  touch() { for (const t of [0, 0.16]) this.e.noise({ filter: 'bandpass', freq: 2300, to: 1500, q: 5, t: this.e.ctx.currentTime + t, dur: 0.11, gain: 0.26 }); this.e.tone({ freq: 95, to: 50, type: 'triangle', dur: 0.2, gain: 0.45 }); }
  gear() { this.#whoosh(300, 3200, 0.9, 0.36), this.e.tone({ freq: 110, to: 330, type: 'triangle', dur: 0.9, attack: 0.1, gain: 0.3 }), this.#notes([72, 79, 84], 0.09); }
  honk() { for (const t of [0, 0.17]) this.e.tone({ freq: 370, to: 300, type: 'sawtooth', t: this.e.ctx.currentTime + t, dur: 0.12, gain: 0.07 }); }
  won() { this.#notes([67, 72, 76, 79, 84, 88, 91], 0.12); }
  lost() { this.#notes([72, 71, 69, 72], 0.17); }
}
