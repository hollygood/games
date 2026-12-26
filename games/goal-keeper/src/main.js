import { BodyTracker } from '../../../shared/motion/body-tracker.js';
import { cameraWanted, handsAllowed, rememberCamera } from '../../../shared/motion/camera-choice.js';
import { BodyHand, HandPointer } from '../../../shared/motion/hand-pointer.js';
import { B, at, ballPlace, drawArrow, drawBadge, drawBall, drawConfetti, drawGoal, drawKeeper, drawPlace, drawPow, drawRival, drawTarget } from './art.js';
import { Body } from './body.js';
import { MODES, Match } from './keeper.js';
import { poseAt } from './pose.js';
import { Sound } from './sound.js';
import { RIVALS, WORLDS, anotherWorld, worldById } from './worlds.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const ctx = canvas.getContext('2d', { alpha: false });
const place = document.createElement('canvas'); // the part of the picture that never moves
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Saved choices ----------
const STORE = 'goal-keeper';
const saved = { music: true, sfx: true, input: 'body', world: 'surprise', best: {} };
try {
  Object.assign(saved, JSON.parse(localStorage.getItem(STORE)));
} catch {
  // Private windows can refuse storage. The game still works, it just forgets.
}
if (!worldById(saved.world)) saved.world = 'surprise';
const save = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify(saved));
  } catch {}
};

let scene = 'menu'; // menu, setup, playing, paused, over
let modeId = 'kickabout';
let world = null;
let game = null;
let sound = null;
let tracker = null;
let attempt = 0; // goes up when a camera start is no longer wanted
let afterCamera = null;
let autoPaused = false;
const reader = new Body();
const hand = new BodyHand();
const pointer = new HandPointer({ onPress: () => sound?.ready() });
let body = null; // the last picture's points
let seen = null; // the keeper made from them
let lastSeen = 0;
let seenSince = null;
let setupSince = 0;
const aim = { x: 0, y: -0.9 }; // playing without a camera: where the gloves should go
const held = new Set(); // arrow keys
let shown = poseAt(); // the keeper as drawn
let clock = 0;
let pow = { x: 0, y: 0, t: 9 };
let net = { x: 0, y: 0, t: 9 };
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
  const spare = h / fitted - 900; // tall windows get more sky and more grass
  view = { ...view, top: -spare * 0.7, bottom: 900 + spare * 0.3 };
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
        g.fillStyle = [w.grass[0], w.sky, w.shirt, w.ray][i];
        g.fillRect((i % 2) * 90, i < 2 ? 0 : 90, 90, 90);
      });
      g.font = '120px Bowlby, sans-serif';
      g.textAlign = 'center';
      g.fillStyle = '#fff';
      g.lineWidth = 16;
      g.strokeStyle = '#16213a';
      g.lineJoin = 'round';
      g.strokeText('?', 90, 134);
      g.fillText('?', 90, 134);
    }),
    ...WORLDS.map((w) => choice(w.id, w.place, (g) => drawBadge(g, w, 180))),
  );
}

// ---------- Scenes ----------
function setScene(next) {
  scene = next;
  document.body.dataset.scene = next;
  document.activeElement?.blur?.();
  pointer.rest();
}
const COLORS = { kickabout: '#2fa84f', body: '#7a5cff', cup: '#ffb400' };
function showMenu() {
  attempt++;
  if (!world || game) nextWorld();
  game = null;
  setScene('menu');
  $('how').textContent = saved.input !== 'body'
    ? 'Click a game. Move the gloves with the mouse, a finger or the arrow keys.'
    : !handsAllowed()
      ? 'Click a game, then step back!'
      : watching()
        ? 'Hold up one hand. Keep it on a game to start!'
        : 'Click a game and step back! The picture stays on this device.';
  $('modes').replaceChildren(
    ...Object.entries(MODES).map(([id, m]) => {
      const [b, name, blurb, best] = ['button', 'b', 'span', 'i'].map((tag) => document.createElement(tag));
      const top = saved.best[id];
      name.textContent = m.name;
      blurb.textContent = m.blurb;
      best.textContent = !top ? '' : id === 'cup' ? `Best ${top}` : '\u2605'.repeat(top);
      if (top && id !== 'cup') best.setAttribute('aria-label', `Best ${top} of 3 stars`);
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
  if (game) nextWorld(); // the first game is on the pitch the menu shows
  reader.recentre();
  // Without the knees in the picture, Body Ball asks for heads and hands only.
  game = new Match(modeId, { knees: !watching() || !!seen?.knees });
  Object.assign(aim, { x: 0, y: -0.9 });
  held.clear();
  pow.t = net.t = 9;
  cheer = { text: '', look: '', left: 0 };
  setScene('playing');
  showScore();
  sound?.whistle();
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
  const cup = modeId === 'cup';
  const result = cup ? done : stars;
  const best = result > (saved.best[modeId] ?? 0);
  if (best) {
    saved.best[modeId] = result;
    save();
  }
  setScene('over');
  overSince = clock;
  $('overTitle').textContent = !cup ? 'You did it!' : won ? 'You won the cup!' : best ? 'New best!' : done > 5 ? 'Super saves!' : 'Good try! Again?';
  $('overStats').textContent = {
    kickabout: `You and ${world.name} stopped ${done} of ${mode.goal} balls!`,
    body: `Head, hands${game.knees ? ' and knees' : ''}: all ${mode.goal} balls are back!`,
    cup: `You and ${world.name} stopped ${done} ${done === 1 ? 'shot' : 'shots'}.${best || !done ? '' : ` Your best is ${saved.best.cup ?? 0}.`}`,
  }[modeId];
  const row = cup ? 0 : 3;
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
  $('pauseText').textContent = auto ? 'Step back in front of the camera.' : 'The match is waiting.';
}
function resume() {
  game.settle();
  reader.recentre();
  held.clear();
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
  drawPreview();
  const text = seen ? 'I see you' : 'I cannot see you';
  if ($('cameraText').textContent !== text) $('cameraText').textContent = text;
  const points = hand.update(body, t);
  if (scene === 'setup' && !$('setup').classList.contains('trouble')) coach(t);
  // During play the pointer only shows up on the pause button, and never while a ball is on its way.
  const busy = scene === 'setup' || (scene === 'playing' && !!game.shot?.balls && !game.shot.over);
  pointer.update(busy ? [] : points, t, { quiet: scene === 'playing' || scene === 'setup' });
}

const dots = $('dots').getContext('2d');
function drawPreview() {
  const { width: w, height: h } = $('dots');
  dots.clearRect(0, 0, w, h);
  $('camera').classList.toggle('seen', !!seen);
  if (!seen || !body) return;
  const at = (p) => [(p.x / body.aspect) * w, p.y * h];
  dots.lineCap = dots.lineJoin = 'round';
  dots.lineWidth = 10;
  dots.strokeStyle = '#e8ff3d';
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
  const legs = modeId === 'body';
  if (!seen) return guide('Step in front of the camera', 'Make sure there is nothing to bump into.');
  // Raised hands reach 1.1 body lengths over the shoulders, and they have to stay in the picture.
  if (patient && (!seen.hips || seen.room < 1.15 || seen.big > 0.3 || (legs && !seen.knees))) return guide('Take a step back', legs ? 'I want to see you from your hands to your knees.' : 'You need room to reach up and to both sides.');
  if (patient && (seen.middle < 0.32 || seen.middle > 0.68)) return guide(seen.middle < 0.5 ? 'Step to the right' : 'Step to the left', 'Stand in the middle of the picture.');
  guide('Stand there!', legs ? 'The ball will tell you what to use.' : 'Watch the yellow ring. Get there before the ball!');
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
    $('pauseText').textContent = 'The camera stopped. Turn it on below, or carry on with the mouse, a finger or the arrow keys.';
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
$('cameraOff').onclick = () => {
  autoPaused = false;
  useInput('keys');
  if (scene === 'menu') showMenu();
  else {
    $('pauseTitle').textContent = 'Paused';
    $('pauseText').textContent = 'The camera is off. Move the gloves with the mouse, a finger or the arrow keys.';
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

// Without the camera the gloves follow the mouse, a finger or the arrow keys.
addEventListener('pointermove', (e) => {
  if (scene !== 'playing' || watching()) return;
  const [x, y] = [view.left + (e.clientX / innerWidth) * (view.right - view.left), view.top + (e.clientY / innerHeight) * (view.bottom - view.top)];
  const zero = at({ x: 0, y: 0 });
  Object.assign(aim, { x: (x - zero.x) / B, y: (zero.y - y) / B });
});
canvas.addEventListener('pointerdown', (e) => dispatchEvent(new PointerEvent('pointermove', e)));
const ARROWS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down' };
function steer() {
  const [x, y] = [held.has('right') - held.has('left'), held.has('up') - held.has('down')];
  if (!held.size) return Object.assign(aim, { x: 0, y: -0.9 });
  Object.assign(aim, y > 0 ? { x: x * 0.95, y: x ? 0.85 : 1.25 } : y < 0 ? { x: x * 1.3, y: -1.25 } : { x: x * 1.5, y: 0.15 });
}
addEventListener('keydown', (e) => {
  const n = '123'.includes(e.key) ? e.key - 1 : -1;
  if (scene === 'menu' && n >= 0) begin(Object.keys(MODES)[n]);
  else if (e.key === 'm') toggle('music');
  else if ((e.key === 'Escape' || e.key === 'p') && !e.repeat) scene === 'paused' ? resume() : pause();
  else if (scene === 'playing' && ARROWS[e.key]) held.add(ARROWS[e.key]), steer(), e.preventDefault();
});
addEventListener('keyup', (e) => held.delete(ARROWS[e.key]) && steer());
addEventListener('blur', () => held.size && (held.clear(), steer()));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return sound?.sequencer.start();
  pause();
  sound?.sequencer.stop();
});

// ---------- Loop ----------
const CHEERS = {
  hand: ['Saved!', 'What a save!', 'Got it!'], hands: ['Two hands!', 'Got it!'], head: ['Header!', 'Use that head!'], knee: ['Knee power!', 'Boing!'],
  foot: ['Good foot!'], tummy: ['Tummy save!', 'Boing!'], goal: ['So close!', 'Nearly!'], helped: ['Next one!'],
};
function say(list, look, left = 0.9) {
  cheer = { text: list[Math.floor(Math.random() * list.length)], look, left };
}

/** Moves the drawn keeper smoothly to a made-up pose. */
function glide(to, dt, time) {
  const share = 1 - Math.exp(-dt / time);
  const joints = {};
  for (const [name, p] of Object.entries(to.joints)) {
    const was = shown.joints[name] ?? p;
    joints[name] = { x: was.x + (p.x - was.x) * share, y: was.y + (p.y - was.y) * share };
  }
  shown = { joints, x: shown.x + (to.x - shown.x) * share };
}
/** Without a camera: the part that is asked for goes where the player points. */
function pointed() {
  const [ball, more] = game.shot?.over ? [] : game.shot?.balls ?? [];
  if (!ball?.part) return poseAt(aim, { star: !!more });
  // The arrow keys only know directions, so near the ball is good enough for them.
  const near = Math.hypot(aim.x - ball.x, aim.y - ball.y) < 0.75 || (held.size && (ball.part === 'hands' ? aim.y > 0.5 : Math.sign(aim.x) === Math.sign(ball.x)));
  return near ? poseAt(ball, { part: ball.part }) : poseAt(aim);
}
function update(dt, t) {
  clock += dt;
  pow.t += dt;
  net.t += dt;
  cheer.left -= dt;
  if (watching() && scene === 'playing' && t - lastSeen > 2000) pause(true);
  if (scene === 'paused' && autoPaused && seenSince !== null && t - seenSince > 1000) resume();
  if (sound) sound.level = scene !== 'playing' ? 0 : modeId === 'cup' ? 2 : 1;
  if (watching()) {
    if (seen) shown = seen;
  } else if (scene === 'playing') glide(pointed(), dt, 0.045);
  else if (scene === 'over') glide(poseAt({ x: 0.9, y: calm ? 0.9 : 0.8 + Math.sin(clock * 8) * 0.15 }, { star: true }), dt, 0.1);
  else if (scene !== 'paused') {
    // In the menu the keeper warms up.
    const n = calm ? 0 : Math.floor(clock / 1.4) % 6;
    glide([poseAt({ x: 0.95, y: 0.7 }, { star: true }), poseAt({ x: -1.35, y: 0.3 }), poseAt({ x: 1.35, y: 0.3 }), poseAt({ x: 0, y: 1.1 }, { part: 'hands' }), poseAt({ x: 0.4, y: -0.85 }, { part: 'knee' }), poseAt()][n], dt, 0.12);
  }
  if (scene === 'playing') play(dt);
}
function play(dt) {
  if (watching() && !seen) return; // nobody can stop a ball the camera does not see them stop
  for (const e of game.update(dt, watching() ? seen : shown)) {
    if (e.name === 'save' || e.name === 'helped') {
      const p = at(e);
      if (e.name === 'save') pow = { x: p.x, y: p.y, t: 0 };
      say(CHEERS[e.name === 'helped' ? 'helped' : e.by], 'good');
      sound?.[e.name](e.by);
    } else if (e.name === 'goal') {
      net = { ...at(e), t: 0 };
      say(CHEERS.goal, 'oops');
      sound?.goal();
    } else if (e.name === 'rival') {
      say([`Here comes ${RIVALS[game.rival].name}!`], '', 2.4);
      sound?.rival();
    } else if (e.name === 'won' || e.name === 'lost') {
      sound?.[e.name]();
      showScore();
      return finish(e.name === 'won');
    } else sound?.[e.name]?.();
  }
  showScore();
}

/** What to do right now, in a few big words. */
function order() {
  const { shot } = game;
  const balls = shot && !shot.over && shot.balls;
  if (balls) return { text: balls[0].say, look: 'go' };
  if (cheer.left > 0) return cheer;
  return { text: shot && shot.t > -0.8 && !shot.over ? 'Get ready!' : game.n < 2 ? 'You are in goal!' : 'Get ready!' };
}
function prompt() {
  if (scene !== 'playing') return;
  const { text, look = '' } = order();
  if ($('prompt').textContent !== text) $('prompt').textContent = text;
  if ($('prompt').className !== look) $('prompt').className = look;
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(place, 0, 0);
  ctx.setTransform(k, 0, 0, k, -view.left * k, -view.top * k);
  const wide = innerWidth > 760;
  if (scene === 'menu') {
    // On the poster the keeper stands in the free part and looks at the player.
    ctx.save();
    if (wide) ctx.translate(view.right * 0.38, 40), ctx.scale(0.74, 0.74);
    else {
      // On a phone the keeper stands right on top of the buttons.
      const floor = view.top + ($('modes').getBoundingClientRect().top / innerHeight) * (view.bottom - view.top);
      ctx.translate(0, floor - 672), ctx.scale(0.76, 0.76);
    }
    drawKeeper(ctx, world, shown.joints, { back: false, mood: clock % 8 > 6.5 ? 'happy' : 'smile' });
    ctx.restore();
    return;
  }
  if (scene === 'setup') return drawGoal(ctx, view, 0, net);
  const { shot } = game;
  const balls = shot?.balls ?? [];
  const flying = balls.some((b) => b.state === 'flying' || b.state === 'hanging');
  const live = balls.filter((b) => b.age < 1.3);
  const lost = balls.some((b) => b.state === 'goal');
  const t = shot?.t ?? -9;
  drawRival(ctx, world, RIVALS[modeId === 'cup' ? game.rival : game.n % 3], { t: shot ? t : -1, runup: shot?.runup ?? 1, clock: scene === 'playing' ? clock : 0, calm, sad: !!shot?.over && !lost && t > 0.5, happy: !!shot?.over && lost });
  if (shot && !shot.balls) drawBall(ctx, world, ballPlace(), 0);
  const turn = calm ? 0 : (shot?.t ?? 0) * 7 * (shot?.curve || 1);
  drawPow(ctx, pow.x, pow.y, pow.t, calm);
  // A saved ball flies back over the pitch, behind the keeper's gloves.
  for (const b of live) if (b.state === 'saved') drawBall(ctx, world, ballPlace(b, shot), turn);
  const glow = flying && balls[0].part ? balls[0].part.replace('hands', 'hand') : '';
  drawKeeper(ctx, world, shown.joints, { back: scene !== 'over', mood: 'happy', glow });
  if (scene !== 'over') for (const b of balls) drawTarget(ctx, b, shot, clock, calm);
  for (const b of balls) if (b.state === 'flying' || b.state === 'hanging') drawBall(ctx, world, ballPlace(b, shot), b.state === 'hanging' ? 0.3 : turn);
  if (scene === 'playing') for (const b of balls) if (b.hint && b.state === 'hanging') drawArrow(ctx, at(b).x, at(b).y, clock, calm);
  for (const b of live) if (b.state === 'goal') drawBall(ctx, world, ballPlace(b, shot), turn);
  drawGoal(ctx, view, calm ? 0 : Math.max(0, 1 - net.t * 1.5), net);
  if (scene === 'over' && game.hearts > 0 && !calm) drawConfetti(ctx, view, clock - overSince, world);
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
document.fonts.load('40px Bowlby').then(() => {
  buildWorlds();
  settings();
});
requestAnimationFrame(frame);
if (cameraWanted()) $('cameraOn').click(); // it was on in the page before this one

// For testers: open the page with ?test to inspect and drive the game from the console.
if (new URLSearchParams(location.search).has('test')) {
  window.game = {
    get state() {
      return { scene, modeId, world: world.id, seen, shown, game, input: saved.input, tracker: tracker && { ...tracker.stats, delegate: tracker.delegate, running: tracker.running } };
    },
    begin, enter: (id) => enter(worldById(id)), pause, resume, hand, update, draw, onBody, aim, prompt, poseAt,
    /** Stands in for the camera, so a pretend body can play. */
    pretend() {
      tracker = { running: true, stop() { this.running = false; }, start: async () => {}, stats: {} };
      saved.input = 'body', lastSeen = performance.now(), document.body.classList.add('camera-on');
    },
  };
}
