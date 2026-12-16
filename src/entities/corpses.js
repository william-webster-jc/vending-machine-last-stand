// =============================================================================
// corpses.js — the few seconds between "health hits zero" and "gone".
//
// Scalpers are deleted from the game the instant they die, which is right for
// the rules but abrupt on screen. So when one dies we leave a CORPSE behind: a
// tiny record of who it was and where, that plays the death animation and then
// removes itself. A corpse takes no part in the game — it can't be shot, can't
// attack, can't block anyone. It is pure decoration, like a particle.
// =============================================================================

import { drawSprite, hasSprite } from '../sprites.js';
import { drawFootShadow } from '../pixel.js';
import { CONFIG } from '../config.js';

// Seconds at which each beat of the fall starts, per kind. The boss falls
// slower, because a big thing going down should take its time.
const TIMINGS = {
  scalper: { hit: 0, stagger: 0.07, topple: 0.2, flat: 0.36, fadeStart: 1.0, end: 1.5 },
  boss: { hit: 0, stagger: 0.18, topple: 0.55, flat: 1.0, fadeStart: 2.4, end: 3.2 },
};

export function addCorpse(world, corpse) {
  if (!world.corpses) world.corpses = [];
  world.corpses.push({ age: 0, ...corpse });
}

export function updateCorpses(world, deltaSeconds) {
  if (!world.corpses) return;
  for (let i = world.corpses.length - 1; i >= 0; i--) {
    const corpse = world.corpses[i];
    corpse.age += deltaSeconds;
    if (corpse.age >= TIMINGS[corpse.kind].end) world.corpses.splice(i, 1);
  }
}

function frameFor(corpse) {
  const t = TIMINGS[corpse.kind];
  if (corpse.age >= t.flat) return 'flat';
  if (corpse.age >= t.topple) return 'topple';
  if (corpse.age >= t.stagger) return 'stagger';
  return 'hit';
}

export function drawCorpse(ctx, corpse) {
  const spriteId = corpse.spriteId;
  if (!hasSprite(spriteId)) return;
  const t = TIMINGS[corpse.kind];
  const frame = frameFor(corpse);

  // White-hot for the first beat, as if the killing blow is still landing.
  const flash = frame === 'hit';

  // Blink out rather than fade: at this size a flicker reads as "vanishing"
  // more clearly than a smear of transparency.
  let visible = true;
  if (corpse.age > t.fadeStart) visible = Math.floor(corpse.age * 14) % 2 === 0;
  if (!visible) return;

  // The body slides back a few pixels as it falls, away from the wall.
  const slide = Math.min(1, corpse.age / t.flat) * corpse.slideDistance;

  if (frame === 'flat') drawFootShadow(ctx, corpse.x + slide, corpse.y, corpse.shadowWidth);
  drawSprite(ctx, spriteId, frame, corpse.x + slide, corpse.y, { flash });
}

// Convenience for the two callers.
export function corpseFromScalper(scalper) {
  return {
    kind: 'scalper',
    spriteId: `scalper-${scalper.typeId}-die`,
    x: scalper.x,
    y: scalper.y,
    slideDistance: Math.round(scalper.width * 0.35),
    shadowWidth: Math.round(scalper.height * 0.7),
  };
}

export function corpseFromBoss(boss) {
  return {
    kind: 'boss',
    spriteId: 'boss-reseller-die',
    x: boss.x,
    y: boss.y,
    slideDistance: 18,
    shadowWidth: Math.round(boss.height * 0.8),
    walkBottomY: CONFIG.world.walkBottomY,
  };
}
