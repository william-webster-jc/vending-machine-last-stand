// =============================================================================
// keybindings.js — which keys do which job, and the player's changes to that.
//
// Only the actions in REBINDABLE can be remapped. Each action has two keys:
// slot 0 is the one the player can change, slot 1 is a permanent backup (the
// arrow keys for movement). Keeping a backup means nobody can remap themselves
// into a state where the guard can't walk.
//
// This file has no browser code in it, so the bots and tests can use it too.
// =============================================================================

export const REBINDABLE = {
  moveLeft: { label: 'MOVE LEFT', keys: ['KeyA', 'ArrowLeft'] },
  moveRight: { label: 'MOVE RIGHT', keys: ['KeyD', 'ArrowRight'] },
  moveUp: { label: 'MOVE UP', keys: ['KeyW', 'ArrowUp'] },
  moveDown: { label: 'MOVE DOWN', keys: ['KeyS', 'ArrowDown'] },
  reload: { label: 'RELOAD', keys: ['KeyR'] },
};

export const REBINDABLE_ACTIONS = Object.keys(REBINDABLE);

// Keys the player may not bind: they already mean something fixed. Q/E/F are
// the ability keys (alarm, repair, flash sale) and cannot be remapped
// themselves, so letting move/reload sit on them would give one key two jobs.
const RESERVED = new Set(['Escape', 'Enter', 'NumpadEnter', 'F1', 'Backquote', 'KeyQ', 'KeyE', 'KeyF']);

// action -> the key chosen for slot 0. Absent means "use the default".
let overrides = {};

export function isRebindable(action) {
  return Boolean(REBINDABLE[action]);
}

// Every key that currently triggers this action.
export function getKeys(action) {
  const base = REBINDABLE[action].keys;
  return overrides[action] ? [overrides[action], ...base.slice(1)] : base;
}

export function getPrimaryKey(action) {
  return getKeys(action)[0];
}

export function isReservedKey(code) {
  return RESERVED.has(code);
}

// Bind a key. If another action already uses it as its main key, the two swap,
// so no key ever ends up doing two jobs. Returns false if the key is refused.
export function setKeyBinding(action, code) {
  if (!isRebindable(action) || isReservedKey(code)) return false;
  const oldKey = getPrimaryKey(action);

  for (const other of REBINDABLE_ACTIONS) {
    if (other !== action && getPrimaryKey(other) === code) {
      overrides[other] = oldKey;
    }
  }
  overrides[action] = code;
  return true;
}

export function resetKeyBindings() {
  overrides = {};
}

// For saving into settings and loading back out.
export function exportKeyBindings() {
  return { ...overrides };
}

export function importKeyBindings(saved) {
  overrides = {};
  if (!saved || typeof saved !== 'object') return;
  for (const action of REBINDABLE_ACTIONS) {
    if (typeof saved[action] === 'string') overrides[action] = saved[action];
  }
}

// "KeyW" -> "W", "ArrowUp" -> "UP ARROW": what a human expects to read.
export function keyLabel(code) {
  if (!code) return '-';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Arrow')) return `${code.slice(5).toUpperCase()} ARROW`;
  if (code.startsWith('Numpad')) return `NUM ${code.slice(6).toUpperCase()}`;
  const names = { Space: 'SPACE', ShiftLeft: 'L SHIFT', ShiftRight: 'R SHIFT', Tab: 'TAB',
    Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", ControlLeft: 'L CTRL' };
  return names[code] || code.toUpperCase();
}
