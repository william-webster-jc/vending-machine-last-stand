// =============================================================================
// features/enemy-revive.js — the medic's revive queue, plus the little effects
// (smoke puffs, floating words, the healing beam) that all the extra enemies
// share.
// =============================================================================

import { CONFIG } from '../config.js';
import { spawnScalper } from '../entities/scalper.js';
import { addPuff } from './enemy-behaviours.js';
import { drawText, measureText } from '../font.js';

const NEVER_REVIVED = ['medic', 'kid'];

function medicNear(world, x, y) {
  const range = CONFIG.features.enemies.medic.reviveRange;
  return world.scalpers.find((s) => (
    s.typeId === 'medic' && s.health > 0 &&
    !(s.fx.enemies && s.fx.enemies.reviving) &&
    Math.hypot(s.x - x, s.y - y) <= range
  ));
}

// Called whenever a scalper dies. If a medic is close enough, and this one has
// not already been brought back once, the medic starts a revive.
export function queueRevive(world, dead) {
  if (NEVER_REVIVED.includes(dead.typeId)) return;
  if (dead.fx.enemies && (dead.fx.enemies.revived || dead.fx.enemies.carrying)) return;

  const medic = medicNear(world, dead.x, dead.y);
  if (!medic) return;

  medic.fx.enemies.reviving = true;
  world.fx.enemies.revives.push({
    medic, x: dead.x, y: dead.y, typeId: dead.typeId, speed: dead.speed,
    timer: CONFIG.features.enemies.medic.reviveDelaySeconds,
    total: CONFIG.features.enemies.medic.reviveDelaySeconds,
  });
}

export function updateRevives(world, dt) {
  const shared = world.fx.enemies;

  for (let i = shared.revives.length - 1; i >= 0; i--) {
    const revive = shared.revives[i];
    const medicStillThere = revive.medic.health > 0 && world.scalpers.includes(revive.medic);

    // Kill the medic mid-spell and the revive fizzles — the reward for
    // prioritising it.
    if (!medicStillThere) {
      addPuff(world, revive.x, revive.y - 10, '#80a0a0');
      shared.revives.splice(i, 1);
      continue;
    }

    revive.timer -= dt;
    if (revive.timer > 0) continue;

    const reborn = spawnScalper(world, 1, revive.typeId);
    reborn.x = revive.x;
    reborn.y = revive.y;
    reborn.speed = revive.speed;
    reborn.health = Math.max(1, Math.round(reborn.maxHealth * CONFIG.features.enemies.medic.reviveHealthFraction));
    reborn.fx.enemies = reborn.fx.enemies || { clock: 0 };
    reborn.fx.enemies.revived = true;
    world.scalpersStopped = Math.max(0, world.scalpersStopped - 1);
    shared.revivals += 1;

    addPuff(world, revive.x, revive.y - 14, '#7af8e8');
    revive.medic.fx.enemies.reviving = false;
    shared.revives.splice(i, 1);
  }
}

// Puffs and floating words age here, in the game update, NOT while drawing:
// drawing at 144 Hz used to make them expire 2.4x faster, and a paused or
// headless game never cleared them at all.
export function updateEffects(world, dt) {
  const shared = world.fx.enemies;
  for (let i = shared.puffs.length - 1; i >= 0; i--) {
    shared.puffs[i].age += dt;
    if (shared.puffs[i].age > 0.45) shared.puffs.splice(i, 1);
  }
  for (let i = shared.floaters.length - 1; i >= 0; i--) {
    shared.floaters[i].age += dt;
    if (shared.floaters[i].age > 1.4) shared.floaters.splice(i, 1);
  }
}

// -----------------------------------------------------------------------------
// DRAWING THE EFFECTS
// -----------------------------------------------------------------------------
export function drawEnemyEffects(ctx, world) {
  const shared = world.fx.enemies;

  // A dotted beam from the medic to the body it is working on, and a ring that
  // closes in as the timer runs down.
  for (const revive of shared.revives) {
    const steps = 10;
    ctx.fillStyle = '#7af8e8';
    for (let step = 1; step < steps; step += 2) {
      const t = step / steps;
      ctx.fillRect(
        Math.round(revive.medic.x + (revive.x - revive.medic.x) * t),
        Math.round(revive.medic.y - 14 + (revive.y - 8 - (revive.medic.y - 14)) * t), 1, 1);
    }
    const size = 3 + Math.round((revive.timer / revive.total) * 8);
    ctx.fillRect(Math.round(revive.x) - size, Math.round(revive.y) - 1, size * 2, 1);
    ctx.fillRect(Math.round(revive.x) - 1, Math.round(revive.y) - size - 2, 1, 2);
  }

  for (const puff of shared.puffs) {
    ctx.globalAlpha = 1 - puff.age / 0.45;
    ctx.fillStyle = puff.color;
    const r = 3 + Math.round(puff.age * 18);
    ctx.fillRect(Math.round(puff.x) - r, Math.round(puff.y) - 1, r * 2, 2);
    ctx.fillRect(Math.round(puff.x) - 1, Math.round(puff.y) - r, 2, r * 2);
    ctx.globalAlpha = 1;
  }

  for (const floater of shared.floaters) {
    // Keep the words on screen: a floater by the machine used to be cut off at the left edge.
    const half = measureText(floater.text) / 2 + 2;
    const floaterX = Math.max(half, Math.min(CONFIG.screen.width - half, floater.x));
    drawText(ctx, floater.text, floaterX, floater.y - floater.age * 14, {
      color: floater.color, align: 'center', outlineColor: '#000000',
    });
  }
}
