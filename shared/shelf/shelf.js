// Choosing a game by hand on the page that lists them all. Without a camera the links work as usual.
import { BodyTracker } from '../motion/body-tracker.js';
import { allowHands, cameraWanted, handsAllowed, rememberCamera } from '../motion/camera-choice.js';
import { BodyHand, HandPointer } from '../motion/hand-pointer.js';

const $ = (id) => document.getElementById(id);
const pointer = new HandPointer();
const hand = new BodyHand();
const TROUBLE = {
  denied: 'The camera is blocked. Click the camera icon in the address bar and allow it, or click a game.',
  missing: 'No camera was found. Click a game instead.',
  busy: 'Another app is using the camera. Close it and try again, or click a game.',
  insecure: 'The camera needs an address that starts with https://. Click a game instead.',
};
const say = (text) => $('coach').textContent !== text && ($('coach').textContent = text);

function onBody(body, t) {
  const points = hand.update(body, t);
  pointer.update(points, t);
  const seen = body && body.shoulderL.sure > 0.3 && body.shoulderR.sure > 0.3;
  $('camera').classList.toggle('seen', !!seen);
  say(points.length ? 'Keep your hand on a game!' : seen ? 'Hold up one hand!' : 'Step back so I can see your shoulders!');
}

const tracker = new BodyTracker({ onBody, onLost: () => turnOff('The camera was disconnected.'), video: $('video') });

function show(on) {
  $('hands').setAttribute('aria-checked', on);
  $('hands').querySelector('b').textContent = on ? 'On' : 'Off';
  document.body.classList.toggle('camera-on', on);
}
async function turnOn() {
  $('hands').disabled = true;
  try {
    await tracker.start((step) => say(step === 'camera' ? 'Choose Allow if your browser asks.' : 'Getting the camera ready...'));
    allowHands(true);
    rememberCamera(true);
    show(true);
    pointer.rest();
  } catch (e) {
    console.error(e);
    turnOff(TROUBLE[e.reason] ?? 'The camera did not start. Try again, or click a game.');
  }
  $('hands').disabled = false;
}
function turnOff(text = '') {
  tracker.stop();
  allowHands(false); // in the games too, until it is switched on here again
  rememberCamera(false);
  pointer.update([], performance.now());
  show(false);
  say(text);
}
$('hands').onclick = () => {
  if (tracker.running) turnOff();
  else turnOn();
};
$('hands').hidden = false;
// Off stays off, also when a game used the camera in between. The next game then asks before it films.
if (cameraWanted() && handsAllowed()) turnOn();
else turnOff();
// The Back button can bring this page back exactly as it was left, without its camera.
addEventListener('pagehide', () => tracker.stop());
addEventListener('pageshow', (e) => e.persisted && location.reload());

// For testers: open the page with ?test to move the hand from the console.
if (new URLSearchParams(location.search).has('test')) window.shelf = { onBody, tracker };
