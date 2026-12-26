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

// Choosing by hand can be switched off on the page that lists the games. That counts for every game and is
// remembered on this device. Games that are played by moving still use the camera for playing.
const HANDS = 'hand-control';

export function allowHands(on) {
  try {
    if (on) localStorage.removeItem(HANDS);
    else localStorage.setItem(HANDS, 'off');
  } catch {}
}

export function handsAllowed() {
  try {
    return localStorage.getItem(HANDS) !== 'off';
  } catch {
    return true;
  }
}
