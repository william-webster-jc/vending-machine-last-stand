// =============================================================================
// guard-art.js — draws the security guard and the hired crew.
//
// The body is a pixel-art sprite (guard-sprites.js) with idle, walk, shoot and
// reload frames. The gun and the arm holding it are drawn separately every
// frame so they can swing to point at the mouse; the gun itself is also a
// sprite (held-weapon-art.js), just rotated.
//
// Crew go through the very same code. The only difference is which sprite they
// are handed, so they walk, aim and flash exactly like the player.
// =============================================================================

import { CONFIG } from '../config.js';
import { drawFootShadow } from '../pixel.js';
import { drawSprite } from '../sprites.js';
import { getShoulderPosition } from './guard.js';
import { getReloadProgress, isReloading } from '../weapons.js';
import {
  CREW_WEAPON,
  crewSpriteId,
  guardSpriteId,
} from './guard-sprites.js';
import { heldWeaponSpriteId } from './held-weapon-art.js';

const WALK_FRAMES = ['walk1', 'walk2', 'walk3', 'walk4'];

// One walk frame per this many pixels travelled. Tying the animation to
// distance (not time) means feet never skate: stop and the legs stop.
const PIXELS_PER_WALK_FRAME = 4.5;

// How far from the shoulder the hand sits. The gun sprites are measured so
// that hand + barrel lands exactly where bullets are born.
const HAND_REACH = 6;

// How hard the gun kicks back along the aim line when it fires, in pixels.
const RECOIL_PIXELS = 2;

const INK = '#07080c';

// Kept for older callers that still pass a palette; the sprites carry their own.
export function getHirePalette() {
  return null;
}

// The sprite a character is drawn with: the player is the marine, crew pick by kind.
function getBodySpriteId(character) {
  return character.crewKind ? crewSpriteId(character.crewKind) : guardSpriteId();
}

function getHeldWeaponId(character) {
  return character.crewKind ? CREW_WEAPON[character.crewKind] : character.weaponId;
}

// Which body frame to show right now. Remembers where the character was last
// frame (on the character itself) to tell whether they are walking.
function pickBodyFrame(character) {
  const memory = character.artMemory || (character.artMemory = { x: character.x, y: character.y, walked: 0 });

  const travelled = Math.hypot(character.x - memory.x, character.y - memory.y);
  memory.x = character.x;
  memory.y = character.y;

  // Ignore big jumps (a night rebuild teleporting people) so they don't moonwalk.
  if (travelled > 0 && travelled < 20) memory.walked += travelled;
  const isWalking = travelled > 0.01 && travelled < 20;

  if (isReloading(character)) return 'reload';
  if (character.muzzleFlash > 0) return 'shoot';
  if (isWalking || memory.recentlyWalking > 0) {
    // A short grace period stops the legs flickering to idle between frames.
    memory.recentlyWalking = isWalking ? 3 : memory.recentlyWalking - 1;
    return WALK_FRAMES[Math.floor(memory.walked / PIXELS_PER_WALK_FRAME) % WALK_FRAMES.length];
  }
  return 'idle';
}

export function drawGuard(ctx, character) {
  const facingRight = character.facing >= 0;
  // hitFlash: a white flash when hurt. tintColor: paints the whole figure one
  // flat colour (the title screen uses it to make dim, backlit silhouettes).
  const flash = character.hitFlash > 0 ? '#ffffff' : (character.tintColor || false);
  const frame = pickBodyFrame(character);

  drawFootShadow(ctx, character.x, character.y, 16);

  drawSprite(ctx, getBodySpriteId(character), frame, character.x, character.y, {
    flip: !facingRight,
    flash,
  });

  drawArmAndGun(ctx, character, frame, flash);
}

// The shooting arm and the gun in it.
//
// A picture of an arm rotated to every angle goes blurry at this size, so the
// arm is a short chunky line from shoulder to hand, and only the gun sprite
// (a hard-edged shape) is rotated.
function drawArmAndGun(ctx, character, frame, flash) {
  const shoulder = getShoulderPosition(character);
  const reloading = frame === 'reload';
  const facing = character.facing >= 0 ? 1 : -1;

  // While reloading the gun drops to the hip, muzzle down, instead of aiming.
  const aimAngle = reloading
    ? (facing > 0 ? 0.95 : Math.PI - 0.95)
    : character.aimAngle;

  const recoil = character.muzzleFlash > 0 ? RECOIL_PIXELS : 0;
  const reach = HAND_REACH - recoil;
  const hand = {
    x: Math.round(shoulder.x + Math.cos(aimAngle) * reach),
    y: Math.round(shoulder.y + Math.sin(aimAngle) * reach) + (reloading ? 3 : 0),
  };

  drawSleeve(ctx, shoulder, hand, character, flash);
  drawHeldWeapon(ctx, character, hand, aimAngle, facing, flash);

  if (reloading) drawMagazineSwap(ctx, character, hand, facing);
  else drawMuzzleFlash(ctx, character, shoulder, aimAngle);
}

// A dark-edged sleeve: ink first, then the uniform colour on top.
function drawSleeve(ctx, from, to, character, flash) {
  const sprite = getBodySpriteId(character);
  const sleeve = flash || SLEEVE_COLOURS[sprite] || '#5f9138';
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y)));

  for (const pass of [INK, sleeve]) {
    ctx.fillStyle = pass;
    const inset = pass === INK ? 2 : 1;
    const size = pass === INK ? 4 : 2;
    for (let step = 0; step <= steps; step++) {
      const t = step / steps;
      ctx.fillRect(
        Math.round(from.x + (to.x - from.x) * t) - inset,
        Math.round(from.y + (to.y - from.y) * t) - inset,
        size,
        size,
      );
    }
  }
}

const SLEEVE_COLOURS = {
  'guard-marine': CONFIG.colors.guardUniform,
  'crew-riot': CONFIG.colors.hireUniform,
  'crew-medic': '#7f9a96',
  'crew-heavy': '#8c6c3c',
  'crew-sniper': '#5a4a36',
};

// Draw the gun rotated about the hand. When he's facing left the aim angle
// points leftward, which would turn the gun upside down, so we mirror it
// vertically after rotating — it stays the right way up.
function drawHeldWeapon(ctx, character, hand, aimAngle, facing, flash) {
  const spriteId = heldWeaponSpriteId(getHeldWeaponId(character));

  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.rotate(aimAngle);
  if (facing < 0) ctx.scale(1, -1);
  drawSprite(ctx, spriteId, 'aim', 0, 0, { flash });
  ctx.restore();
}

// During a reload the old magazine drops out and a new one slides in. It's a
// tiny moving rectangle, but it's what tells you "he's busy, not frozen".
function drawMagazineSwap(ctx, character, hand, facing) {
  if (!character.weaponId || character.weaponId === 'grenades') return;
  const progress = getReloadProgress(character);

  let dropY;
  if (progress < 0.35) dropY = 4 + (progress / 0.35) * 10;
  else if (progress < 0.75) dropY = 14 - ((progress - 0.35) / 0.4) * 11;
  else return;

  const x = Math.round(hand.x + facing * 2);
  const y = Math.round(hand.y + dropY);
  ctx.fillStyle = INK;
  ctx.fillRect(x - 1, y - 1, 4, 7);
  ctx.fillStyle = '#9aa2b5';
  ctx.fillRect(x, y, 2, 5);
}

// A brief burst at the end of the barrel. It lasts well under a tenth of a
// second on purpose — any longer and it stops reading as a bang and starts
// reading as a lamp.
function drawMuzzleFlash(ctx, character, shoulder, aimAngle) {
  if (!character.muzzleFlash || character.muzzleFlash <= 0) return;

  const reach = CONFIG.guard.armLength + CONFIG.guard.barrelLength + 2;
  const x = Math.round(shoulder.x + Math.cos(aimAngle) * reach);
  const y = Math.round(shoulder.y + Math.sin(aimAngle) * reach);
  const c = CONFIG.colors;

  // A star, not a square: long thin spikes along and across the aim, a hot
  // core on top. Spikes read as "bang" at a glance; a box reads as a lamp.
  const along = { x: Math.cos(aimAngle), y: Math.sin(aimAngle) };
  ctx.fillStyle = c.sparkCool;
  ctx.fillRect(x - 4, y - 1, 9, 3);
  ctx.fillRect(x - 1, y - 4, 3, 9);
  ctx.fillRect(Math.round(x + along.x * 4) - 2, Math.round(y + along.y * 4) - 2, 5, 5);
  ctx.fillStyle = c.sparkHot;
  ctx.fillRect(x - 3, y - 3, 7, 7);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 1, y - 1, 3, 3);
}
