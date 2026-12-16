// =============================================================================
// features/tactics-traps.js — one-shot floor traps bought in the shop.
// Bought traps sit in profile.fx.tactics.stock and are laid out across the
// approach lane at the start of each night. Each is used up (removed from
// stock) the first time a scalper walks onto it; untouched ones carry over.
// =============================================================================

import { CONFIG } from '../config.js';
import { random } from '../rng.js';
import { addShake, spawnSmoke } from '../juice.js';
import { getScalperHitBox } from '../entities/scalper.js';
import { getBossHitBox, damageBoss } from '../entities/boss.js';
import { stunScalper, slowScalper } from './tactics-effects.js';

export const TRAP_TYPES = ['wet', 'barrel', 'tacks'];

export function trapConfig(type) {
  return CONFIG.features.tactics.traps[type];
}

// Put bought stock on the floor for tonight.
export function layOutTraps(world, profile) {
  const stock = profile.fx.tactics.stock || {};
  const cfg = CONFIG.features.tactics;
  const traps = [];
  const total = TRAP_TYPES.reduce((n, t) => n + (stock[t] || 0), 0);
  if (total === 0) return traps;

  // Spread evenly across the lane with a little jitter so it isn't a picket line.
  const lane = cfg.laneRight - cfg.laneLeft;
  let index = 0;
  for (const type of TRAP_TYPES) {
    for (let n = 0; n < (stock[type] || 0); n++) {
      const x = cfg.laneLeft + ((index + 0.5) / total) * lane + (random() - 0.5) * 10;
      const y = CONFIG.world.walkTopY + 6 + random() * (CONFIG.world.walkBottomY - CONFIG.world.walkTopY - 10);
      traps.push({ type, x, y, fuse: 0, triggered: false });
      index++;
    }
  }
  return traps;
}

export function updateTraps(world, traps, dt) {
  for (let i = traps.length - 1; i >= 0; i--) {
    const trap = traps[i];
    const cfg = trapConfig(trap.type);

    // Barrels have a short fuse after being stepped on so the blast is visible.
    if (trap.triggered) {
      trap.fuse -= dt;
      if (trap.fuse <= 0) {
        blow(world, trap, cfg);
        traps.splice(i, 1);
      }
      continue;
    }

    const stepped = world.scalpers.some(
      (s) => s.health > 0 && Math.hypot(s.x - trap.x, (s.y - trap.y) * 1.6) <= cfg.triggerRadius,
    );
    if (!stepped) continue;

    trap.triggered = true;
    trap.fuse = trap.type === 'barrel' ? cfg.fuseSeconds : 0;
    if (trap.fuse <= 0) {
      blow(world, trap, cfg);
      traps.splice(i, 1);
    }
  }
}

function blow(world, trap, cfg) {
  // Used up for good. Traps nobody walked into stay in stock for next night.
  const stock = world.profile.fx.tactics.stock;
  stock[trap.type] = Math.max(0, (stock[trap.type] || 0) - 1);
  const damage = (cfg.damageInBullets || 0) * CONFIG.bullet.damage;

  for (const scalper of world.scalpers) {
    if (scalper.health <= 0) continue;
    const box = getScalperHitBox(scalper);
    const dist = Math.hypot((box.left + box.right) / 2 - trap.x, (box.top + box.bottom) / 2 - trap.y);
    if (dist > cfg.effectRadius) continue;
    scalper.health -= damage;
    if (cfg.stunSeconds) stunScalper(scalper, cfg.stunSeconds);
    if (cfg.slowSeconds) slowScalper(scalper, cfg.slowSeconds);
  }

  if (trap.type === 'barrel') {
    const boss = world.boss;
    if (boss && boss.health > 0) {
      const b = getBossHitBox(boss);
      const dist = Math.hypot((b.left + b.right) / 2 - trap.x, (b.top + b.bottom) / 2 - trap.y);
      if (dist <= cfg.effectRadius + boss.width / 3) damageBoss(boss, damage, false);
    }
    addShake(world, CONFIG.juice.shakeOnExplosion);
    spawnSmoke(world, trap.x, trap.y, cfg.effectRadius);
    world.explosions.push({ x: trap.x, y: trap.y, radius: cfg.effectRadius, life: 0.35, totalLife: 0.35 });
  }
}
