/** Small synthesiser shared by every game. No audio files are needed. */
export const midi = (n) => 440 * 2 ** ((n - 69) / 12);

export class AudioEngine {
  constructor(ctx = new AudioContext({ latencyHint: 'interactive' })) {
    this.ctx = ctx;
    this.#stayAwake();
    const limiter = new DynamicsCompressorNode(ctx, { threshold: -10, ratio: 8, attack: 0.003, release: 0.15 });
    this.master = new GainNode(ctx, { gain: 1.8 });
    // Rounds off the rare peak that slips past the limiter instead of letting it crackle.
    const curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh(((i - 1024) / 1024) * 2) * 0.95);
    const soften = new WaveShaperNode(ctx, { curve });
    this.master.connect(limiter).connect(new GainNode(ctx, { gain: 0.5 })).connect(soften).connect(ctx.destination);
    this.music = new GainNode(ctx, { gain: 0.36 });
    this.sfx = new GainNode(ctx, { gain: 1.9 });
    this.music.connect(this.master);
    this.sfx.connect(this.master);

    this.noiseBuffer = new AudioBuffer({ length: ctx.sampleRate * 2, sampleRate: ctx.sampleRate });
    const d = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    this.space = new ConvolverNode(ctx, { buffer: this.#room(1.4) });
    this.space.connect(new GainNode(ctx, { gain: 0.35 })).connect(this.master);
  }

  /** Browsers stop sound for many reasons: no click yet, a phone call, a locked screen, a camera starting. */
  #stayAwake() {
    // Without this, an iPhone or iPad with its silent switch on plays nothing.
    if (globalThis.navigator?.audioSession) navigator.audioSession.type = 'playback';
    if (!globalThis.document) return;
    for (const type of ['pointerup', 'touchend', 'click', 'keydown', 'visibilitychange']) document.addEventListener(type, () => this.wake(), true);
    this.ctx.addEventListener?.('statechange', () => this.wake());
  }

  /** Starts the sound again if the browser stopped it. Never waits, because some browsers never answer. */
  wake() {
    if (!document.hidden && this.ctx.state !== 'running' && this.ctx.state !== 'closed') this.ctx.resume().catch(() => {});
  }

  #room(seconds) {
    const { sampleRate } = this.ctx;
    const buf = new AudioBuffer({ numberOfChannels: 2, length: sampleRate * seconds, sampleRate });
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    }
    return buf;
  }

  setLevel(bus, on, level) {
    this[bus].gain.setTargetAtTime(on ? level : 0, this.ctx.currentTime, 0.04);
  }

  #out(node, { t, dur, gain, attack, bus, pan, space }) {
    const env = new GainNode(this.ctx, { gain: 0 });
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(gain, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.01));
    const p = new StereoPannerNode(this.ctx, { pan });
    node.connect(env).connect(p).connect(bus);
    if (space) env.connect(new GainNode(this.ctx, { gain: space })).connect(this.space);
  }

  tone({ freq, to = freq, type = 'sine', t = this.ctx.currentTime, dur = 0.3, gain = 0.3, attack = 0.004, bus = this.sfx, pan = 0, space = 0, glide = dur }) {
    const o = new OscillatorNode(this.ctx, { type, frequency: freq });
    o.frequency.setValueAtTime(freq, t);
    if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + glide);
    this.#out(o, { t, dur, gain, attack, bus, pan, space });
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  noise({ filter = 'lowpass', freq = 1000, to = freq, q = 0.8, t = this.ctx.currentTime, dur = 0.2, gain = 0.3, attack = 0.003, bus = this.sfx, pan = 0, space = 0 }) {
    const s = new AudioBufferSourceNode(this.ctx, { buffer: this.noiseBuffer, loop: true });
    const f = new BiquadFilterNode(this.ctx, { type: filter, frequency: freq, Q: q });
    f.frequency.setValueAtTime(freq, t);
    if (to !== freq) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    s.connect(f);
    this.#out(f, { t, dur, gain, attack, bus, pan, space });
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
  }
}

/** Calls play(step, time) ahead of time for a steady beat. Steps are sixteenth notes. */
export class Sequencer {
  constructor(ctx, bpm, play) {
    Object.assign(this, { ctx, play, stepLength: 60 / bpm / 4, step: 0, timer: null });
  }
  start() {
    if (this.timer) return;
    this.nextTime = this.ctx.currentTime + 0.05;
    this.timer = setInterval(() => this.#fill(), 25);
  }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }
  #fill() {
    const now = this.ctx.currentTime;
    if (this.nextTime < now - 0.2) this.nextTime = now + 0.05; // the tab was asleep
    while (this.nextTime < now + 0.15) {
      this.play(this.step++, this.nextTime);
      this.nextTime += this.stepLength;
    }
  }
}
