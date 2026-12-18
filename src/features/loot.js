// =============================================================================
// features/loot.js — scalpers drop loot; streaks of kills pay extra.
//
// THE LOOP: shoot a scalper -> it may drop cash, a trading card, ammo, a repair
// kit or a power-up -> walk over it within a few seconds or it vanishes ->
// chain kills quickly to build a COMBO, which raises drop rates and cash value.
// At sunrise, cash, combo rewards and your card collection are added to the
// payslip.
//
// Split across: loot-config (numbers), loot-state (bookkeeping + combo rules),
// loot-drops (pickups and effects), loot-draw (visuals), loot-art (sprites).
// =============================================================================

import { LOOT_CONFIG } from './loot-config.js';
import './loot-art.js';
import { cfg, lootState, updateCombo, updatePopups, flushCombo } from './loot-state.js';
import { onKilled, dropBossLoot, updatePickups, applyEffects } from './loot-drops.js';
import { drawFloorLayer, pickupDrawables, drawWorldOverlay, drawLootHud } from './loot-draw.js';

export default {
  id: 'loot',
  config: LOOT_CONFIG,

  onScalperKilled(world, scalper) {
    onKilled(world, scalper);
  },

  // Remember where the boss stood: he is already gone when his hook fires.
  onUpdate(world, dt) {
    const s = lootState(world);
    if (world.boss) s.lastBossSpot = { x: world.boss.x, y: world.boss.y };
    updateCombo(world, dt);
    updatePickups(world, dt);
    applyEffects(world, dt);
    updatePopups(world, dt);
  },

  // WALL SHIELD: no damage at all while it lasts, including the killing blow.
  barricadeDamage(amount, world) {
    const state = world.fx.loot;
    return state && state.effects && state.effects.shield > 0 ? 0 : amount;
  },

  onBossDefeated(world) {
    dropBossLoot(world);
  },

  drawables: (world, ctx) => pickupDrawables(world, ctx),
  onDrawFloorLayer: (ctx, world) => drawFloorLayer(ctx, world),
  onDrawWorld: (ctx, world) => drawWorldOverlay(ctx, world),
  onDrawHud: (ctx, world) => drawLootHud(ctx, world),

  // Sunrise payslip lines. A streak still running is paid out first.
  payLines(world) {
    flushCombo(world);
    const s = lootState(world);
    const c = cfg();
    const lines = [];
    if (s.cashBanked > 0) lines.push(['LOOT CASH', s.cashBanked]);
    if (s.comboBanked > 0) lines.push([`COMBO BONUS (BEST x${s.combo.best})`, s.comboBanked]);

    const { common, rare, holo } = s.cards;
    const cardValue = common * c.cardValues.common + rare * c.cardValues.rare + holo * c.cardValues.holo;
    if (cardValue > 0) lines.push([`CARD BINDER (${common + rare + holo})`, cardValue]);
    const sets = Math.min(common, rare, holo);
    if (sets > 0) lines.push([`COMPLETE SET x${sets}`, sets * c.completeSetBonus]);
    return lines;
  },
};
