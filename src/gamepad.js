// =============================================================================
// gamepad.js — turns a controller's raw numbers into game-shaped answers.
//
// A browser reports a controller as a list of stick positions (-1 to 1) and a
// list of buttons. This file turns one such SNAPSHOT into: where the player is
// walking, where they are aiming, whether they are firing, and which one-shot
// button presses just happened.
//
// It never touches the browser itself except in readSnapshot(), which returns
// null when there is no controller (or no browser) — so the bots and tests can
// feed in fake snapshots and everything else works identically in Node.
// =============================================================================

export const PAD = {
  stickDeadzone: 0.25,
  aimDeadzone: 0.3,
  triggerThreshold: 0.35,
  // Holding a stick in a menu steps the highlight; first step after a short
  // wait so a tap moves exactly one row, then faster while held.
  menuRepeatFirstSeconds: 0.4,
  menuRepeatSeconds: 0.14,
  // Standard-mapping button numbers.
  button: { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, start: 9,
    up: 12, down: 13, left: 14, right: 15 },
};

export function createGamepadState() {
  return { wasDown: {}, stickRepeat: { x: 0, y: 0 }, connected: false };
}

// First connected controller, flattened to plain numbers. Null if none.
export function readSnapshot() {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
  const pads = navigator.getGamepads() || [];
  for (const pad of pads) {
    if (pad && pad.connected) {
      return {
        axes: Array.from(pad.axes),
        buttons: Array.from(pad.buttons, (b) => ({ pressed: Boolean(b.pressed), value: b.value || 0 })),
      };
    }
  }
  return null;
}

// Ignore the tiny drift every worn stick has, then stretch what is left back
// out to the full 0..1 range so aiming still reaches the edge.
function applyDeadzone(x, y, deadzone) {
  const length = Math.hypot(x, y);
  if (length < deadzone) return { x: 0, y: 0, length: 0 };
  const scaled = Math.min(1, (length - deadzone) / (1 - deadzone));
  return { x: (x / length) * scaled, y: (y / length) * scaled, length: scaled };
}

function isDown(snapshot, index) {
  const button = snapshot.buttons[index];
  return Boolean(button && (button.pressed || button.value > PAD.triggerThreshold));
}

// A menu "direction press" from a held stick, repeating while held.
function stickStep(state, axis, value, dt) {
  if (Math.abs(value) < 0.6) { state.stickRepeat[axis] = 0; return 0; }
  const direction = value > 0 ? 1 : -1;
  if (state.stickRepeat[axis] === 0) {
    state.stickRepeat[axis] = PAD.menuRepeatFirstSeconds;
    return direction;
  }
  state.stickRepeat[axis] -= dt;
  if (state.stickRepeat[axis] <= 0) {
    state.stickRepeat[axis] = PAD.menuRepeatSeconds;
    return direction;
  }
  return 0;
}

// One frame. Returns { move, aim (or null), fire, events }.
export function stepGamepad(state, snapshot, dt) {
  const events = { menu: [], confirm: 0, back: 0, reload: 0, weaponStep: 0, anyPress: false };
  const empty = { move: { x: 0, y: 0 }, aim: null, fire: false, events };
  if (!snapshot) { state.connected = false; return empty; }
  state.connected = true;

  const axes = snapshot.axes;
  const move = applyDeadzone(axes[0] || 0, axes[1] || 0, PAD.stickDeadzone);
  const aim = applyDeadzone(axes[2] || 0, axes[3] || 0, PAD.aimDeadzone);

  // Button edges: true only on the frame a button goes down.
  const pressed = (name) => {
    const index = PAD.button[name];
    const down = isDown(snapshot, index);
    const edge = down && !state.wasDown[index];
    state.wasDown[index] = down;
    return edge;
  };
  const edges = {};
  for (const name of Object.keys(PAD.button)) edges[name] = pressed(name);

  if (edges.a) events.confirm += 1;
  if (edges.b || edges.start) events.back += 1;
  if (edges.x) events.reload += 1;
  if (edges.rb || edges.y) events.weaponStep += 1;
  if (edges.lb) events.weaponStep -= 1;
  if (Object.values(edges).some(Boolean)) events.anyPress = true;

  const dpadX = (edges.right ? 1 : 0) - (edges.left ? 1 : 0);
  const dpadY = (edges.down ? 1 : 0) - (edges.up ? 1 : 0);
  const stepX = dpadX || stickStep(state, 'x', axes[0] || 0, dt);
  const stepY = dpadY || stickStep(state, 'y', axes[1] || 0, dt);
  if (stepX) events.menu.push(stepX > 0 ? 'menuRight' : 'menuLeft');
  if (stepY) events.menu.push(stepY > 0 ? 'menuDown' : 'menuUp');
  if (stepX || stepY) events.anyPress = true;

  // The d-pad also walks the guard, for pads whose left stick is worn out.
  const heldPad = (name) => (isDown(snapshot, PAD.button[name]) ? 1 : 0);
  const walkX = move.x || heldPad('right') - heldPad('left');
  const walkY = move.y || heldPad('down') - heldPad('up');

  return {
    move: { x: walkX, y: walkY },
    aim: aim.length > 0 ? { x: aim.x, y: aim.y } : null,
    fire: isDown(snapshot, PAD.button.rt) || isDown(snapshot, PAD.button.lt),
    events,
  };
}
