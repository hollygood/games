import { BodyTracker } from '../../../shared/motion/body-tracker.js';
import { cameraWanted, handsAllowed, rememberCamera } from '../../../shared/motion/camera-choice.js';
import { BodyHand, HandPointer } from '../../../shared/motion/hand-pointer.js';
import { HOP_SIZES, JumpDetector } from '../../../shared/motion/jump-detector.js';
import { BIRD, Flight, GROUND, H, MODES } from './flight.js';
import { INK, drawDizzy, setScale } from './art.js';
import { WORLDS, anotherWorld, worldById } from './worlds.js';
import { Background } from './background.js';
import { Effects } from './effects.js';
import { Sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const ctx = canvas.getContext('2d', { alpha: false });
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Saved choices ----------
const STORE = 'flapjack';
const saved = { music: true, sfx: true, input: 'jump', size: 'medium', world: 'surprise', best: {} };
try {
  Object.assign(saved, JSON.parse(localStorage.getItem(STORE)));
} catch {
  // Private windows can refuse storage. The game still works, it just forgets.
}
if (!HOP_SIZES[saved.size]) saved.size = 'medium';
if (!worldById(saved.world)) saved.world = 'surprise';
const save = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify(saved));
  } catch {}
};

// ---------- State ----------
const background = new Background();
const effects = new Effects({ calm });
const jumps = new JumpDetector({ size: saved.size });
const pointer = new HandPointer({ onPress: () => sound?.ready() });
const hand = new BodyHand();
let sound = null;
let tracker = null;
let attempt = 0; // goes up when a camera start is no longer wanted
let scene = 'menu'; // menu, setup, ready, playing, paused, over
let modeId = 'little';
let world = null; // where this flight takes place, and who is flying
let flight = null;
let autoPaused = false;
let clock = 0;
let sceneTime = 0;
let player = { seen: false, ready: false, rise: 0 };
let lastSeen = 0;
let readySince = null;
let wing = 0; // 1 just after a flap, back to 0
let squash = 0;
let tilt = 0;
let cheer = 0;
let view = { left: 0, right: 1600, top: 0, bottom: H };
let k = 1;

const birdX = () => Math.max(130, Math.min(400, view.right * 0.27));

function resize() {
  const { innerWidth: w, innerHeight: h } = window;
  const fit = Math.min(h / H, w / 620);
  const spare = h / fit - H; // tall screens see more sky above and more cloth below
  view = { left: 0, right: w / fit, top: -spare * 0.55, bottom: H + spare * 0.45 };
  // Very sharp screens gain nothing visible past this and lose smoothness.
  const dpr = Math.min(devicePixelRatio || 1, Math.sqrt(3.2e6 / (w * h)), 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  k = fit * dpr;
  setScale(k);
  if (world) background.show(world, k);
  if (flight) {
    const shift = birdX() - flight.x;
    flight.x += shift;
    flight.nextTower += shift;
    for (const o of [...flight.towers, ...flight.snacks]) o.x += shift;
  }
}

const say = (text) => ($('live').textContent = text);
const jumping = () => saved.input === 'jump' && !!tracker?.running;

// ---------- Worlds ----------
function enter(next) {
  world = next;
  background.show(world, k);
  effects.colors = world.bits;
  sound?.setWorld(world.id);
  document.body.classList.toggle('dark', !!world.dark);
}
const nextWorld = () => enter(worldById(saved.world) ?? anotherWorld(world));

/** One picture button for each hero, and one for a surprise. */
function buildWorldButtons() {
  const W = 128;
  const TALL = 116;
  const choice = (id, label, name, paint) => {
    const b = document.createElement('button');
    const picture = document.createElement('canvas');
    const text = document.createElement('span');
    picture.width = W * 2;
    picture.height = TALL * 2;
    const g = picture.getContext('2d');
    g.scale(2, 2);
    paint(g);
    text.textContent = name;
    b.dataset.world = id;
    b.setAttribute('aria-label', label);
    b.append(picture, text);
    b.onclick = () => {
      saved.world = id;
      save();
      applySettings();
      nextWorld();
      say(id === 'surprise' ? 'A surprise every time!' : label);
    };
    return b;
  };
  $('worlds').replaceChildren(
    choice('surprise', 'Surprise me', 'Surprise', (g) => {
      ['#40b0e8', '#48ced6', '#4a3aa8', '#a89cf0'].forEach((color, i) => {
        g.fillStyle = color;
        g.fillRect((i % 2) * (W / 2), i < 2 ? 0 : TALL / 2, W / 2, TALL / 2);
      });
      g.font = '84px "Titan One", sans-serif';
      g.textAlign = 'center';
      g.lineJoin = 'round';
      g.lineWidth = 14;
      g.strokeStyle = INK;
      g.strokeText('?', W / 2, TALL / 2 + 30);
      g.fillStyle = '#ffd84d';
      g.fillText('?', W / 2, TALL / 2 + 30);
    }),
    ...WORLDS.map((w) =>
      choice(w.id, `${w.heroName} in ${w.name}`, w.heroName, (g) => {
        const sky = g.createLinearGradient(0, 0, 0, TALL);
        sky.addColorStop(0, `rgb(${w.day[0].top})`);
        sky.addColorStop(1, `rgb(${w.day[0].low})`);
        g.fillStyle = sky;
        g.fillRect(0, 0, W, TALL);
        w.hero(g, W / 2 + 3, TALL / 2 + 6, { size: 0.86, flap: 0.3 });
      }),
    ),
  );
}

// ---------- Scenes ----------
function setScene(next) {
  scene = next;
  sceneTime = 0;
  readySince = null;
  document.body.dataset.scene = next;
  document.activeElement?.blur?.();
  pointer.rest();
  mood();
}
function mood() {
  if (!sound) return;
  sound.energy = scene !== 'playing' ? 0 : flight.streak >= 5 ? 3 : flight.gates >= 4 ? 2 : 1;
}

function showMenu() {
  attempt++;
  if (!world || flight) nextWorld();
  flight = null;
  effects.clear();
  setScene('menu');
  $('how').textContent = saved.input === 'jump' && !handsAllowed() ? 'Click a game, then step back and jump!' : jumping() ? 'Hold up one hand and point. Keep it on a picture or a game to choose!' : saved.input === 'jump' ? 'Turn the camera on below to choose with your hand. Or click a game, step back and jump!' : 'Pick who flies and click a game. Then press the space bar or tap to flap.';
  $('note').textContent = saved.input === 'jump' ? 'Clear some space around you first. The camera picture stays on this device.' : '';
  $('modes').replaceChildren(
    ...Object.entries(MODES).map(([id, m]) => {
      const b = document.createElement('button');
      const [name, blurb, best] = ['b', 'span', 'i'].map((tag) => document.createElement(tag));
      name.textContent = m.name;
      blurb.textContent = m.blurb;
      best.textContent = saved.best[id] ? `Best ${saved.best[id]}` : '';
      b.append(name, blurb, best);
      b.onclick = () => begin(id);
      return b;
    }),
  );
  $('useJump').setAttribute('aria-pressed', saved.input === 'jump');
  $('useKeys').setAttribute('aria-pressed', saved.input === 'keys');
  document.body.classList.toggle('jump', saved.input === 'jump');
}

function begin(id) {
  modeId = id;
  openSound();
  if (saved.input === 'jump' && !tracker?.running) openCamera(newFlight);
  else newFlight();
}
let afterCamera = newFlight; // where to go once the camera can see the player

function newFlight() {
  if (flight) nextWorld(); // the first flight is in the world the menu shows
  flight = new Flight(modeId, { birdX: birdX() });
  effects.clear();
  cheer = 0;
  getReady('take off');
}

/** The world waits here until the player jumps. Used at the start and after every pause. */
function getReady(toDo) {
  setScene('ready');
  const text = jumping() ? `Jump to ${toDo}!` : `Press space or tap to ${toDo}!`;
  const who = document.createElement('small');
  who.textContent = flight.time ? '' : `${world.heroName} in ${world.name}`;
  $('prompt').replaceChildren(text, who);
  say(`${text} ${who.textContent}`);
  updateHud(true);
}

function pause(auto = false) {
  if (scene !== 'playing' && scene !== 'ready') return;
  autoPaused = auto;
  setScene('paused');
  $('pauseTitle').textContent = auto ? 'Where did you go?' : 'Paused';
  $('pauseText').textContent = auto ? 'Step back in front of the camera and stand still for a moment.' : `Take a breather. ${world.heroName} will wait.`;
  say($('pauseTitle').textContent);
}
const resume = () => getReady(flight?.time ? 'carry on' : 'take off');

function finish() {
  const best = flight.score > (saved.best[modeId] ?? 0);
  if (best) {
    saved.best[modeId] = flight.score;
    save();
  }
  setScene('over');
  sound?.finish(best);
  if (best) effects.confetti(view);
  $('overTitle').textContent = best ? 'New best!' : flight.mode.seconds < Infinity ? 'Lovely flying!' : 'Good flight!';
  $('overScore').textContent = flight.score;
  const n = (count, one, many = one + 's') => `${count} ${count === 1 ? one : many}`;
  $('overStats').textContent = `${n(flight.gates, 'tower')}, ${n(flight.berries, ...world.treats)} and ${n(flight.flaps, jumping() ? 'jump' : 'flap')}.` + (best ? '' : ` Your best is ${saved.best[modeId] ?? 0}.`);
  $('overHint').textContent = '';
  say(`${$('overTitle').textContent} Score ${flight.score}.`);
}

// ---------- One jump, wherever it came from ----------
const REST = 2.2; // seconds before a jump can start the next game
function jumped() {
  if (scene === 'ready') setScene('playing');
  else if (scene === 'over' && sceneTime > REST) {
    newFlight();
    setScene('playing');
  }
  if (scene !== 'playing') return;
  flight.flap();
  wing = 1;
  squash = -1;
  effects.puff(flight.x - 10, flight.y);
  sound?.flap();
  mood();
}

// ---------- HUD ----------
let shown = {};
function updateHud(force) {
  if (!flight) return;
  const { score, hearts, mode } = flight;
  const time = mode.seconds < Infinity ? Math.ceil(flight.timeLeft) : '';
  if (force || score !== shown.score) {
    $('score').textContent = score;
    if (!force && !calm) $('score').animate?.([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], 220);
  }
  if (force || time !== shown.time) $('time').textContent = time;
  if (force || hearts !== shown.hearts) {
    const total = mode.hearts === Infinity ? 0 : mode.hearts;
    $('hearts').replaceChildren(
      ...Array.from({ length: total }, (_, i) => {
        const s = document.createElement('span');
        s.className = i < hearts ? 'heart' : 'heart lost';
        return s;
      }),
    );
    $('hearts').setAttribute('aria-label', total ? `${hearts} hearts left` : '');
  }
  shown = { score, hearts, time };
}

function react(events) {
  const { x, y } = flight;
  for (const e of events) {
    if (e.type === 'pass') {
      sound?.pass(e.streak);
      effects.word('+1', x + 60, y - 80, { size: 54, color: '#ffd84d', life: 0.8 });
      if (e.streak % 5 === 0) {
        sound?.cheer();
        cheer = 1.2;
        effects.stars(x, y, 12);
        effects.word(`${e.streak} in a row!`, view.right / 2, 300, { size: Math.min(88, view.right / 9), life: 1.4 });
      }
    } else if (e.type === 'berry') {
      sound?.berry();
      effects.juice(e.x, e.y);
      effects.word('+1', e.x, e.y - 50, { size: 44, life: 0.7 });
    } else if (e.type === 'bump') {
      sound?.bump();
      effects.crumbs(x + 30, e.ground ? GROUND - 20 : y);
      squash = 1;
    } else if (e.type === 'heart-back') {
      sound?.heart();
      effects.word('Heart back!', view.right / 2, 400, { size: 60, color: '#ff8a97', life: 1.4 });
    } else if (e.type === 'land') {
      sound?.land();
      effects.dust(x, GROUND);
      squash = 0.8;
    } else if (e.type === 'over') finish();
  }
  mood();
}

// ---------- Input: camera ----------
function onBody(body, t) {
  player = jumps.update(body, t);
  if (player.seen) lastSeen = t;
  if (player.ready) readySince ??= t;
  else if (!player.seen && t - lastSeen > 700) readySince = null;
  drawPreview(body);
  if (scene === 'setup' && !$('setup').classList.contains('trouble')) coach(body, t);
  // Arms fly about in a jump, so during play the pointer only shows up on the pause button.
  pointer.update(hand.update(body, t), t, { quiet: scene !== 'menu' && scene !== 'paused' && scene !== 'over' });
  if (saved.input === 'jump' && player.jumped) jumped();
}

/** Helps the player find a good place to stand. */
function coach(body, t) {
  const hips = body && body.hipL.sure > 0.5 && body.hipR.sure > 0.5;
  let title = 'Stand still for a moment';
  let text = 'I am working out how tall you are.';
  if (!player.seen) [title, text] = ['Step in front of the camera', 'Stand back until your head and tummy are in the picture.'];
  // Without the hips it still works, a little less exactly, so do not make anyone wait for ever.
  else if (!hips && sceneTime < 8) [title, text] = ['Take a big step back', 'I want to see you from your head to your hips.'];
  else if (readySince !== null && t - readySince > 500) {
    sound?.ready();
    return afterCamera();
  }
  if ($('setupTitle').textContent !== title) {
    $('setupTitle').textContent = title;
    $('setupText').textContent = text;
  }
}

const dots = $('dots').getContext('2d');
function drawPreview(body) {
  const box = $('dots');
  const [w, h] = [box.width, box.height];
  dots.clearRect(0, 0, w, h);
  $('camera').classList.toggle('seen', player.seen);
  $('cameraText').textContent = player.seen ? '' : 'I cannot see you';
  if (!body || !player.seen) return;
  const at = (p) => [(p.x / body.aspect) * w, p.y * h];
  const line = (...points) => {
    dots.beginPath();
    for (const p of points) dots.lineTo(...at(p));
    dots.stroke();
  };
  dots.lineCap = dots.lineJoin = 'round';
  dots.strokeStyle = '#ffd84d';
  dots.lineWidth = 9;
  const { shoulderL: a, shoulderR: b, hipL: c, hipR: d } = body;
  if (c.sure > 0.5 && d.sure > 0.5) line(a, b, d, c, a);
  else line(a, b);
  if (hand.reach && hand.side && scene !== 'playing') {
    // The hand moves the pointer over the whole screen from inside this box.
    const { left, right, top, bottom } = hand.reach;
    const [x, y] = at({ x: left, y: top });
    const [x2, y2] = at({ x: right, y: bottom });
    dots.strokeStyle = '#ffffff';
    dots.lineWidth = 5;
    dots.strokeRect(x, y, x2 - x, y2 - y);
    dots.fillStyle = '#ffd84d';
    dots.beginPath();
    dots.arc(x + hand.point.x * (x2 - x), y + hand.point.y * (y2 - y), 16, 0, 7);
    dots.fill();
  }
  // Shoulders over this line make a flap.
  const standing = jumps.parts.get('shoulders');
  if (standing && player.ready) {
    const y = (standing.level - jumps.need * jumps.torso) * h;
    dots.strokeStyle = player.rise > jumps.need ? '#6dff9e' : '#ffffff';
    dots.lineWidth = 6;
    dots.setLineDash([16, 14]);
    dots.beginPath();
    dots.moveTo(0, y);
    dots.lineTo(w, y);
    dots.stroke();
    dots.setLineDash([]);
  }
}

const TROUBLE = {
  denied: 'The camera is blocked. Click the camera icon in the address bar, allow it, then try again. On a Mac, also check System Settings, Privacy & Security, Camera.',
  missing: 'No camera was found. Plug one in and try again, or use the space bar.',
  busy: 'Another app is using the camera. Close it and try again, or use the space bar.',
  insecure: 'The camera only works on a secure page. Open this address with https:// at the start, or use the space bar.',
  unsupported: 'This browser cannot use the camera here. Open the page in Chrome or Safari, or use the space bar.',
  model: 'Jump tracking could not start in this browser. Try Chrome, or use the space bar.',
  failed: 'The camera did not start. Try again, or use the space bar.',
};

async function openCamera(then) {
  afterCamera = then;
  const mine = ++attempt;
  setScene('setup');
  $('setup').classList.remove('trouble');
  $('setupTitle').textContent = 'Starting the camera';
  jumps.reset();
  player = { seen: false, ready: false, rise: 0 };
  tracker ??= new BodyTracker({ onBody, onLost: cameraLost, video: $('video') });
  try {
    await tracker.start((step) => {
      if (mine !== attempt) return;
      $('setupText').textContent = step === 'camera' ? 'Choose Allow if your browser asks.' : 'Getting ready to spot your jumps. The first time takes a moment.';
      if (step === 'model') showCamera();
    });
    if (mine !== attempt) closeCamera(); // they went back to the menu, or chose the space bar
    else rememberCamera(true);
    if (mine === attempt && then === showMenu) showMenu();
  } catch (e) {
    console.error(e);
    if (mine !== attempt) return;
    rememberCamera(false);
    closeCamera();
    $('setup').classList.add('trouble');
    $('setupTitle').textContent = 'No camera yet';
    $('setupText').textContent = TROUBLE[e.reason] ?? TROUBLE.failed;
  }
}
function showCamera() {
  const { videoWidth: w, videoHeight: h } = $('video');
  if (w && h) {
    $('dots').height = Math.round((480 * h) / w);
    $('camera').style.aspectRatio = `${w} / ${h}`;
  }
  document.body.classList.add('camera-on');
}
function closeCamera() {
  tracker?.stop();
  pointer.update([], performance.now());
  document.body.classList.remove('camera-on');
}
function cameraLost() {
  pointer.update([], performance.now());
  document.body.classList.remove('camera-on');
  pause();
  if (scene === 'setup') {
    $('setup').classList.add('trouble');
    $('setupTitle').textContent = 'No camera yet';
    $('setupText').textContent = TROUBLE.failed;
  } else $('pauseText').textContent = 'The camera was disconnected. You can carry on with the space bar, or turn the camera on again below.';
}

// ---------- Input: keyboard, mouse, touch ----------
// These always work, so a grown-up can help out and nobody needs a camera.
canvas.addEventListener('pointerdown', () => jumped());
addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const key = e.key.toLowerCase();
  if ((key === ' ' || key === 'enter') && document.activeElement?.tagName === 'BUTTON') return;
  if (key === ' ' || key === 'arrowup') {
    e.preventDefault();
    if (scene === 'paused') resume();
    else jumped();
  } else if (key === 'escape' || key === 'p') scene === 'paused' ? resume() : pause();
  else if (key === 'm') toggle('music');
  else if (scene === 'menu' && '123'.includes(key)) begin(Object.keys(MODES)[key - 1]);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    sound?.sequencer.stop();
  } else sound?.sequencer.start();
});

// ---------- Buttons and settings ----------
function applySettings() {
  sound?.e.setLevel('music', saved.music, 0.36);
  sound?.e.setLevel('sfx', saved.sfx, 1.9);
  const waiting = sound && sound.e.ctx.state !== 'running'; // browsers want one real click or tap, a hand is not enough
  for (const [id, name] of [['music', 'Music'], ['sfx', 'Sounds']]) {
    $(id).textContent = `${name}: ${!saved[id] ? 'off' : waiting ? 'click to start' : 'on'}`;
    $(id).classList.toggle('off', !saved[id]);
  }
  $('size').textContent = `Jump size: ${saved.size}`;
  for (const b of $('worlds').children) b.setAttribute('aria-pressed', b.dataset.world === saved.world);
  jumps.size = saved.size;
}
function toggle(name) {
  if (saved[name] && sound && sound.e.ctx.state !== 'running') return; // this click starts the sound instead
  saved[name] = !saved[name];
  save();
  applySettings();
}
function useInput(input) {
  saved.input = input;
  save();
  if (input !== 'keys') return;
  rememberCamera(false);
  closeCamera();
}
$('music').onclick = () => toggle('music');
$('sfx').onclick = () => toggle('sfx');
$('size').onclick = () => {
  const names = Object.keys(HOP_SIZES);
  saved.size = names[(names.indexOf(saved.size) + 1) % names.length];
  save();
  applySettings();
};
for (const [id, input] of [['useJump', 'jump'], ['useKeys', 'keys']]) {
  $(id).onclick = () => {
    useInput(input);
    showMenu();
    $(id).focus();
  };
}
$('cameraOff').onclick = () => {
  useInput('keys');
  autoPaused = false;
  if (scene === 'menu') showMenu();
  else {
    document.body.classList.remove('jump');
    $('pauseTitle').textContent = 'Paused';
    $('pauseText').textContent = 'The camera is off. Carry on with the space bar or by tapping, or turn it on again below.';
  }
  say('The camera is off.');
};
$('cameraOn').onclick = () => {
  openSound();
  useInput('jump');
  document.body.classList.add('jump');
  openCamera(scene === 'paused' ? resume : showMenu);
};
$('pause').onclick = () => pause();
$('resume').onclick = resume;
$('again').onclick = newFlight;
$('quit').onclick = $('toMenu').onclick = $('setupBack').onclick = showMenu;
$('setupRetry').onclick = () => openCamera(afterCamera);
$('setupKeys').onclick = () => {
  attempt++;
  useInput('keys');
  afterCamera();
};

function openSound() {
  try {
    if (!sound) {
      sound = new Sound();
      sound.e.ctx.addEventListener('statechange', applySettings);
    }
    sound.setWorld(world.id);
    applySettings();
    sound.e.wake();
    sound.sequencer.start();
  } catch (e) {
    console.warn('Playing without sound', e);
  }
}

// ---------- Loop ----------
function update(dt) {
  clock += dt;
  sceneTime += dt;
  const t = performance.now();
  if (jumping()) {
    if ((scene === 'playing' || scene === 'ready') && t - lastSeen > 1500) pause(true);
    else if (scene === 'paused' && autoPaused && player.ready && t - lastSeen < 300 && readySince !== null && t - readySince > 500) {
      sound?.ready();
      resume();
    }
  }
  if (scene === 'playing') react(flight.update(dt, view.right - flight.x));
  if (scene === 'over') {
    // After the last bump the bird drifts down to the ground.
    if (flight.y < GROUND - BIRD) flight.y = Math.min(GROUND - BIRD, flight.y + 260 * dt);
    if (sceneTime > REST && !$('overHint').textContent) $('overHint').textContent = jumping() ? 'Jump to fly again!' : 'Press space to fly again!';
  }
  if (scene !== 'paused') effects.update(dt);
  wing = Math.max(0, wing - dt * 3.2);
  squash += (0 - squash) * Math.min(1, dt * 9);
  cheer = Math.max(0, cheer - dt);
  const lean = flight && scene === 'playing' && !flight.grounded ? Math.max(-0.38, Math.min(0.42, flight.vy / 900)) : 0;
  tilt += (lean - tilt) * Math.min(1, dt * 10);
}

/** 0 wing up, 1 wing down: one full beat after each flap, then a gentle glide. */
function wingPose() {
  if (wing > 0) return 0.5 + 0.5 * Math.sin((1 - wing) * Math.PI * 4);
  return calm ? 0.35 : 0.35 + Math.sin(clock * 5) * 0.12;
}

function draw() {
  const shake = effects.shake * 26;
  const [sx, sy] = [Math.sin(clock * 71) * shake, Math.cos(clock * 83) * shake];
  ctx.setTransform(k, 0, 0, k, sx * k, (sy - view.top) * k);
  const wide = { left: -12, right: view.right + 12, top: view.top - 12, bottom: view.bottom + 12 };
  const x = flight?.distance ?? (calm ? 0 : clock * 40);
  background.draw(ctx, wide, x, flight?.time ?? 0, calm ? 0 : clock);

  const blink = clock % 3.4 < 0.13;
  if (!flight) {
    if (scene === 'menu') drawMenuHero(blink);
    background.drawGround(ctx, wide, x);
    return;
  }
  for (const t of flight.towers) {
    world.high(ctx, t.x, t.gapY - t.gap / 2, wide.top, t.look, clock, calm);
    world.low(ctx, t.x, t.gapY + t.gap / 2, GROUND, t.look);
  }
  background.drawGround(ctx, wide, x);
  for (const s of flight.snacks) world.treat(ctx, s.x, s.y, clock, calm);

  const dizzy = flight.safe > 0.5 || (scene === 'over' && flight.hearts <= 0);
  const walking = flight.grounded && scene === 'playing';
  if (flight.y < GROUND) {
    ctx.fillStyle = 'rgba(74,36,16,.18)';
    const s = 0.5 + (flight.y / GROUND) * 0.5;
    ctx.beginPath();
    ctx.ellipse(flight.x, GROUND + 12, 44 * s, 9 * s, 0, 0, 7);
    ctx.fill();
  }
  world.hero(ctx, flight.x, flight.y + (walking && !calm ? -Math.abs(Math.sin(clock * 11)) * 5 : 0), {
    tilt: dizzy && !calm ? Math.sin(clock * 9) * 0.25 : tilt,
    flap: flight.grounded && wing === 0 ? 0.55 : wingPose(),
    face: dizzy ? 'dizzy' : cheer > 0 || scene === 'over' ? 'cheer' : 'fly',
    walk: flight.grounded ? (walking ? clock * 11 : 0) : null,
    blink, squash,
  });
  if (dizzy) drawDizzy(ctx, flight.x, flight.y, calm ? 0 : clock);
  effects.draw(ctx);
  effects.drawWords(ctx);
}

function drawMenuHero(blink) {
  const roomy = innerWidth > 760;
  if (!roomy) return; // on a phone the choices fill the screen
  // One hop every two seconds shows what the game is about.
  const p = (clock % 2) / 0.9;
  const hop = calm || p > 1 ? 0 : Math.sin(p * Math.PI);
  const size = 2.7;
  const x = view.right * 0.77;
  const top = 560;
  ctx.save();
  ctx.translate(x, top);
  ctx.scale(1.55, 1.55);
  world.low(ctx, 0, 0, (GROUND - top) / 1.55, 7);
  ctx.restore();
  world.hero(ctx, x, top - 48 * size - world.perch - hop * 150, {
    size, flap: hop ? 0.5 + 0.5 * Math.sin(p * Math.PI * 4) : 0.55, face: hop > 0.3 ? 'cheer' : 'fly', walk: hop ? null : 0, blink,
    squash: hop ? -hop * 0.4 : p > 1 && p < 1.3 ? 0.7 : 0,
  });
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  updateHud();
  draw();
  requestAnimationFrame(frame);
}

addEventListener('resize', resize);
resize();
buildWorldButtons();
applySettings();
showMenu();
// The question mark on the surprise button needs the game's own lettering.
document.fonts.load('40px "Titan One"').then(() => {
  buildWorldButtons();
  applySettings();
});
requestAnimationFrame(frame);
if (cameraWanted()) $('cameraOn').click(); // it was on in the page before this one

// For testers: open the page with ?test to inspect and drive the game from the console.
if (new URLSearchParams(location.search).has('test')) {
  window.game = {
    get state() {
      return { scene, modeId, world: world.id, view, player, flight, input: saved.input, tracker: tracker && { ...tracker.stats, delegate: tracker.delegate, running: tracker.running } };
    },
    begin, enter: (id) => enter(worldById(id)), pause, resume, jumped, onBody, update, draw, jumps, effects,
    get sound() { return sound; },
  };
}
