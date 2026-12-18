// =============================================================================
// features/enemies.js — six extra kinds of scalper, each with its own trick.
//
//   MINI SCALPER   night 2   arrives in a clump of three, each dies in one hit
//   LINE CUTTER    night 3   blinks forward every few seconds, skipping the queue
//   DRONE BUYER    night 4   flies over the barricade straight to the machine
//   PACK THIEF     night 5   vaults the wall, steals a pack, runs for the exit
//                            (shoot him before he leaves to put it back)
//   CART RAM       night 6   rattles, then charges the wall for a big hit
//   HYPE MEDIC     night 7   stands back and revives scalpers you just shot
//
// HOW IT PLUGS IN (nothing in the core game knows these types exist):
//   * the types are added to CONFIG.scalperTypes, so the normal spawner, the
//     per-night unlock (firstNight) and the developer panel all just work;
//   * `spawnWeight` keeps specials from flooding the floor;
//   * `updateScalper` and `drawScalper` let us run and paint our own types.
// The numbers for each trick live in CONFIG.features.enemies below.
// =============================================================================

import { CONFIG } from '../config.js';
import { spawnScalper } from '../entities/scalper.js';
import { setUpEnemy, updateEnemy, addFloater } from './enemy-behaviours.js';
import { updateRevives, updateEffects, queueRevive, drawEnemyEffects } from './enemy-revive.js';
import { drawEnemyScalper, ENEMY_SIZES } from './enemy-art.js';

const OUR_TYPES = ['kid', 'cutter', 'drone', 'thief', 'ram', 'medic'];

// The type rows follow the same shape as the originals in config.js. Body sizes
// come from the sprites so the hit box always matches what you see.
const TYPE_ROWS = [
  { id: 'kid', name: 'MINI SCALPER', healthScale: 0.3, speedMin: 42, speedMax: 66, spawnWeight: 18, firstNight: 2 },
  { id: 'cutter', name: 'LINE CUTTER', healthScale: 0.8, speedMin: 24, speedMax: 40, spawnWeight: 16, firstNight: 3 },
  { id: 'drone', name: 'DRONE BUYER', healthScale: 0.55, speedMin: 36, speedMax: 50, spawnWeight: 14, firstNight: 4 },
  { id: 'thief', name: 'PACK THIEF', healthScale: 0.7, speedMin: 62, speedMax: 82, spawnWeight: 12, firstNight: 5 },
  { id: 'ram', name: 'CART RAM', healthScale: 2.2, speedMin: 22, speedMax: 32, spawnWeight: 10, firstNight: 6 },
  { id: 'medic', name: 'HYPE MEDIC', healthScale: 0.9, speedMin: 22, speedMax: 34, spawnWeight: 9, firstNight: 7 },
];

for (const row of TYPE_ROWS) {
  if (CONFIG.scalperTypes.some((type) => type.id === row.id)) continue;
  const size = ENEMY_SIZES[row.id];
  CONFIG.scalperTypes.push({
    sizeScale: 1,
    armored: false,
    width: size.width,
    height: size.height,
    ...row,
  });
}

function aliveOfType(world, typeId) {
  return world.scalpers.filter((scalper) => scalper.typeId === typeId && scalper.health > 0).length;
}

export default {
  id: 'enemies',

  config: {
    // Most of any one special type allowed on the floor at once.
    maxAtOnce: { medic: 1, thief: 2, ram: 2, cutter: 3, drone: 4 },

    kid: { groupSize: 3, spread: 7 },
    cutter: { blinkEverySeconds: 3.4, blinkDistance: 48, windupSeconds: 0.5 },
    drone: { flyHeight: 12, landDistance: 40 },
    thief: { vaultHeight: 14, fleeSpeedBoost: 1.3 },
    ram: { chargeStartX: 250, windupSeconds: 0.9, chargeSpeed: 170, impactDamage: 30 },
    medic: {
      // How far back from the wall it stays, so it is not in the thick of it.
      holdDistance: 80,
      // How close a fallen scalper must be for the medic to notice.
      reviveRange: 140,
      reviveDelaySeconds: 2.4,
      reviveHealthFraction: 0.5,
    },
  },

  onWorldCreate(world) {
    world.fx.enemies = {
      puffs: [], floaters: [], revives: [],
      packsStolen: 0, packsRecovered: 0, packsEscaped: 0,
      blinks: 0, ramHits: 0, revivals: 0, droneLandings: 0,
      spawningGroup: false,
    };
  },

  // Keep specials from flooding the floor: a hard cap per type, and a gentle
  // ramp on the night each one arrives so you meet it before you face a crowd.
  spawnWeight(weight, type, day, world) {
    if (!OUR_TYPES.includes(type.id)) return undefined;
    const cap = this.configFor().maxAtOnce[type.id];
    if (cap !== undefined && aliveOfType(world, type.id) >= cap) return 0;
    const nightsSinceArrival = day - type.firstNight;
    return nightsSinceArrival < 1 ? weight * 0.6 : weight;
  },

  configFor() {
    return CONFIG.features.enemies;
  },

  onScalperSpawned(world, scalper) {
    if (!OUR_TYPES.includes(scalper.typeId)) return;
    setUpEnemy(world, scalper);

    // Minis come as a clump: the one that was rolled brings friends.
    const mine = world.fx.enemies;
    if (scalper.typeId === 'kid' && !mine.spawningGroup) {
      mine.spawningGroup = true;
      const cfg = CONFIG.features.enemies.kid;
      for (let i = 1; i < cfg.groupSize; i++) {
        const friend = spawnScalper(world, 1, 'kid');
        friend.speed = scalper.speed;
        friend.x = scalper.x + i * cfg.spread;
        friend.y = Math.min(CONFIG.world.walkBottomY, Math.max(CONFIG.world.walkTopY, scalper.y + (i % 2 ? 5 : -5)));
      }
      mine.spawningGroup = false;
    }
  },

  updateScalper(scalper, world, deltaSeconds) {
    return updateEnemy(scalper, world, deltaSeconds);
  },

  drawScalper(ctx, scalper) {
    if (!OUR_TYPES.includes(scalper.typeId)) return undefined;
    return drawEnemyScalper(ctx, scalper);
  },

  onScalperKilled(world, scalper) {
    const mine = scalper.fx.enemies;

    // A thief who dies carrying the pack drops it back in the machine.
    if (mine && mine.carrying) {
      world.machine.packsRemaining = Math.min(CONFIG.machine.packCount, world.machine.packsRemaining + 1);
      world.fx.enemies.packsRecovered += 1;
      addFloater(world, 'PACK BACK!', scalper.x, scalper.y - 34, '#7af8a0');
    }

    queueRevive(world, scalper);
  },

  onUpdate(world, deltaSeconds) {
    updateRevives(world, deltaSeconds);
    updateEffects(world, deltaSeconds);
  },

  onDrawWorld(ctx, world) {
    drawEnemyEffects(ctx, world);
  },
};
