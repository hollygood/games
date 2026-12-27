// Remembers, for this browser tab only, that the player turned the camera on, so that going from the
// list of games to a game and back does not need a click each time. Turning the camera off forgets it.
const KEY = 'camera-on';

export function rememberCamera(on) {
  try {
    if (on) sessionStorage.setItem(KEY, '1');
    else sessionStorage.removeItem(KEY);
  } catch {}
}

export function cameraWanted() {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

// Hand control is one switch, on the page that lists the games, and it counts for every game: may a hand
// choose things in menus? It starts off and is remembered for this browser tab only, like the camera, so it
// is always what the switch shows. Games that are played by moving still use the camera for playing.
const HANDS = 'hand-control';

export function allowHands(on) {
  try {
    if (on) sessionStorage.setItem(HANDS, 'on');
    else sessionStorage.removeItem(HANDS);
  } catch {}
}

export function handsAllowed() {
  if (typeof document === 'undefined') return true; // in the automatic tests
  try {
    return sessionStorage.getItem(HANDS) === 'on';
  } catch {
    return false;
  }
}
