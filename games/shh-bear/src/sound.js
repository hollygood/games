import { AudioEngine, Sequencer, midi } from '../../../shared/audio/audio-engine.js';

/** The music stops when the bear stirs. That is the warning, so it must be easy to hear. */
export class Sound {
  constructor(world) {
    this.e = new AudioEngine();
    this.quiet = true;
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
    if (this.quiet) return;
    const { bass, tune, wave, lead } = this.music;
    const bus = this.e.music;
    const [b, m] = [bass[step % bass.length], tune[step % tune.length]];
    if (b) this.e.tone({ freq: midi(b), type: wave, t, dur: 0.24, gain: 0.55, bus });
    // The tune rests every other time round, which keeps it sneaky.
    if (m && step % (tune.length * 2) < tune.length) this.e.tone({ freq: midi(m), type: lead, t, dur: 0.2, gain: lead === 'square' ? 0.07 : 0.2, bus, space: 0.4 });
    if (step % 4 === 2) this.e.noise({ filter: 'highpass', freq: 6000, t, dur: 0.04, gain: 0.08, bus });
  }

  #notes(list, gap, opts) {
    list.forEach((n, i) => this.e.tone({ freq: midi(n), t: this.e.ctx.currentTime + i * gap, dur: 0.3, gain: 0.3, space: 0.3, ...opts }));
  }
  ready() { this.#notes([67, 72], 0.09); }
  snore() { this.e.noise({ freq: 160, to: 420, q: 5, dur: 1.1, gain: 0.32, attack: 0.5 }); }
  stir() { this.e.tone({ freq: 110, to: 190, type: 'sawtooth', dur: 0.5, gain: 0.16, attack: 0.1 }); }
  awake() { this.#notes([79, 79], 0.11, { type: 'square', dur: 0.1, gain: 0.14 }); }
  posed() { this.#notes([76, 83], 0.07, { dur: 0.15, gain: 0.2 }); }
  safe() { this.#notes([72, 76], 0.1); }
  fooled() { this.e.tone({ freq: 240, to: 120, dur: 0.45, gain: 0.25 }); }
  caught() { this.e.tone({ freq: 190, to: 70, type: 'sawtooth', dur: 0.7, gain: 0.3, attack: 0.03 }); }
  honey() { this.#notes([67, 71, 74, 79], 0.09); }
  won() { this.#notes([67, 71, 74, 79, 83, 86, 91], 0.12); }
  lost() { this.#notes([67, 71, 74, 79], 0.16); }
}
