// =============================================================================
// held-weapon-art.js — the gun in the guard's hands, one picture per weapon.
//
// Each gun is drawn pointing RIGHT, then rotated to follow the aim. The anchor
// (the spot the sprite is pinned to) is the hand's grip, on the barrel's line,
// so rotating swings the gun around the hand.
//
// WHY the muzzle is always 8-9 pixels past the grip: bullets are born at a
// fixed distance from the shoulder (see getMuzzlePosition in guard.js), so
// every gun's barrel has to end where that point is, or shots would appear to
// leave from thin air. Longer guns get their length BEHIND the hand (a stock).
//
//   L metal shine  M metal  D metal shadow  W wood/grip  K glove
//   Y brass  G grenade green  C rail coil  N rail glow
// =============================================================================

import { defineSprite } from '../sprites.js';

const PALETTE = {
  L: '#cfd5e2', M: '#7d8596', D: '#3a3f4d', W: '#74492a', K: '#16181e',
  Y: '#e0b040', G: '#4c7c3c', g: '#7fb05c', C: '#31b6e0', N: '#e6fdff',
};
const INK = '#07080c';

const GUNS = {
  pistol: {
    anchorX: 3, anchorY: 1,
    rows: [
      '..LLLLLLLLLL',
      '..MMMMMMMMMD',
      '..DDMMMMDDD.',
      '..KKKD......',
      '..KKKW......',
      '..KWW.......',
      '..WW........',
    ],
  },
  shotgun: {
    anchorX: 8, anchorY: 1,
    rows: [
      '.....LLLLLLLLLLLL',
      'WWWWWMMMMMMMMMMMM',
      '.WWWWDDKKKKWWDDD.',
      '..WWW...KKKW.....',
      '...WW............',
    ],
  },
  uzi: {
    anchorX: 3, anchorY: 1,
    rows: [
      '.LLLLLLLLLLLL',
      'LMMMMMMMMMMMM',
      '.MMDDDDDMMDD.',
      '..KKKM.......',
      '..KKKD.......',
      '..DDDD.......',
      '..DDD........',
    ],
  },
  // A grenade is held, not aimed: it is thrown at the cursor, not along the
  // barrel, so this one never needs a long body.
  grenades: {
    anchorX: 2, anchorY: 3,
    rows: [
      '.YY..',
      '.GGG.',
      'GgGGG',
      'GGGGG',
      'KGGGD',
      '.GGD.',
    ],
  },
  railgun: {
    anchorX: 9, anchorY: 1,
    rows: [
      '....LLLLLLLLLLLLLLL',
      'WWDDDMMCMMCMMCMMCCN',
      'WWWDDDDDDDDDDDDDDD.',
      '..WW..DKKKDD.......',
      '.......KKK.........',
    ],
  },
};

export function heldWeaponSpriteId(weaponId) {
  return `held-${GUNS[weaponId] ? weaponId : 'pistol'}`;
}

// How far past the hand the barrel ends, for placing muzzle effects.
export function getBarrelReach(weaponId) {
  const gun = GUNS[weaponId] || GUNS.pistol;
  return gun.rows[1].length - 1 - gun.anchorX;
}

for (const [id, gun] of Object.entries(GUNS)) {
  defineSprite(`held-${id}`, {
    palette: PALETTE,
    outline: INK,
    anchorX: gun.anchorX,
    anchorY: gun.anchorY,
    frames: { aim: gun.rows },
  });
}
