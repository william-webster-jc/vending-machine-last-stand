// =============================================================================
// features/perks.js — the roguelike perk draft.
//
// After every survived night the game shows three random perks and you keep
// one. Perks stack up over the career and change how the game plays: piercing
// bullets, a wall that feeds on kills, a glass cannon build...
//
// This file is only the wiring: hooks are listed here, the numbers live in
// perk-data.js, the behaviour in perk-effects.js, the screen in perk-screen.js.
// =============================================================================

import { PERKS, PERK_BY_ID } from './perk-data.js';
import { resetPerks, canOffer } from './perk-state.js';
import {
  applyStatPerks, applyNightStart, restoreDefaultMagazines, tickPerks, claimGuardBullets,
  adjustPlayerDamage, onHitEffects, onKillEffects, trySecondWind, perkPayLines,
} from './perk-effects.js';
import { perkScreens, drawPerkHud } from './perk-screen.js';

export { PERKS };

export default {
  id: 'perks',

  config: {
    enabled: true,
    choices: 3,
    synergyCompleteBoost: 3,     // how much likelier a perk is if it completes a synergy
    synergyHintBoost: 1.6,       // ...or if it starts building one
    inputDelaySeconds: 0.3,      // ignore clicks briefly so the "collect" press can't pick a card
    closeDelaySeconds: 0.7,      // how long the "taken" flash shows
    hudChipsPerRow: 16,
    interestCap: 60,
    highRollerMultiplier: 2,
    bloodthirstyMultiplier: 2,
    goldRushMultiplier: 2,
    squadGoalsBonus: 0.25,
    shrapnelDamageMultiplier: 1.5,
    killingFloorRadiusMultiplier: 1.4,
  },

  screens: perkScreens,

  onProfileCreate(profile) {
    resetPerks(profile);
    restoreDefaultMagazines();
  },

  computeStats(stats, profile) {
    applyStatPerks(stats, profile);
  },

  onWorldCreate(world, profile) {
    applyNightStart(world, profile);
  },

  onUpdate(world, dt) {
    tickPerks(world, dt);
  },

  // Runs right after the guard's bullets spawn, which is the only moment we
  // can tell them apart from the crew's.
  onShotFired(world) {
    claimGuardBullets(world);
  },

  playerDamage(damage, world) {
    return adjustPlayerDamage(damage, world);
  },

  onScalperHit(world, scalper, info) {
    onHitEffects(world, scalper, info);
  },

  onScalperKilled(world, scalper) {
    onKillEffects(world, scalper);
  },

  // Bullet Time: every scalper is born a little slower.
  onScalperSpawned(world, scalper) {
    const slow = world.profile.fx.perks && world.profile.fx.perks.owned.bullet_time;
    if (slow) scalper.speed *= 1 - PERK_BY_ID.bullet_time.value;
  },

  onBarricadeBroken(world) {
    trySecondWind(world);
  },

  payLines(world) {
    return perkPayLines(world);
  },

  // The draft appears between the payslip and the shop.
  postNightScreens(world, profile) {
    return PERKS.some((perk) => canOffer(profile, perk)) ? ['perks.draft'] : [];
  },

  onDrawHud(ctx, world) {
    drawPerkHud(ctx, world);
  },
};

