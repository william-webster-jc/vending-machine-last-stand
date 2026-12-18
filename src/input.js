// =============================================================================
// input.js — remembers which keys are currently held down.
//
// THE BIG IDEA: a game never asks "was a key just pressed?" It asks "is this key
// being held right now?", every single frame. That's what makes holding W walk
// you smoothly across the room instead of taking one step per press.
//
// So this file's whole job is to keep an up-to-date list of held keys, and let
// the rest of the game ask questions about it.
// =============================================================================

import { CONFIG } from './config.js';
import { wakeAudio } from './audio.js';
import { isRebindable, getKeys } from './keybindings.js';
import { createGamepadState, stepGamepad, readSnapshot } from './gamepad.js';

// Each action lists every key that triggers it, so WASD and the arrow keys both
// work without the rest of the game needing to care which one you used.
const KEY_BINDINGS = {
  // Movement and reload are remappable, so their keys come from keybindings.js
  // (see keysFor below). They are not listed here.

  // Menu confirm.
  confirm: ['Enter', 'NumpadEnter', 'Space'],

  // Menu navigation. Kept separate from movement so a menu can't be driven
  // by the same held key that's walking the guard around.
  menuUp: ['ArrowUp', 'KeyW'],
  menuDown: ['ArrowDown', 'KeyS'],
  menuLeft: ['ArrowLeft', 'KeyA'],
  menuRight: ['ArrowRight', 'KeyD'],
  back: ['Escape'],

  // Opens the developer panel, when developer mode is switched on. F1 is what
  // the game tells you to press; backtick also works for anyone used to it.
  devPanel: ['Backquote', 'F1'],
};

// The keys for an action, honouring any remapping the player has done.
function keysFor(action) {
  return isRebindable(action) ? getKeys(action) : KEY_BINDINGS[action] || [];
}

// While the controls screen is waiting for "press the new key", the very next
// keypress belongs to it and must not also walk the guard or press confirm.
let keyCaptureCallback = null;

// Give up waiting for a key (a click on the controls screen uses this, so a
// mouse or controller player is never trapped on "PRESS A KEY...").
export function cancelKeyCapture() {
  keyCaptureCallback = null;
}

export function beginKeyCapture(callback) {
  keyCaptureCallback = callback;
}

export function isCapturingKey() {
  return keyCaptureCallback !== null;
}

// Every key currently being held down, by its physical position on the keyboard.
const heldKeys = new Set();

// The game's logic also runs WITHOUT a browser, which is how the bot players
// test it. There is no `window` there, so anything that touches it is guarded.
const HAS_WINDOW = typeof window !== 'undefined';

// -----------------------------------------------------------------------------
// BOT / TEST CONTROL
//
// A bot can't press keys, so it hands the game an "input source" instead — a
// set of functions that answer the same questions the keyboard and mouse do.
// While one is set, it takes priority over the real devices. Any function the
// source leaves out falls back to the real one.
// -----------------------------------------------------------------------------
let override = null;

export function setInputOverride(source) {
  override = source;
}

export function getInputOverride() {
  return override;
}

const fromOverride = (name) => (override && typeof override[name] === 'function' ? override[name] : null);

// Set by any keypress or click. Read (and cleared) by consumeAnyPress below,
// which is what "press any key to continue" screens use.
let anyPressSinceLastCheck = false;

// Where the most recent unhandled click landed, in game coordinates, or null.
// Menus need "was there a click, and where?" rather than "is the button down?".
let pendingClick = null;

// Digit keys pressed since the last check, for menu shortcuts.
const pendingDigits = [];

// Tactic keys (Q / E / F) pressed since the last check. Stored as 'q'|'e'|'f'.
const TACTIC_KEYS = { KeyQ: 'q', KeyE: 'e', KeyF: 'f' };
const pendingTactics = [];

// Menu keypresses waiting to be handled, oldest first.
const MENU_ACTIONS = ['menuUp', 'menuDown', 'menuLeft', 'menuRight', 'back'];
const pendingMenuActions = [];

// Reload presses since the last check.
let reloadPresses = 0;

// Developer panel key presses since the last check.
let devPanelPresses = 0;

// Confirm presses since the last check.
//
// Menus need the moment a key GOES DOWN, not whether it's still down. The key
// you pressed to leave one screen is very often still held when the next one
// appears, and "is it held" would have that single press skip both.
let confirmPresses = 0;

// Keys whose normal browser behaviour we need to cancel — otherwise the arrow
// keys scroll the page underneath the game while you're trying to walk.
const KEYS_TO_SWALLOW = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space',
]);

if (HAS_WINDOW) window.addEventListener('keydown', (event) => {
  // Browsers won't make a sound until the player has actually interacted with
  // the page, so this is the earliest honest moment to start the audio.
  wakeAudio();

  if (keyCaptureCallback) {
    const callback = keyCaptureCallback;
    keyCaptureCallback = null;
    event.preventDefault();
    callback(event.code);
    return;
  }

  if (KEYS_TO_SWALLOW.has(event.code)) {
    event.preventDefault();
  }
  heldKeys.add(event.code);
  anyPressSinceLastCheck = true;

  // Digit1..Digit9 -> 1..9
  if (event.code.startsWith('Digit')) {
    const digit = Number(event.code.slice(5));
    if (digit >= 1 && digit <= 9) pendingDigits.push(digit);
  }

  if (TACTIC_KEYS[event.code] && !event.repeat) pendingTactics.push(TACTIC_KEYS[event.code]);

  if (keysFor('confirm').includes(event.code)) {
    confirmPresses += 1;
  }

  if (keysFor('reload').includes(event.code)) {
    reloadPresses += 1;
  }

  if (keysFor('devPanel').includes(event.code)) {
    devPanelPresses += 1;
    event.preventDefault();
  }

  // Menus need the MOMENT a key goes down, so they're queued up here rather
  // than read from the held-keys set.
  for (const action of MENU_ACTIONS) {
    if (keysFor(action).includes(event.code)) {
      pendingMenuActions.push(action);
    }
  }
});

if (HAS_WINDOW) window.addEventListener('keyup', (event) => {
  heldKeys.delete(event.code);
});

// If you tab away or click another window mid-stride, the browser never sends
// the matching "key released" event. Without this, the guard would keep walking
// forever the moment you came back. Clearing everything on blur fixes it.
if (HAS_WINDOW) window.addEventListener('blur', () => {
  heldKeys.clear();
});

// Ask whether an action is being held right now, e.g. isHeld('moveLeft').
export function isHeld(action) {
  if (fromOverride('isHeld')) return override.isHeld(action);
  const keys = keysFor(action);

  return keys.some((key) => heldKeys.has(key));
}

// Returns which way you're being told to go, as two numbers from -1 to 1.
// (-1, 0) is "left". (1, -1) is "up and to the right". (0, 0) is "stand still".
export function getMoveDirection() {
  if (fromOverride('getMoveDirection')) return override.getMoveDirection();
  let x = 0;
  let y = 0;

  if (isHeld('moveLeft')) x -= 1;
  if (isHeld('moveRight')) x += 1;
  if (isHeld('moveUp')) y -= 1;
  if (isHeld('moveDown')) y += 1;

  // A controller stick adds to the keyboard rather than replacing it, so
  // plugging one in never takes anything away.
  if (padFrame && x === 0 && y === 0) return { x: padFrame.move.x, y: padFrame.move.y };

  return { x, y };
}

// =============================================================================
// MOUSE
//
// The tricky part: the browser tells us where the mouse is in SCREEN pixels,
// but the game thinks in its own tiny 384x216 pixels. Since the canvas is blown
// up to fill your window, those two numbers are wildly different — so every
// mouse position has to be converted before the game can use it.
// =============================================================================

const mouse = {
  // Where the mouse is, in the game's own coordinates.
  x: CONFIG.screen.width / 2,
  y: CONFIG.screen.height / 2,
  isDown: false,
};

export function attachMouseTo(canvas) {
  canvas.addEventListener('mousemove', (event) => {
    updateMousePosition(canvas, event);
  });

  canvas.addEventListener('mousedown', (event) => {
    wakeAudio();
    updateMousePosition(canvas, event);
    mouse.isDown = true;
    anyPressSinceLastCheck = true;
    pendingClick = { x: mouse.x, y: mouse.y };
    event.preventDefault();
  });

  // Listening for the release on the whole window, not just the canvas, means
  // letting go of the button outside the game still counts as letting go.
  // Otherwise the gun would keep firing forever.
  window.addEventListener('mouseup', () => {
    mouse.isDown = false;
  });

  window.addEventListener('blur', () => {
    mouse.isDown = false;
  });

  // Stop the right-click menu appearing over the game.
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

function updateMousePosition(canvas, event) {
  // Moving the mouse hands aiming back to it.
  padAimActive = false;

  // How big the canvas currently is on your actual screen.
  const bounds = canvas.getBoundingClientRect();

  // Where the mouse is inside that box, as a fraction from 0 to 1...
  const fractionAcross = (event.clientX - bounds.left) / bounds.width;
  const fractionDown = (event.clientY - bounds.top) / bounds.height;

  // ...then scaled into the game's own coordinates. Working in fractions like
  // this means it stays correct at any window size or zoom level, for free.
  mouse.x = fractionAcross * CONFIG.screen.width;
  mouse.y = fractionDown * CONFIG.screen.height;
}

export function getMousePosition() {
  if (fromOverride('getMousePosition')) return override.getMousePosition();
  return padAimActive ? padCursor : mouse;
}

export function isFireHeld() {
  if (fromOverride('isFireHeld')) return override.isFireHeld();
  return mouse.isDown || Boolean(padFrame && padFrame.fire);
}

// =============================================================================
// GAMEPAD
//
// Once a frame the game calls pollGamepad(). The right stick places the
// crosshair on a ring around the guard (a stick has no "position", only a
// direction, so the crosshair sits that far out in the direction you push).
// Button presses are fed into the same queues the keyboard uses, so every menu
// works with a controller without knowing one exists.
// =============================================================================

const PAD_AIM_DISTANCE = 80;
const padState = createGamepadState();
let padFrame = null;
let padAimActive = false;
const padCursor = { x: CONFIG.screen.width / 2, y: CONFIG.screen.height / 2, isDown: false };

// `anchor` is where aiming is measured from (the guard's shoulder). Returns
// the one-shot events the caller has to act on itself: weapon switching.
// `snapshot` lets tests supply a pretend controller.
export function pollGamepad(deltaSeconds, anchor, snapshot) {
  padFrame = stepGamepad(padState, snapshot === undefined ? readSnapshot() : snapshot, deltaSeconds);
  const events = padFrame.events;

  if (events.anyPress) anyPressSinceLastCheck = true;
  confirmPresses += events.confirm;
  reloadPresses += events.reload;
  for (let i = 0; i < events.back; i++) pendingMenuActions.push('back');
  pendingMenuActions.push(...events.menu);

  if (padFrame.aim && anchor) {
    padAimActive = true;
    padCursor.x = Math.max(0, Math.min(CONFIG.screen.width, anchor.x + padFrame.aim.x * PAD_AIM_DISTANCE));
    padCursor.y = Math.max(0, Math.min(CONFIG.screen.height, anchor.y + padFrame.aim.y * PAD_AIM_DISTANCE));
  }
  return events;
}

export function isGamepadConnected() {
  return padState.connected;
}

// Used for weapon cycling from a controller: acts as if a number key was hit.
export function queueDigit(digit) {
  pendingDigits.push(digit);
}

// =============================================================================
// "PRESS ANY KEY"
//
// Menus want a different question from gameplay. Gameplay asks "is W held down
// right now?"; a game over screen asks "has anything been pressed since I last
// looked?". This answers the second one, and forgets the press once it's been
// read so a single tap can't trigger two different things.
// =============================================================================

export function consumeAnyPress() {
  if (fromOverride('consumeAnyPress')) return override.consumeAnyPress();
  const wasPressed = anyPressSinceLastCheck;
  anyPressSinceLastCheck = false;
  return wasPressed;
}

// Forget any press that happened while the game wasn't listening — otherwise
// a click from three seconds ago instantly skips the screen you just reached.
export function clearPendingPress() {
  if (fromOverride('clearPendingPress')) override.clearPendingPress();
  anyPressSinceLastCheck = false;
  pendingClick = null;
  pendingDigits.length = 0;
  pendingTactics.length = 0;
  pendingMenuActions.length = 0;
  confirmPresses = 0;
  reloadPresses = 0;
  devPanelPresses = 0;
}

// True if the developer panel key was pressed. Reading it takes it.
export function consumeDevPanel() {
  if (fromOverride('consumeDevPanel')) return override.consumeDevPanel();
  const pressed = devPanelPresses > 0;
  devPanelPresses = 0;
  return pressed;
}

// Menu keypresses since last asked, oldest first. Reading them takes them.
export function consumeMenuActions() {
  if (fromOverride('consumeMenuActions')) return override.consumeMenuActions();
  const actions = pendingMenuActions.slice();
  pendingMenuActions.length = 0;
  return actions;
}

// True if confirm was pressed since last asked. Reading it takes it.
// True if reload was pressed since last asked. Reading it takes it.
export function consumeReload() {
  if (fromOverride('consumeReload')) return override.consumeReload();
  const pressed = reloadPresses > 0;
  reloadPresses = 0;
  return pressed;
}

export function consumeConfirm() {
  if (fromOverride('consumeConfirm')) return override.consumeConfirm();
  const pressed = confirmPresses > 0;
  confirmPresses = 0;
  return pressed;
}

// Where a fresh click landed, in game coordinates, or null if there wasn't
// one. Reading it takes it, so one click can't trigger two purchases.
export function consumeClick() {
  if (fromOverride('consumeClick')) return override.consumeClick();
  const click = pendingClick;
  pendingClick = null;
  return click;
}

// Digit keys pressed since last asked, oldest first.
export function consumeDigits() {
  if (fromOverride('consumeDigits')) return override.consumeDigits();
  const digits = pendingDigits.slice();
  pendingDigits.length = 0;
  return digits;
}

// Tactic keys ('q' | 'e' | 'f') pressed since last asked, oldest first.
export function consumeTactics() {
  if (fromOverride('consumeTactics')) return override.consumeTactics();
  const keys = pendingTactics.slice();
  pendingTactics.length = 0;
  return keys;
}
