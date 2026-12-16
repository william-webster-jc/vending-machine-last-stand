// =============================================================================
// features/tactics.js — active abilities (Q / E / F) and one-shot shop traps.
//
//   Q  ALARM        everyone but the boss freezes for a couple of seconds
//   E  QUICK REPAIR patches a slice of the barricade
//   F  FLASH SALE   a PA call lures the crowd; a sale sign then crashes down
//                   where your crosshair was
//
//   Traps (buy in shop, laid out automatically each night, used up on contact):
//   WET FLOOR SIGN slips scalpers (stun), BARREL explodes, THUMBTACKS slow.
//
// Split across tactics-*.js files so each stays small. Tunables are below and
// land in CONFIG.features.tactics.
// =============================================================================

import { getMousePosition, consumeTactics } from '../input.js';
import { updateAbilities, useAbility, createAbilityState } from './tactics-abilities.js';
import { updateTraps, layOutTraps, TRAP_TYPES, trapConfig } from './tactics-traps.js';
import { applyStatusEffects } from './tactics-effects.js';
import { drawTacticsHud, drawTrapsOnFloor, drawSigns } from './tactics-hud.js';

export default {
  id: 'tactics',

  config: {
    // Where traps get laid: between the wall and the entrance.
    laneLeft: 195,
    laneRight: 350,
    maxStockPerTrap: 3,

    abilities: {
      q: { name: 'ALARM', shortName: 'ALRM', color: '#ff5040', cooldownSeconds: 30, stunSeconds: 2 },
      e: { name: 'QUICK REPAIR', shortName: 'FIX', color: '#5fd16a', cooldownSeconds: 35, healFraction: 0.25 },
      f: {
        name: 'FLASH SALE', shortName: 'SALE', color: '#ffd23a', cooldownSeconds: 40,
        lureSeconds: 1.6, lureRadius: 70, lurePullSpeed: 40, blastRadius: 42, damageInBullets: 5,
      },
    },

    // cost = cash price of ONE trap. effectRadius = how wide it hits when it goes off.
    traps: {
      wet:    { name: 'WET FLOOR SIGN', blurb: 'SLIPS SCALPERS', cost: 25, triggerRadius: 10, effectRadius: 22, stunSeconds: 2.5, damageInBullets: 0.5 },
      barrel: { name: 'EXPLOSIVE BARREL', blurb: 'BOOM ON CONTACT', cost: 60, triggerRadius: 12, effectRadius: 38, fuseSeconds: 0.5, damageInBullets: 5 },
      tacks:  { name: 'THUMBTACKS', blurb: 'SLOWS A WHOLE PACK', cost: 30, triggerRadius: 14, effectRadius: 40, slowSeconds: 6 },
    },
    tacks: { slowFactor: 0.4 },
  },

  onProfileCreate(profile) {
    profile.fx.tactics.stock = { wet: 0, barrel: 0, tacks: 0 };
  },

  onWorldCreate(world, profile) {
    const state = createAbilityState();
    state.aim = { x: 260, y: 170 };
    state.traps = layOutTraps(world, profile);
    Object.assign(world.fx.tactics, state);
  },

  // Runs after the core has moved everyone this frame.
  onUpdate(world, dt) {
    const state = world.fx.tactics;
    if (!state.signs) return;

    const mouse = getMousePosition();
    state.aim = { x: mouse.x, y: mouse.y };
    for (const key of consumeTactics()) useAbility(world, state, key);

    updateAbilities(world, state, dt);
    updateTraps(world, state.traps, dt);
    applyStatusEffects(world, dt);
  },

  onDrawFloorLayer(ctx, world) {
    if (world.fx.tactics.traps) drawTrapsOnFloor(ctx, world.fx.tactics.traps);
  },

  onDrawWorld(ctx, world) {
    if (world.fx.tactics.signs) drawSigns(ctx, world.fx.tactics);
  },

  onDrawHud(ctx, world) {
    const state = world.fx.tactics;
    if (state.signs) drawTacticsHud(ctx, world, state, state.traps, world.profile.fx.tactics.stock);
  },

  shopRows(profile) {
    const stock = profile.fx.tactics.stock;
    const cap = this.config.maxStockPerTrap;
    return TRAP_TYPES.map((type) => {
      const cfg = trapConfig(type);
      const have = stock[type] || 0;
      return {
        id: `tactics:${type}`,
        name: cfg.name,
        detail: `${cfg.blurb}  HAVE ${have}/${cap}`,
        cost: cfg.cost,
        maxed: have >= cap,
        maxedLabel: 'FULL',
        affordable: have < cap && profile.cash >= cfg.cost,
      };
    });
  },

  buy(profile, id) {
    if (!id.startsWith('tactics:')) return undefined;
    const type = id.slice(8);
    const cfg = trapConfig(type);
    const stock = profile.fx.tactics.stock;
    if (!cfg || (stock[type] || 0) >= this.config.maxStockPerTrap || profile.cash < cfg.cost) return false;
    profile.cash -= cfg.cost;
    stock[type] = (stock[type] || 0) + 1;
    return true;
  },
};
