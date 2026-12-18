// =============================================================================
// barricade.js — the boarded-up wall between the scalpers and the machine.
//
// This is your health bar, in wall form. You have none of your own; everything
// the scalpers do, they do to this.
//
// It's drawn deliberately scrappy — planks of uneven length, nailed on at an
// angle — because a tidy wall reads as architecture, and this is something a
// security guard threw together in a hurry.
// =============================================================================

import { CONFIG } from '../config.js';
import { settings } from '../settings.js';
import { runHook, reduceHook } from '../features/registry.js';


export function createBarricade(maxHealth, carriedHealth = null) {
  // null means "arrive at full strength" — a fresh career, or a wall you paid
  // to have repaired during the day.
  const health = carriedHealth === null
    ? maxHealth
    : Math.min(carriedHealth, maxHealth);

  return {
    maxHealth,
    health,
    isBroken: health <= 0,
  };
}

// The ONE way the barricade takes damage.
//
// Everything that hurts it — scalpers chewing, a boss slam — comes through
// here. That's what lets the developer invincibility cheat work by changing a
// single line, instead of hunting down every place health gets subtracted.
export function damageBarricade(world, amount) {
  if (settings.devInvincibleWall) return;

  // Features may soften or cancel a hit (the loot shield). Done here, before the
  // damage lands, so a shield also stops the blow that would have broken the wall
  // (undoing damage after the fact cannot: the wall is already marked broken).
  amount = reduceHook('barricadeDamage', amount, world);
  if (!(amount > 0)) return;

  world.barricade.health -= amount;

  if (world.barricade.health <= 0 && !world.barricade.isBroken) {
    world.barricade.health = 0;
    world.barricade.isBroken = true;
    runHook('onBarricadeBroken', world);
  } else if (world.barricade.health < 0) {
    world.barricade.health = 0;
  }
}

// Where the guard is stopped. Normally the wall itself; once it's smashed
// open, this depends on whether you're allowed to push forward into it.
export function getBarricadeBlockLine(barricade) {
  if (barricade.isBroken && !CONFIG.barricade.blocksGuardWhenBroken) {
    return CONFIG.screen.width;
  }
  return CONFIG.barricade.x;
}
