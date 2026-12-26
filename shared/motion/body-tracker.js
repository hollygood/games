import { CameraTracker } from './camera-tracker.js';

const NAMES = { nose: 0, shoulderL: 11, shoulderR: 12, wristL: 15, wristR: 16, handL: 19, handR: 20, hipL: 23, hipR: 24, kneeL: 25, kneeR: 26, ankleL: 27, ankleR: 28 };

/**
 * Webcam body tracking for one player.
 *
 *   const tracker = new BodyTracker({ onBody: (body, t) => {} });
 *   await tracker.start();
 *
 * `body` is null when nobody is seen, otherwise a point for each name above: { x, y, sure }.
 * x and y are measured in picture heights, so distances are the same in every direction. x is mirrored.
 * `sure` (0..1) says how likely it is that the point is really in view. `body.aspect` is the picture's width.
 */
export class BodyTracker extends CameraTracker {
  constructor({ onBody, onLost, video }) {
    super({ onLost, video });
    this.onBody = onBody;
    this.stats.framesWithBody = 0;
  }

  spec() {
    return {
      task: 'PoseLandmarker',
      model: 'pose_landmarker_lite.task',
      options: { numPoses: 1, minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4, minTrackingConfidence: 0.4 },
    };
  }

  onResult({ landmarks }, t) {
    const pose = landmarks[0];
    if (!pose) return this.onBody(null, t);
    const aspect = this.video.videoWidth / this.video.videoHeight || 4 / 3;
    const body = { aspect };
    for (const [name, i] of Object.entries(NAMES)) {
      const p = pose[i];
      // The model guesses well a little way past the edge, which matters when a jump leaves the picture.
      const inside = p.x > -0.1 && p.x < 1.1 && p.y > -0.2 && p.y < 1.1;
      body[name] = { x: (1 - p.x) * aspect, y: p.y, sure: inside ? p.visibility ?? 1 : 0 };
    }
    this.stats.framesWithBody++;
    this.onBody(body, t);
  }
}
