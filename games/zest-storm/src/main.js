import { cameraWanted, handsAllowed, rememberCamera } from '../../../shared/motion/camera-choice.js';
import { Glide } from '../../../shared/motion/glide.js';
import { HandPointer, fitReach } from '../../../shared/motion/hand-pointer.js';
import { HandTracker } from '../../../shared/motion/hand-tracker.js';
import { MODES, Rules } from './rules.js';
import { FLOOR, GRAVITY, Spawner } from './spawner.js';
import { Blade, distanceToSegment } from './blade.js';
import { LOOKS, RADIUS, drawWhole, preload } from './art.js';
import { Background } from './background.js';
import { Effects } from './effects.js';
import { Sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const ctx = canvas.getContext('2d', { alpha: false });
const H = 1000;
let W = 1600;

// ---------- Saved choices ----------
const STORE = 'zest-storm';
const REACH = { small: 0.5, medium: 0.68, large: 0.88 }; // share of the camera picture that covers the screen
const saved = { music: true, sfx: true, reach: 'medium', best: {} };
try {
  Object.assign(saved, JSON.parse(localStorage.getItem(STORE)));
} catch {
  // Private windows can refuse storage. The game still works, it just forgets.
}
if (!REACH[saved.reach]) saved.reach = 'medium';
const save = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify(saved));
  } catch {}
};

// ---------- State ----------
const background = new Background();
const effects = new Effects({ calm: matchMedia('(prefers-reduced-motion: reduce)').matches });
const pointer = new HandPointer({ steady: true, onPress: () => sound?.tick(true) }); // for the ordinary buttons. Fruit are drawn, so they have their own
let sound = null;
let tracker = null;
let scene = 'gate'; // gate, menu, countdown, playing, paused, over
let rules = null;
let spawner = null;
let items = [];
let choices = []; // fruit that work as buttons
let clock = 0;
let sceneTime = 0;
let countdown = 0;
let autoPaused = false;
let handSince = 0; // when a hand came back into view
let lastHand = -Infinity;
let lastMouse = -Infinity;
let notice = ''; // news about the camera, shown in place of the coaching line
const HOLD = 1.2; // seconds a hand rests on a fruit to choose it
const blades = new Map();
const COLORS = ['#fff3c4', '#a8f5dc'];
const SWING = { minCutoff: 1.5, beta: 30 }; // light smoothing: a blade that trails the hand feels worse than one that trembles a little

function resize() {
  const { innerWidth: w, innerHeight: h } = window;
  W = Math.max(480, (w / h) * H);
  // Very sharp screens gain nothing visible past this and lose smoothness.
  const dpr = Math.min(devicePixelRatio || 1, Math.sqrt(3.2e6 / (w * h)), 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  background.resize(W, canvas.height / H);
  placeChoices();
}
const toWorld = (px, py) => ({ x: (px / innerWidth) * W, y: (py / innerHeight) * H });

// ---------- Scenes ----------
function setScene(next) {
  scene = next;
  sceneTime = 0;
  notice = '';
  pointer.rest();
  document.body.dataset.scene = next;
  if (sound) sound.energy = next === 'playing' || next === 'countdown' ? 1 : 0;
}

function choose(list) {
  choices = list.map((c) => ({ ...c, cut: false, held: 0 }));
  placeChoices();
}
function placeChoices() {
  const stacked = W < 760;
  const y = scene === 'over' ? 730 : stacked ? 612 : 620;
  choices.forEach((c, i) => {
    const mid = i - (choices.length - 1) / 2;
    const gap = Math.min(420, (W - 160) / Math.max(1, choices.length));
    c.x = stacked ? 150 : W / 2 + mid * gap;
    c.y = stacked ? y + mid * 170 : y;
    c.stacked = stacked;
  });
}

function showMenu() {
  setScene('menu');
  items = [];
  rules = null;
  const best = (m) => (saved.best[m] ? `Best ${saved.best[m]}` : MODES[m].blurb);
  choose([
    { look: 'watermelon', label: MODES.classic.name, sub: best('classic'), key: '1', go: () => play('classic') },
    { look: 'orange', label: MODES.rush.name, sub: best('rush'), key: '2', go: () => play('rush') },
    { look: 'dragonfruit', label: MODES.breeze.name, sub: best('breeze'), key: '3', go: () => play('breeze') },
  ]);
  say(handsAllowed() ? 'Menu. Slice a fruit, or hold a hand on it, to choose a mode.' : 'Menu. Click a fruit to choose a mode.');
}

function play(modeId) {
  rules = new Rules(modeId);
  spawner = new Spawner(rules.mode);
  items = [];
  choices = [];
  effects.stains = [];
  startCountdown();
  updateHud(true);
}
function startCountdown() {
  choices = [];
  countdown = 3;
  setScene('countdown');
  sound?.tick(false);
}

function pause(auto = false) {
  if (scene !== 'playing' && scene !== 'countdown') return;
  autoPaused = auto;
  handSince = 0;
  setScene('paused');
  $('pauseTitle').textContent = auto ? 'Where did you go?' : 'Paused';
  $('pauseText').textContent = '';
  choose([
    { look: 'lime', label: 'Resume', sub: 'or press Space', key: ' ', go: startCountdown },
    { look: 'plum', label: 'Quit', sub: 'back to the menu', key: 'q', go: showMenu },
  ]);
  say($('pauseTitle').textContent);
}

function finish() {
  const { modeId, score } = rules;
  const best = score > (saved.best[modeId] ?? 0);
  if (best) {
    saved.best[modeId] = score;
    save();
  }
  setScene('over');
  sound?.finish(best);
  $('overTitle').textContent = best ? 'New best!' : rules.mode.seconds < Infinity ? 'Time!' : 'Storm got you';
  $('overScore').textContent = score;
  $('overStats').textContent = `${rules.sliced} fruit sliced · best combo ${rules.bestCombo || 'none'}` + (best ? '' : ` · best score ${saved.best[modeId] ?? 0}`);
  choose([
    { look: 'peach', label: 'Again', sub: rules.mode.name, key: ' ', go: () => play(modeId) },
    { look: 'coconut', label: 'Menu', sub: 'other modes', key: 'q', go: showMenu },
  ]);
  say(`${$('overTitle').textContent} Score ${score}.`);
}

const say = (text) => ($('live').textContent = text);

/** One big line that says what to do next, readable from where the player stands. */
function coach() {
  const hands = document.body.classList.contains('hands');
  let text = notice;
  if (!text) {
    if (hands && scene === 'paused' && autoPaused) text = 'Hold up one hand to carry on!';
    else if (!hands) text = 'Drag through a fruit, or click it.';
    else if (!handsAllowed()) text = scene === 'menu' ? 'Click a fruit, then slice with your hand!' : 'Click a fruit to choose.';
    else text = handSeen() ? 'Hold your finger on a fruit, or slice it!' : 'Hold up one hand!';
  }
  for (const p of document.querySelectorAll('.coach')) {
    if (p.textContent !== text) p.textContent = text;
    p.classList.toggle('long', text.length > 60);
  }
}
const handSeen = () => performance.now() / 1000 - lastHand < 0.6;

/** Swinging takes practice, so resting a hand on a fruit chooses it too. */
function holdToChoose(dt) {
  if (!handsAllowed() || sceneTime < 0.7 || pointer.target || choices.some((c) => c.cut)) return;
  const tips = [...blades.values()].filter((b) => b.source === 'hand').map((b) => b.tip);
  const away = (c) => Math.min(...tips.map((p) => Math.hypot(p.x - c.x, p.y - c.y)));
  const nearest = Math.min(...choices.map(away));
  for (const c of choices) {
    const on = away(c) === nearest && nearest < RADIUS * 1.55;
    c.held = on ? c.held + dt : Math.max(0, c.held - dt * 2);
    if (c.held >= HOLD) return pick(c);
  }
}

// ---------- HUD ----------
let shown = {};
function updateHud(force) {
  if (!rules) return;
  const now = {
    score: rules.score,
    hearts: rules.hearts,
    time: rules.timeLeft === Infinity ? null : Math.ceil(rules.timeLeft),
    gold: rules.gold > 0,
    frost: rules.frost > 0,
  };
  if (force || now.score !== shown.score) {
    $('score').textContent = now.score;
    if (!force) $('score').animate?.([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], 160);
  }
  if (force || now.hearts !== shown.hearts) {
    const total = rules.mode.hearts;
    $('hearts').replaceChildren(
      ...(total === Infinity ? [] : Array.from({ length: total }, (_, i) => {
        const s = document.createElement('span');
        s.className = i < now.hearts ? 'heart' : 'heart lost';
        return s;
      })),
    );
    $('hearts').setAttribute('aria-label', total === Infinity ? '' : `${now.hearts} hearts left`);
  }
  if (force || now.time !== shown.time) {
    $('time').textContent = now.time ?? '';
    $('time').classList.toggle('low', now.time !== null && now.time <= 10);
    if (!force && now.time !== null && now.time <= 5 && now.time > 0) sound?.tick(false);
  }
  document.body.classList.toggle('gold', now.gold);
  document.body.classList.toggle('frost', now.frost);
  $('best').textContent = `Best ${Math.max(saved.best[rules.modeId] ?? 0, now.score)}`;
  shown = now;
}

// ---------- Slicing ----------
const pan = (x) => Math.max(-0.7, Math.min(0.7, (x / W) * 2 - 1));

function stroke(blade, s) {
  // Hands wobble, so a wave has to be a real swing before it cuts.
  const inPlay = scene === 'playing';
  const minSpeed = blade.source === 'hand' ? (inPlay ? 620 : 800) : 300;
  if (s.speed < minSpeed) return;
  if (s.speed > 2200 && clock - blade.lastSwish > 0.28) {
    blade.lastSwish = clock;
    sound?.swish(s.speed, pan(s.to.x));
  }
  const dir = Math.atan2(s.to.y - s.from.y, s.to.x - s.from.x);
  const grow = blade.source === 'hand' ? 1.22 : 1.05;

  if (choices.length) {
    if (sceneTime < 0.7) return; // the last swing of a game must not press a button
    if (blade.source === 'hand' && !handsAllowed()) return; // hand control is off, so hands only play
    const hit = choices.find((c) => !c.cut && distanceToSegment(c.x, c.y, s.from, s.to) < RADIUS * 1.1);
    if (hit) pick(hit, dir, s.speed);
    return;
  }
  if (!inPlay) return;
  for (const item of items) {
    if (item.gone || item.y > H + RADIUS * 0.4) continue;
    // Fruit is generous and clouds are forgiving: near misses go the player's way.
    const reach = RADIUS * (item.kind === 'cloud' ? 0.72 : LOOKS[item.look].a * grow);
    if (distanceToSegment(item.x, item.y, s.from, s.to) >= reach) continue;
    item.gone = true;
    const events = rules.slice(item.kind);
    if (item.kind === 'cloud') effects.zap(item.x, item.y);
    else effects.cut(item, dir, s.speed);
    react(events, item);
    if (rules.over) break;
  }
  items = items.filter((i) => !i.gone);
}

function pick(choice, dir = 0.3, speed = 1500) {
  if (choice.cut || choices.some((c) => c.cut)) return;
  choice.cut = true;
  effects.cut({ look: choice.look, x: choice.x, y: choice.y, vx: 0, vy: -120, angle: 0 }, dir, speed);
  sound?.slice(1, pan(choice.x));
  const from = scene;
  setTimeout(() => {
    if (scene === from && choices.includes(choice)) choice.go();
  }, 380);
}

function react(events, at) {
  for (const e of events) {
    if (e.type === 'slice') {
      sound?.slice(e.combo, pan(at.x));
      if (e.kind === 'gold') {
        sound?.gold();
        effects.word('Double points!', W / 2, 300, { color: '#ffd83d', size: 76, life: 1.4 });
      } else if (e.kind === 'frost') {
        sound?.frost();
        effects.word('Deep freeze!', W / 2, 300, { color: '#9fe8ff', size: 76, life: 1.4 });
      } else effects.word(`+${e.points}`, at.x, at.y - 40, { size: 38, life: 0.7, color: rules.gold > 0 ? '#ffd83d' : '#fff6da' });
    } else if (e.type === 'combo') {
      sound?.combo(e.count);
      const p = lastCut ?? { x: W / 2, y: 400 };
      const x = Math.max(200, Math.min(W - 200, p.x));
      effects.word(`${e.count} fruit combo`, x, Math.max(190, p.y - 80), { size: 58, life: 1.2, color: '#ffb35c' });
      effects.word(`+${e.points}`, x, Math.max(190, p.y - 80) + 58, { size: 50, life: 1.2 });
    } else if (e.type === 'zap') {
      sound?.zap();
      effects.word(e.points ? String(e.points) : 'Zap!', at.x, at.y, { size: 70, color: '#ffe45c', life: 1.1 });
    } else if (e.type === 'miss') {
      sound?.miss();
      if (rules.mode.hearts < Infinity) effects.word('Missed', Math.max(90, Math.min(W - 90, at.x)), 930, { size: 40, color: '#ff8a7a' });
    } else if (e.type === 'heart-back') {
      sound?.heart();
      effects.word('Heart back!', W / 2, 220, { size: 60, color: '#ff8a7a', life: 1.2 });
    } else if (e.type === 'over') finish();
  }
  if (at && events.some((e) => e.type === 'slice')) lastCut = { x: at.x, y: at.y };
}
let lastCut = null;

// ---------- Input: hands ----------
/** The part of the camera picture that covers the screen. All of the hand has to fit under the fingertip. */
function reach() {
  const share = REACH[saved.reach];
  const wide = Math.min(share, 0.84);
  const [top, bottom] = fitReach(0.48 - share / 2, 0.48 + share / 2, 0.06, 0.97 - (tracker?.handSize ?? 0.25));
  return { left: 0.5 - wide / 2, wide, top, tall: bottom - top };
}
function onHands(hands, ms) {
  const t = ms / 1000;
  const area = reach();
  const free = []; // hands that are not on a fruit button
  for (const h of hands) {
    const id = 'hand' + h.id;
    if (!blades.has(id)) blades.set(id, Object.assign(new Blade('hand', 0.26), { glide: new Glide({ still: 150 }) }));
    const x = ((h.x - area.left) / area.wide) * W;
    const y = ((h.y - area.top) / area.tall) * H;
    const blade = blades.get(id);
    const s = blade.move(x, y, t);
    blade.glide.sample(x, y, t);
    if (s) stroke(blade, s);
    const button = document.elementFromPoint((x / W) * innerWidth, (y / H) * innerHeight)?.closest('button, a');
    if (button || !choices.some((c) => Math.hypot(x - c.x, y - c.y) < RADIUS * 1.55)) free.push({ x: Math.max(0.01, Math.min(0.99, x / W)), y: Math.max(0.01, Math.min(0.99, y / H)) });
  }
  free.sort((a, b) => a.y - b.y);
  pointer.update(free, ms, { quiet: true });
  if (hands.length) {
    if (t - lastHand > 0.5) handSince = t;
    lastHand = t;
  }
  drawPreview(hands);
}

const dots = $('dots').getContext('2d');
function drawPreview(hands) {
  const { width: w, height: h } = $('dots');
  dots.clearRect(0, 0, w, h);
  const area = reach();
  dots.strokeStyle = 'rgba(255,243,196,.55)';
  dots.lineWidth = 2;
  dots.strokeRect(area.left * w, area.top * h, area.wide * w, area.tall * h);
  hands.forEach((hand, i) => {
    dots.fillStyle = COLORS[i % 2];
    dots.beginPath();
    dots.arc(hand.x * w, hand.y * h, 8, 0, Math.PI * 2);
    dots.fill();
  });
  $('camera').classList.toggle('seen', hands.length > 0);
}

// ---------- Input: mouse, touch, keyboard ----------
const pressed = new Map();
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  const p = toWorld(e.clientX, e.clientY);
  pressed.set(e.pointerId, p);
  const blade = new Blade('mouse', 0.15);
  blades.set('p' + e.pointerId, blade);
  blade.move(p.x, p.y, performance.now() / 1000);
  lastMouse = performance.now() / 1000;
});
canvas.addEventListener('pointermove', (e) => {
  const blade = blades.get('p' + e.pointerId);
  if (!pressed.has(e.pointerId) || !blade) return;
  lastMouse = performance.now() / 1000;
  const p = toWorld(e.clientX, e.clientY);
  const s = blade.move(p.x, p.y, lastMouse);
  if (s) stroke(blade, s);
});
function release(e) {
  const from = pressed.get(e.pointerId);
  pressed.delete(e.pointerId);
  if (!from || e.type !== 'pointerup') return;
  const p = toWorld(e.clientX, e.clientY);
  if (Math.hypot(p.x - from.x, p.y - from.y) > 25) return;
  const hit = choices.find((c) => Math.hypot(c.x - p.x, c.y - p.y) < RADIUS * 1.4);
  if (hit) pick(hit); // a plain click works too
}
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);

addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || scene === 'gate') return;
  const key = e.key.toLowerCase();
  // Space on a focused button should press that button, not a fruit.
  if (key === ' ' && document.activeElement?.tagName === 'BUTTON') return;
  if (key === 'escape' || key === 'p') return scene === 'paused' ? startCountdown() : pause();
  if (key === 'm') return toggle('music');
  const hit = choices.find((c) => c.key === key || (key === 'enter' && c === choices[0]));
  if (hit) {
    e.preventDefault();
    pick(hit);
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    sound?.sequencer.stop();
  } else sound?.sequencer.start();
});

// ---------- Settings ----------
function applySettings() {
  sound?.e.setLevel('music', saved.music, 0.36);
  sound?.e.setLevel('sfx', saved.sfx, 1.9);
  const waiting = sound && sound.e.ctx.state !== 'running'; // browsers want one real click or tap, a hand is not enough
  for (const [id, name] of [['music', 'Music'], ['sfx', 'Sounds']]) {
    $(id).textContent = `${name}: ${!saved[id] ? 'off' : waiting ? 'click to start' : 'on'}`;
    $(id).classList.toggle('off', !saved[id]);
  }
  $('reach').textContent = `Arm swing: ${saved.reach}`;
}
function toggle(name) {
  if (saved[name] && sound && sound.e.ctx.state !== 'running') return; // this click starts the sound instead
  saved[name] = !saved[name];
  save();
  applySettings();
}
$('music').onclick = () => toggle('music');
$('sfx').onclick = () => toggle('sfx');
$('reach').onclick = () => {
  const names = Object.keys(REACH);
  saved.reach = names[(names.indexOf(saved.reach) + 1) % names.length];
  save();
  applySettings();
};
$('pause').onclick = () => {
  $('pause').blur();
  pause();
};

// ---------- Start ----------
const TROUBLE = {
  denied: 'The camera is blocked. Click the camera icon in the address bar, allow it, then try again. On a Mac, also check System Settings, Privacy & Security, Camera.',
  missing: 'No camera was found. Plug one in and try again, or play with the mouse.',
  busy: 'Another app is using the camera. Close it and try again, or play with the mouse.',
  insecure: 'The camera only works on a secure page. Open this address with https:// at the start, or play with the mouse.',
  unsupported: 'This browser cannot use the camera here. Open the page in Chrome or Safari, or play with the mouse.',
  model: 'Hand tracking could not start in this browser. Try Chrome, or play with the mouse.',
  failed: 'The camera did not start. Try again, or play with the mouse.',
};

function openSound() {
  try {
    if (!sound) {
      sound = new Sound();
      sound.e.ctx.addEventListener('statechange', applySettings);
    }
    sound.e.wake();
    sound.sequencer.start();
  } catch (e) {
    console.warn('Playing without sound', e);
  }
  applySettings();
}

$('withMouse').onclick = () => {
  openSound();
  document.body.classList.remove('hands');
  showMenu();
};
/** Turns the camera on and reports through show(text, trouble). Returns whether it worked. */
async function startCamera(show) {
  openSound();
  const buttons = ['withCamera', 'withMouse', 'cameraOn'].map($);
  for (const b of buttons) b.disabled = true;
  try {
    tracker ??= new HandTracker({ onHands, filter: SWING, onLost: cameraLost, video: $('video') });
    await tracker.start((step) => {
      show(step === 'camera' ? 'Choose Allow if your browser asks.' : 'Getting the camera ready...');
    });
    show('');
    document.body.classList.add('hands');
    lastHand = performance.now() / 1000;
    rememberCamera(true);
    return true;
  } catch (e) {
    console.error(e);
    rememberCamera(false);
    show(TROUBLE[e.reason] ?? TROUBLE.failed, true);
    return false;
  } finally {
    for (const b of buttons) b.disabled = false;
  }
}
$('withCamera').onclick = async () => {
  const ok = await startCamera((text, trouble = false) => {
    $('status').textContent = text;
    $('status').classList.toggle('trouble', trouble);
  });
  if (ok) showMenu();
};
$('cameraOff').onclick = () => {
  $('cameraOff').blur();
  tracker.stop();
  rememberCamera(false);
  pointer.update([], performance.now());
  document.body.classList.remove('hands');
  autoPaused = false;
  if (scene === 'paused') {
    $('pauseTitle').textContent = 'Paused';
    $('pauseText').textContent = 'The camera is off. Carry on with the mouse, or turn it on again below.';
  }
  say('The camera is off.');
};
$('cameraOn').onclick = async () => {
  $('cameraOn').blur();
  const ok = await startCamera((text) => (notice = text));
  if (!ok || scene !== 'paused') return;
  autoPaused = true;
  lastHand = -Infinity; // wait for a hand before carrying on
  $('pauseText').textContent = 'The camera is on.';
};
function cameraLost() {
  pointer.update([], performance.now());
  document.body.classList.remove('hands');
  pause();
  $('pauseText').textContent = 'The camera was disconnected. You can carry on with the mouse, or turn it on again below.';
}

// ---------- Loop ----------
function update(dt) {
  clock += dt;
  sceneTime += dt;
  const t = performance.now() / 1000;
  const idle = t - Math.max(lastHand, lastMouse);

  if (scene === 'countdown') {
    const before = Math.ceil(countdown);
    countdown -= dt * 1.4;
    if (countdown <= 0) {
      setScene('playing');
      sound?.tick(true);
    } else if (Math.ceil(countdown) !== before) sound?.tick(false);
  }
  if (scene === 'paused' && autoPaused && t - lastHand < 0.3 && t - handSince > 0.7 && !choices.some((c) => c.cut)) startCountdown();

  holdToChoose(dt);
  coach();

  let world = dt;
  if (scene === 'playing') {
    if (tracker?.running && idle > 2.5) return pause(true);
    world = dt * rules.speed;
    for (const launch of spawner.update(world, W)) items.push({ ...launch, angle: Math.random() * 6 });
    for (const i of items) {
      i.vy += GRAVITY * world;
      i.x += i.vx * world;
      i.y += i.vy * world;
      i.angle += i.spin * world;
    }
    for (const i of items) {
      if (i.vy > 0 && i.y > FLOOR) {
        i.gone = true;
        react(rules.miss(i.kind), i);
      }
    }
    items = items.filter((i) => !i.gone);
    react(rules.tick(dt), null);
    if (sound && scene === 'playing') sound.energy = spawner.level > 0.75 || rules.gold > 0 ? 3 : spawner.level > 0.25 ? 2 : 1;
  }
  // Once a game is over, whatever is still in the air just falls.
  if (scene === 'over') {
    for (const i of items) {
      i.vy += GRAVITY * dt;
      i.x += i.vx * dt;
      i.y += i.vy * dt;
    }
    items = items.filter((i) => i.y < FLOOR + 50);
  }
  if (scene !== 'paused' || choices.some((c) => c.cut)) effects.update(world);
  for (const [id, b] of blades) {
    b.trim(t);
    if (t - b.tip.t > 0.4 && !pressed.has(Number(id.slice(1)))) blades.delete(id);
  }
}

function drawBlade(b, color) {
  const t = performance.now() / 1000;
  // The tip is drawn where the hand is by now. The real points behind it decide what is cut.
  const tip = b.glide ? { ...b.glide.at(t), t: b.tip.t } : b.tip;
  const pts = b.glide ? [...b.points.slice(0, -1), tip] : b.points;
  if (pts.length > 1) {
    // A ribbon that is thin at the tail and wide at the tip.
    const left = [];
    const right = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)];
      const c = pts[Math.min(pts.length - 1, i + 1)];
      const len = Math.hypot(c.x - a.x, c.y - a.y) || 1;
      const w = 15 * (i === pts.length - 1 ? 0.12 : i / (pts.length - 2 || 1)) * Math.max(0, 1 - (t - pts[i].t) * 3);
      const nx = (-(c.y - a.y) / len) * w;
      const ny = ((c.x - a.x) / len) * w;
      left.push([pts[i].x + nx, pts[i].y + ny]);
      right.unshift([pts[i].x - nx, pts[i].y - ny]);
    }
    ctx.beginPath();
    for (const [x, y] of [...left, ...right]) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 18;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  if (b.source === 'hand') {
    const { x, y } = tip;
    ctx.globalAlpha = Math.max(0, 1 - (t - b.tip.t) * 3);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, 7);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, 7);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawChoice(c) {
  if (c.cut) return;
  const enter = Math.min(1, sceneTime * 3);
  const y = c.y + (effects.calm ? 0 : Math.sin(clock * 1.8 + c.x) * 9);
  ctx.globalAlpha = enter;
  ctx.strokeStyle = 'rgba(255,243,196,.75)';
  ctx.lineWidth = 5;
  ctx.setLineDash([22, 15]);
  ctx.lineDashOffset = effects.calm ? 0 : -clock * 24;
  ctx.beginPath();
  ctx.arc(c.x, y, RADIUS * 1.55, 0, 7);
  ctx.stroke();
  ctx.setLineDash([]);
  if (c.held > 0) {
    ctx.strokeStyle = '#ffd83d';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(c.x, y, RADIUS * 1.55, -Math.PI / 2, -Math.PI / 2 + Math.min(1, c.held / HOLD) * Math.PI * 2);
    ctx.stroke();
  }
  drawWhole(ctx, c.look, c.x, y, Math.sin(clock + c.x) * 0.25, clock);
  ctx.textAlign = c.stacked ? 'left' : 'center';
  ctx.textBaseline = 'middle';
  const tx = c.stacked ? c.x + 142 : c.x;
  const ty = c.stacked ? c.y - 14 : c.y + 172;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(7,24,32,.8)';
  for (const [text, font, color, dy, edge] of [
    [c.label, '50px "Lilita One", sans-serif', '#fff6da', 0, 12],
    [c.sub, `600 ${c.stacked ? 20 : 26}px Figtree, sans-serif`, '#eaf3ea', 43, 9],
  ]) {
    ctx.font = font;
    ctx.lineWidth = edge;
    ctx.strokeText(text, tx, ty + dy);
    ctx.fillStyle = color;
    ctx.fillText(text, tx, ty + dy);
  }
  ctx.globalAlpha = 1;
}

/** Until a hand is seen, a pretend one shows what to do. No reading needed. */
function drawDemoHand() {
  const c = choices[0];
  if (!c || c.cut || (scene !== 'menu' && scene !== 'over') || handSeen() || !handsAllowed() || !document.body.classList.contains('hands')) return;
  const p = effects.calm ? 1 : Math.min(1, (sceneTime % 3.4) / 1.3);
  const rise = 1 - (1 - p) ** 3;
  c.held = effects.calm || p < 1 ? 0 : Math.min(1, ((sceneTime % 3.4) - 1.3) / 1.4) * HOLD * 0.99;
  ctx.font = '150px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd83d';
  ctx.fillText('\u270B', c.x + 30, H + 90 + (c.y + 50 - H - 90) * rise);
}

function draw() {
  const k = canvas.height / H;
  const s = effects.shake * 16;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  background.draw(ctx, clock, rules && spawner ? spawner.level * (rules.modeId === 'breeze' ? 0 : 1) : 0);
  if (s) ctx.setTransform(k, 0, 0, k, Math.sin(clock * 71) * s * k, Math.cos(clock * 83) * s * k);
  effects.drawStains(ctx);
  if (rules?.frost > 0) {
    ctx.fillStyle = 'rgba(130,215,255,.13)';
    ctx.fillRect(0, 0, W, H);
  }
  effects.drawHalves(ctx);
  for (const i of items) drawWhole(ctx, i.look, i.x, i.y, i.angle, clock);
  if (scene === 'paused' || scene === 'over') {
    ctx.fillStyle = `rgba(7,24,32,${0.68 * Math.min(1, sceneTime * 3)})`;
    ctx.fillRect(0, 0, W, H);
  }
  choices.forEach(drawChoice);
  drawDemoHand();
  effects.drawTop(ctx);
  [...blades.values()].forEach((b, i) => drawBlade(b, COLORS[i % 2]));
  effects.drawWords(ctx);
  if (scene === 'countdown') {
    const n = Math.ceil(countdown);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${230 + 60 * (countdown - n + 1)}px "Lilita One", sans-serif`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 26;
    ctx.strokeStyle = '#0b2530';
    ctx.strokeText(n, W / 2, 470);
    ctx.fillStyle = '#fff6da';
    ctx.fillText(n, W / 2, 470);
  }
  if (effects.flash > 0) {
    ctx.fillStyle = `rgba(255,248,215,${effects.flash})`;
    ctx.fillRect(-50, -50, W + 100, H + 100);
  }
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
applySettings();
preload();
document.fonts.load('40px "Lilita One"');
requestAnimationFrame(frame);
if (cameraWanted()) $('withCamera').click(); // it was on in the page before this one

// For testers: open the page with ?test to inspect and drive the game from the console.
if (new URLSearchParams(location.search).has('test')) {
  window.game = {
    get state() {
      return { scene, W, items, choices, rules, blades: [...blades.values()], tracker: tracker && { ...tracker.stats, delegate: tracker.delegate } };
    },
    play, pause, update, draw, effects, onHands,
    get sound() { return sound; },
    get spawner() { return spawner; },
  };
}
