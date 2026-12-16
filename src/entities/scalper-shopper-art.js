// =============================================================================
// scalper-shopper-art.js — THE PLAIN SCALPER: "Hoodie Hustler".
//
// Silhouette: lean, hood-peak on top, a fat tote bag bulging off the back with
// glossy packs poking out of it. Prop: a glowing phone held out in front (he is
// scanning for stock). Purple hoodie, white sneakers, greedy little grin.
// They face LEFT, toward the barricade.
//
// 18 wide x 34 tall. Matches the in-game hitbox, so one art pixel = one screen
// pixel and nothing is stretched.
// =============================================================================

import { defineSprite } from '../sprites.js';
import { stack, overlay, makeLegs, makeDeathFrames, blankRows } from './art-compose.js';

const palette = {
  h: '#8a54e0', H: '#5e32b0',           // hoodie, hoodie shade
  s: '#e0a478', S: '#b87850',           // skin, skin shade
  e: '#ffffff', p: '#1a1226', m: '#4a1830',
  t: '#e8d8a8', T: '#a89060',           // tote bag, tote shade
  c: '#1c1c2c', C: '#7ce0ff', B: '#d4f8ff',  // phone body, screen, screen glare
  d: '#3a4a78', D: '#262f52',           // jeans
  w: '#f4f4fa', g: '#9a9ab0',           // sneakers, soles
  r: '#e8505a', y: '#f2d23a', b: '#4aa0ee',  // glossy packs poking out of the tote
};

// 18 wide: the body is drawn 16 wide and parked 2 columns in, leaving room on
// the left for the phone.
const head = [
  '......hhhhhhhh....',
  '.....hhhhhhhhhh...',
  '....hhhhhhhhhhhH..',
  '....hhsssssssshH..',
  '...hhsssssssssshH.',
  '...hsspesssspessH.',
  '...hsssssssssssHH.',
  '...hssmeeeeeemsHH.',
  '....hsssmmmmssHH..',
  '.....hhhhhhhhHH...',
];

const torso = [
  '....hhhhhhhhhhHH..',
  '....hhhhhhhhhhHHr.',
  '....hhhhhhhhhhryby',
  '....hhhhhhhhhHttTt',
  '....hhhhhhhhhHtttt',
  '....hhhhhhhhhHtTTt',
  '....hhhhhhhhhHtttt',
  '....hhhhhhhhhHtttt',
  '....HHHHHhhhhHtTTT',
  '....HHHHHHHHHHHTTT',
  '....hhhhhhhhhhH...',
  '....hhhhhhhhhhH...',
  '....HHHHHHHHHHH...',
];

const body = stack(head, torso);   // 23 rows

// Arm + phone, held out in front at chest height.
const armCarry = [
  'cccc....',
  'cCBc....',
  'cCCchhh.',
  'cCCchhhh',
  'cCCc.hhh',
  'cccc....',
];
// Arm cocked back overhead, ready to swing the phone down like a hammer.
const armRaised = [
  'cccc....',
  'cCBc....',
  'cCCc....',
  'cCCchh..',
  '.cccHhh.',
  '....hhh.',
  '....hhh.',
];
// Arm slammed forward and down: the swing landing on the wall.
const armSlam = [
  'cccchhhhh',
  'cCCchhhhh',
  'cCBchhhhh',
  'cccc.....',
];

const legSet = {
  width: 18, height: 11, thickness: 4, shoeLength: 5,
};
function legs(frontHip, frontFoot, backHip, backFoot, liftFront = 0, liftBack = 0) {
  return makeLegs({ ...legSet, hipFront: frontHip, footFront: frontFoot, hipBack: backHip, footBack: backFoot, liftFront, liftBack });
}
const legFrames = {
  stride1: legs(5, 2, 9, 12, 0, 1),     // front foot planted ahead, back heel up
  passing1: legs(6, 6, 9, 9, 0, 2),     // legs together, back foot swinging through
  stride2: legs(5, 3, 9, 12, 1, 0),     // other foot now planted
  passing2: legs(6, 6, 9, 9, 2, 0),
};

// A walking body bobs: lower on the passing frames, when the legs are straight
// under it. Costs one row of leg to keep the sprite the same height.
function assemble(armOverlay, armY, legsRows, bob) {
  const bodyRows = bob ? stack(blankRows(18, 1), body) : body;
  const legRows = bob ? legsRows.slice(1) : legsRows;
  const full = stack(bodyRows, legRows);
  return overlay(full, armOverlay, 0, armY + (bob ? 1 : 0));
}

const frames = {
  walk0: assemble(armCarry, 10, legFrames.stride1, false),
  walk1: assemble(armCarry, 10, legFrames.passing1, true),
  walk2: assemble(armCarry, 10, legFrames.stride2, false),
  walk3: assemble(armCarry, 10, legFrames.passing2, true),
  attack0: assemble(armRaised, 7, legFrames.stride1, false),
  attack1: assemble(armSlam, 12, legFrames.passing1, true),
};

export const SHOPPER_FRAMES = ['walk0', 'walk1', 'walk2', 'walk3'];

defineSprite('scalper-shopper', { palette, outline: '#0d0a14', frames });

const death = makeDeathFrames(frames.walk0);
defineSprite('scalper-shopper-die', {
  palette, outline: '#0d0a14', frames: death,
  anchorX: Math.floor(death.hit[0].length / 2),
});
