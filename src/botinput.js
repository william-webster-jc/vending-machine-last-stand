// =============================================================================
// botinput.js — a pretend keyboard and mouse, for the bot players.
//
// A bot "presses" things by setting fields on `state` or calling the helpers.
// Plug it in with setInputOverride(createBotInput()) and the game can't tell
// the difference between it and a person.
//
// Used by the headless simulator (tools/sim) and by the menu-fuzzing bot.
// =============================================================================

import { CONFIG } from './config.js';

export function createBotInput() {
  const state = {
    move: { x: 0, y: 0 },
    mouse: { x: CONFIG.screen.width / 2, y: CONFIG.screen.height / 2 },
    fire: false,
    menuActions: [],
    digits: [],
    tactics: [],
    clicks: [],
    confirm: 0,
    reload: 0,
    devPanel: 0,
    anyPress: false,
  };

  const source = {
    state,

    // --- what the game asks -------------------------------------------------
    getMoveDirection: () => ({ x: state.move.x, y: state.move.y }),
    getMousePosition: () => state.mouse,
    isFireHeld: () => state.fire,

    consumeMenuActions() {
      const actions = state.menuActions.slice();
      state.menuActions.length = 0;
      return actions;
    },
    consumeDigits() {
      const digits = state.digits.slice();
      state.digits.length = 0;
      return digits;
    },
    consumeTactics() {
      const keys = state.tactics.slice();
      state.tactics.length = 0;
      return keys;
    },
    consumeClick() {
      return state.clicks.shift() || null;
    },
    consumeConfirm() {
      const pressed = state.confirm > 0;
      state.confirm = 0;
      return pressed;
    },
    consumeReload() {
      const pressed = state.reload > 0;
      state.reload = 0;
      return pressed;
    },
    consumeDevPanel() {
      const pressed = state.devPanel > 0;
      state.devPanel = 0;
      return pressed;
    },
    consumeAnyPress() {
      const pressed = state.anyPress;
      state.anyPress = false;
      return pressed;
    },
    clearPendingPress() {
      state.menuActions.length = 0;
      state.digits.length = 0;
      state.tactics.length = 0;
      state.clicks.length = 0;
      state.confirm = 0;
      state.reload = 0;
      state.devPanel = 0;
      state.anyPress = false;
    },

    // --- what the bot does --------------------------------------------------
    // 'menuUp' | 'menuDown' | 'menuLeft' | 'menuRight' | 'back'
    pressMenu(action) {
      state.menuActions.push(action);
      state.anyPress = true;
    },
    pressConfirm() {
      state.confirm += 1;
      state.anyPress = true;
    },
    pressDigit(digit) {
      state.digits.push(digit);
      state.anyPress = true;
    },
    // Tap a tactic key: 'q' | 'e' | 'f'.
    pressTactic(key) {
      state.tactics.push(key);
    },
    pressReload() {
      state.reload += 1;
    },
    pressDevPanel() {
      state.devPanel += 1;
    },
    clickAt(x, y) {
      state.mouse.x = x;
      state.mouse.y = y;
      state.clicks.push({ x, y });
      state.anyPress = true;
    },
    aimAt(x, y) {
      state.mouse.x = x;
      state.mouse.y = y;
    },
  };

  return source;
}
