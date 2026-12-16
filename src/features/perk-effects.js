// =============================================================================
// features/perk-effects.js — what each perk actually DOES.
//
// perks.js wires these into the game's hooks. They are kept here so that
// perk-data.js stays pure numbers and perks.js stays a short list of hooks.
// =============================================================================

import { CONFIG } from '../config.js';
import { chance } from '../rng.js';
import { addShake, spawnDeathBurst, spawnSmoke } from '../juice.js';
import { playExplosion } from '../audio.js';
import { PERK_BY_ID } from './perk-data.js';
import { copies, perkValue, hasSynergy } from './perk-state.js';

const cfg = () => CONFIG.features.perks;

// Magazine sizes as shipped, remembered before any perk changes them. Perks
// rewrite the weapon config, so without this a bigger mag would compound
// every night and survive into a fresh career.
const baseMagazineSize = Object.fromEntries(CONFIG.weapons.map((w) => [w.id, w.magazineSize]));

// -----------------------------------------------------------------------------
// STATS (applied whenever a night is built)
// -----------------------------------------------------------------------------
export function applyStatPerks(stats, profile) {
  const n = (id) => copies(profile, id);

  stats.damageMultiplier *= 1 + perkValue(profile, 'hollow_points');
  if (n('glass_cannon')) stats.damageMultiplier *= 1 + PERK_BY_ID.glass_cannon.value;
  if (n('hair_trigger')) stats.damageMultiplier *= 1 - PERK_BY_ID.hair_trigger.penalty;
  if (n('prime_time')) stats.damageMultiplier *= 1 + PERK_BY_ID.prime_time.value;

  // Fire interval: smaller is faster, so each speed-up multiplies it down.
  stats.fireIntervalMultiplier *= Math.pow(1 - PERK_BY_ID.quick_hands.value, n('quick_hands'));
  if (n('hair_trigger')) stats.fireIntervalMultiplier *= 1 - PERK_BY_ID.hair_trigger.value;
  if (n('prime_time')) stats.fireIntervalMultiplier /= 1.2;

  stats.moveSpeed += perkValue(profile, 'steel_toes');
  if (n('prime_time')) stats.moveSpeed *= 1.2;

  let wall = 1 + perkValue(profile, 'extra_planks');
  if (n('glass_cannon')) wall *= 1 - PERK_BY_ID.glass_cannon.wallPenalty;
  stats.barricadeMaxHealth = Math.max(10, Math.round(stats.barricadeMaxHealth * wall));
}

// -----------------------------------------------------------------------------
// NIGHT START
// -----------------------------------------------------------------------------
export function applyNightStart(world, profile) {
  world.fx.perks = { cash: 0, windUsed: false, regenCarry: 0 };

  // Bigger magazines: rewrite from the original size, and top up tonight's guns.
  const bonus = 1 + perkValue(profile, 'big_mags');
  for (const weapon of CONFIG.weapons) {
    weapon.magazineSize = Math.max(1, Math.round(baseMagazineSize[weapon.id] * bonus));
    world.guard.magazines[weapon.id] = weapon.magazineSize;
  }

  // Duct tape: a little free wall at the start of every night.
  const wall = world.barricade;
  if (!wall.isBroken && wall.health < wall.maxHealth) {
    wall.health = Math.min(wall.maxHealth, wall.health + wall.maxHealth * perkValue(profile, 'night_repair'));
  }
}

export function restoreDefaultMagazines() {
  for (const weapon of CONFIG.weapons) weapon.magazineSize = baseMagazineSize[weapon.id];
}

// -----------------------------------------------------------------------------
// EVERY FRAME
// -----------------------------------------------------------------------------
export function tickPerks(world, dt) {
  const profile = world.profile;
  const state = world.fx.perks;
  if (!state) return;

  // Bullets nobody has claimed yet came from the crew (the guard's are claimed
  // in onShotFired). Crew perks buff them.
  const crewDamage =
    (1 + perkValue(profile, 'veteran_crew')) * (hasSynergy(profile, 'squad_goals') ? 1 + cfg().squadGoalsBonus : 1);
  for (const bullet of world.bullets) {
    if (bullet.perkSeen) continue;
    bullet.perkSeen = true;
    bullet.damage = Math.max(1, Math.round(bullet.damage * crewDamage));
  }

  const crewHaste = perkValue(profile, 'coffee_run');
  if (crewHaste > 0) {
    for (const hire of world.hires) if (hire.fireCooldown > 0) hire.fireCooldown -= dt * crewHaste;
  }

  const reloadHaste = perkValue(profile, 'speed_loader');
  if (reloadHaste > 0 && world.guard.reloadTimer > 0) {
    world.guard.reloadTimer = Math.max(0.001, world.guard.reloadTimer - dt * reloadHaste);
  }

  applySlowAura(world, profile);

  const regen = perkValue(profile, 'self_healing');
  const wall = world.barricade;
  if (regen > 0 && !wall.isBroken && wall.health < wall.maxHealth) {
    state.regenCarry += regen * dt;
    if (state.regenCarry >= 1) {
      const whole = Math.floor(state.regenCarry);
      state.regenCarry -= whole;
      wall.health = Math.min(wall.maxHealth, wall.health + whole);
    }
  }
}

// Scalpers close to the wall are slowed. We remember the factor applied so we
// can swap it out as they walk in and out of range, instead of compounding it.
function applySlowAura(world, profile) {
  const stacks = copies(profile, 'slow_aura');
  const aura = PERK_BY_ID.slow_aura;
  const reach = CONFIG.barricade.x + aura.radius * (hasSynergy(profile, 'killing_floor') ? cfg().killingFloorRadiusMultiplier : 1);
  const slowFactor = Math.max(0.4, 1 - aura.value * stacks);

  for (const scalper of world.scalpers) {
    const mine = scalper.fx.perks || (scalper.fx.perks = { speedFactor: 1 });
    const wanted = stacks > 0 && scalper.x < reach ? slowFactor : 1;
    if (wanted !== mine.speedFactor) {
      scalper.speed *= wanted / mine.speedFactor;
      mine.speedFactor = wanted;
    }
  }
}

// -----------------------------------------------------------------------------
// COMBAT
// -----------------------------------------------------------------------------
export function claimGuardBullets(world) {
  const extraPierce = perkValue(world.profile, 'piercing_rounds');
  for (const bullet of world.bullets) {
    if (bullet.perkSeen) continue;
    bullet.perkSeen = true;
    if (extraPierce > 0) {
      bullet.pierce = (bullet.pierce || 0) + extraPierce;
      bullet.alreadyHit = bullet.alreadyHit || [];
    }
  }
}

export function adjustPlayerDamage(damage, world) {
  const wall = world.barricade;
  if (wall.health / wall.maxHealth < 0.4) {
    return damage * (1 + perkValue(world.profile, 'last_stand'));
  }
  return damage;
}

// Lucky shot, sharpshooter and executioner all happen the moment a bullet lands.
export function onHitEffects(world, scalper, info) {
  const profile = world.profile;
  const luck = hasSynergy(profile, 'high_roller') ? cfg().highRollerMultiplier : 1;

  if (chance(perkValue(profile, 'crit_chance') * luck)) scalper.health -= info.damage;
  if (info.headshot) scalper.health -= info.damage * perkValue(profile, 'sharpshooter');

  if (copies(profile, 'executioner') > 0 && scalper.health > 0 && scalper.health <= scalper.maxHealth * PERK_BY_ID.executioner.value) {
    scalper.health = 0;
  }
}

export function onKillEffects(world, scalper) {
  const profile = world.profile;
  const state = world.fx.perks;
  const luck = hasSynergy(profile, 'high_roller') ? cfg().highRollerMultiplier : 1;
  const wall = world.barricade;

  const heal = perkValue(profile, 'vampiric_repair') * (hasSynergy(profile, 'bloodthirsty') ? cfg().bloodthirstyMultiplier : 1);
  if (heal > 0 && !wall.isBroken) wall.health = Math.min(wall.maxHealth, wall.health + heal);

  if (chance(perkValue(profile, 'lucky_drops') * luck)) state.cash += PERK_BY_ID.lucky_drops.cash;
  if (scalper.armored) {
    state.cash += perkValue(profile, 'bounty_hunter') * (hasSynergy(profile, 'gold_rush') ? cfg().goldRushMultiplier : 1);
  }
  state.cash += perkValue(profile, 'midas_round');

  if (chance(perkValue(profile, 'explosive_kills'))) explode(world, scalper);
}

function explode(world, source) {
  const profile = world.profile;
  const spec = PERK_BY_ID.explosive_kills;
  const radius = spec.radius * (hasSynergy(profile, 'killing_floor') ? cfg().killingFloorRadiusMultiplier : 1);
  const damage = spec.damage * (hasSynergy(profile, 'shrapnel') ? cfg().shrapnelDamageMultiplier : 1);

  for (const other of world.scalpers) {
    if (other === source || other.health <= 0) continue;
    if (Math.hypot(other.x - source.x, other.y - source.y) <= radius) other.health -= damage;
  }
  spawnDeathBurst(world, source.x, source.y);
  spawnSmoke(world, source.x, source.y, radius);
  addShake(world, CONFIG.juice.shakeOnScalperDeath);
  playExplosion();
}

export function trySecondWind(world) {
  const state = world.fx.perks;
  const profile = world.profile;
  if (!state || state.windUsed || copies(profile, 'second_wind') === 0) return;
  state.windUsed = true;
  const wall = world.barricade;
  wall.isBroken = false;
  wall.health = Math.round(wall.maxHealth * PERK_BY_ID.second_wind.value);
  addShake(world, CONFIG.juice.shakeOnScalperDeath * 2);
}

// -----------------------------------------------------------------------------
// MONEY (itemised on the sunrise payslip)
// -----------------------------------------------------------------------------
export function perkPayLines(world) {
  const profile = world.profile;
  const lines = [];
  const overtime = perkValue(profile, 'overtime');
  if (overtime > 0) lines.push(['OVERTIME', overtime]);

  const interest = Math.min(cfg().interestCap, Math.round(Math.max(0, profile.cash) * perkValue(profile, 'interest')));
  if (interest > 0) lines.push(['INTEREST', interest]);

  const saved = Math.round(profile.hiredGuards * CONFIG.help.wagePerNight * Math.min(0.9, perkValue(profile, 'union_rep')));
  if (saved > 0) lines.push(['UNION DISCOUNT', saved]);

  const loot = Math.round(world.fx.perks ? world.fx.perks.cash : 0);
  if (loot > 0) lines.push(['PERK LOOT', loot]);
  return lines;
}

