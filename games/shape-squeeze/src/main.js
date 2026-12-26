import { cameraWanted, handsAllowed, rememberCamera } from '../../../shared/motion/camera-choice.js';
import { BodyHand, HandPointer } from '../../../shared/motion/hand-pointer.js';
import { CENTRE, GROUND, drawBurst, drawCard, drawChoice, drawConfetti, drawHero, drawPlace, drawTrack, drawWall, makeShade, makeWall } from './art.js';
import { POSES, SIZES, canFlip, fits, hint, target } from './poses.js';
import { Reader, ShapeTracker } from './reader.js';
import { Sound } from './sound.js';
import { MODES, Squeeze } from './squeeze.js';
import { WORLDS, anotherWorld, worldById } from './worlds.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const ctx = canvas.getContext('2d', { alpha: false });
const place = document.createElement('canvas'); // the part of the picture that never moves
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Saved choices ----------
const STORE = 'shape-squeeze';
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

const REST = { arms: [[14, 8], [14, 8]], legs: [[5, 2, 1, 1], [5, 2, 1, 1]], lean: 0 };
const NOFIT = { arms: [false, false], legs: false, lean: false, all: false };
let scene = 'menu'; // menu, setup, playing, paused, over
let modeId = 'wait';
let world = null;
let game = null;
let sound = null;
let tracker = null;
let attempt = 0; // goes up when a camera start is no longer wanted
let afterCamera = null;
let autoPaused = false;
const reader = new Reader();
const hand = new BodyHand();
const pointer = new HandPointer({ onPress: () => sound?.ready() });
let body = null; // the last picture's points
let seen = null; // the same as bends of arms and legs
let lastSeen = 0;
let seenSince = null;
let lastFeet = -Infinity;
let picked = null; // the card chosen without a camera: { id, flip }
let fit = NOFIT;
let parts = 0; // how many parts of the body fit, for the sound
let wall = null; // the pictures of this wall
let hero = structuredClone(REST); // the body on screen, which follows the player smoothly
let lid = 0;
let moved = 0;
let clock = 0;
let burst = 9;
let struggling = 0; // seconds in front of a waiting wall without fitting
let overSince = 0;
let k = 1;
let view;

const watching = () => !!tracker?.running;
const feetSeen = () => !watching() || performance.now() - lastFeet < 3000;

function resize() {
  const { innerWidth: w, innerHeight: h } = window;
  const fitted = Math.min(w / 1600, h / 900);
  const dpr = Math.min(devicePixelRatio || 1, Math.sqrt(3.2e6 / (w * h)));
  view = { left: 800 - w / fitted / 2, right: 800 + w / fitted / 2, top: 900 - h / fitted, bottom: 900 };
  if (h / fitted > 1000) view = { ...view, top: view.top * 0.55, bottom: 900 - view.top * 0.45 };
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
function enter(next) {
  world = next;
  sound?.setWorld(world);
  paintPlace();
}
const nextWorld = () => enter(worldById(saved.world) ?? anotherWorld(world));

function buildWorlds() {
  const choice = (id, name, paint) => {
    const [b, picture, text] = ['button', 'canvas', 'span'].map((tag) => document.createElement(tag));
    [picture.width, picture.height] = [220, 170];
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
        g.fillStyle = w.wall;
        g.fillRect((i % 2) * 110, i < 2 ? 0 : 85, 110, 85);
      });
      g.font = '120px Chango, sans-serif';
      g.textAlign = 'center';
      g.fillStyle = '#fff';
      g.fillText('?', 110, 128);
    }),
    ...WORLDS.map((w) =>
      choice(w.id, w.name, (g) => {
        g.fillStyle = w.wall;
        g.fillRect(0, 0, 220, 170);
        drawHero(g, w, REST, { x: 110, y: 420, size: 0.78, shadow: false });
      }),
    ),
  );
}

// ---------- Scenes ----------
function setScene(next) {
  scene = next;
  document.body.dataset.scene = next;
  document.activeElement?.blur?.();
  pointer.rest();
}
function showMenu() {
  attempt++;
  if (!world || game) nextWorld();
  game = null;
  setScene('menu');
  $('how').textContent = saved.input !== 'body'
    ? 'Click a game. Then click the shape that fits the hole!'
    : !handsAllowed()
      ? 'Click a game, then step back!'
      : watching()
        ? 'Hold up one hand and point. Keep it on a game to start!'
        : 'Turn the camera on below to choose with your hand. Or click a game and step back!';
  $('note').textContent = saved.input === 'body' ? 'Clear some space around you first. The camera picture stays on this device.' : '';
  $('modes').replaceChildren(
    ...Object.entries(MODES).map(([id, m]) => {
      const [b, name, blurb, best] = ['button', 'b', 'span', 'i'].map((tag) => document.createElement(tag));
      const top = saved.best[id];
      name.textContent = m.name;
      blurb.textContent = m.blurb;
      best.textContent = !top ? '' : id === 'rush' ? `Best ${top}` : '\u2605'.repeat(top);
      if (top && id !== 'rush') best.setAttribute('aria-label', `Best ${top} of 3 stars`);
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
  if (game) nextWorld(); // the first game is with the hero the menu shows
  game = new Squeeze(modeId, { feet: feetSeen });
  [picked, fit, parts, wall, lid, burst, struggling] = [null, NOFIT, 0, null, 0, 9, 0];
  setScene('playing');
  showScore();
  showCards();
}
function showScore() {
  const { hearts, mode, done } = game;
  const total = mode.hearts === Infinity ? 0 : mode.hearts;
  $('walls').textContent = `${done} / ${mode.walls}`;
  $('walls').setAttribute('aria-label', `${done} of ${mode.walls} walls`);
  $('hearts').replaceChildren(
    ...Array.from({ length: total }, (_, i) => {
      const s = document.createElement('span');
      s.className = i < hearts ? 'heart' : 'heart lost';
      return s;
    }),
  );
  $('hearts').setAttribute('aria-label', total ? `${hearts} hearts left` : '');
}
/** Without a camera the player picks the shape from three cards. In Peekaboo only once the hole is covered. */
function showCards() {
  const on = !watching() && !!game?.pose && ['coming', 'waiting'].includes(game.phase);
  document.body.classList.toggle('choosing', on);
  if (!on || $('cards').dataset.wall === `${game.wall}`) return;
  $('cards').dataset.wall = game.wall;
  const others = Object.keys(POSES).filter((id) => id !== game.pose).sort(() => Math.random() - 0.5).slice(0, 2);
  const list = [...others, game.pose].sort(() => Math.random() - 0.5);
  $('cards').replaceChildren(
    ...list.map((id, i) => {
      const [b, picture, number] = ['button', 'canvas', 'b'].map((tag) => document.createElement(tag));
      const flip = id === game.pose ? game.flip : canFlip(id) && Math.random() < 0.5;
      [picture.width, picture.height] = [300, 280];
      drawChoice(picture.getContext('2d'), world, target(id, flip), 300, 280);
      number.textContent = i + 1;
      b.setAttribute('aria-label', POSES[id].ask);
      b.setAttribute('aria-pressed', false);
      b.append(picture, number);
      b.onclick = () => {
        picked = { id, flip };
        for (const other of $('cards').children) other.setAttribute('aria-pressed', other === b);
      };
      return b;
    }),
  );
}
function finish(won) {
  const { done, stars, mode, remembered, helped } = game;
  const lives = mode.hearts < Infinity;
  const result = lives ? done : stars;
  const best = result > (saved.best[modeId] ?? 0);
  if (best) {
    saved.best[modeId] = result;
    save();
  }
  setScene('over');
  overSince = clock;
  $('overTitle').textContent = lives && won ? 'You beat every wall!' : best && lives ? 'New best!' : lives ? (done ? 'Super squeezing!' : 'Try again!') : 'You did it!';
  const squeezed = `${world.name} squeezed through ${done} wall${done === 1 ? '' : 's'}`;
  $('overStats').textContent = lives
    ? `${squeezed}.${best || won || !done ? '' : ` Your best is ${saved.best[modeId] ?? 0}.`}`
    : modeId === 'peek'
      ? `You remembered ${remembered} of ${mode.walls} shapes!`
      : helped ? `${squeezed}!` : `${squeezed}, with no help at all!`;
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
  $('pauseText').textContent = auto ? 'Step back in front of the camera.' : 'The wall is waiting.';
}
function resume() {
  game.settle();
  struggling = 0;
  picked = null;
  $('cards').dataset.wall = '';
  setScene('playing');
}

// ---------- Camera ----------
function onBody(raw, t) {
  body = raw;
  seen = reader.update(raw, t);
  if (seen) {
    lastSeen = t;
    seenSince ??= t;
    if (seen.feet) lastFeet = t;
  } else if (t - lastSeen > 700) seenSince = null;
  drawPreview();
  $('cameraText').textContent = !seen ? 'I cannot see you' : seen.feet ? 'I see all of you' : 'I cannot see your feet';
  const points = hand.update(body, t);
  if (scene === 'setup' && !$('setup').classList.contains('trouble')) coach(t);
  // Arms are busy making shapes, so during play the pointer only shows up on the pause button.
  pointer.update(points, t, { quiet: scene === 'playing' || scene === 'setup' });
}

const dots = $('dots').getContext('2d');
function drawPreview() {
  const { width: w, height: h } = $('dots');
  dots.clearRect(0, 0, w, h);
  $('camera').classList.toggle('seen', !!seen);
  if (!seen) return;
  const at = (p) => [(p.x / body.aspect) * w, p.y * h];
  dots.lineCap = dots.lineJoin = 'round';
  dots.lineWidth = 9;
  dots.strokeStyle = '#ffcf33';
  for (const names of [['wristL', 'elbowL', 'shoulderL', 'shoulderR', 'elbowR', 'wristR'], ['shoulderL', 'hipL', 'hipR', 'shoulderR'], ['hipL', 'kneeL', 'ankleL'], ['hipR', 'kneeR', 'ankleR']]) {
    dots.beginPath();
    for (const p of names.map((n) => body[n])) if (p?.sure > 0.35) dots.lineTo(...at(p));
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
  const waited = seenSince === null ? 0 : t - seenSince;
  if (!seen) guide('Step in front of the camera', 'Stand back so I can see all of you.');
  // In a small room the feet may never fit. Then only arm shapes come.
  else if (!seen.feet && waited < 9000) guide('Take a big step back', 'I want to see your feet.');
  else if (waited > 900) {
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
  tracker ??= new ShapeTracker({ onBody, onLost: cameraLost, video: $('video') });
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
    $('pauseText').textContent = 'The camera stopped. Turn it on below, or carry on by clicking the shapes.';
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
  $('holes').textContent = `Holes: ${saved.size}`;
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
$('holes').onclick = () => {
  const names = Object.keys(SIZES);
  saved.size = names[(names.indexOf(saved.size) + 1) % names.length];
  save();
  settings();
};
$('cameraOff').onclick = () => {
  autoPaused = false;
  useInput('keys');
  if (scene === 'menu') showMenu();
  else {
    $('pauseTitle').textContent = 'Paused';
    $('pauseText').textContent = 'The camera is off. Carry on by clicking the shape that fits.';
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
addEventListener('keydown', (e) => {
  const n = '123'.includes(e.key) ? e.key - 1 : -1;
  if (scene === 'menu' && n >= 0) begin(Object.keys(MODES)[n]);
  else if (scene === 'playing' && n >= 0 && document.body.classList.contains('choosing')) $('cards').children[n].click();
  else if (e.key === 'm') toggle('music');
  else if ((e.key === 'Escape' || e.key === 'p') && !e.repeat) scene === 'paused' ? resume() : pause();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return sound?.sequencer.start();
  pause();
  sound?.sequencer.stop();
});

// ---------- Loop ----------
/** Moves the body on screen towards the player. Parts that fit are pulled the rest of the way into the shape. */
function follow(dt) {
  const player = watching() ? seen : picked ? target(picked.id, picked.flip) : scene === 'playing' || scene === 'over' ? REST : dance();
  const shape = game?.pose && scene === 'playing' ? target(game.pose, game.flip) : null;
  const inside = shape && game.phase === 'through';
  const showing = game && !game.covered && game.phase !== 'look'; // helping otherwise would give the answer away
  const mix = 1 - Math.exp(-dt / 0.045);
  const ease = (a, b) => a + ((((b - a) % 360) + 540) % 360 - 180) * mix;
  const pull = (own, want, on) => (inside || (on && want) ? want : own);
  const arms = [0, 1].map((i) => pull(player?.arms[i], shape?.arms[i], fit.arms[i] && showing) ?? hero.arms[i]);
  const legs = [0, 1].map((i) => pull(player?.legs[i], shape?.legs[i], shape && POSES[game.pose].legs && fit.legs && showing) ?? hero.legs[i]);
  hero.arms.forEach((a, i) => a.forEach((v, n) => (a[n] = ease(v, arms[i][n]))));
  hero.legs.forEach((l, i) => l.forEach((v, n) => (l[n] = n < 2 ? ease(v, legs[i][n]) : v + (legs[i][n] - v) * mix)));
  hero.lean = ease(hero.lean, pull(player?.lean, shape?.lean, fit.lean && shape?.lean && showing) ?? hero.lean);
}
/** What the hero does in the menu while there is no player to copy. */
function dance() {
  if (calm) return target('star');
  const show = ['star', 'disco', 'crab', 'teapot', 'flamingo', 'strong', 'banana', 'mushroom'];
  const n = Math.floor(clock / 1.6);
  return target(show[n % show.length], n % 3 === 1);
}

function update(dt, t) {
  clock += dt;
  burst += dt;
  if (watching() && scene === 'playing' && t - lastSeen > 2000) pause(true);
  if (scene === 'paused' && autoPaused && seenSince !== null && t - seenSince > 1000) resume();
  if (sound) sound.level = scene !== 'playing' ? 0 : fit.all ? 2 : 1;
  if (scene === 'playing') play(dt);
  follow(dt);
}
function play(dt) {
  const making = game.phase === 'look' || game.phase === 'coming' || game.phase === 'waiting';
  if (making && watching()) {
    // A picture without a body in it is a tracking gap, so the last answer stands.
    if (seen) fit = fits(game.pose, seen, { flip: game.flip, size: saved.size, eitherWay: modeId !== 'rush' });
    if (fit.all && fit.flip !== game.flip) {
      game.flip = fit.flip; // the mirrored shape is just as good, so the hole turns round
      cut();
    }
  } else if (making) {
    const right = picked?.id === game.pose;
    fit = { arms: [right, right], legs: right, lean: right, all: right, flip: game.flip };
  } else if (game.phase !== 'through') fit = NOFIT;
  const now = making && !game.covered ? fit.arms.filter(Boolean).length + (POSES[game.pose].legs ? +fit.legs : 0) : 0;
  if (now > parts && !fit.all) sound?.part(now);
  parts = now;

  const before = game.z;
  const phase = game.phase;
  const events = game.update(dt, { fit: making && fit.all });
  if (game.phase === phase && game.z < before) moved += before - game.z;
  lid = Math.max(0, Math.min(1, lid + (game.covered ? dt : -dt) * 5));
  struggling = game.phase === 'waiting' && !fit.all && !game.covered ? struggling + dt : 0;
  for (const e of events) {
    if (e === 'wall') {
      picked = null;
      fit = NOFIT;
      cut();
    }
    if (e === 'fits' && game.covered) continue; // that would give the answer away
    if (e === 'through') burst = 0;
    if (e === 'splat') picked = null;
    if (e === 'again') $('cards').dataset.wall = '';
    sound?.[e]?.();
    if (e === 'won' || e === 'lost') return finish(e === 'won');
  }
  if (events.length) showScore();
  showCards();
}
function cut() {
  const hole = target(game.pose, game.flip);
  wall = { open: makeWall(world, hole), shade: makeShade(world, hole), closed: modeId === 'peek' ? wall?.closed ?? makeWall(world, hole, { open: false }) : null };
}

const CHEERS = ['Squeeze!', 'Pop!', 'You fit!', 'Woohoo!', 'Super shape!'];
function prompt() {
  if (scene !== 'playing') return;
  const ask = POSES[game.pose]?.ask;
  const [text, look] = {
    rest: [game.wall ? 'Next wall!' : 'Get ready!', ''],
    look: ['Remember this shape!', ''],
    coming: fit.all && !game.covered ? ['Hold it!', 'good'] : [game.covered ? 'What was the shape?' : ask, ''],
    waiting: game.covered ? [fit.all ? 'Hold it!' : 'Make the shape!', ''] : fit.all ? ['Hold it!', 'good'] : [struggling > 3 && watching() ? hint(game.pose, fit) : ask, ''],
    through: [CHEERS[game.wall % CHEERS.length], 'good'],
    splat: [game.forgot ? 'Oops! Look again!' : 'SPLAT!', 'oops'],
  }[game.phase];
  if ($('prompt').textContent !== text) $('prompt').textContent = text;
  $('prompt').className = look;
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(place, 0, 0);
  ctx.setTransform(k, 0, 0, k, -view.left * k, -view.top * k);
  drawTrack(ctx, moved, view.bottom);
  const wide = view.right - view.left > 1200 && innerWidth > 760;
  if (scene === 'menu') {
    if (wide) drawHero(ctx, world, hero, { x: view.right - (view.right - view.left) * 0.25, y: 800, size: 0.86, clock });
    return;
  }
  if (scene === 'setup') return;
  const { phase, z, since } = game;
  const showing = wall && phase !== 'rest';
  const sway = calm ? 0 : phase === 'waiting' ? Math.sin(clock * 3) * 0.012 : phase === 'splat' ? Math.sin(since * 22) * 0.05 * Math.max(0, 1 - since) : 0;
  const paint = () => drawWall(ctx, wall, z, { lid, sway });
  if (showing && z >= 0) paint();
  const stuck = phase === 'splat';
  const mood = scene === 'over' || phase === 'through' ? 'happy' : stuck ? 'splat' : fit.all && !game.covered ? 'fits' : 'smile';
  const hop = calm ? 0 : scene === 'over' ? Math.abs(Math.sin(clock * 5)) * 40 : 0;
  // Flat against the wall, then sliding down and springing back.
  const squash = calm ? 1 : stuck ? (since < 0.9 ? 1.18 : 1 + 0.18 * Math.cos((since - 0.9) * 14) * Math.max(0, 1.6 - since)) : phase === 'through' ? 1 - 0.16 * Math.sin(Math.min(1, since * 2) * Math.PI) : 1;
  drawHero(ctx, world, hero, { y: GROUND - hop, clock, mood, squash, shadow: !hop, glow: showing && (phase === 'coming' || phase === 'waiting') && !game.covered ? { arms: fit.arms, legs: fit.legs && !!POSES[game.pose].legs } : null });
  if (showing && z < 0) paint();
  if (scene === 'playing') {
    drawBurst(ctx, CENTRE, 500, burst / 0.8, world.wall);
    if (showing && (phase === 'look' || phase === 'coming' || phase === 'waiting')) {
      const big = phase === 'look';
      drawCard(ctx, world, target(game.pose, game.flip), Math.max(view.left + (wide ? 190 : 170), wide ? 170 : -1e9), wide ? 400 : 330, { size: big && wide ? 1.1 : wide ? 1 : 0.9, fit: phase === 'look' || game.covered ? null : { ...fit, legs: fit.legs && !!POSES[game.pose].legs }, hidden: game.covered, clock, calm });
    }
  }
  if (scene === 'over' && game.hearts > 0 && !calm) drawConfetti(ctx, view, clock - overSince);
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
document.fonts.load('40px Chango').then(() => {
  buildWorlds();
  settings();
});
requestAnimationFrame(frame);
if (cameraWanted()) $('cameraOn').click(); // it was on in the page before this one

// For testers: open the page with ?test to inspect and drive the game from the console.
if (new URLSearchParams(location.search).has('test')) {
  window.game = {
    get state() {
      return { scene, modeId, world: world.id, seen, fit, game, input: saved.input, tracker: tracker && { ...tracker.stats, delegate: tracker.delegate, running: tracker.running } };
    },
    begin, enter: (id) => enter(worldById(id)), pause, resume, update, draw,
  };
}
