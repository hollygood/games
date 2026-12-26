// One Euro filter: steady when the hand is still, quick when it moves fast.
const alpha = (cutoff, dt) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));

export class OneEuro {
  /** snap: how much one single step counts as speed. Good for swinging a blade, 0 for pointing steadily. */
  constructor({ minCutoff = 2, beta = 8, dCutoff = 1, snap = 0.5 } = {}) {
    Object.assign(this, { minCutoff, beta, dCutoff, snap });
    this.reset();
  }
  reset() {
    this.value = null;
    this.speed = 0;
    this.time = 0;
  }
  /** x: raw value, t: seconds. Returns the filtered value. */
  filter(x, t) {
    if (this.value === null) {
      this.value = x;
      this.time = t;
      return x;
    }
    const dt = Math.max(1e-3, t - this.time);
    this.time = t;
    const raw = (x - this.value) / dt;
    this.speed += alpha(this.dCutoff, dt) * (raw - this.speed);
    // Use the larger of smoothed and current speed so a sudden swing is not held back.
    const cutoff = this.minCutoff + this.beta * Math.max(Math.abs(this.speed), Math.abs(raw) * this.snap);
    this.value += alpha(cutoff, dt) * (x - this.value);
    return this.value;
  }
}
