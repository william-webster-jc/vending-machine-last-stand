// =============================================================================
// boss-art.js — chooses which picture of THE RESELLER to show.
//
// The pictures are in boss-sprites.js. What matters here is the TELEGRAPH:
//   shut    chest is a dull steel slot; he strides or chews the wall
//   open    he rears back, coat flung wide, chest BLAZING with halo and stolen
//           packs — impossible to miss from across the screen
//   dizzy   staggered: on his knees, X-ed out eyes, chest still open
// The weak point is drawn dead-centre in the sprite, which is where boss.js
// puts its hitbox, so "shoot the glow" is literally true.
// =============================================================================

import { drawSprite } from '../sprites.js';
import { drawFootShadow } from '../pixel.js';
import { BOSS_STATE } from './boss.js';
import './boss-sprites.js';

const SPRITE_ID = 'boss-reseller';
const WALK_FRAMES = ['walk0', 'walk1', 'walk2', 'walk3'];

export function chooseBossFrame(boss) {
  switch (boss.state) {
    case BOSS_STATE.WINDING_UP:
      return Math.floor(boss.stateTimer * 9) % 2 === 0 ? 'windup0' : 'windup1';
    case BOSS_STATE.STAGGERED:
      return Math.floor(boss.stateTimer * 4) % 2 === 0 ? 'stagger0' : 'stagger1';
    case BOSS_STATE.CHARGING:
      return 'charge';
    case BOSS_STATE.SLAMMING:
      return 'slam';
    case BOSS_STATE.ATTACKING:
      return Math.floor(boss.stateTimer * 3) % 2 === 0 ? 'attack0' : 'attack1';
    default:
      // At the glass he rummages instead of walking.
      if (boss.state === BOSS_STATE.RAIDING && boss.x <= 80 + boss.width) {
        return Math.floor(boss.stateTimer * 3) % 2 === 0 ? 'attack0' : 'attack1';
      }
      // Footsteps are tied to distance walked, so his feet never skate.
      return WALK_FRAMES[Math.floor(boss.x / 7) & 3];
  }
}

export function drawBoss(ctx, boss) {
  drawFootShadow(ctx, boss.x, boss.y, Math.round(boss.width * 0.85));

  const frame = chooseBossFrame(boss);
  const flash = boss.hitFlash > 0;

  // Shaking with rage while winding up, and enraged ones twitch all the time.
  const shake = boss.state === BOSS_STATE.WINDING_UP || boss.enraged
    ? (Math.floor(boss.stateTimer * 30) % 2 === 0 ? 1 : 0)
    : 0;

  drawSprite(ctx, SPRITE_ID, frame, boss.x + shake, boss.y, { flash });

  // Enraged: a pulsing red wash over the whole figure.
  if (boss.enraged && !flash) {
    const pulse = 0.12 + 0.1 * Math.sin(boss.stateTimer * 10);
    drawSprite(ctx, SPRITE_ID, frame, boss.x + shake, boss.y, { flash: '#ff2040', alpha: pulse });
  }
}
