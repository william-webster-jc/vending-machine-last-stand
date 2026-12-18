// =============================================================================
// loot-drops.js — making pickups, moving them, and what they do when grabbed.
// =============================================================================

import { CONFIG } from '../config.js';
import { random } from '../rng.js';
import { getWeapon } from '../weapons.js';
import { playPurchase, playMenuConfirm, playReload } from '../audio.js';
import { cfg, lootState, addPopup, cashMultiplier, registerKill } from './loot-state.js';

function pickWeighted(weights) {
  const entries = Object.entries(weights);
  let roll = random() * entries.reduce((sum, [, w]) => sum + w, 0);
  for (const [key, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return key;
  }
  return entries[0][0];
}

function chooseKind(world) {
  const weights = { ...cfg().kindWeights };
  const wall = world.barricade;
  // No point offering a repair kit to a healthy wall, or to a smashed one.
  if (wall.isBroken || wall.health / wall.maxHealth > cfg().repairOnlyBelowHealth) delete weights.repair;
  return pickWeighted(weights);
}

export function spawnPickup(world, x, y, forcedKind = null, forcedData = null) {
  const s = lootState(world);
  const kind = forcedKind || chooseKind(world);
  const data = forcedData || {};

  if (kind === 'card' && !data.rarity) data.rarity = pickWeighted(cfg().cardRarityWeights);
  if (kind === 'powerup' && !data.power) data.power = pickWeighted(cfg().powerupWeights);
  if (kind === 'cash' && !data.value) {
    const values = cfg().cashValues;
    data.value = values[Math.floor(random() * values.length)];
  }

  // Scalpers die on the FAR side of the wall, where the guard cannot walk, so
  // loot is flung over it and lands inside his patrol strip.
  const landX = Math.max(CONFIG.machine.x + CONFIG.machine.width + 8,
    Math.min(x, CONFIG.barricade.x - 20 - random() * cfg().landingSpreadX));
  const landY = Math.max(CONFIG.world.walkTopY, Math.min(CONFIG.world.walkBottomY, y + (random() - 0.5) * 24));
  s.pickups.push({
    kind, data,
    fromX: x, fromY: y, x, y,
    landX, landY,
    z: 12,
    flight: 0,
    // Age starts negative so the vanish timer only runs once it has landed.
    age: -cfg().flightSeconds,
    life: cfg().pickupLifeSeconds,
  });
  s.stats.dropped += 1;
  // Too many on the floor? The oldest one goes, so the screen never clogs.
  while (s.pickups.length > cfg().maxPickupsOnFloor) s.pickups.shift();
}

export function onKilled(world, scalper) {
  const c = cfg();
  const s = lootState(world);
  registerKill(world, scalper, (w, sc) => spawnPickup(w, sc.x, sc.y, 'powerup'));

  const baseChance = c.dropChance[scalper.typeId] ?? c.dropChance.default;
  const chance = baseChance + s.combo.tier * c.dropChancePerComboTier;
  let drops = random() < chance ? 1 : 0;
  drops += c.extraDrops[scalper.typeId] || 0;
  for (let i = 0; i < drops; i++) spawnPickup(world, scalper.x + (i - drops / 2) * 6, scalper.y);
}

export function dropBossLoot(world) {
  const spot = lootState(world).lastBossSpot || { x: CONFIG.screen.width * 0.6, y: CONFIG.world.walkTopY + 20 };
  addPopup(world, spot.x, spot.y - 40, 'RESELLER DOWN!', '#ff6ad0', 2);
  for (let i = 0; i < cfg().bossLootItems; i++) {
    const kind = i < 2 ? 'card' : i === 2 ? 'powerup' : null;
    const data = i < 2 ? { rarity: 'holo' } : null;
    spawnPickup(world, spot.x + (random() - 0.5) * 40, spot.y + (random() - 0.5) * 16, kind, data);
  }
}

// -----------------------------------------------------------------------------
// MOVING AND GRABBING
// -----------------------------------------------------------------------------

export function updatePickups(world, dt) {
  const s = lootState(world);
  const c = cfg();
  const guard = world.guard;

  for (const p of s.pickups) {
    p.age += dt;

    // In the air: an arc from where the scalper fell to the landing spot.
    if (p.flight < 1) {
      p.flight = Math.min(1, p.flight + dt / cfg().flightSeconds);
      const t = p.flight;
      p.x = p.fromX + (p.landX - p.fromX) * t;
      p.y = p.fromY + (p.landY - p.fromY) * t;
      p.z = 12 * (1 - t) + 4 * cfg().flightArcHeight * t * (1 - t);
      continue;
    }
    p.z = 0;

    // Close enough? It slides toward the guard so grabbing feels forgiving.
    const dx = guard.x - p.x;
    const dy = (guard.y - p.y) * 1.6;
    const distance = Math.hypot(dx, dy);
    if (distance < c.magnetRadius) {
      p.x += (dx / (distance || 1)) * c.magnetSpeed * dt;
      p.y += ((guard.y - p.y) / (distance || 1)) * c.magnetSpeed * dt * 0.6;
    }
    if (distance < c.pickupRadius) p.collected = true;
  }

  for (const p of s.pickups) {
    if (p.collected) { collect(world, p); s.stats.collected += 1; }
    else if (p.age >= p.life) s.stats.expired += 1;
  }
  s.pickups = s.pickups.filter((p) => !p.collected && p.age < p.life);
}

function collect(world, p) {
  const s = lootState(world);
  const c = cfg();
  const guard = world.guard;
  const x = p.x;
  const y = p.y - 16;

  if (p.kind === 'cash') {
    const value = Math.round(p.data.value * cashMultiplier(world));
    s.cashBanked += value;
    addPopup(world, x, y, `+$${value}`, '#ffd94a');
    playPurchase();
  } else if (p.kind === 'card') {
    s.cards[p.data.rarity] += 1;
    const colors = { common: '#cfd6e6', rare: '#ffd94a', holo: '#ff9ae8' };
    addPopup(world, x, y, `${p.data.rarity.toUpperCase()} CARD`, colors[p.data.rarity]);
    playMenuConfirm();
  } else if (p.kind === 'ammo') {
    giveAmmo(world, guard, c.ammoMagazinesGranted, x, y);
    playReload(0.3);
  } else if (p.kind === 'repair') {
    const wall = world.barricade;
    const amount = Math.round(wall.maxHealth * c.repairFractionOfWall);
    if (wall.isBroken) {
      // A smashed wall stays smashed until morning (see tech.js). Healing it here left a
      // wall with health but still flagged broken. QUICK REPAIR (E) is the way to revive one.
      addPopup(world, x, y, 'WALL IS DOWN', '#ff7a5a');
    } else {
      wall.health = Math.min(wall.maxHealth, wall.health + amount);
      addPopup(world, x, y, `WALL +${amount}`, '#7be07b');
    }
    playMenuConfirm();
  } else if (p.kind === 'powerup') {
    const power = c.powerups[p.data.power];
    s.effects[p.data.power] = power.seconds;
    addPopup(world, x, y - 4, power.label, power.color, 2);
    playPurchase();
  }
}

function giveAmmo(world, guard, magazines, x, y) {
  const weapon = getWeapon(guard.weaponId);
  if (guard.reserves[weapon.id] === Infinity) {
    // The pistol never runs dry, so top it up and reward the grab instead.
    guard.magazines[weapon.id] = weapon.magazineSize;
    addPopup(world, x, y, 'MAG FULL', '#e8c53a');
    return;
  }
  const rounds = Math.max(1, Math.round(weapon.magazineSize * magazines));
  guard.reserves[weapon.id] += rounds;
  addPopup(world, x, y, `+${rounds} AMMO`, '#e8c53a');
}

// -----------------------------------------------------------------------------
// POWER-UP EFFECTS (re-applied every frame, so nothing is left switched on)
// -----------------------------------------------------------------------------

export function applyEffects(world, dt) {
  const s = lootState(world);
  const c = cfg().powerups;
  const e = s.effects;
  const wall = world.barricade;

  // Rapid fire: let the gun's cooldown drain faster than real time.
  if (e.rapid > 0 && world.guard.fireCooldown > 0) {
    world.guard.fireCooldown -= dt * (c.rapid.fireRateMultiplier - 1);
  }

  // Shield: undo any damage the wall took this frame.
  if (e.shield > 0 && s.lastWallHealth !== null && !wall.isBroken && wall.health < s.lastWallHealth) {
    wall.health = s.lastWallHealth;
  }
  s.lastWallHealth = wall.health;

  // Slow-mo: only ever slow enemies further, and hand back the clock after.
  if (e.slowmo > 0) {
    world.enemyTimeScale = Math.min(world.enemyTimeScale, c.slowmo.enemySpeedScale);
    s.slowApplied = true;
  } else if (s.slowApplied) {
    world.enemyTimeScale = 1;
    s.slowApplied = false;
  }

  for (const key of Object.keys(e)) e[key] = Math.max(0, e[key] - dt);
}
