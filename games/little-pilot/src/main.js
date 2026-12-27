import { BodyTracker } from '../../../shared/motion/body-tracker.js';
import { cameraWanted, handsAllowed, rememberCamera } from '../../../shared/motion/camera-choice.js';
import { BodyHand, HandPointer } from '../../../shared/motion/hand-pointer.js';
import { PoseSign, WIDE, drawArrow, drawBadge, drawBurst, drawConfetti, drawGround, drawPlace, drawPlane, drawShadow, drawThings, drawTrail, drawWind, eyeFor, makeSet } from './art.js';
import { Flight, LEAD, MODES } from './flight.js';
import { Sound } from './sound.js';
import { TILTS, Wings } from './wings.js';
import { WORLDS, anotherWorld, worldById } from './worlds.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const ctx = canvas.getContext('2d', { alpha: false });
const place = document.createElement('canvas'); // sky and hills, a little bigger than the window because the picture tilts
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const EXTRA = 170;

// ---------- Saved choices ----------
const STORE = 'little-pilot';
const saved = { music: true, sfx: true, input: 'body', size: 'normal', world: 'surprise', best: {} };
try {
  Object.assign(saved, JSON.parse(localStorage.getItem(STORE)));
} catch {
  // Private windows can refuse storage. The game still works, it just forgets.
}
if (!TILTS[saved.size]) saved.size = 'normal';
if (!worldById(saved.world)) saved.world = 'surprise';
const save = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify(saved));
  } catch {}
};

let scene = 'menu'; // menu, setup, playing, paused, over
let modeId = 'hoops';
let world = null;
let set = null; // this place's pictures
let game = null;
let sound = null;
let tracker = null;
let attempt = 0; // goes up when a camera start is no longer wanted
let afterCamera = null;
let autoPaused = false;
const wings = new Wings();
wings.size = saved.size;
const hand = new BodyHand();
const pointer = new HandPointer({ onPress: () => sound?.ready() });
let body = null; // the last picture's points
let seen = null; // what the player's arms do
let lastSeen = 0;
let seenSince = null;
let setupSince = 0;
const keys = { left: false, right: false, to: null, up: false, act: 0, low: false }; // playing without a camera
let clock = 0;
let ran = 0; // how far the ground has run by in the menu
let roll = 0;
let trail = [];
let bumped = 9; // seconds since a bump
let burst = { t: 9, x: 0, y: 0, colors: [] };
let cheer = { text: '', look: '', left: 0 };
let overSince = 0;
let honked = 0;
const sign = new PoseSign();
let eye = eyeFor({});
let k = 1;
let view;

const watching = () => !!tracker?.running;

function resize() {
  const { innerWidth: w, innerHeight: h } = window;
  const fitted = Math.min(w / 1060, h / 900);
  const dpr = Math.min(devicePixelRatio || 1, Math.sqrt(2.4e6 / (w * h)));
  const spare = h / fitted - 900; // tall windows get more sky and more ground
  view = { left: -w / fitted / 2, right: w / fitted / 2, top: -spare * 0.6, bottom: 900 + spare * 0.4 };
  k = fitted * dpr;
  [canvas.width, canvas.height] = [Math.round(w * dpr), Math.round(h * dpr)];
  paintPlace();
}
function paintPlace() {
  if (!world) return;
  [place.width, place.height] = [Math.round((view.right - view.left + EXTRA * 2) * k), Math.round((400 - view.top + EXTRA) * k)];
  const g = place.getContext('2d');
  g.setTransform(k, 0, 0, k, (EXTRA - view.left) * k, (EXTRA - view.top) * k);
  drawPlace(g, view, world);
}

// ---------- Places ----------
const sets = {};
function enter(next) {
  world = next;
  set = sets[world.id] ??= makeSet(world);
  sound?.setWorld(world);
  paintPlace();
}
const nextWorld = () => enter(worldById(saved.world) ?? anotherWorld(world));

function buildWorlds() {
  const choice = (id, name, paint) => {
    const [b, picture, text] = ['button', 'canvas', 'span'].map((tag) => document.createElement(tag));
    [picture.width, picture.height] = [200, 160];
    paint(picture.getContext('2d'));
    text.textContent = name;
    b.dataset.world = id;
    b.append(picture, text);
    b.onclick = () => {
      saved.world = id;
      save();
      settings();
      nextWorld();
    };
    return b;
  };
  $('worlds').replaceChildren(
    choice('surprise', 'Surprise', (g) => {
      WORLDS.forEach((w, i) => {
        g.fillStyle = [w.patch[0], w.patch[1], w.patch[2], w.patch[3]][i];
        g.fillRect((i % 2) * 100, i < 2 ? 0 : 80, 100, 80);
      });
      g.font = '900 140px Grandstander, sans-serif';
      g.textAlign = 'center';
      g.lineWidth = 22, (g.lineJoin = 'round'), (g.strokeStyle = '#3a2140'), g.strokeText('?', 100, 134);
      g.fillStyle = '#fffaf0', g.fillText('?', 100, 134);
    }),
    ...WORLDS.map((w) => choice(w.id, w.place, (g) => drawBadge(g, w, 200, 160))),
  );
}

// ---------- Scenes ----------
function setScene(next) {
  scene = next;
  document.body.dataset.scene = next;
  document.body.classList.toggle('choosing', !watching());
  document.activeElement?.blur?.();
  pointer.rest();
}
const COLORS = { hoops: '#8fe08a', goose: '#ffd44a', peaks: '#ff9d94' };
function showMenu() {
  attempt++;
  if (!world || game) nextWorld();
  game = null;
  trail = [];
  setScene('menu');
  $('how').textContent = saved.input !== 'body'
    ? 'Click a flight. Steer with the arrow keys, or point where to fly.'
    : !handsAllowed()
      ? 'Click a flight, then step back!'
      : watching()
        ? 'Hold up one hand. Keep it on a flight to start!'
        : 'Click a flight and step back! The camera picture stays on this device.';
  $('modes').replaceChildren(
    ...Object.entries(MODES).map(([id, m]) => {
      const [b, name, blurb, best] = ['button', 'b', 'span', 'i'].map((tag) => document.createElement(tag));
      const top = saved.best[id];
      name.textContent = m.name;
      blurb.textContent = m.blurb;
      best.textContent = !top ? '' : id === 'peaks' ? `Best ${top}` : '\u2605'.repeat(top);
      if (top && id !== 'peaks') best.setAttribute('aria-label', `Best ${top} of 3 stars`);
      b.style.setProperty('--c', COLORS[id]);
      b.append(name, blurb, best);
      b.onclick = () => begin(id);
      return b;
    }),
  );
}
function begin(id) {
  modeId = id;
  openSound();
  if (watching() || saved.input === 'keys') newGame();
  else openCamera(newGame);
}
function newGame() {
  if (game) nextWorld(); // the first flight is over the place the menu shows
  game = new Flight(modeId);
  Object.assign(keys, { left: false, right: false, to: null, up: false, act: 0, low: false });
  [bumped, burst.t, cheer, trail, roll] = [9, 9, { text: '', look: '', left: 0 }, [], 0];
  setScene('playing');
  showScore();
}
function showScore() {
  const { hearts, mode, done } = game;
  const total = mode.hearts === Infinity ? 0 : mode.hearts;
  $('count').textContent = `${done} / ${mode.goal}`;
  $('count').setAttribute('aria-label', `${done} of ${mode.goal}`);
  $('hearts').replaceChildren(
    ...Array.from({ length: total }, (_, i) => {
      const s = document.createElement('span');
      s.className = i < hearts ? 'heart' : 'heart lost';
      return s;
    }),
  );
  $('hearts').setAttribute('aria-label', total ? `${hearts} hearts left` : '');
}
function finish(won) {
  const { done, stars, mode, spins } = game;
  const wild = modeId === 'peaks';
  const result = wild ? done : stars;
  const best = result > (saved.best[modeId] ?? 0);
  if (best) {
    saved.best[modeId] = result;
    save();
  }
  setScene('over');
  overSince = clock;
  $('overTitle').textContent = won ? 'Happy landing!' : best ? 'New best!' : done > 5 ? 'Super flying!' : 'Bump! Try again?';
  const rolls = spins ? ` and did ${spins === 1 ? 'a spin' : `${spins} spins`}` : '';
  $('overStats').textContent = {
    hoops: `${world.name} flew through ${done} of ${mode.goal} hoops${rolls}!`,
    goose: `${world.name} caught ${done} of ${mode.goal} stars${rolls}!`,
    peaks: `${world.name} got past ${done} mountains and balloons.${best || won || !done ? '' : ` Your best is ${saved.best.peaks ?? 0}.`}`,
  }[modeId];
  const row = wild ? 0 : 3;
  $('stars').replaceChildren(
    ...Array.from({ length: row }, (_, i) => {
      const s = document.createElement('span');
      s.className = i < stars ? 'star' : 'star none';
      return s;
    }),
  );
  $('stars').setAttribute('aria-label', row ? `${stars} of 3 stars` : '');
}
function pause(auto = false) {
  if (scene !== 'playing') return;
  autoPaused = auto;
  setScene('paused');
  $('pauseTitle').textContent = auto ? 'Where did you go?' : 'Paused';
  $('pauseText').textContent = auto ? 'Step back in front of the camera.' : 'The plane is waiting.';
}
function resume() {
  game.settle();
  trail = [];
  Object.assign(keys, { left: false, right: false, to: null, up: false });
  setScene('playing');
}

// ---------- Camera ----------
function onBody(raw, t) {
  body = raw;
  seen = wings.update(raw, t);
  if (seen && raw) {
    lastSeen = t;
    seenSince ??= t;
  } else if (t - lastSeen > 700) seenSince = null;
  drawPreview();
  const text = !seen ? 'I cannot see you' : scene !== 'playing' ? 'I see you' : seen.up ? 'Arms up' : seen.low ? 'Arms down' : seen.tilt < -0.1 ? 'Left' : seen.tilt > 0.1 ? 'Right' : 'Level';
  if ($('cameraText').textContent !== text) $('cameraText').textContent = text;
  if (scene === 'setup' && !$('setup').classList.contains('trouble')) coach(t);
  // While flying, both arms are wings. Only one hand up with the other hanging is a pointer, and it only shows on a button.
  const flying = scene === 'playing' || scene === 'setup';
  const points = hand.update(body, t);
  pointer.update(flying && !seen?.point ? [] : points, t, { quiet: flying });
}

const dots = $('dots').getContext('2d');
function drawPreview() {
  const { width: w, height: h } = $('dots');
  dots.clearRect(0, 0, w, h);
  $('camera').classList.toggle('seen', !!seen);
  if (!seen || !body) return;
  const at = (p) => [(p.x / body.aspect) * w, p.y * h];
  dots.lineCap = dots.lineJoin = 'round';
  const bones = (list, color, width) => {
    dots.strokeStyle = color, (dots.lineWidth = width);
    for (const names of list) {
      dots.beginPath();
      for (const p of names.map((n) => body[n])) if (p.sure > 0.35) dots.lineTo(...at(p));
      dots.stroke();
    }
  };
  bones([['shoulderL', 'hipL', 'hipR', 'shoulderR']], '#fffaf0', 7);
  bones([['wristL', 'shoulderL', 'shoulderR', 'wristR']], '#3a2140', 24);
  bones([['wristL', 'shoulderL', 'shoulderR', 'wristR']], seen.out ? '#ffd44a' : '#ff9d94', 15);
  if (!hand.reach || !hand.side || scene === 'playing' || scene === 'setup') return;
  // The hand moves the pointer over the whole screen from inside this box.
  const { left, right, top, bottom } = hand.reach;
  const [[x, y], [x2, y2]] = [at({ x: left, y: top }), at({ x: right, y: bottom })];
  dots.strokeStyle = '#ffffff';
  dots.lineWidth = 5;
  dots.strokeRect(x, y, x2 - x, y2 - y);
}
/** Helps the player to a good place. Small rooms never pass every check, so after a while good is good enough. */
function coach(t) {
  const waited = seenSince === null ? 0 : t - seenSince;
  const patient = waited < 9000;
  if (!seen) return guide('Step in front of the camera', 'Make sure nothing is in reach of your arms.');
  if (patient && seen.big > 0.34) return guide('Take a big step back', 'Both of your wings have to fit in the picture.');
  if (patient && (seen.middle < 0.36 || seen.middle > 0.64)) return guide(seen.middle < 0.5 ? 'Step to the right' : 'Step to the left', 'Stand in the middle of the picture.');
  if (waited < 14000 && !(seen.out && (seen.both || !patient))) return guide('Arms out like wings!', 'Hold them out to both sides.');
  guide('Great wings!', 'Tilt them to steer. Off we go!');
  setupSince ||= t;
  if (t - setupSince < 1300) return;
  sound?.ready();
  afterCamera();
}
function guide(title, text) {
  if (title !== 'Great wings!') setupSince = 0;
  if ($('setupTitle').textContent !== title) $('setupTitle').textContent = title;
  if ($('setupText').textContent !== text) $('setupText').textContent = text;
}
const TROUBLE = {
  denied: 'The camera is blocked. Click the camera icon in the address bar, allow it, then try again.',
  insecure: 'The camera only works on a secure page. Open this address with https:// at the start, or play without the camera.',
  unsupported: 'This browser cannot use the camera here. Open the page in Chrome or Safari, or play without the camera.',
  missing: 'No camera was found. Plug one in and try again, or play without the camera.',
  busy: 'Another app is using the camera. Close it and try again, or play without the camera.',
};
async function openCamera(then) {
  afterCamera = then;
  const mine = ++attempt;
  setScene('setup');
  $('setup').classList.remove('trouble');
  guide('Starting the camera', 'Choose Allow if your browser asks.');
  wings.reset();
  seenSince = null;
  tracker ??= new BodyTracker({ onBody, onLost: cameraLost, video: $('video') });
  try {
    await tracker.start((step) => {
      if (mine !== attempt || step !== 'model') return;
      guide('Starting the camera', 'Getting ready to see you. The first time takes a moment.');
      const { videoWidth: w, videoHeight: h } = $('video');
      if (w && h) {
        $('dots').height = Math.round((480 * h) / w);
        $('camera').style.aspectRatio = `${w} / ${h}`;
      }
      document.body.classList.add('camera-on');
    });
    if (mine !== attempt) return closeCamera();
    lastSeen = performance.now();
    rememberCamera(true);
    if (then === showMenu) showMenu();
  } catch (e) {
    console.error(e);
    if (mine !== attempt) return;
    rememberCamera(false);
    closeCamera();
    $('setup').classList.add('trouble');
    guide('No camera yet', TROUBLE[e.reason] ?? 'The camera did not start. Try again, or play without the camera.');
  }
}
function closeCamera() {
  tracker?.stop();
  seen = body = null;
  pointer.update([], performance.now());
  document.body.classList.remove('camera-on');
}
function cameraLost() {
  closeCamera();
  pause();
  if (scene === 'setup') {
    $('setup').classList.add('trouble');
    guide('No camera yet', 'The camera stopped. Try again, or play without the camera.');
  } else if (scene === 'paused') {
    autoPaused = false;
    $('pauseText').textContent = 'The camera stopped. Turn it on below, or carry on with the arrow keys or by pointing.';
  } else if (scene === 'menu') showMenu();
}

// ---------- Buttons and keys ----------
function openSound() {
  try {
    if (!sound) {
      sound = new Sound(world);
      sound.e.ctx.addEventListener('statechange', settings);
    }
    settings();
    sound.e.wake();
    sound.sequencer.start();
  } catch (e) {
    console.warn('Playing without sound', e);
  }
}
function settings() {
  sound?.e.setLevel('music', saved.music, 0.36);
  sound?.e.setLevel('sfx', saved.sfx, 1.9);
  const waiting = sound && sound.e.ctx.state !== 'running'; // browsers want one real click or tap, a hand is not enough
  for (const [id, name] of [['music', 'Music'], ['sfx', 'Sounds']]) {
    $(id).textContent = `${name}: ${!saved[id] ? 'off' : waiting ? 'click to start' : 'on'}`;
    $(id).classList.toggle('off', !saved[id]);
  }
  $('tilt').textContent = `Tilt: ${saved.size}`;
  for (const b of $('worlds').children) b.setAttribute('aria-pressed', b.dataset.world === saved.world);
}
function toggle(name) {
  if (saved[name] && sound && sound.e.ctx.state !== 'running') return; // this click starts the sound instead
  saved[name] = !saved[name];
  save();
  settings();
}
function useInput(input) {
  saved.input = input;
  save();
  if (input === 'body') return;
  attempt++;
  rememberCamera(false);
  closeCamera();
}
$('music').onclick = () => toggle('music');
$('sfx').onclick = () => toggle('sfx');
$('tilt').onclick = () => {
  const names = Object.keys(TILTS);
  saved.size = wings.size = names[(names.indexOf(saved.size) + 1) % names.length];
  save();
  settings();
};
$('cameraOff').onclick = () => {
  autoPaused = false;
  useInput('keys');
  if (scene === 'menu') showMenu();
  else {
    $('pauseTitle').textContent = 'Paused';
    $('pauseText').textContent = 'The camera is off. Carry on with the arrow keys, or point where to fly.';
  }
};
$('cameraOn').onclick = () => {
  openSound();
  useInput('body');
  openCamera(scene === 'paused' ? resume : showMenu);
};
$('setupRetry').onclick = () => openCamera(afterCamera);
$('setupKeys').onclick = () => {
  useInput('keys');
  afterCamera();
};
$('setupBack').onclick = $('quit').onclick = $('toMenu').onclick = showMenu;
$('pause').onclick = () => pause();
$('resume').onclick = resume;
$('again').onclick = newGame;

/** The one thing to do with a key or a tap: take off, spin or land, whichever fits now. */
function act() {
  if (scene !== 'playing') return;
  if (game.phase === 'land') keys.low = true;
  else keys.act = clock + 0.3;
}
$('act').onpointerdown = act;
// Point where the plane should fly.
const point = (e) => {
  if (scene !== 'playing' || watching()) return;
  const x = view.left + (e.clientX / innerWidth) * (view.right - view.left);
  keys.to = Math.max(-1, Math.min(1, (x + eye.x) / WIDE));
};
canvas.onpointerdown = point;
canvas.onpointermove = (e) => e.buttons && point(e);
addEventListener('blur', () => Object.assign(keys, { left: false, right: false }));
const SIDES = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
addEventListener('keydown', (e) => {
  const n = '123'.includes(e.key) ? e.key - 1 : -1;
  if (scene === 'menu' && n >= 0) begin(Object.keys(MODES)[n]);
  else if (e.key === 'm') toggle('music');
  else if ((e.key === 'Escape' || e.key === 'p') && !e.repeat) scene === 'paused' ? resume() : pause();
  else if (scene === 'playing') {
    if (SIDES[e.key]) (keys[SIDES[e.key]] = true), (keys.to = null);
    else if (['ArrowUp', 'ArrowDown', ' ', 'w', 's'].includes(e.key)) e.preventDefault(), e.repeat || act();
  }
});
addEventListener('keyup', (e) => SIDES[e.key] && (keys[SIDES[e.key]] = false));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return sound?.sequencer.start();
  pause();
  sound?.sequencer.stop();
});

// ---------- Loop ----------
const CHEERS = {
  hoop: ['Hooray!', 'Right through!', 'Wheee!', 'Great flying!'], trick: ['What a spin!', 'Wow!'], spin: ['Wheee!'], heart: ['A heart!'],
  bump: ['Bonk!', 'Boing!'], touch: ['Touchdown!'], past: ['Zoom!', 'Phew!'], takeoff: ['Take off!'], gear: ['Faster!', 'Turbo!', 'Super turbo!'],
};
const LASTS = { takeoff: 2.4, touch: 3, trick: 1.3, past: 0.5, gear: 1.1 };
function say(event) {
  const list = CHEERS[event];
  if (!list) return;
  const pick = event === 'gear' ? game.gear - 1 : Math.floor(Math.random() * list.length);
  cheer = { text: list[pick], look: event === 'bump' ? 'oops' : 'good', left: LASTS[event] ?? 0.9 };
}
/** What the player does with a key, mouse or finger, in the same form as with arms. */
function byHand() {
  const tilt = keys.to === null ? keys.right - keys.left : Math.max(-1, Math.min(1, (keys.to - game.x - game.vx * 0.12) * 4));
  const now = clock < keys.act;
  return { tilt, out: now, up: now && game.phase === 'fly', low: keys.low };
}

function update(dt, t) {
  clock += dt;
  bumped += dt;
  burst.t += dt;
  cheer.left -= dt;
  if (watching() && scene === 'playing' && t - lastSeen > 2000) pause(true);
  if (scene === 'paused' && autoPaused && seenSince !== null && t - seenSince > 1000) resume();
  const resting = game?.next?.kind === 'rest' && game.next.begun;
  if (sound) {
    sound.level = scene !== 'playing' || game.phase !== 'fly' || resting ? 0 : modeId === 'peaks' ? 2 : 1;
    sound.engine = scene === 'playing' ? 0.3 + game.speed / 3 : 0;
  }
  if (scene === 'menu' || scene === 'setup') ran += dt * 1.4;
  let tilt = calm ? 0 : Math.sin(clock * 0.8) * 0.3;
  if (scene === 'setup' && seen) tilt = seen.tilt;
  if (scene === 'playing') tilt = play(dt);
  else if (scene === 'paused' || scene === 'over') tilt = 0;
  // The plane shows what the arms do at once, so the player feels it is theirs.
  roll += (tilt * 0.62 - roll) * (1 - Math.exp(-dt / 0.07));
}
function play(dt) {
  const mine = (watching() ? seen : byHand()) ?? {};
  const events = game.update(dt, mine);
  for (const e of events) {
    if (e === 'bump') bumped = 0;
    if (['hoop', 'star', 'heart', 'trick'].includes(e)) burst = { t: e === 'star' ? 0.35 : 0, x: eye.at.x, y: eye.at.y, colors: ['#ffd44a', world.plane, '#fffaf0'] };
    say(e);
    sound?.[e]?.();
    if (e === 'won' || e === 'lost') finish(e === 'won');
  }
  if (events.length) showScore();
  if (game.goose !== null && game.phase === 'fly' && clock - honked > 7) honked = clock, sound?.honk();
  if (game.phase === 'runway' || game.phase === 'taxi') return (mine.tilt ?? 0) * 0.25;
  return game.phase === 'land' ? Math.max(-0.5, Math.min(0.5, game.vx)) : (mine.tilt ?? 0) * game.alt || Math.max(-0.3, Math.min(0.3, game.vx * 0.6));
}

/** What to do right now: { text, look, dir, pose }. dir is -1 or 1 for an arrow. */
function order() {
  const arms = watching();
  const { phase, waited, next } = game;
  if (phase === 'runway') return waited < 1.2 ? { text: 'Engine on!', pose: 'level' } : { text: arms ? 'Arms out to take off!' : 'Take off!', look: 'go', pose: 'level' };
  if (phase === 'land') return waited < 0.5 && cheer.left > 0 ? cheer : { text: arms ? 'Arms down to land!' : 'Land the plane!', look: 'go', pose: 'down' };
  const what = phase === 'fly' && next ? steering(next, arms) : { text: '' };
  // A cheer takes the place of the words, never of the arrow.
  return cheer.left > 0 && !(next?.kind === 'trick' && next.begun) ? { ...what, text: cheer.text, look: cheer.look } : what;
}
function steering(next, arms) {
  if (next.kind === 'gear') return { text: '' };
  if (next.kind === 'rest') return next.begun ? { text: arms ? 'Rest your arms' : 'Well done!', look: 'good', pose: 'down' } : { text: '' };
  if (next.kind === 'trick') return next.begun ? { text: arms ? 'Both arms up: spin!' : 'Do a spin!', look: 'go', pose: 'up' } : { text: '' };
  if (next.kind === 'strip') return { text: 'Home we go!' };
  const eta = game.eta(next);
  const soon = game.x + game.vx * 0.25; // where the plane is by the time the player reacts
  const steer = (x, enough, there) => {
    const off = x - soon;
    if (Math.abs(off) < enough) return { text: there, look: 'good', pose: 'level' };
    const left = off < 0;
    return { text: left ? 'Tilt left!' : 'Tilt right!', look: 'go', dir: left ? -1 : 1, pose: left ? 'left' : 'right' };
  };
  if (next.kind === 'hoop' || next.kind === 'heart') return eta < 3.1 ? steer(next.x, 0.2, 'Straight on!') : { text: '' };
  if (next.kind === 'star') {
    const way = steer(game.route(game.pos + LEAD * 0.45), 0.3, '');
    return way.dir ? way : { text: 'Follow the goose!', look: 'good', pose: 'level' };
  }
  if (eta > 2.8) return { text: '' };
  const free = next.kind === 'peaks'
    ? [-1, 0, 1].filter((l) => !next.lanes.includes(l)).sort((a, b) => Math.abs(a - soon) - Math.abs(b - soon))[0]
    : Math.abs(soon - next.x) > 0.5 ? soon : next.x + (next.x > 0.1 || (next.x > -0.1 && soon < next.x) ? -0.7 : 0.7);
  return steer(free, next.kind === 'peaks' ? 0.4 : 0.2, 'Good spot!');
}
let now = {};
function prompt() {
  now = {};
  if (scene !== 'playing') return;
  now = order();
  const { text, look = '' } = now;
  if ($('prompt').textContent !== text) $('prompt').textContent = text;
  $('prompt').className = look;
  $('prompt').style.fontSize = text.length > 16 ? 'clamp(32px, min(10vh, 5.4vw), 96px)' : '';
  const label = { runway: 'Take off!', land: 'Land!', fly: 'Spin!' }[game.phase] ?? '';
  if ($('act').textContent !== label) $('act').textContent = label;
  $('act').hidden = !label;
}

function draw(dt = 1 / 60) {
  const flying = scene !== 'menu' && scene !== 'setup' && game;
  const spin = flying ? game.spinning : 0;
  const hop = spin && !calm ? Math.sin(spin * Math.PI) * 70 : 0;
  const idle = calm || (flying && game.alt < 0.2) ? 0 : Math.sin(clock * 2.1) * 6;
  eye = eyeFor(flying ? { x: game.x, h: game.h, alt: game.alt, hop: hop + idle, low: modeId === 'peaks' ? 1 : 0 } : { hop: idle });
  const pos = (flying ? game.pos : 0) + ran;
  const at = eye.at;
  ctx.setTransform(k, 0, 0, k, -view.left * k, -view.top * k);
  // The whole world leans the other way, as it does from a real cockpit.
  ctx.save();
  if (!calm) ctx.translate(at.x, at.y), ctx.rotate(-roll * 0.16), ctx.translate(-at.x, -at.y);
  ctx.drawImage(place, view.left - EXTRA, view.top - EXTRA, place.width / k, place.height / k);
  drawGround(ctx, view, world, eye, pos);
  const wobble = calm || bumped > 0.9 ? 0 : Math.sin(bumped * 20) * 0.35 * (1 - bumped / 0.9);
  const angle = roll + wobble + (calm ? 0 : spin * Math.PI * 2 * (roll < 0 ? -1 : 1));
  const plane = () => {
    if (!flying) return;
    ctx.save();
    if (!calm) ctx.translate(at.x, at.y), ctx.rotate(roll * 0.16), ctx.translate(-at.x, -at.y);
    if (game.alt > 0.3) drawTrail(ctx, trail, world.night ? '#c9c4ff' : '#ffffff');
    drawShadow(ctx, eye, game.x, game.alt);
    drawPlane(ctx, world, { x: at.x, y: at.y, roll: angle, clock, calm, wheels: game.alt < 0.85, turn: roll, blink: modeId === 'peaks' && scene === 'playing' && game.time < game.safeUntil && !calm });
    ctx.restore();
  };
  const honk = flying ? game.goose : null;
  drawThings(ctx, set, flying ? game : null, view, eye, {
    pos, clock, calm, plane, start: ran,
    goose: honk === null ? null : { x: honk, h: Math.sin((game.pos + LEAD) * 0.35) * 0.7, lean: calm ? 0 : (game.route(game.pos + LEAD + 0.3) - honk) * 1.6 },
  });
  ctx.restore();
  if (flying && !calm && scene === 'playing') {
    trail.unshift({ x: at.x, y: at.y, roll: angle });
    trail.length = Math.min(trail.length, 16);
  }
  const wide = innerWidth > 760;
  if (scene === 'menu') drawPlane(ctx, world, { x: wide ? view.left + (view.right - view.left) * 0.3 : 0, y: (wide ? 455 : view.top + (view.bottom - view.top) * 0.445) + idle * 1.5, size: wide ? 1.18 : 0.75, roll: roll * 0.5, back: false, clock, calm });
  if (scene === 'playing') {
    if (modeId === 'peaks' && !calm) drawWind(ctx, view, at.x * 0.4, Math.min(1, (game.speed - 2.6) / 3), clock, world.night ? '#dcd8ff' : '#ffffff');
    drawBurst(ctx, burst.x, burst.y, burst.t, burst.colors, calm);
    if (now.dir) drawArrow(ctx, at.x + now.dir * 300, at.y - 20, now.dir, clock, calm);
    if (watching() && now.pose) {
      ctx.save();
      const size = wide ? 1 : 0.7;
      ctx.translate(view.left + 160 * size, wide ? 210 : view.top + 460), ctx.scale(size, size);
      sign.draw(ctx, world, 0, 0, now.pose, dt, clock, calm);
      ctx.restore();
    }
  }
  if (scene === 'over' && game.hearts > 0 && !calm) drawConfetti(ctx, view, clock - overSince);
}

let last = performance.now();
function frame(time) {
  const dt = Math.min(0.05, Math.max(0, (time - last) / 1000));
  last = time;
  update(dt, performance.now());
  prompt();
  draw(dt);
  requestAnimationFrame(frame);
}
addEventListener('resize', resize);
resize();
buildWorlds();
settings();
showMenu();
// The question mark on the surprise button needs the game's own lettering.
document.fonts.load('900 40px Grandstander').then(() => {
  buildWorlds();
  settings();
});
requestAnimationFrame(frame);
if (cameraWanted()) $('cameraOn').click(); // it was on in the page before this one

// For testers: open the page with ?test to inspect and drive the game from the console.
if (new URLSearchParams(location.search).has('test')) {
  window.game = {
    get state() {
      return { scene, modeId, world: world.id, seen, roll, game, input: saved.input, order: now, tracker: tracker && { ...tracker.stats, delegate: tracker.delegate, running: tracker.running } };
    },
    begin, enter: (id) => enter(worldById(id)), pause, resume, update, prompt, draw, onBody, keys,
    /** Stands in for the camera, so a pretend body can play. */
    pretend() {
      tracker = { running: true, stop() { this.running = false; }, start: async () => {}, stats: {} };
      saved.input = 'body', lastSeen = performance.now(), document.body.classList.add('camera-on');
    },
  };
}
