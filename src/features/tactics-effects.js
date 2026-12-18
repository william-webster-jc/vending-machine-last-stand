// =============================================================================
// features/tactics-effects.js — what happens to scalpers who get stunned,
// slowed or lured. Shared by the Q/E/F abilities and the floor traps.
//
// THE BIG IDEA: the core game moves scalpers on its own. Rather than editing
// the core, we let the frame happen and then UNDO part of the movement for
// anyone who is stunned or slowed. We remember where each scalper stood at the
// end of the last frame ("last"), then put them back (stun) or part-way back
// (slow). We also hand back any wall damage / pack purchasing they managed.
// =============================================================================

import { CONFIG } from '../config.js';
import { SCALPER_STATE, isInFrontOfMachine } from '../entities/scalper.js';

export function scalperFx(scalper) {
  if (!scalper.fx.tactics) scalper.fx.tactics = { stun: 0, slow: 0, lastX: scalper.x, lastY: scalper.y };
  return scalper.fx.tactics;
}

export function stunScalper(scalper, seconds) {
  const fx = scalperFx(scalper);
  fx.stun = Math.max(fx.stun, seconds);
}

export function slowScalper(scalper, seconds) {
  const fx = scalperFx(scalper);
  fx.slow = Math.max(fx.slow, seconds);
}

// Called once per frame AFTER the core has moved everybody.
export function applyStatusEffects(world, dt) {
  const slowFactor = CONFIG.features.tactics.tacks.slowFactor;

  for (const scalper of world.scalpers) {
    const fx = scalperFx(scalper);
    const frozen = fx.stun > 0;
    const slowed = !frozen && fx.slow > 0;

    if (frozen || slowed) {
      // Stun puts them fully back; slow lets only part of the step through.
      const keep = frozen ? 0 : slowFactor;
      scalper.x = fx.lastX + (scalper.x - fx.lastX) * keep;
      scalper.y = fx.lastY + (scalper.y - fx.lastY) * keep;
      refundDamage(world, scalper, dt, 1 - keep);
    }

    if (fx.stun > 0) fx.stun -= dt;
    if (fx.slow > 0) fx.slow -= dt;
    fx.lastX = scalper.x;
    fx.lastY = scalper.y;
  }
}

// A frozen scalper still chews the wall / buys packs inside the core's own
// update. Pay that back so being stunned really does stop them.
export function refundDamage(world, scalper, dt, fraction) {
  if (scalper.state === SCALPER_STATE.ATTACKING_BARRICADE && !world.barricade.isBroken) {
    // The core chewed the wall on the SLOWED clock (dt * enemyTimeScale), so pay
    // back on that same clock. Refunding full dt under fog / slow-mo / ALARM
    // handed the wall more health than the scalper had taken off it.
    const back = CONFIG.scalper.attackDamagePerSecond * dt * world.enemyTimeScale * fraction;
    world.barricade.health = Math.min(world.barricade.maxHealth, world.barricade.health + back);
  }
  if (scalper.state === SCALPER_STATE.AT_MACHINE && isInFrontOfMachine(scalper)) {
    const back = (dt * fraction) / CONFIG.machine.packPurchaseSeconds;
    world.machine.purchaseProgress = Math.max(0, world.machine.purchaseProgress - back);
  }
}

// Total freeze (ALARM) is done with world.enemyTimeScale = 0, which the core
// already honours for walking and wall chewing but NOT for buying packs, so
// refund the buying for everyone standing at the machine.
export function refundBuyersWhileFrozen(world, dt) {
  for (const scalper of world.scalpers) {
    if (scalper.state === SCALPER_STATE.AT_MACHINE && isInFrontOfMachine(scalper)) {
      world.machine.purchaseProgress = Math.max(
        0,
        world.machine.purchaseProgress - dt / CONFIG.machine.packPurchaseSeconds,
      );
    }
  }
}
