// =============================================================================
// weapon-icons.js — little pictures of each gun for the slot bar.
//
// Each icon is a pixel-art sprite (see sprites.js): the picture IS the source.
// Redraw a gun by editing its rows. Every icon is 14x9 and gets a 1px dark
// keyline added automatically, so they stay readable on the slot background.
//
//   L shine   M metal   D shadow   W wood / grip   Y brass
//   G grenade green   g grenade light   C rail coil   N rail glow
// =============================================================================

import { CONFIG } from './config.js';
import { defineSprite, drawSprite } from './sprites.js';

const ICON_WIDTH = 14;
const ICON_HEIGHT = 9;
const KEYLINE = 1;

const ICON_ROWS = {
  pistol: [
    '..............',
    '...LLLLLLLL...',
    '...MMMMMMMMD..',
    '...MDDMMDDD...',
    '...WWWD.......',
    '...WWW........',
    '...WW.........',
    '..............',
    '..............',
  ],
  shotgun: [
    '..............',
    '.LLLLLLLLLLLL.',
    'WMMMMMMMMMMMMM',
    'WWDDDWWWDDDDD.',
    '.WWW..WW......',
    '..W...........',
    '..............',
    '..............',
    '..............',
  ],
  uzi: [
    '..............',
    '.LLLLLLLLLLL..',
    '.MMMMMMMMMMMM.',
    '.MDDDDDMMDDD..',
    '..WWM.........',
    '..WWD.........',
    '..DDD.........',
    '..DD..........',
    '..............',
  ],
  grenades: [
    '..............',
    '.....YYY......',
    '....YY.Y......',
    '....GGGG......',
    '...GgGGGG.....',
    '...GGGGGD.....',
    '...GGGGGD.....',
    '....GGDD......',
    '..............',
  ],
  railgun: [
    '..............',
    '.LLLLLLLLLLLL.',
    'WDMCMCMCMCMCCN',
    'WWDDDDDDDDDDD.',
    '..WW.DD.......',
    '.....DD.......',
    '..............',
    '..............',
    '..............',
  ],
};

const ICON_PALETTE = {
  M: CONFIG.colors.iconMetal,
  L: CONFIG.colors.iconMetalLight,
  D: CONFIG.colors.iconMetalDark,
  W: CONFIG.colors.iconGrip,
  Y: CONFIG.colors.iconBrass,
  G: CONFIG.colors.grenadeBody,
  g: '#7fb05c',
  C: '#31b6e0',
  N: '#e6fdff',
};

for (const [weaponId, rows] of Object.entries(ICON_ROWS)) {
  defineSprite(`icon-${weaponId}`, {
    palette: ICON_PALETTE,
    outline: '#07080c',
    // -1 puts the keyline's corner, not the art's, at the requested x and y.
    anchorX: -1,
    anchorY: -1,
    frames: { icon: rows },
  });
}

// Size including the keyline, so slots can centre the picture properly.
export function getIconSize() {
  return { width: ICON_WIDTH + KEYLINE * 2, height: ICON_HEIGHT + KEYLINE * 2 };
}

// Draw a weapon icon with its top-left corner at (x, y).
//
// `tint` paints the whole icon one flat colour, which is how a locked slot
// draws the same picture as a silhouette.
export function drawWeaponIcon(ctx, weaponId, x, y, tint = null) {
  if (!ICON_ROWS[weaponId]) return;
  drawSprite(ctx, `icon-${weaponId}`, 'icon', x, y, { flash: tint || false });
}
