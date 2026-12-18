// =============================================================================
// layout.js — where menu rows sit on screen.
//
// Pure numbers and lists, no drawing, so the game logic can read them without
// needing a canvas. The drawing code and the click handling BOTH read from
// here, which is why a row can never be drawn somewhere you can't click it.
//
// Menus that features can add to (title, options) size their rows from how
// many there are, so adding an entry squeezes the others a little instead of
// running off the bottom of the screen.
// =============================================================================

import { CONFIG } from './config.js';
import { settings, getDifficulty } from './settings.js';
import { collectHook } from './features/registry.js';

// -----------------------------------------------------------------------------
// TITLE
// -----------------------------------------------------------------------------

// The base entries, plus whatever features add through the `titleMenuItems`
// hook. Feature entries look like { id, label, run() }.
export function getTitleMenu() {
  return [
    { id: 'start', label: 'START SHIFT' },
    { id: 'guide', label: 'GAME GUIDE' },
    { id: 'options', label: 'OPTIONS' },
    ...collectHook('titleMenuItems'),
  ];
}

// The menu hugs the bottom of the screen, under the key art, which owns the
// area above y=150.
export function getTitleMenuLayout(count) {
  const rowHeight = Math.min(16, Math.floor(62 / Math.max(1, count)));
  return { topY: CONFIG.screen.height - 4 - count * rowHeight, rowHeight };
}

// -----------------------------------------------------------------------------
// PAUSE
// -----------------------------------------------------------------------------

export const PAUSE_MENU = ['RESUME SHIFT', 'OPTIONS', 'GAME GUIDE', 'ABANDON SHIFT'];
export const PAUSE_MENU_TOP_Y = 102;
// Four rows now, so they sit a little tighter to clear the warning text below.
export const PAUSE_MENU_ROW_HEIGHT = 13;

// -----------------------------------------------------------------------------
// DEVELOPER PANEL
// It packs a lot of rows in, so it uses its own tight layout.
// -----------------------------------------------------------------------------

export const DEV_ROW_TOP = 28;
export const DEV_ROW_SPACING = 13;

export function getDevRowBox(index) {
  return {
    x: 34,
    y: DEV_ROW_TOP + index * DEV_ROW_SPACING,
    width: CONFIG.screen.width - 68,
    height: 11,
  };
}

// -----------------------------------------------------------------------------
// OPTIONS
// -----------------------------------------------------------------------------

// Base rows, then rows added by features through the `optionsItems` hook
// ({ id, label, getValue(), onChange(direction), blurb }), then BACK.
export function getOptionsMenuItems() {
  const difficulty = getDifficulty();

  const items = [
    { id: 'difficulty', label: 'DIFFICULTY', value: difficulty.name, blurb: difficulty.blurb },
    { id: 'volume', label: 'VOLUME', value: formatVolume(settings.volume), blurb: 'HOW LOUD. ZERO IS SILENT.' },
    {
      id: 'healthbars',
      label: 'SCALPER HEALTH BARS',
      value: settings.showScalperHealth ? 'ON' : 'OFF',
      blurb: 'LITTLE BARS OVER SCALPERS. HANDY WHEN TUNING.',
    },
    {
      id: 'devmode',
      label: 'DEVELOPER MODE',
      value: settings.devMode ? 'ON' : 'OFF',
      blurb: 'EVERY WEAPON UNLOCKED, PLUS A CHEAT PANEL ON F1.',
    },
  ];

  for (const extra of collectHook('optionsItems')) {
    items.push({
      id: extra.id,
      label: extra.label,
      value: extra.getValue ? String(extra.getValue()) : '',
      blurb: extra.blurb || '',
      onChange: extra.onChange,
    });
  }

  items.push({ id: 'back', label: 'BACK', value: '', blurb: 'RETURN TO THE PREVIOUS SCREEN.' });
  return items;
}

export function getOptionsMenuLayout(count) {
  return { topY: 42, rowHeight: Math.min(16, Math.floor(122 / Math.max(1, count))) };
}

// Volume as a row of blocks rather than a number — you're setting a feeling,
// not entering a value.
export function formatVolume(volume) {
  const steps = 10;
  const filled = Math.round(volume * steps);
  return '|'.repeat(filled) + '.'.repeat(steps - filled);
}

// -----------------------------------------------------------------------------
// SHOP
// With a dozen-plus rows there is no room for slack, so rows are tight.
// -----------------------------------------------------------------------------

export const SHOP_ROW_TOP = 28;
export const SHOP_ROW_SPACING = 12;
// With more than 13 rows a single column runs off the screen (QA: 17 rows hid
// the last ones and the "ENTER - START NIGHT" prompt), so the list splits into
// two columns.
const SHOP_ONE_COLUMN_MAX = 13;

export function getShopColumnLength(rowCount) {
  return rowCount > SHOP_ONE_COLUMN_MAX ? Math.ceil(rowCount / 2) : rowCount;
}

export function getShopRowBox(index, rowCount = SHOP_ONE_COLUMN_MAX) {
  if (rowCount <= SHOP_ONE_COLUMN_MAX) {
    return { x: 30, y: SHOP_ROW_TOP + index * SHOP_ROW_SPACING, width: CONFIG.screen.width - 60, height: 10 };
  }
  const perColumn = getShopColumnLength(rowCount);
  const column = Math.floor(index / perColumn);
  const width = Math.floor((CONFIG.screen.width - 24) / 2);
  return {
    x: 8 + column * (width + 8),
    y: SHOP_ROW_TOP + (index % perColumn) * SHOP_ROW_SPACING,
    width,
    height: 10,
  };
}
