import { BodyTracker } from '../../../shared/motion/body-tracker.js';
import { cameraWanted, handsAllowed, rememberCamera } from '../../../shared/motion/camera-choice.js';
import { BodyHand, HandPointer } from '../../../shared/motion/hand-pointer.js';
import { drawBear, drawCoach, drawConfetti, drawHero, drawPlace, drawTreat } from './art.js';
import { POSES, isPose } from './poses.js';
import { MODES, Sneak } from './sneak.js';
import { Sound } from './sound.js';
import { STEP, WOBBLE, WiggleMeter } from './wiggle.js';
import { WORLDS, anotherWorld, worldById } from './worlds.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const ctx = canvas.getContext('2d', { alpha: false });
const place = document.createElement('canvas'); // the part of the picture that never moves
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Saved choices ----------
const STORE = 'shh-bear';
const saved = { music: true, sfx: true, input: 'body', wobble: 'medium', world: 'surprise', best: {} };
try {
  Object.assign(saved, JSON.parse(localStorage.getItem(STORE)));
} catch {
  // Private windows can refuse storage. The game still works, it just forgets.
}
if (!WOBBLE[saved.wobble]) saved.wobble = 'medium';
if (!worldById(saved.world)) saved.world = 'surprise';
const save = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify(saved));
  } catch {}
};

let scene = 'menu'; // menu, setup, playing, paused, over
let modeId = 'sneak';
let world = null;
let game = null;
let sound = null;
let tracker = null;
let attempt = 0; // goes up when a camera start is no longer wanted
let afterCamera = null;
let autoPaused = false;
const meter = new WiggleMeter();
const hand = new BodyHand();
const pointer = new HandPointer({ onPress: () => sound?.ready() });
let player = { seen: false, steps: 0, wiggle: 0 };
let body = null; // the last one seen
let lastSeen = 0;
let seenSince = null;
let lastStep = -Infinity;
let held = false; // the space bar or a finger, which tiptoes while it is down
let clock = 0;
let walk = 0;
let snoreAt = 0;
let news = null; // a word to show for a moment: { text, left }
let wasPosed = false;
let idle = 0; // seconds without a step while the bear sleeps
let overSince = 0;
let k = 1;
let view;

const watching = () => !!tracker?.running;

function resize() {
  const { innerWidth: w, innerHeight: h } = window;
  const fit = Math.min(w / 1600, h / 900);
  const dpr = Math.min(devicePixelRatio || 1, Math.sqrt(3.2e6 / (w * h)));
  view = { left: 800 - w / fit / 2, right: 800 + w / fit / 2, top: 900 - h / fit, bottom: 900 };
  if (h / fit > 1000) view = { ...view, top: view.top * 0.6, bottom: 900 - view.top * 0.4 };
  k = fit * dpr;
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
function enter(next) {
  world = next;
  sound?.setWorld(world);
  paintPlace();
}
const nextWorld = () => enter(worldById(saved.world) ?? anotherWorld(world));

/** A picture button for every world, and one for a surprise. */
function buildWorlds() {
  const [W, TALL] = [168, 112];
  const choice = (id, name, paint) => {
    const [b, picture, text] = ['button', 'canvas', 'span'].map((tag) => document.createElement(tag));
    [picture.width, picture.height] = [W * 2, TALL * 2];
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
        g.fillStyle = w.sky[1];
        g.fillRect((i % 2) * W, i < 2 ? 0 : TALL, W, TALL);
      });
      g.font = '170px "Titan One", sans-serif';
      g.textAlign = 'center';
      g.lineJoin = 'round';
      g.lineWidth = 28;
      g.strokeStyle = '#1a1430';
      g.strokeText('?', W, TALL + 60);
      g.fillStyle = '#ffcf4a';
      g.fillText('?', W, TALL + 60);
    }),
    ...WORLDS.map((w) =>
      choice(w.id, w.name, (g) => {
        g.fillStyle = w.sky[1];
        g.fillRect(0, 0, W * 2, TALL * 2);
        g.setTransform(0.62, 0, 0, 0.62, W - 1220 * 0.62, 14 - 365 * 0.62);
        drawBear(g, w, { bear: 'awake', since: 1, clock: 0, stack: 0 });
      }),
    ),
  );
}

// ---------- Scenes ----------
function setScene(next) {
  scene = next;
  document.body.dataset.scene = next;
  document.activeElement?.blur?.();
  held = false;
  pointer.rest();
}
function showMenu() {
  attempt++;
  if (!world || game) nextWorld();
  game = null;
  setScene('menu');
  $('how').textContent = saved.input === 'body' && !handsAllowed()
    ? 'Click a game, then step back!'
    : watching()
      ? 'Hold up one hand and point. Keep it on a picture or a game to choose!'
      : saved.input === 'body'
        ? 'Turn the camera on below to choose with your hand. Or click a game and step back!'
        : 'Pick a place and click a game. Hold the space bar to tiptoe, let go to freeze.';
  $('note').textContent = saved.input === 'body' ? 'Clear some space around you first. The camera picture stays on this device.' : '';
  $('modes').replaceChildren(
    ...Object.entries(MODES).map(([id, m]) => {
      const [b, name, blurb, best] = ['button', 'b', 'span', 'i'].map((tag) => document.createElement(tag));
      const top = saved.best[id];
      name.textContent = m.name;
      blurb.textContent = m.blurb;
      best.textContent = !top ? '' : id === 'tricky' ? `Best ${top}` : '\u2605'.repeat(top);
      if (top && id !== 'tricky') best.setAttribute('aria-label', `Best ${top} of 3 stars`);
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
  if (game) nextWorld(); // the first game is in the world the menu shows
  game = new Sneak(modeId);
  [walk, idle, news, wasPosed] = [0, 0, null, false];
  setScene('playing');
  showHearts();
}
function showHearts() {
  const { hearts, mode } = game;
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
function finish(won) {
  const { pots, caught, stars, mode } = game;
  const lives = mode.hearts < Infinity;
  const result = lives ? pots : stars;
  const best = result > (saved.best[modeId] ?? 0);
  if (best) {
    saved.best[modeId] = result;
    save();
  }
  setScene('over');
  overSince = clock;
  const haul = `${pots} ${world.treat[pots === 1 ? 0 : 1]}`;
  $('overTitle').textContent = won && lives ? 'You beat the tricky bear!' : won ? 'You got them all!' : best ? 'New best!' : 'What a sneaker!';
  $('overStats').textContent = lives
    ? `You got ${haul}.${best || won ? '' : ` Your best is ${saved.best[modeId] ?? 0}.`}`
    : caught === 0
      ? `${world.hero.name} got ${haul}, and the bear never saw you!`
      : `${world.hero.name} got ${haul}. The bear saw you ${caught === 1 ? 'once' : `${caught} times`}.`;
  const row = lives ? 0 : 3;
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
  $('pauseText').textContent = auto ? 'Step back in front of the camera.' : 'The bear is having a nap.';
}
function resume() {
  game.settle();
  idle = 0;
  setScene('playing');
}

// ---------- Camera ----------
function onBody(seen, t) {
  body = seen;
  player = meter.update(body, t);
  if (player.seen) {
    lastSeen = t;
    seenSince ??= t;
    if (player.steps > STEP) lastStep = t;
  } else if (t - lastSeen > 700) seenSince = null;
  drawPreview();
  $('cameraText').textContent = !player.seen ? 'I cannot see you' : player.wiggle > tooMuch() ? 'Moving' : t - lastStep < 250 ? 'Moving a little' : 'Still';
  const points = hand.update(body, t);
  if (scene === 'setup' && !$('setup').classList.contains('trouble')) coach(t);
  // Arms move while tiptoeing, so during play the pointer only shows up on the pause button.
  pointer.update(points, t, { quiet: scene === 'playing' || scene === 'setup' });
}
/** Holding both arms up is wobbly, so a disguise may sway more than a statue. */
const tooMuch = () => WOBBLE[saved.wobble] * (game?.pose ? 1.5 : 1);

const dots = $('dots').getContext('2d');
function drawPreview() {
  const { width: w, height: h } = $('dots');
  dots.clearRect(0, 0, w, h);
  $('camera').classList.toggle('seen', player.seen);
  if (!body || !player.seen) return;
  const at = (p) => [(p.x / body.aspect) * w, p.y * h];
  dots.lineCap = dots.lineJoin = 'round';
  dots.lineWidth = 9;
  dots.strokeStyle = '#ffcf4a';
  for (const names of [['wristL', 'shoulderL', 'shoulderR', 'wristR'], ['shoulderL', 'hipL', 'hipR', 'shoulderR'], ['hipL', 'kneeL', 'ankleL'], ['hipR', 'kneeR', 'ankleR']]) {
    dots.beginPath();
    for (const p of names.map((n) => body[n])) if (p.sure > 0.5) dots.lineTo(...at(p));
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
function coach(t) {
  const legs = body && body.kneeL.sure > 0.5 && body.kneeR.sure > 0.5;
  const waited = seenSince === null ? 0 : t - seenSince;
  if (!player.seen) guide('Step in front of the camera', 'Stand back so I can see all of you.');
  // Hips and shoulders bob too, so it works without the knees. Do not make anyone wait for ever.
  else if (!legs && waited < 8000) guide('Take a big step back', 'I want to see your knees.');
  else if (waited > 700) {
    sound?.ready();
    afterCamera();
  }
}
function guide(title, text) {
  if ($('setupTitle').textContent !== title) $('setupTitle').textContent = title;
  if ($('setupText').textContent !== text) $('setupText').textContent = text;
}
const TROUBLE = {
  denied: 'The camera is blocked. Click the camera icon in the address bar, allow it, then try again.',
  insecure: 'The camera only works on a secure page. Open this address with https:// at the start, or use the space bar.',
  unsupported: 'This browser cannot use the camera here. Open the page in Chrome or Safari, or use the space bar.',
  missing: 'No camera was found. Plug one in and try again, or use the space bar.',
  busy: 'Another app is using the camera. Close it and try again, or use the space bar.',
};
async function openCamera(then) {
  afterCamera = then;
  const mine = ++attempt;
  setScene('setup');
  $('setup').classList.remove('trouble');
  guide('Starting the camera', 'Choose Allow if your browser asks.');
  meter.reset();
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
    guide('No camera yet', TROUBLE[e.reason] ?? 'The camera did not start. Try again, or use the space bar.');
  }
}
function closeCamera() {
  tracker?.stop();
  pointer.update([], performance.now());
  document.body.classList.remove('camera-on');
}
function cameraLost() {
  closeCamera();
  pause();
  if (scene === 'setup') {
    $('setup').classList.add('trouble');
    guide('No camera yet', 'The camera stopped. Try again, or use the space bar.');
  } else if (scene === 'paused') {
    autoPaused = false;
    $('pauseText').textContent = 'The camera stopped. Turn it on below, or hold the space bar to tiptoe.';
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
  $('wobble').textContent = `Bear's eyes: ${{ kind: 'sleepy', medium: 'normal', strict: 'sharp' }[saved.wobble]}`;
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
$('wobble').onclick = () => {
  const names = Object.keys(WOBBLE);
  saved.wobble = names[(names.indexOf(saved.wobble) + 1) % names.length];
  save();
  settings();
};
$('cameraOff').onclick = () => {
  autoPaused = false;
  useInput('keys');
  if (scene === 'menu') showMenu();
  else {
    $('pauseTitle').textContent = 'Paused';
    $('pauseText').textContent = 'The camera is off. Hold the space bar to tiptoe, and let go to freeze.';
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
canvas.addEventListener('pointerdown', () => (held = true));
for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, () => (held = false));
addEventListener('keydown', (e) => {
  if (e.key === ' ' && scene === 'playing') {
    e.preventDefault();
    held = true;
  } else if (scene === 'menu' && '123'.includes(e.key)) begin(Object.keys(MODES)[e.key - 1]);
  else if (e.key === 'm') toggle('music');
  else if ((e.key === 'Escape' || e.key === 'p') && !e.repeat) scene === 'paused' ? resume() : pause();
});
addEventListener('keyup', (e) => e.key === ' ' && (held = false));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return sound?.sequencer.start();
  pause();
  sound?.sequencer.stop();
});

// ---------- Loop ----------
function update(dt, t) {
  clock += dt;
  if (watching() && scene === 'playing' && t - lastSeen > 1500) pause(true);
  if (scene === 'paused' && autoPaused && seenSince !== null && t - seenSince > 1000) resume();
  if (sound) sound.quiet = scene !== 'playing' || game.bear !== 'asleep';
  if (scene !== 'playing') return;
  // Feet touch the ground between steps, so a step counts for a moment after it.
  const stepping = watching() && t - lastStep < 350;
  const step = held ? 1 : stepping ? Math.min(1, Math.max(0.2, (player.steps - STEP) / 0.15)) : 0;
  const posed = watching() ? !!game.pose && isPose(game.pose, body) : !held;
  if (game.pose && posed && !wasPosed) sound?.posed();
  wasPosed = !!game.pose && posed;
  // A picture without a body in it is a tracking gap, not a slip.
  const events = game.update(dt, { step, wiggle: held || (watching() && player.wiggle > tooMuch()), posed: posed || !player.seen });
  if (game.walking) walk += dt * 9;
  idle = game.bear === 'asleep' && !step ? idle + dt : 0;
  if (news && (news.left -= dt) <= 0) news = null;
  for (const e of events) {
    sound?.[e]?.();
    if (e === 'safe') news = { text: 'Phew!', left: 1.2 };
    if (e === 'fooled') news = { text: 'Tricked you!', left: 1.2 };
    if (e === 'caught') showHearts();
    if (e === 'won' || e === 'lost') finish(e === 'won');
  }
  if (game.bear === 'asleep' && clock > snoreAt) {
    sound?.snore();
    snoreAt = clock + 3.7;
  }
}

function prompt() {
  if (scene !== 'playing') return;
  const pose = POSES[game.pose];
  const tiptoe = !watching() ? 'Hold space to tiptoe!' : idle > 2.5 ? 'Lift your knees!' : 'Tiptoe!';
  const [text, look] = {
    asleep: news ? [news.text, 'good'] : [tiptoe, ''],
    stirring: [pose?.ask ?? 'Shh...', ''],
    awake: [pose ? 'Hold it!' : 'FREEZE!', 'freeze'],
    grumpy: [(game.why === 'pose' && pose?.oops) || 'I saw you!', 'freeze'],
    carrying: [world.shout, 'good'],
  }[game.bear];
  if ($('prompt').textContent !== text) $('prompt').textContent = text;
  $('prompt').className = look;
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(place, 0, 0);
  ctx.setTransform(k, 0, 0, k, -view.left * k, -view.top * k);
  const won = game?.over && game.hearts > 0;
  const { bear, since, pots } = game ?? { bear: 'asleep', since: 0, pots: 0 };
  drawBear(ctx, world, { bear: scene === 'over' ? 'asleep' : bear, since, clock, calm, stack: Math.min(3, (game?.mode.pots ?? 3) - pots) });
  for (let i = 0; i < pots; i++) drawTreat(ctx, world, 50 + i * 66, 850, 0.8);
  const carrying = bear === 'carrying';
  const looking = bear === 'awake' || bear === 'stirring';
  const pose = looking && wasPosed ? game.pose : null;
  const mood = won ? 'happy' : scene !== 'over' && bear === 'grumpy' ? 'oops' : bear === 'awake' ? 'statue' : 'sneak';
  drawHero(ctx, world, 300 + (game?.place ?? 0) * 690, { walk: carrying ? clock * 18 : walk, mood, clock, calm, carry: won || carrying, facing: carrying ? -1 : 1, pose, arms: POSES[pose]?.arms });
  if (scene === 'playing') {
    if (looking && game.pose) drawCoach(ctx, 800, 360, { arms: POSES[game.pose].arms, done: wasPosed, clock, calm });
    else if (idle > 2.5 && watching()) drawCoach(ctx, 800, 360, { clock, calm });
  }
  if (won && !calm) drawConfetti(ctx, view, clock - overSince);
}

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
document.fonts.load('40px "Titan One"').then(() => {
  buildWorlds();
  settings();
});
requestAnimationFrame(frame);
if (cameraWanted()) $('cameraOn').click(); // it was on in the page before this one

// For testers: open the page with ?test to inspect and drive the game from the console.
if (new URLSearchParams(location.search).has('test')) {
  window.game = {
    get state() {
      return { scene, modeId, world: world.id, player, game, input: saved.input, tracker: tracker && { ...tracker.stats, delegate: tracker.delegate, running: tracker.running } };
    },
    begin, enter: (id) => enter(worldById(id)), pause, resume, update, draw,
  };
}
