import { BodyTracker } from '../../../shared/motion/body-tracker.js';
import { cameraWanted, handsAllowed, rememberCamera } from '../../../shared/motion/camera-choice.js';
import { BodyHand, HandPointer } from '../../../shared/motion/hand-pointer.js';
import { Stamps, drawArrow, drawBar, drawFig, drawFriend, drawGuide, drawNext, drawPlace, drawSpokes, drawWater, paintMode } from './art.js';
import { Effects } from './effects.js';
import { FROM, Game, LINE, MODES, SIDE, WHEELS, WIDEST } from './game.js';
import { Moves } from './moves.js';
import { Sound } from './sound.js';
import { STOPS } from './stops.js';
import { WORLDS, anotherWorld, worldById } from './worlds.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const ctx = canvas.getContext('2d', { alpha: false });
const place = document.createElement('canvas'); // the part of the picture that never moves
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Saved choices ----------
const STORE = 'hiccup-lagoon';
const saved = { music: true, sfx: true, input: 'body', trail: [], best: {} };
try {
  Object.assign(saved, JSON.parse(localStorage.getItem(STORE)));
} catch {
  // Private windows can refuse storage. The game still works, it just forgets.
}
if (!Array.isArray(saved.trail)) saved.trail = [];
const save = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify(saved));
  } catch {}
};

let scene = 'menu'; // menu, map, setup, playing, paused, over
let modeId = 'trail';
let stop = 0;
let world = WORLDS[0];
let game = null;
let sound = null;
let tracker = null;
let attempt = 0; // goes up when a camera start is no longer wanted
let afterCamera = null;
let autoPaused = false;
const reader = new Moves();
const hand = new BodyHand();
const pointer = new HandPointer({ onPress: () => sound?.ready() });
const effects = new Effects({ calm });
let body = null; // the last picture's points
let seen = null; // what the player does
let lastSeen = 0;
let seenSince = null;
let setupSince = 0;
let clap = false;
const held = new Set(); // arrow keys
let mouse = null; // where a mouse or finger points, in the picture
let turned = 0; // how far it has turned the wheel since the last frame
let press = null;
let shown = { aim: 0, apart: 0.6, tilt: 0 }; // Fig as drawn
let hic = 0;
let clock = 0;
let ending = 0; // seconds until the result shows
let cheer = { text: '', look: '', left: 0 };
let words = { text: '', since: 0 };
let handsDown = 0;
let party = []; // friends that are free and stand beside Fig
let k = 1;
let view;
let stamps;

const watching = () => !!tracker?.running;

function resize() {
  const { innerWidth: w, innerHeight: h } = window;
  // Is there room for big words beside the window?
  const tight = (w - 770 * (h / 900)) / 2 < 150;
  const above = tight ? 120 : 0;
  const fitted = Math.min(w / 790, h / (900 + above));
  const dpr = Math.min(devicePixelRatio || 1, Math.sqrt(2.6e6 / (w * h)));
  const spare = h / fitted - 900 - above;
  view = { left: -w / fitted / 2, right: w / fitted / 2, top: -above - spare * 0.6, bottom: 900 + spare * 0.4 };
  document.body.classList.toggle('tight', tight);
  document.body.style.setProperty('--side', `${Math.round((w - 770 * fitted) / 2)}px`);
  k = fitted * dpr;
  stamps = new Stamps(k);
  for (const c of [canvas, place]) [c.width, c.height] = [Math.round(w * dpr), Math.round(h * dpr)];
  paintPlace();
}
function paintPlace() {
  const g = place.getContext('2d');
  g.setTransform(k, 0, 0, k, -view.left * k, -view.top * k);
  drawPlace(g, view, world, { bare: !game });
}
function enter(next) {
  world = next;
  sound?.setWorld(world);
  paintPlace();
}

// ---------- Scenes ----------
function setScene(next) {
  scene = next;
  document.body.dataset.scene = next;
  document.activeElement?.blur?.();
  pointer.rest();
}
const make = (tag, text = '') => Object.assign(document.createElement(tag), { textContent: text });
const COLOR_OF = { trail: 0, wheel: 1, rain: 2 };
const reached = () => Math.min(STOPS.length - 1, saved.trail.findIndex((s) => !s) < 0 ? saved.trail.length : saved.trail.findIndex((s) => !s));

function showMenu() {
  attempt++;
  if (game) enter(anotherWorld(world));
  game = null;
  effects.clear();
  paintPlace();
  setScene('menu');
  $('how').textContent = saved.input !== 'body'
    ? 'Click a game. Use the arrow keys and space, or a mouse or finger.'
    : !handsAllowed()
      ? 'Click a game, then step back. Clap, and Fig hiccups a bubble!'
      : watching()
        ? 'Hold up one hand. Keep it on a game to start!'
        : 'Click a game, then step back. The picture stays on this device.';
  $('modes').replaceChildren(
    ...Object.entries(MODES).map(([id, m]) => {
      const [b, picture, box, best] = [make('button'), make('canvas'), make('div'), make('i')];
      [picture.width, picture.height] = [560, 460];
      paintMode(picture.getContext('2d'), id, WORLDS[COLOR_OF[id]], 560, 460);
      const total = saved.trail.reduce((a, s) => a + (s || 0), 0);
      const top = saved.best[id];
      best.textContent = id === 'trail' ? (total ? `\u2605 ${total} of ${STOPS.length * 3}` : '') : !top ? '' : id === 'rain' ? `Best ${top}` : '\u2605'.repeat(top);
      box.append(make('b', m.name), make('span', m.blurb), ...(best.textContent ? [best] : []));
      b.append(picture, box);
      b.onclick = () => (id === 'trail' ? showMap() : begin(id));
      return b;
    }),
  );
}

const SPOTS = [[34, 76], [66, 53], [38, 29]]; // the three stops of a place, in percent
const pictures = {};
function showMap() {
  openSound();
  attempt++;
  game = null;
  effects.clear();
  setScene('map');
  const next = reached();
  $('mapTitle').textContent = saved.trail.filter(Boolean).length >= STOPS.length ? 'Everybody is free!' : 'Where to?';
  $('places').replaceChildren(
    ...WORLDS.map((w, n) => {
      const box = make('div');
      box.className = 'place';
      pictures[w.id] ??= paintMap(w);
      box.append(pictures[w.id]);
      SPOTS.forEach(([x, y], i) => {
        const at = n * 3 + i;
        const stars = saved.trail[at] || 0;
        const b = make('button');
        b.append(make('b', at + 1), make('i', stars ? '\u2605'.repeat(stars) : ''));
        b.style.left = `${x}%`, (b.style.top = `${y}%`);
        b.disabled = at > next;
        b.classList.toggle('next', at === next && !stars);
        b.setAttribute('aria-label', `Stop ${at + 1}, ${w.name}${stars ? `, ${stars} of 3 stars` : ''}`);
        b.onclick = () => begin('trail', at);
        box.append(b);
      });
      box.append(make('p', w.name));
      return box;
    }),
  );
}
function paintMap(w) {
  const c = make('canvas');
  [c.width, c.height] = [330, 600];
  const g = c.getContext('2d');
  // A slice of the place where its plants or pots are, with the path through the three stops.
  g.setTransform(0.64, 0, 0, 0.64, 555 * 0.64 + 165, 0);
  drawPlace(g, { left: -813, right: -297, top: 0, bottom: 938 }, w, { bare: true });
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.beginPath(), g.moveTo(-20, 560);
  const p = SPOTS.map(([x, y]) => [x * 3.3, y * 6]);
  g.quadraticCurveTo(60, 540, ...p[0]), g.quadraticCurveTo(200, 400, ...p[1]), g.quadraticCurveTo(230, 230, ...p[2]), g.quadraticCurveTo(100, 60, 360, 60);
  g.lineCap = 'round', g.setLineDash([1, 25]);
  for (const [width, color] of [[17, '#171126'], [10, '#fffbea']]) g.lineWidth = width, (g.strokeStyle = color), g.stroke();
  return c;
}

function begin(id, at = 0) {
  modeId = id;
  stop = at;
  openSound();
  if (watching() || saved.input === 'keys') newGame();
  else openCamera(newGame);
}
function newGame() {
  game = new Game(modeId, { stop });
  enter(modeId === 'trail' ? worldById(STOPS[stop].place) : anotherWorld(world));
  reader.recentre();
  held.clear();
  effects.clear();
  party = [];
  mouse = null;
  clap = false;
  ending = hic = handsDown = 0;
  cheer = { text: { trail: 'Free the friends!', wheel: 'Reach the middle!', rain: 'Here they come!' }[modeId], look: '', left: 1.8 };
  setScene('playing');
  showScore();
  sound?.start();
}
function showScore() {
  const text = { trail: () => `Friends ${game.freed} / ${game.friends}`, wheel: () => `Wheel ${Math.min(WHEELS.length, game.wave + 1)} / ${WHEELS.length}`, rain: () => `${game.score}` }[modeId]();
  if ($('count').textContent !== text) $('count').textContent = text;
  const total = MODES[modeId].hearts ?? 0;
  if ($('hearts').childElementCount === total && +$('hearts').dataset.left === game.hearts) return;
  $('hearts').dataset.left = game.hearts;
  $('hearts').replaceChildren(
    ...Array.from({ length: total }, (_, i) => {
      const s = make('span');
      s.className = i < game.hearts ? 'heart' : 'heart lost';
      return s;
    }),
  );
  $('hearts').setAttribute('aria-label', total ? `${game.hearts} hearts left` : '');
}
function finish() {
  const { stars, score, won } = game;
  const rain = modeId === 'rain';
  const last = modeId === 'trail' && stop === STOPS.length - 1;
  const record = rain && score > (saved.best.rain ?? 0);
  if (modeId === 'trail') saved.trail[stop] = Math.max(saved.trail[stop] || 0, stars);
  else saved.best[modeId] = Math.max(saved.best[modeId] ?? 0, rain ? score : stars);
  save();
  setScene('over');
  $('overTitle').textContent = rain ? (record ? 'New best!' : score > 150 ? 'Super hiccups!' : 'Good try! Again?') : last ? 'The lagoon is free!' : won && stars === 3 ? 'Wonderful!' : 'You did it!';
  $('overStats').textContent = {
    trail: `${game.friends} friends are free, with ${game.shots} ${game.shots === 1 ? 'hiccup' : 'hiccups'}!`,
    wheel: `All ${WHEELS.length} friends are free, with ${game.shots} hiccups!`,
    rain: `${score} points${game.freed ? ` and ${game.freed} ${game.freed === 1 ? 'friend' : 'friends'} set free` : ''}.${record ? '' : ` Your best is ${saved.best.rain}.`}`,
  }[modeId];
  $('stars').replaceChildren(
    ...Array.from({ length: rain ? 0 : 3 }, (_, i) => {
      const s = make('span');
      s.className = i < stars ? 'star' : 'star none';
      return s;
    }),
  );
  $('stars').setAttribute('aria-label', rain ? '' : `${stars} of 3 stars`);
  $('again').textContent = modeId === 'trail' && !last ? 'Next stop' : 'Play again';
  $('toMap').hidden = modeId !== 'trail';
}
function pause(auto = false) {
  if (scene !== 'playing') return;
  autoPaused = auto;
  setScene('paused');
  $('pauseTitle').textContent = auto ? 'Where did you go?' : 'Paused';
  $('pauseText').textContent = auto ? 'Step back in front of the camera.' : 'The bubbles are waiting.';
}
function resume() {
  reader.recentre();
  held.clear();
  clap = false;
  setScene('playing');
}

// ---------- Camera ----------
function onBody(raw, t) {
  body = raw;
  seen = reader.update(raw, t);
  if (seen && raw) {
    lastSeen = t;
    seenSince ??= t;
  } else if (t - lastSeen > 700) seenSince = null;
  if (seen?.clap && scene === 'playing') clap = true;
  drawPreview();
  const text = seen ? 'I see you' : 'I cannot see you';
  if ($('cameraText').textContent !== text) $('cameraText').textContent = text;
  const points = hand.update(body, t);
  if (scene === 'setup' && !$('setup').classList.contains('trouble')) coach(t);
  // Two hands play. Only one hand on its own can press the pause button.
  const busy = scene === 'setup' || (scene === 'playing' && !oneHand());
  pointer.update(busy ? [] : points, t, { quiet: scene === 'playing' || scene === 'setup' });
}
function oneHand() {
  if (!seen) return false;
  const low = ({ L, R }) => (!L || L.y < -0.8) !== (!R || R.y < -0.8);
  return low(seen.hands);
}

const dots = $('dots').getContext('2d');
function drawPreview() {
  const { width: w, height: h } = $('dots');
  dots.clearRect(0, 0, w, h);
  $('camera').classList.toggle('seen', !!seen);
  if (!seen || !body) return;
  const at = (p) => [(p.x / body.aspect) * w, p.y * h];
  dots.lineCap = dots.lineJoin = 'round';
  dots.lineWidth = 11;
  dots.strokeStyle = '#ffd44f';
  for (const names of [['handL', 'wristL', 'shoulderL', 'shoulderR', 'wristR', 'handR'], ['shoulderL', 'hipL', 'hipR', 'shoulderR']]) {
    dots.beginPath();
    for (const p of names.map((n) => body[n])) if (p.sure > 0.3) dots.lineTo(...at(p));
    dots.stroke();
  }
  if (!hand.reach || !hand.side || scene === 'playing') return;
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
  if (!seen) return guide('Step in front of the camera', 'Make sure there is nothing to bump into.');
  if (patient && (!seen.hips || seen.big > (modeId === 'rain' ? 0.27 : 0.34))) return guide('Take a step back', modeId === 'rain' ? 'You need room to step to both sides.' : 'I want to see your tummy and both hands.');
  if (patient && (seen.middle < 0.32 || seen.middle > 0.68)) return guide(seen.middle < 0.5 ? 'Step to the right' : 'Step to the left', 'Stand in the middle of the picture.');
  guide('Stand there!', 'Clap, and Fig hiccups a bubble!');
  setupSince ||= t;
  if (t - setupSince < 1600) return;
  sound?.ready();
  afterCamera();
}
function guide(title, text) {
  if (title !== 'Stand there!') setupSince = 0;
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
  reader.reset();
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
  clap = false;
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
    $('pauseText').textContent = 'The camera stopped. Turn it on below, or carry on with the arrow keys and space, a mouse or a finger.';
  } else if (scene === 'menu') showMenu();
}

// ---------- Buttons ----------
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
$('cameraOff').onclick = () => {
  autoPaused = false;
  useInput('keys');
  if (scene === 'menu') showMenu();
  else {
    $('pauseTitle').textContent = 'Paused';
    $('pauseText').textContent = 'The camera is off. Use the arrow keys and space, or a mouse or finger.';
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
$('mapBack').onclick = $('setupBack').onclick = $('quit').onclick = $('toMenu').onclick = showMenu;
$('toMap').onclick = showMap;
$('pause').onclick = () => pause();
$('resume').onclick = resume;
$('again').onclick = () => {
  if (modeId === 'trail' && stop < STOPS.length - 1) stop++;
  newGame();
};

// ---------- Playing without the camera ----------
const inPicture = (e) => ({ x: view.left + (e.clientX / innerWidth) * (view.right - view.left), y: view.top + (e.clientY / innerHeight) * (view.bottom - view.top) });
addEventListener('pointermove', (e) => {
  if (scene !== 'playing' || watching()) return;
  const p = inPicture(e);
  if (modeId === 'wheel' && mouse) turned += ((p.x - mouse.x) / 330) * (e.pointerType === 'mouse' ? 1 : 1.4);
  if (press) press.moved += Math.hypot(p.x - press.x, p.y - press.y), Object.assign(press, p);
  mouse = p;
});
canvas.addEventListener('pointerdown', (e) => {
  if (scene !== 'playing' || watching()) return;
  mouse = inPicture(e);
  press = { ...mouse, moved: 0 };
});
addEventListener('pointerup', () => {
  // A finger that turned the wheel was not a tap.
  if (press && scene === 'playing' && !(modeId === 'wheel' && press.moved > 24)) clap = true;
  press = null;
});
addEventListener('pointercancel', () => (press = null));
const ARROWS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
const CLAPS = [' ', 'ArrowUp', 'w', 'Enter'];
addEventListener('keydown', (e) => {
  const n = '123'.includes(e.key) ? e.key - 1 : -1;
  if (scene === 'menu' && n >= 0) $('modes').children[n].click();
  else if (e.key === 'm') toggle('music');
  else if ((e.key === 'Escape' || e.key === 'p') && !e.repeat) scene === 'paused' ? resume() : pause();
  else if (scene === 'playing' && ARROWS[e.key]) held.add(ARROWS[e.key]), (mouse = null), e.preventDefault();
  else if (scene === 'playing' && CLAPS.includes(e.key)) {
    e.preventDefault();
    if (!e.repeat) clap = true;
  }
});
addEventListener('keyup', (e) => held.delete(ARROWS[e.key]));
addEventListener('blur', () => held.clear());
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return sound?.sequencer.start();
  pause();
  sound?.sequencer.stop();
});

// ---------- Loop ----------
const CHEERS = {
  pop: ['Pop!', 'Pop pop!', 'Hic! Pop!'], much: ['Wow!', 'Big pop!', 'Super!'], free: ['Free!', 'Hooray!', 'Thank you!'], lamp: ['Boom!'], splash: ['Splash!'], big: ['HICCUP!'],
};
function say(name, look, left = 0.8) {
  const list = CHEERS[name];
  cheer = { text: list[Math.floor(Math.random() * list.length)], look, left };
}
const near = (from, to, dt, time) => from + (to - from) * (1 - Math.exp(-dt / time));

/** What the player does now, from the camera or from keys, mouse and finger. */
function controls(dt) {
  const input = { shoot: clap };
  clap = false;
  if (watching()) {
    if (modeId === 'wheel') input.move = seen.turn;
    else {
      shown.aim = near(shown.aim, modeId === 'rain' ? seen.step : seen.aim, dt, 0.045);
      input.aim = shown.aim;
    }
    return input;
  }
  input.move = held.has('right') - held.has('left');
  if (modeId === 'wheel') input.turn = turned;
  else if (mouse) input.aim = modeId === 'rain' ? mouse.x / (SIDE - 40) : mouse.y > FROM - 20 ? null : Math.atan2(mouse.x, FROM - mouse.y) / WIDEST;
  turned = 0;
  return input;
}
function update(dt, t) {
  clock += dt;
  hic = Math.max(0, hic - dt * 3.4);
  cheer.left -= dt;
  effects.update(dt);
  if (watching() && scene === 'playing' && t - lastSeen > 2000) pause(true);
  if (scene === 'paused' && autoPaused && seenSince !== null && t - seenSince > 1000) resume();
  if (sound) sound.level = scene !== 'playing' ? 0 : modeId === 'rain' ? 2 : 1;
  // Fig's arms do what the player's arms do.
  const both = watching() && seen?.up;
  const beat = calm ? 0.7 : 0.7 + Math.sin(clock * 3) * 0.12;
  shown.apart = near(shown.apart, both ? seen.apart * 1.25 - 0.3 : hic > 0.55 ? 0 : beat, dt, 0.04);
  shown.tilt = near(shown.tilt, modeId !== 'wheel' || !game ? 0 : both ? seen.turn * 0.5 : (held.has('right') - held.has('left')) * 0.4, dt, 0.07);
  if (scene === 'menu' && !calm && clock % 3.2 < dt) hic = 1, effects.drift(0, FROM, Math.floor(Math.random() * 5));
  if (scene === 'playing') play(dt);
}
function play(dt) {
  if (watching() && !seen) return; // nothing moves while the camera does not see the player
  handsDown = watching() && !seen.up ? handsDown + dt : 0;
  for (const e of game.update(dt, controls(dt))) {
    if (e.name === 'shoot') hic = 1, sound?.shoot();
    else if (e.name === 'pop') {
      const many = e.burst.length + e.fell.length;
      effects.pop(e.burst), effects.fall(e.fell);
      say(many > 7 ? 'much' : 'pop', 'good');
      sound?.pop(many);
    } else if (e.name === 'free') {
      for (const b of e.list) join(b);
      say('free', 'good', 1.1);
      sound?.free();
    } else if (e.name === 'splash') effects.fall(e.list), say('splash', 'oops', 1.3), sound?.splash();
    else if (e.name === 'lamp') effects.flash(e.list), say('lamp', 'good'), sound?.lamp();
    else if (e.name === 'melt') effects.melt(e.list), sound?.melt();
    else if (e.name === 'big') hic = 1, say('big', 'good', 1.2), sound?.big();
    else if (e.name === 'won' || e.name === 'lost') {
      ending = 2;
      if (e.name === 'won') effects.rain(view), (cheer = { text: 'All free!', look: 'good', left: 9 });
      else cheer = { text: 'All wet!', look: '', left: 9 };
      sound?.[e.name]();
    } else sound?.[e.name]?.();
  }
  showScore();
  if (ending > 0 && (ending -= dt) <= 0) finish();
}
/** A free friend swims to a place beside Fig. The last eight stay. */
function join({ who, x, y }) {
  const n = party.length ? party.at(-1).n + 1 : 0;
  party.push({ n, who, x, y, to: { x: (n % 2 ? 1 : -1) * (214 + (Math.floor(n / 2) % 4) * 56), y: 866 - (Math.floor(n / 2) % 2) * 12 }, t: 0 });
  if (party.length > 8) party.shift();
  effects.free(x, y);
}

/** What to do right now, in a few big words. */
function order() {
  if (cheer.left > 0) return cheer;
  if (game.rest > 0) return { text: modeId === 'wheel' ? 'The next one!' : 'Shake your arms!', look: 'good' };
  if (game.over) return cheer;
  if (handsDown > 0.7) return { text: 'Hands up!', look: 'go' };
  const hint = game.ball ? game.hint : undefined;
  if (hint === undefined) return null;
  const side = hint < 0 ? 'left' : 'right';
  if (hint) return { text: watching() ? { trail: `Hands ${side}!`, wheel: `Turn ${side}!`, rain: `Step ${side}!` }[modeId] : `Go ${side}!`, side: hint };
  return { text: watching() ? 'Clap!' : mouse ? 'Click!' : 'Press space!', look: 'go' };
}
let pointing = 0;
function prompt() {
  if (scene !== 'playing') return;
  const next = order();
  if (!next) return;
  // Words that change with every small move cannot be read, so new ones wait a moment.
  if (next.text !== words.text) [words.text, words.since] = [next.text, clock];
  if (clock - words.since < 0.14 && cheer.left <= 0) return;
  pointing = next.side ?? 0;
  if ($('prompt').textContent !== next.text) $('prompt').textContent = next.text;
  if ($('prompt').className !== (next.look ?? '')) $('prompt').className = next.look ?? '';
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(place, 0, 0);
  ctx.setTransform(k, 0, 0, k, -view.left * k, -view.top * k);
  if (scene === 'menu' || scene === 'map' || !game) {
    if (scene === 'map' || scene === 'setup') return;
    effects.draw(ctx, stamps);
    const low = innerWidth <= 760 ? view.bottom - 900 - 100 : 0;
    ctx.save(), ctx.translate(0, low);
    [172, 236, 300, 364].forEach((x, i) => drawFriend(ctx, i, x, 868 - (i % 2) * 12, 1.25, { flip: true, happy: hic > 0.3 }));
    drawFig(ctx, 0, { look: calm ? 0 : Math.sin(clock * 0.8) * 0.5, apart: shown.apart, hic, clock, calm });
    if (hic < 0.3) stamps.draw(ctx, { c: Math.floor(clock / 3.2) % 5 }, 0, FROM, calm ? 1 : Math.min(1, (clock % 3.2) / 0.9 - 0.7 > 0 ? (clock % 3.2) / 0.9 - 0.7 : 0));
    ctx.restore();
    return;
  }
  if (scene === 'setup') return;
  const over = scene === 'over' || game.over;
  if (modeId === 'wheel') drawSpokes(ctx, world, game.v);
  ctx.save(), ctx.beginPath(), ctx.rect(-SIDE, 14, SIDE * 2, 900), ctx.clip();
  let lowest = 0;
  for (const b of game.board.all()) {
    const p = game.place(b);
    if (p.y < -40) continue;
    if (b.t !== 'hub') lowest = Math.max(lowest, p.y + 40);
    stamps.draw(ctx, b, p.x, p.y, 1, { clock, calm });
  }
  if (modeId === 'rain') drawWater(ctx, world, clock, lowest > LINE - 90, calm);
  if (game.ball && game.rest <= 0 && scene === 'playing' && game.guide?.cell) drawGuide(ctx, stamps, game.guide, game.ball, game.place(game.guide.cell), clock, calm);
  ctx.restore();
  if (modeId !== 'wheel') drawBar(ctx, world);
  effects.draw(ctx, stamps);
  for (const f of party) {
    const u = Math.min(1, f.t);
    const e = u * u * (3 - 2 * u);
    const hop = calm || u < 1 ? 0 : Math.abs(Math.sin(clock * (over ? 8 : 3) + f.n)) * (over ? 16 : 5);
    drawFriend(ctx, f.who, f.x + (f.to.x - f.x) * e + Math.sin(e * Math.PI) * (f.to.x > 0 ? 70 : -70), f.y + (f.to.y - f.y) * e - hop, 1 + e * 0.35, { happy: true, flip: f.to.x > 0 && u === 1 });
  }
  const x = game.x;
  if (game.next && !over) drawNext(ctx, stamps, game.next, x + (x > 150 ? -156 : 156));
  drawFig(ctx, x, { look: game.angle, apart: shown.apart, tilt: shown.tilt, hic, clock, calm, happy: over || cheer.look === 'good' && cheer.left > 0, ball: !!game.ball });
  if (game.shot) stamps.draw(ctx, game.shot.ball, game.shot.x, game.shot.y);
  else if (game.ball) stamps.draw(ctx, game.ball, x, FROM);
  if (scene === 'playing' && pointing && cheer.left <= 0 && game.rest <= 0) drawArrow(ctx, x, pointing, clock, calm, modeId === 'wheel');
}

let last = performance.now();
function step(dt, t) {
  update(dt, t);
  for (const f of party) f.t += dt / 1.1;
  prompt();
}
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  step(dt, performance.now());
  draw();
  requestAnimationFrame(frame);
}
addEventListener('resize', resize);
resize();
settings();
showMenu();
requestAnimationFrame(frame);
if (cameraWanted()) $('cameraOn').click(); // it was on in the page before this one

// For testers: open the page with ?test to inspect and drive the game from the console.
if (new URLSearchParams(location.search).has('test')) {
  window.game = {
    get state() {
      return { scene, modeId, stop, world: world.id, seen, game, party, saved, input: saved.input, tracker: tracker && { ...tracker.stats, delegate: tracker.delegate, running: tracker.running } };
    },
    begin, enter: (id) => enter(worldById(id)), pause, resume, step, draw, onBody, showMap, showMenu,
    /** Stands in for the camera, so a pretend body can play. */
    pretend() {
      tracker = { running: true, stop() { this.running = false; }, start: async () => {}, stats: {} };
      saved.input = 'body', lastSeen = performance.now(), document.body.classList.add('camera-on');
    },
  };
}
