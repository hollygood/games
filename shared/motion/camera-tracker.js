const VENDOR = new URL('../vendor/mediapipe/', import.meta.url).href;

/**
 * Opens the webcam and runs a MediaPipe model on every new picture. HandTracker and
 * BodyTracker build on this. All processing happens on this computer.
 *
 * A tracker says which model it needs in `spec()` and handles each result in `onResult(result, t)`.
 */
export class CameraTracker {
  constructor({ onLost = () => {}, video = document.createElement('video') } = {}) {
    Object.assign(this, { onLost, video });
    this.video.muted = true;
    this.video.playsInline = true;
    this.running = false;
    this.delegate = null;
    this.stats = { frames: 0, detectMs: 0 };
    // Nothing is filmed while the player is in another tab or app.
    document.addEventListener('visibilitychange', () => this.#rest());
  }

  /** Called once the camera and model are ready, before the first result. */
  onStart() {}

  /** Creates the models. `make(changes)` creates one from spec(), with other options where given. */
  async makeModels(make) {
    return [await make()];
  }

  /** The model that looks at the next picture. */
  chooseModel(models) {
    return models[0];
  }

  async start(onStep = () => {}) {
    // Browsers only allow the camera on https pages and on this computer's own address.
    if (!window.isSecureContext) throw new CameraError('insecure');
    if (!navigator.mediaDevices?.getUserMedia) throw new CameraError('unsupported');
    onStep('camera');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 }, facingMode: 'user' },
      });
    } catch (e) {
      const why = { NotAllowedError: 'denied', NotFoundError: 'missing', NotReadableError: 'busy' };
      throw new CameraError(why[e.name] ?? 'failed', e);
    }
    try {
      this.stream.getVideoTracks()[0].addEventListener('ended', () => {
        this.stop();
        this.onLost();
      });
      this.video.srcObject = this.stream;
      await this.video.play();
      onStep('model');
      if (!this.models) await this.#loadModel();
    } catch (e) {
      this.stop();
      throw new CameraError('model', e);
    }
    this.#rest();
    this.onStart();
    this.running = true;
    this.#next();
  }

  stop() {
    this.running = false;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
  }

  #rest() {
    this.stream?.getTracks().forEach((t) => (t.enabled = !document.hidden));
  }

  async #loadModel() {
    const vision = await import(VENDOR + 'vision_bundle.js');
    const files = await vision.FilesetResolver.forVisionTasks(VENDOR + 'wasm');
    const { task, model, options } = this.spec();
    let lastError;
    for (const delegate of ['GPU', 'CPU']) {
      const made = [];
      try {
        const models = await this.makeModels(async (changes) => {
          const landmarker = await vision[task].createFromOptions(files, {
            baseOptions: { modelAssetPath: VENDOR + model, delegate },
            runningMode: 'VIDEO',
            ...options,
            ...changes,
          });
          made.push(landmarker);
          // The first detection is slow, so do it while the loading screen is still up.
          landmarker.detectForVideo(this.video, performance.now());
          return landmarker;
        });
        this.models = models;
        this.delegate = delegate;
        return;
      } catch (e) {
        lastError = e;
        for (const m of made) m.close();
      }
    }
    throw lastError;
  }

  #next() {
    if (!this.running) return;
    if (this.video.requestVideoFrameCallback) this.video.requestVideoFrameCallback(() => this.#detect());
    else requestAnimationFrame(() => this.#detect());
  }

  #detect() {
    if (!this.running) return;
    const t = performance.now();
    if (this.video.readyState >= 2 && this.video.currentTime !== this.lastFrame) {
      this.lastFrame = this.video.currentTime;
      const result = this.chooseModel(this.models, t).detectForVideo(this.video, t);
      this.stats.frames++;
      this.stats.detectMs += (performance.now() - t - this.stats.detectMs) * 0.1;
      this.onResult(result, t);
    }
    this.#next();
  }
}

export class CameraError extends Error {
  constructor(reason, cause) {
    super(`Camera: ${reason}`, { cause });
    this.reason = reason;
  }
}
