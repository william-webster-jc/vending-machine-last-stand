// =============================================================================
// features/tactics-abilities.js — the three keys: Q ALARM, E EMERGENCY REPAIR,
// F FLASH SALE (a PA announcement lures the crowd under a falling sale sign).
// Each has a cooldown that ticks only while a shift is being played.
// =============================================================================

import { CONFIG } from '../config.js';
import { addShake, spawnSmoke } from '../juice.js';
import { getScalperHitBox } from '../entities/scalper.js';
import { getBossHitBox, damageBoss } from '../entities/boss.js';
import { refundBuyersWhileFrozen } from './tactics-effects.js';

export const ABILITY_KEYS = ['q', 'e', 'f'];

export function abilityConfig(key) {
  return CONFIG.features.tactics.abilities[key];
}

export function createAbilityState() {
  return {
    cooldowns: { q: 0, e: 0, f: 0 },
    alarmTimer: 0,
    weSetTimeScale: false,
    signs: [],       // flash-sale signs in flight: { x, y, timer, fall }
    flash: 0,        // screen flash timer for feedback
    uses: { q: 0, e: 0, f: 0 },
  };
}

export function isReady(state, key) {
  return state.cooldowns[key] <= 0;
}

// Try to use an ability. Returns true if it fired.
export function useAbility(world, state, key) {
  if (!ABILITY_KEYS.includes(key) || !isReady(state, key)) return false;
  const cfg = abilityConfig(key);

  if (key === 'q') {
    state.alarmTimer = cfg.stunSeconds;
    addShake(world, 2);
  } else if (key === 'e') {
    const wall = world.barricade;
    wall.health = Math.min(wall.maxHealth, wall.health + wall.maxHealth * cfg.healFraction);
    if (wall.health > 0) wall.isBroken = false;
    spawnSmoke(world, CONFIG.barricade.x + CONFIG.barricade.width / 2, CONFIG.world.walkTopY, 14);
    state.flash = 0.25;
  } else {
    // The sign lands where the crosshair was when you pressed F.
    const target = world.fx.tactics.aim || { x: 260, y: 170 };
    state.signs.push({ x: target.x, y: Math.max(CONFIG.world.walkTopY, target.y), timer: cfg.lureSeconds });
  }

  state.cooldowns[key] = cfg.cooldownSeconds;
  state.uses[key] += 1;
  return true;
}

export function updateAbilities(world, state, dt) {
  for (const key of ABILITY_KEYS) state.cooldowns[key] = Math.max(0, state.cooldowns[key] - dt);
  if (state.flash > 0) state.flash -= dt;

  // ALARM: freeze the crowd via the core's own enemy clock.
  if (state.alarmTimer > 0) {
    state.alarmTimer -= dt;
    world.enemyTimeScale = 0;
    state.weSetTimeScale = true;
    refundBuyersWhileFrozen(world, dt);
  } else if (state.weSetTimeScale) {
    world.enemyTimeScale = 1;
    state.weSetTimeScale = false;
  }

  updateSigns(world, state, dt);
}

function updateSigns(world, state, dt) {
  const cfg = abilityConfig('f');

  for (let i = state.signs.length - 1; i >= 0; i--) {
    const sign = state.signs[i];
    sign.timer -= dt;

    // While the PA blares, walkers in range drift toward the sign.
    for (const scalper of world.scalpers) {
      if (scalper.state !== 'approaching') continue;
      const dx = sign.x - scalper.x;
      if (Math.abs(dx) > cfg.lureRadius || Math.abs(sign.y - scalper.y) > cfg.lureRadius) continue;
      const pull = Math.min(Math.abs(dx), cfg.lurePullSpeed * dt);
      scalper.x += Math.sign(dx) * pull;
    }

    if (sign.timer <= 0) {
      crashSign(world, sign, cfg);
      state.signs.splice(i, 1);
    }
  }
}

function crashSign(world, sign, cfg) {
  const damage = cfg.damageInBullets * CONFIG.bullet.damage;
  for (const scalper of world.scalpers) {
    const box = getScalperHitBox(scalper);
    const dist = Math.hypot((box.left + box.right) / 2 - sign.x, (box.top + box.bottom) / 2 - sign.y);
    if (dist <= cfg.blastRadius) scalper.health -= damage;
  }
  const boss = world.boss;
  if (boss && boss.health > 0) {
    const b = getBossHitBox(boss);
    const dist = Math.hypot((b.left + b.right) / 2 - sign.x, (b.top + b.bottom) / 2 - sign.y);
    if (dist <= cfg.blastRadius + boss.width / 3) damageBoss(boss, damage, false);
  }
  addShake(world, CONFIG.juice.shakeOnExplosion);
  spawnSmoke(world, sign.x, sign.y, cfg.blastRadius);
  world.explosions.push({ x: sign.x, y: sign.y, radius: cfg.blastRadius, life: 0.35, totalLife: 0.35 });
}
