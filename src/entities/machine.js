// =============================================================================
// machine.js — the vending machine. The thing you are protecting.
//
// Its stock of packs is your second health bar. Scalpers who reach it buy
// those packs one at a time, and when the last one goes, you've lost the
// night. The packs behind the glass ARE the stock — what you see is what
// you have left.
// =============================================================================

import { CONFIG } from '../config.js';
import { SCALPER_STATE, isInFrontOfMachine } from './scalper.js';
import { GAME_STATE } from '../world.js';
import { playGameOver } from '../audio.js';
import { runHook } from '../features/registry.js';


// -----------------------------------------------------------------------------
// BEING ROBBED
// -----------------------------------------------------------------------------

export function updateMachine(world, deltaSeconds) {
  const buyers = countBuyers(world);
  if (buyers === 0) return;

  // Every scalper at the machine buys at the same rate, so the crowd drains
  // your stock in proportion to its size. That's the whole reason a comeback
  // is possible: drop half the crowd and the bleeding halves with it.
  const packsPerSecond = buyers / CONFIG.machine.packPurchaseSeconds;
  world.machine.purchaseProgress += packsPerSecond * deltaSeconds;

  // A busy crowd can finish more than one pack in a single frame, so this
  // loops rather than just checking once.
  while (world.machine.purchaseProgress >= 1 && world.machine.packsRemaining > 0) {
    world.machine.purchaseProgress -= 1;
    world.machine.packsRemaining -= 1;
    runHook('onPackLost', world);
  }

  if (world.machine.packsRemaining <= 0) {
    world.machine.packsRemaining = 0;
    world.machine.purchaseProgress = 0;
    endTheNight(world);
  }
}

// Only scalpers standing in FRONT of the machine can take anything from it.
// The glass and the dispenser are on the front face, so anyone stuck at its
// flank is queueing, not buying — they cost you nothing until they get round.
function countBuyers(world) {
  let count = 0;

  for (const scalper of world.scalpers) {
    if (scalper.state !== SCALPER_STATE.AT_MACHINE) continue;
    if (!isInFrontOfMachine(scalper)) continue;
    count++;
  }

  // THE RESELLER, once he has walked through the broken wall, loots it too.
  const boss = world.boss;
  if (boss && boss.health > 0 && boss.state === 'raiding') {
    const atTheGlass = boss.x <= CONFIG.machine.x + CONFIG.machine.width + boss.width / 2 + 1;
    if (atTheGlass) count += CONFIG.boss.raidBuyerCount;
  }

  return count;
}

function endTheNight(world) {
  playGameOver();
  world.state = GAME_STATE.GAME_OVER;
  world.gameOverCountdown = CONFIG.gameOver.restartDelaySeconds;

  // Snapshot the numbers now, so the game over screen isn't reading from a
  // world that's about to be thrown away and replaced.
  world.finalStats = {
    scalpersStopped: world.scalpersStopped,
    secondsSurvived: world.elapsedSeconds,
    scalpersOnFloor: world.scalpers.length,
    barricadeHeld: !world.barricade.isBroken,
  };

  runHook('onNightFailed', world);
}
