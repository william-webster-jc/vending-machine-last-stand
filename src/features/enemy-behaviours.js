// =============================================================================
// features/enemy-behaviours.js — what each extra scalper type DOES.
//
// Every function here is called once per frame for one scalper, from the
// `updateScalper` hook. Returning true means "I moved this one myself, skip the
// normal walk-to-the-wall routine". Returning false means "carry on as normal"
// — most types only tweak a little and let the standard behaviour do the rest.
//
// Per-scalper memory lives in scalper.fx.enemies (a small notebook each one
// carries), and shared memory for tonight lives in world.fx.enemies.
// =============================================================================

import { CONFIG } from '../config.js';
import { random } from '../rng.js';
import { featureConfig, runHook } from './registry.js';
import { addShake, spawnSplinters } from '../juice.js';
import { damageBarricade } from '../entities/barricade.js';
import { playBarricadeHit } from '../audio.js';
import {
  SCALPER_STATE, walkToward, pickSpotInFrontOfMachine, isInFrontOfMachine,
} from '../entities/scalper.js';

const settings = () => featureConfig('enemies');

function stopLineFor(scalper) {
  return CONFIG.barricade.x + CONFIG.barricade.width + CONFIG.scalper.attackReach + scalper.width / 2;
}

// Little puffs of smoke and floating words are kept on the world, and drawn by
// the feature's onDrawWorld hook.
export function addPuff(world, x, y, color = '#c8b8ff') {
  world.fx.enemies.puffs.push({ x, y, age: 0, color });
}
export function addFloater(world, text, x, y, color) {
  // Two words popping at the same spot (PACK STOLEN! then PACK BACK!) used to print on top of each other.
  const recent = world.fx.enemies.floaters.filter((f) => f.age < 0.8 && Math.abs(f.x - x) < 60).length;
  world.fx.enemies.floaters.push({ text, x, y: y - recent * 9, age: 0, color });
}

// -----------------------------------------------------------------------------
// SETUP — runs once when a scalper of one of our types appears.
// -----------------------------------------------------------------------------
export function setUpEnemy(world, scalper) {
  const mine = (scalper.fx.enemies = { clock: random() * 5 });

  if (scalper.typeId === 'drone') {
    // Flies straight over the barricade, so it never stops to chew the wall.
    scalper.state = SCALPER_STATE.HEADING_FOR_MACHINE;
    scalper.lift = settings().drone.flyHeight;
  }
  if (scalper.typeId === 'thief') {
    scalper.state = SCALPER_STATE.HEADING_FOR_MACHINE;
    mine.phase = 'dash';
  }
  if (scalper.typeId === 'cutter') mine.blinkTimer = settings().cutter.blinkEverySeconds * (0.5 + random());
  if (scalper.typeId === 'ram') mine.phase = 'walk';
}

// -----------------------------------------------------------------------------
// ONE FRAME OF ONE ENEMY
// -----------------------------------------------------------------------------
export function updateEnemy(scalper, world, dt) {
  const mine = scalper.fx.enemies;
  if (!mine) return false;
  mine.clock += dt;

  switch (scalper.typeId) {
    case 'drone': return updateDrone(scalper, mine, dt);
    case 'cutter': return updateCutter(scalper, mine, world, dt);
    case 'ram': return updateRam(scalper, mine, world, dt);
    case 'medic': return updateMedic(scalper, mine, world, dt);
    case 'thief': return updateThief(scalper, mine, world, dt);
    default: return false;
  }
}

// DRONE — hovers high while crossing the room, drops to the floor as it
// reaches the machine so you can still shoot it down at the glass.
function updateDrone(scalper, mine, dt) {
  const cfg = settings().drone;
  const bob = Math.sin(mine.clock * 6) * 1.5;
  const machineEdge = CONFIG.machine.x + CONFIG.machine.width;
  const nearMachine = scalper.x < machineEdge + cfg.landDistance;
  const targetLift = nearMachine ? 0 : cfg.flyHeight + bob;
  scalper.lift += (targetLift - scalper.lift) * Math.min(1, dt * 4);
  scalper.walkCycle += dt * 8;
  return false;
}

// LINE CUTTER — every few seconds he shimmers and pops forward, skipping the
// queue. The wind-up (a purple flicker) gives you a half-second to react.
function updateCutter(scalper, mine, world, dt) {
  if (scalper.state !== SCALPER_STATE.APPROACHING) return false;
  const cfg = settings().cutter;
  const nearestStop = stopLineFor(scalper);

  mine.blinkTimer -= dt;
  mine.winding = mine.blinkTimer < cfg.windupSeconds && mine.blinkTimer > 0;

  if (mine.blinkTimer <= 0 && scalper.x - cfg.blinkDistance > nearestStop + 8) {
    addPuff(world, scalper.x, scalper.y - 14);
    world.fx.enemies.blinks += 1;
    scalper.x -= cfg.blinkDistance;
    addPuff(world, scalper.x, scalper.y - 14);
    mine.blinkTimer = cfg.blinkEverySeconds * (0.7 + random() * 0.6);
  } else if (mine.blinkTimer <= 0) {
    mine.blinkTimer = 0.5; // too close to the wall to bother; try again soon
  }
  return false;
}

// CART RAM — plods in, stops, rattles for a moment, then charges the wall at
// speed and hits it for a big lump of damage all at once.
function updateRam(scalper, mine, world, dt) {
  const cfg = settings().ram;

  if (world.barricade.isBroken || scalper.state !== SCALPER_STATE.APPROACHING) {
    mine.winding = false;
    return false;
  }

  if (mine.phase === 'walk') {
    if (scalper.x <= cfg.chargeStartX) { mine.phase = 'windup'; mine.phaseTimer = cfg.windupSeconds; }
    return false;
  }

  scalper.walkCycle += dt * 14;

  if (mine.phase === 'windup') {
    mine.winding = true;
    mine.phaseTimer -= dt;
    if (mine.phaseTimer <= 0) { mine.winding = false; mine.phase = 'charge'; }
    return true;
  }

  if (mine.phase === 'charge') {
    scalper.x -= cfg.chargeSpeed * dt;
    const stopLine = stopLineFor(scalper);
    if (scalper.x <= stopLine) {
      scalper.x = stopLine;
      scalper.state = SCALPER_STATE.ATTACKING_BARRICADE;
      mine.phase = 'done';
      damageBarricade(world, cfg.impactDamage);
      world.fx.enemies.ramHits += 1;
      spawnSplinters(world, CONFIG.barricade.x + CONFIG.barricade.width, scalper.y - 12);
      addShake(world, 6);
      playBarricadeHit();
    }
    return true;
  }
  return false;
}

// MEDIC — keeps its distance from the wall (and your bullets), so the
// player has to choose: push through the crowd to the medic, or keep killing.
function updateMedic(scalper, mine, world, dt) {
  if (world.barricade.isBroken || scalper.state !== SCALPER_STATE.APPROACHING) return false;
  const holdX = stopLineFor(scalper) + settings().medic.holdDistance;
  if (scalper.x > holdX) return false; // still walking in the normal way
  scalper.walkCycle += dt * 1.5;
  return true; // holding position: no chewing the wall
}

// PACK THIEF — vaults the wall, snatches a pack, then runs for the exit with
// it. Kill him before he leaves and the pack goes back in the machine.
function updateThief(scalper, mine, world, dt) {
  const cfg = settings().thief;

  if (mine.phase === 'dash') {
    if (!scalper.machineTarget) scalper.machineTarget = pickSpotInFrontOfMachine();
    walkToward(scalper, scalper.machineTarget, dt);

    // A hop as he crosses the barricade's footprint.
    const wallLeft = CONFIG.barricade.x - 6;
    const wallRight = CONFIG.barricade.x + CONFIG.barricade.width + 6;
    const across = (scalper.x - wallLeft) / (wallRight - wallLeft);
    scalper.lift = across > 0 && across < 1 ? Math.sin(across * Math.PI) * cfg.vaultHeight : 0;

    const nearSpot = Math.hypot(scalper.machineTarget.x - scalper.x, scalper.machineTarget.y - scalper.y) < 2;
    if (nearSpot && isInFrontOfMachine(scalper)) {
      // Never take the LAST pack — an empty machine ends the night, and that
      // should come from the crowd buying it, not from a thief out of sight.
      if (world.machine.packsRemaining > 1) {
        world.machine.packsRemaining -= 1;
        runHook('onPackLost', world);
        mine.carrying = true;
        mine.phase = 'flee';
        addFloater(world, 'PACK STOLEN!', scalper.x, scalper.y - 34, '#ffd84a');
        world.fx.enemies.packsStolen += 1;
      } else {
        scalper.state = SCALPER_STATE.AT_MACHINE; // behaves like any buyer
        mine.phase = 'buying';
      }
    }
    return true;
  }

  if (mine.phase === 'flee') {
    scalper.x += scalper.speed * cfg.fleeSpeedBoost * dt;
    scalper.walkCycle += dt * 10;
    if (scalper.x > CONFIG.screen.width + 24) {
      const index = world.scalpers.indexOf(scalper);
      if (index >= 0) world.scalpers.splice(index, 1);
      world.fx.enemies.packsEscaped += 1;
      addFloater(world, 'PACK GONE', CONFIG.screen.width - 40, scalper.y - 30, '#ff7a5a');
    }
    return true;
  }

  return false; // 'buying' falls back to the standard at-machine rules
}
