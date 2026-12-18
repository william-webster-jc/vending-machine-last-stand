// =============================================================================
// access-controls.js — the "CONTROLS" screen: change which keys do what.
//
// Opened from Options. Pick an action, press ENTER, then press the new key.
// ESC while waiting cancels. When you leave, you land back on Options.
// =============================================================================

import { CONFIG } from '../config.js';
import { drawText } from '../font.js';
import { drawMenu, findMenuRowAt, moveSelection } from '../menu.js';
import { GAME_STATE } from '../world.js';
import {
  consumeMenuActions, consumeConfirm, consumeClick, getMousePosition,
  beginKeyCapture, cancelKeyCapture, clearPendingPress, isGamepadConnected,
} from '../input.js';
import {
  REBINDABLE, REBINDABLE_ACTIONS, getPrimaryKey, setKeyBinding, resetKeyBindings, keyLabel,
} from '../keybindings.js';
import { playMenuMove, playMenuConfirm, playDenied } from '../audio.js';

const TOP_Y = 44;
const ROW_HEIGHT = 15;

// Rows: one per rebindable action, then RESET, then BACK.
const rowCount = () => REBINDABLE_ACTIONS.length + 2;

export function createControlsScreen({ onChanged }) {
  let waitingFor = null; // the action we are listening for a key for
  let message = '';

  function leave(world) {
    waitingFor = null;
    message = '';
    world.state = GAME_STATE.OPTIONS;
    world.menuIndex = 0;
    clearPendingPress();
  }

  function activate(world, index) {
    playMenuConfirm();
    if (index < REBINDABLE_ACTIONS.length) {
      const action = REBINDABLE_ACTIONS[index];
      waitingFor = action;
      message = '';
      beginKeyCapture((code) => {
        waitingFor = null;
        if (code === 'Escape') return;
        if (setKeyBinding(action, code)) {
          onChanged();
        } else {
          playDenied();
          message = 'THAT KEY IS RESERVED';
        }
        clearPendingPress();
      });
    } else if (index === REBINDABLE_ACTIONS.length) {
      resetKeyBindings();
      onChanged();
      message = 'KEYS RESET TO DEFAULT';
    } else {
      leave(world);
    }
  }

  return {
    update(world) {
      // While listening, the keyboard belongs to the capture.
      // A click cancels the wait, so someone without a keyboard is never stuck here.
      if (waitingFor) {
        if (consumeClick()) { cancelKeyCapture(); waitingFor = null; }
        return;
      }

      for (const action of consumeMenuActions()) {
        if (action === 'menuUp' || action === 'menuDown') {
          world.menuIndex = moveSelection(world.menuIndex, action === 'menuUp' ? -1 : 1, rowCount());
          playMenuMove();
        }
        if (action === 'back') { leave(world); return; }
      }

      const hovered = findMenuRowAt(getMousePosition(), rowCount(), TOP_Y, ROW_HEIGHT);
      if (hovered >= 0) world.menuIndex = hovered;

      const click = consumeClick();
      if (click) {
        const clicked = findMenuRowAt(click, rowCount(), TOP_Y, ROW_HEIGHT);
        if (clicked >= 0) { activate(world, clicked); return; }
      }
      if (consumeConfirm()) activate(world, world.menuIndex);
    },

    draw(ctx, world) {
      const { width, height } = CONFIG.screen;
      const c = CONFIG.colors;

      ctx.fillStyle = c.menuBackdrop;
      ctx.fillRect(0, 0, width, height);

      drawText(ctx, 'CONTROLS', width / 2, 20, {
        color: c.titleMain, outlineColor: c.inkOutline, bold: true, scale: 2, align: 'center',
      });

      const items = REBINDABLE_ACTIONS.map((action, index) => ({
        label: REBINDABLE[action].label,
        value: waitingFor === action ? 'PRESS A KEY...' : keyLabel(getPrimaryKey(action)),
        index,
      }));
      items.push({ label: 'RESET TO DEFAULT', value: '' });
      items.push({ label: 'BACK', value: '' });
      drawMenu(ctx, items, TOP_Y, world.menuIndex, ROW_HEIGHT);

      const noteY = TOP_Y + rowCount() * ROW_HEIGHT + 6;
      drawText(ctx, message || 'ARROW KEYS ALWAYS WORK AS A BACKUP', width / 2, noteY, {
        color: message ? c.cash : c.gameOverDim, align: 'center',
      });
      drawText(ctx, 'FIXED: 1-5 WEAPONS   MOUSE AIMS   CLICK FIRES', width / 2, noteY + 12, {
        color: c.gameOverDim, align: 'center',
      });
      drawText(ctx, isGamepadConnected()
        ? 'CONTROLLER: STICKS MOVE/AIM  TRIGGER FIRES  X RELOAD  BUMPERS SWAP GUN'
        : 'CONTROLLER: PLUG ONE IN AND PRESS A BUTTON', width / 2, noteY + 24, {
        color: c.gameOverDim, align: 'center',
      });
      drawText(ctx, waitingFor ? 'ESC TO CANCEL' : 'ENTER TO CHANGE   ESC TO GO BACK', width / 2, height - 12, {
        color: c.gameOverHint, align: 'center',
      });
    },
  };
}
