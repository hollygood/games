import { CameraTracker } from './camera-tracker.js';
import { HandTracks } from './hand-tracks.js';

export { CameraError } from './camera-tracker.js';

const INDEX_TIP = 8;
const WRIST = 0;
const KNUCKLE = 9; // of the middle finger
const LOOK_EVERY = 600; // milliseconds between looks for a second hand
const KEEP_BOTH = 1000; // milliseconds to go on following two hands after one of them was lost

/**
 * Webcam hand tracking, shared by every game in this folder.
 *
 *   const tracker = new HandTracker({ onHands: (hands, t) => {} });
 *   await tracker.start();
 *
 * Each hand is { id, x, y, t }: the index fingertip, 0..1, already mirrored so that
 * moving right moves right on screen. `handSize` is how tall a hand is as a share of the picture's height,
 * which says how low a fingertip can go before the hand leaves the picture. All processing happens on this computer.
 * `filter` changes the smoothing, see OneEuro.
 *
 * With one hand up, a model that may find two searches the whole picture for the other one every time, which
 * takes twice as long and makes the hand lag. So a model for one hand does most of the work, and the model
 * for two takes over for a single picture now and then, and for as long as there really are two.
 */
export class HandTracker extends CameraTracker {
  constructor({ onHands, onLost, maxHands = 2, filter, video }) {
    super({ onLost, video });
    Object.assign(this, { onHands, maxHands, filter });
    this.stats.framesWithHand = 0;
    this.handSize = 0.25;
  }

  spec() {
    return {
      task: 'HandLandmarker',
      model: 'hand_landmarker.task',
      options: {
        numHands: this.maxHands,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.4,
        minTrackingConfidence: 0.4,
      },
    };
  }

  onStart() {
    this.tracks = new HandTracks({ maxHands: this.maxHands, filter: this.filter });
    this.bothUntil = -Infinity;
    this.nextLook = -Infinity;
  }

  async makeModels(make) {
    return this.maxHands > 1 ? [await make({ numHands: 1 }), await make()] : [await make()];
  }

  chooseModel([first, all], t) {
    if (!all || (t >= this.bothUntil && t < this.nextLook)) return first;
    this.nextLook = t + LOOK_EVERY;
    return all;
  }

  onResult({ landmarks }, t) {
    const tips = landmarks.map((hand) => ({ x: 1 - hand[INDEX_TIP].x, y: hand[INDEX_TIP].y }));
    // The palm keeps its length when the fingers bend. It changes slowly, so a swing does not bend the aim.
    const aspect = this.video.videoWidth / this.video.videoHeight || 4 / 3;
    for (const h of landmarks) {
      const size = 1.9 * Math.hypot((h[WRIST].x - h[KNUCKLE].x) * aspect, h[WRIST].y - h[KNUCKLE].y);
      this.handSize += (Math.min(0.6, size) - this.handSize) * 0.04;
    }
    if (tips.length > 1) this.bothUntil = t + KEEP_BOTH;
    const hands = this.tracks.update(tips, t);
    if (hands.length) this.stats.framesWithHand++;
    this.onHands(hands, t);
  }
}
