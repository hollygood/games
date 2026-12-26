import { BodyTracker } from '../../../shared/motion/body-tracker.js';
import { cameraWanted, handsAllowed, rememberCamera } from '../../../shared/motion/camera-choice.js';
import { BodyHand, HandPointer } from '../../../shared/motion/hand-pointer.js';
import { LANE, RAFT_Y, drawArrow, drawBadge, drawConfetti, drawPlace, drawRaft, drawRiver, drawSplash, drawThings, drawWish, makeSet } from './art.js';
import { CALL, FRIENDS, MODES, Raft } from './raft.js';
import { Sound } from './sound.js';
import { SIZES, Steps } from './steps.js';
import { WORLDS, anotherWorld, worldById } from './worlds.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const ctx = canvas.getContext('2d', { alpha: false });
const place = document.createElement('canvas'); // the part of the picture that never moves
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Saved choices ----------
const STORE = 'river-raft';
const saved = { music: true, sfx: true, input: 'body', size: 'normal', world: 'surprise', best: {} };
try {
  Object.assign(saved, JSON.parse(localStorage.getItem(STORE)));
} catch {
  // Private windows can refuse storage. The game still works, it just forgets.
}
if (!SIZES[saved.size]) saved.size = 'normal';
if (!worldById(saved.world)) saved.world = 'surprise';
const save = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify(saved));
  } catch {}
};

let scene = 'menu'; // menu, setup, playing, paused, over
let modeId = 'ducklings';
let world = null;
let set = null; // this world's pictures
let game = null;
let sound = null;
let tracker = null;
let attempt = 0; // goes up when a camera start is no longer wanted
let afterCamera = null;
let autoPaused = false;
const steps = new Steps();
steps.size = saved.size;
const hand = new BodyHand();
const pointer = new HandPointer({ onPress: () => sound?.ready() });
let body = null; // the last picture's points
let seen = null; // where the player is and whether they duck
let lastSeen = 0;
let seenSince = null;
let setupSince = 0;
const keys = { lane: 0, duck: false, until: 0 }; // playing without a camera
let clock = 0;
let river = 0; // how far the river has run by in the menu
let raftX = 0;
let low = 0; // 0 standing, 1 crouching
let tilt = 0;
let stroke = 0;
let side = 1;
let spin = 9; // seconds since a bump
let splash = { x: 0, t: 9, color: '#fff' };
let cheer = { text: '', look: '', left: 0 };
let overSince = 0;
let k = 1;
let view;

const watching = () => !!tracker?.running;

function resize() {
  const { innerWidth: w, innerHeight: h } = window;
  const fitted = Math.min(w / 1060, h / 900);
  const dpr = Math.min(devicePixelRatio || 1, Math.sqrt(2.6e6 / (w * h)));
  view = { left: -w / fitted / 2, right: w / fitted / 2, top: 0, bottom: 900 };
  const spare = h / fitted - 900; // tall windows get more sky and more water
  view = { ...view, top: -spare * 0.6, bottom: 900 + spare * 0.4 };
  k = fitted * dpr;
  for (const c of [canvas, place]) [c.width, c.height] = [Math.round(w * dpr), Math.round(h * dpr)];
  paintPlace();
}
function paintPlace() {
  if (!world) return;
  const g = place.getContext('2d');
  g.setTransform(k, 0, 0, k, -view.left * k, -view.top * k);
  drawPlace(g, view, world);
}

// ---------- Worlds ----------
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
    [picture.width, picture.height] = [180, 180];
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
        g.fillStyle = [w.leaf[0], w.water[0], w.leaf[2], w.sky[1]][i];
        g.fillRect((i % 2) * 90, i < 2 ? 0 : 90, 90, 90);
      });
      g.font = '130px Bagel, sans-serif';
      g.textAlign = 'center';
      g.fillStyle = '#fff';
      g.fillText('?', 90, 136);
    }),
    ...WORLDS.map((w) => choice(w.id, w.place, (g) => drawBadge(g, w, 180, 180))),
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
const COLORS = { ducklings: '#ffc21a', ferry: '#2ea88f', rapids: '#ff5a5f' };
function showMenu() {
  attempt++;
  if (!world || game) nextWorld();
  game = null;
  setScene('menu');
  $('how').textContent = saved.input !== 'body'
    ? 'Click a game. Steer with the arrow keys, or by tapping.'
    : !handsAllowed()
      ? 'Click a game, then step back!'
      : watching()
        ? 'Hold up one hand. Keep it on a game to start!'
        : 'Click a game and step back! The camera picture stays on this device.';
  $('modes').replaceChildren(
    ...Object.entries(MODES).map(([id, m]) => {
      const [b, name, blurb, best] = ['button', 'b', 'span', 'i'].map((tag) => document.createElement(tag));
      const top = saved.best[id];
      name.textContent = m.name;
      blurb.textContent = m.blurb;
      best.textContent = !top ? '' : id === 'rapids' ? `Best ${top}` : '\u2605'.repeat(top);
      if (top && id !== 'rapids') best.setAttribute('aria-label', `Best ${top} of 3 stars`);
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
  if (game) nextWorld(); // the first game is on the river the menu shows
  game = new Raft(modeId);
  Object.assign(keys, { lane: 0, duck: false, until: 0 });
  [spin, splash.t, cheer] = [9, 9, { text: '', look: '', left: 0 }];
  steps.recentre();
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
  const { done, stars, mode } = game;
  const wild = modeId === 'rapids';
  const result = wild ? done : stars;
  const best = result > (saved.best[modeId] ?? 0);
  if (best) {
    saved.best[modeId] = result;
    save();
  }
  setScene('over');
  overSince = clock;
  $('overTitle').textContent = !wild ? 'You did it!' : won ? 'You beat the rapids!' : best ? 'New best!' : done > 5 ? 'Super steering!' : 'Splash! Try again?';
  $('overStats').textContent = {
    ducklings: `${done} of ${mode.goal} ducklings came along with ${world.name}!`,
    ferry: `${world.name} brought ${done} friends home!`,
    rapids: `${world.name} got past ${done} rocks and branches.${best || won || !done ? '' : ` Your best is ${saved.best.rapids ?? 0}.`}`,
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
  $('pauseText').textContent = auto ? 'Step back in front of the camera.' : 'The river is waiting.';
}
function resume() {
  game.settle();
  steps.recentre();
  keys.duck = false;
  setScene('playing');
}

// ---------- Camera ----------
function onBody(raw, t) {
  body = raw;
  seen = steps.update(raw, t);
  if (seen && raw) {
    lastSeen = t;
    seenSince ??= t;
  } else if (t - lastSeen > 700) seenSince = null;
  drawPreview();
  const text = !seen ? 'I cannot see you' : scene !== 'playing' ? 'I see you' : seen.ducked ? 'Down low' : ['Left', 'Middle', 'Right'][Math.round(seen.x) + 1];
  if ($('cameraText').textContent !== text) $('cameraText').textContent = text;
  const points = hand.update(body, t);
  if (scene === 'setup' && !$('setup').classList.contains('trouble')) coach(t);
  // During play the pointer only shows up on the pause button.
  pointer.update(points, t, { quiet: scene === 'playing' || scene === 'setup' });
}

const dots = $('dots').getContext('2d');
function drawPreview() {
  const { width: w, height: h } = $('dots');
  dots.clearRect(0, 0, w, h);
  $('camera').classList.toggle('seen', !!seen);
  if (!seen || !body) return;
  const at = (p) => [(p.x / body.aspect) * w, p.y * h];
  dots.lineCap = dots.lineJoin = 'round';
  if ((scene === 'playing' || scene === 'setup') && steps.centre !== null) {
    // The three places to stand.
    const lane = Math.round(seen.x);
    for (const l of [-1, 0, 1]) {
      const x = ((steps.centre + l * steps.reach) / body.aspect) * w;
      const half = Math.min(60, ((steps.reach / body.aspect) * w) / 2.3);
      dots.fillStyle = l === lane ? 'rgba(255,208,52,.55)' : 'rgba(255,255,255,.25)';
      dots.beginPath(), dots.roundRect(x - half, h * 0.05, half * 2, h * 0.8, 24), dots.fill();
    }
  }
  dots.lineWidth = 9;
  dots.strokeStyle = '#ffd034';
  for (const names of [['wristL', 'shoulderL', 'shoulderR', 'wristR'], ['shoulderL', 'hipL', 'hipR', 'shoulderR'], ['hipL', 'kneeL', 'ankleL'], ['hipR', 'kneeR', 'ankleR']]) {
    dots.beginPath();
    for (const p of names.map((n) => body[n])) if (p.sure > 0.35) dots.lineTo(...at(p));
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
  if (!seen) return guide('Step in front of the camera', 'Clear the floor on both sides of you first.');
  if (patient && (!seen.hips || seen.big > 0.36)) return guide('Take a big step back', 'You need room to step and to duck.');
  if (patient && (seen.middle < 0.32 || seen.middle > 0.68)) return guide(seen.middle < 0.5 ? 'Step to the right' : 'Step to the left', 'Stand in the middle of the picture.');
  guide('Stand there!', 'Step left and right to steer. Duck under branches.');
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
  steps.reset();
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
  keys.lane = 0;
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
    $('pauseText').textContent = 'The camera stopped. Turn it on below, or carry on with the arrow keys or by tapping.';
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
  $('steps').textContent = `Steps: ${saved.size}`;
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
$('steps').onclick = () => {
  const names = Object.keys(SIZES);
  saved.size = steps.size = names[(names.indexOf(saved.size) + 1) % names.length];
  save();
  settings();
};
$('cameraOff').onclick = () => {
  autoPaused = false;
  useInput('keys');
  if (scene === 'menu') showMenu();
  else {
    $('pauseTitle').textContent = 'Paused';
    $('pauseText').textContent = 'The camera is off. Carry on with the arrow keys, or by tapping where to go.';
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

const duck = (on) => {
  if (on && !keys.duck) keys.until = clock + 0.45; // a quick tap is a whole duck
  keys.duck = on;
};
const go = (by) => (keys.lane = Math.max(-1, Math.min(1, keys.lane + by)));
$('duck').onpointerdown = () => duck(true);
addEventListener('pointerup', () => duck(false));
addEventListener('pointercancel', () => duck(false));
addEventListener('blur', () => duck(false));
// Tap where the raft should go.
canvas.onpointerdown = (e) => {
  if (scene !== 'playing' || watching()) return;
  const x = view.left + (e.clientX / innerWidth) * (view.right - view.left);
  keys.lane = Math.max(-1, Math.min(1, Math.round(x / LANE)));
};
addEventListener('keydown', (e) => {
  const n = '123'.includes(e.key) ? e.key - 1 : -1;
  if (scene === 'menu' && n >= 0) begin(Object.keys(MODES)[n]);
  else if (e.key === 'm') toggle('music');
  else if ((e.key === 'Escape' || e.key === 'p') && !e.repeat) scene === 'paused' ? resume() : pause();
  else if (scene === 'playing') {
    if (['ArrowDown', ' ', 's'].includes(e.key)) duck(true), e.preventDefault();
    else if (e.repeat) return;
    else if (e.key === 'ArrowLeft' || e.key === 'a') go(-1);
    else if (e.key === 'ArrowRight' || e.key === 'd') go(1);
  }
});
addEventListener('keyup', (e) => ['ArrowDown', ' ', 's'].includes(e.key) && duck(false));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return sound?.sequencer.start();
  pause();
  sound?.sequencer.stop();
});

// ---------- Loop ----------
const CHEERS = { duckling: ['Quack!', 'Got it!', 'Hop on!'], under: ['Whoosh!', 'Nice duck!', 'Ducked it!'], heart: ['A heart!'], home: ['Home at last!', 'Thank you!', 'Hooray!'], friend: ['All aboard!'], bump: ['Bump!', 'Boing!'], bonk: ['Bonk!'], wrong: ['Not my home!'], helped: ['Off we go!'] };
function say(event) {
  const list = CHEERS[event];
  if (!list) return;
  cheer = { text: list[Math.floor(Math.random() * list.length)], look: ['bump', 'bonk', 'wrong'].includes(event) ? 'oops' : 'good', left: event === 'duckling' || event === 'under' ? 0.7 : 1.1 };
}

function update(dt, t) {
  clock += dt;
  spin += dt;
  splash.t += dt;
  cheer.left -= dt;
  if (watching() && scene === 'playing' && t - lastSeen > 2000) pause(true);
  if (scene === 'paused' && autoPaused && seenSince !== null && t - seenSince > 1000) resume();
  if (sound) sound.level = scene !== 'playing' || game.waiting ? 0 : modeId === 'rapids' ? 2 : 1;
  if (scene === 'menu' || scene === 'setup' || scene === 'over') river += dt * 1.2;

  const mine = watching() ? seen : { x: keys.lane, ducked: keys.duck || clock < keys.until };
  const want = scene === 'playing' || scene === 'paused' ? (scene === 'playing' ? mine?.x : null) ?? raftX : watching() && scene === 'setup' && seen ? seen.x : calm ? 0 : Math.sin(clock * 0.5) * 0.5;
  const before = raftX;
  // The camera is already smooth. Keys jump from lane to lane, so the raft needs a moment to glide over.
  raftX += (want - raftX) * (1 - Math.exp(-dt / (watching() && scene === 'playing' ? 0.05 : scene === 'playing' ? 0.11 : 0.4)));
  const moving = (raftX - before) / Math.max(dt, 0.001);
  if (Math.abs(moving) > 1.2 && Math.sign(moving) !== side) side = Math.sign(moving), sound?.step();
  tilt += ((calm ? 0 : Math.max(-0.12, Math.min(0.12, moving * 0.035))) - tilt) * (1 - Math.exp(-dt / 0.09));
  stroke += dt * (3 + Math.abs(moving) * 3);
  // Under a branch that let us through, everyone keeps their head down.
  const under = game?.items.some((i) => i.kind === 'branch' && i.ok && !i.lift && i.at - game.pos < 1 && i.at > game.pos - 0.3);
  const down = scene === 'playing' && (mine?.ducked || under) ? 1 : scene === 'playing' && watching() && seen ? Math.max(0, Math.min(0.5, seen.drop)) : 0;
  low += (down - low) * (1 - Math.exp(-dt / 0.06));
  if (scene === 'playing') play(dt, mine);
}
function play(dt, mine) {
  for (const i of game.items) if (i.lifting) i.lift = Math.min(1, (i.lift ?? 0) + dt * 2);
  const events = game.update(dt, { x: raftX, ducked: !!mine?.ducked });
  for (const e of events) {
    if (e === 'helped') for (const i of game.items) if (i.kind === 'branch' && i.ok && !i.over) (i.lifting = true), (i.lift = 0.01);
    if (e === 'bump' || e === 'bonk') spin = 0;
    if (['bump', 'duckling', 'friend', 'home'].includes(e)) splash = { x: raftX * LANE, t: 0, color: e === 'bump' ? world.foam : '#ffd034' };
    say(e);
    sound?.[e]?.();
    if (e === 'won' || e === 'lost') return finish(e === 'won');
  }
  if (events.length) showScore();
}

/** What to do right now: { text, look, dir }. dir is -1, 0 (down), 1 or undefined for no arrow. */
function order() {
  if (game.time < 2 && !game.passed && !game.caught) return { text: 'Off we go!' };
  if (cheer.left > 0) return cheer;
  const to = (lane) => Math.sign(lane - Math.round(raftX));
  const steer = (lane, there, what) => (to(lane) ? { text: what, look: 'go', dir: to(lane) } : { text: there, look: 'good' });
  const item = game.next;
  if (!item) return { text: game.items.some((i) => i.kind === 'end') ? 'Nearly there!' : '' };
  const eta = game.eta(item);
  if (item.kind === 'branch' && eta < 2.4) return eta < CALL ? { text: 'Duck!', look: 'go', dir: 0 } : { text: 'A branch! Get ready!' };
  if (item.kind === 'friend' && eta < 3.2) return steer(item.lane, 'Hold still!', `Get the ${item.who}!`);
  if (item.kind === 'docks' && eta < 3.4) {
    if (game.hinting) return steer(item.lane, 'Here! Duck!', `The ${FRIENDS[item.who]} is this way!`);
    const down = eta < 0.9;
    return { text: down ? `Go to the ${FRIENDS[item.who]}, then duck!` : `Find the ${FRIENDS[item.who]}!`, look: 'go', long: down };
  }
  const near = game.items.filter((i) => !i.over && !i.ok && Math.abs(i.at - item.at) < 0.1);
  const gift = near.find((i) => i.kind === 'duckling' || i.kind === 'heart');
  if (gift && game.eta(gift) < 3) return steer(gift.lane, 'Good spot!', gift.kind === 'heart' ? 'Get the heart!' : 'Get the duckling!');
  if (item.kind === 'rocks' && eta < 2.6) {
    const lane = Math.round(raftX);
    if (!item.lanes.includes(lane)) return { text: 'Good spot!', look: 'good' };
    const [open] = [-1, 0, 1].filter((l) => !item.lanes.includes(l)).sort((a, b) => Math.abs(a - raftX) - Math.abs(b - raftX));
    return { text: open < lane ? 'Step left!' : 'Step right!', look: 'go', dir: Math.sign(open - lane) };
  }
  return { text: '' };
}
let arrow;
function prompt() {
  arrow = undefined;
  if (scene !== 'playing') return;
  const { text, look = '', dir, long } = order();
  arrow = dir;
  if ($('prompt').textContent !== text) $('prompt').textContent = text;
  $('prompt').className = look;
  $('prompt').style.fontSize = long || text.length > 20 ? 'clamp(28px, min(8.5vh, 4.6vw), 84px)' : '';
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(place, 0, 0);
  ctx.setTransform(k, 0, 0, k, -view.left * k, -view.top * k);
  const pos = (game?.pos ?? 0) + river;
  drawRiver(ctx, view, world, pos, clock, calm);
  const resting = scene === 'menu' || scene === 'setup';
  const wide = innerWidth > 760;
  const wobble = calm || spin > 0.9 ? 0 : Math.sin(spin * 18) * 0.16 * (1 - spin / 0.9);
  const raft = () => {
    if (scene === 'setup' && watching()) return; // the camera picture is there
    ctx.save();
    if (scene === 'menu') ctx.translate(0, wide ? -210 : -60), ctx.scale(wide ? 0.72 : 0.6, wide ? 0.72 : 0.6), ctx.translate(0, wide ? 160 : 60);
    drawRaft(ctx, set, {
      x: raftX * LANE, clock, calm, tilt: tilt + wobble, flip: scene !== 'playing' && scene !== 'paused',
      pose: { low, stroke, side, mood: scene === 'over' ? 'happy' : 'smile' },
      ducklings: modeId === 'ducklings' ? game?.caught ?? 0 : 0, rider: game?.rider,
      blink: !!game && scene === 'playing' && game.time < game.safeUntil && !calm,
    });
    ctx.restore();
  };
  drawThings(ctx, set, game, view, { pos, clock, calm, raft, items: resting || !game ? [] : game.items.map((i) => shifted(i)) });
  if (scene === 'playing') {
    drawSplash(ctx, splash.x, RAFT_Y - 60, splash.t, splash.color, calm);
    if (arrow !== undefined) drawArrow(ctx, raftX * LANE + arrow * 190, arrow ? RAFT_Y - 150 : RAFT_Y - 380, arrow, clock, calm);
    if (game.rider) drawWish(ctx, set, game.rider, view.left + (wide ? 190 : 170), wide ? 300 : view.top + 330, clock, calm);
  }
  if (scene === 'over' && game.hearts > 0 && !calm) drawConfetti(ctx, view, clock - overSince);
}
/** The river also runs in the menu, so things are drawn that much further along. */
const shifted = (i) => (river ? Object.assign(Object.create(i), { at: i.at + river }) : i);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  update(dt, performance.now());
  prompt();
  draw();
  requestAnimationFrame(frame);
}
addEventListener('resize', resize);
resize();
buildWorlds();
settings();
showMenu();
// The question mark on the surprise button needs the game's own lettering.
document.fonts.load('40px Bagel').then(() => {
  buildWorlds();
  settings();
});
requestAnimationFrame(frame);
if (cameraWanted()) $('cameraOn').click(); // it was on in the page before this one

// For testers: open the page with ?test to inspect and drive the game from the console.
if (new URLSearchParams(location.search).has('test')) {
  window.game = {
    get state() {
      return { scene, modeId, world: world.id, seen, raftX, low, game, input: saved.input, tracker: tracker && { ...tracker.stats, delegate: tracker.delegate, running: tracker.running } };
    },
    begin, enter: (id) => enter(worldById(id)), pause, resume, update, draw, onBody, keys,
    /** Stands in for the camera, so a pretend body can play. */
    pretend() {
      tracker = { running: true, stop() { this.running = false; }, start: async () => {}, stats: {} };
      saved.input = 'body', lastSeen = performance.now(), document.body.classList.add('camera-on');
    },
  };
}
