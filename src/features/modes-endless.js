// =============================================================================
// modes-endless.js — ENDLESS mode: no sunrise, no shop, only more scalpers.
//
// HOW IT WORKS: the normal night ends when its clock reaches the end. Here we
// keep that clock pinned in the middle of the night so sunrise never comes,
// and do the spawning ourselves with our own, steadily rising, rate.
// Every "wave" (a fixed number of seconds) the day number goes up — which is
// what makes tougher scalper types turn up — and you get a care package:
// ammo, some wall repaired, now and then a new gun. A boss walks in every
// few waves.
// =============================================================================

import { CONFIG } from '../config.js';
import { spawnScalper } from '../entities/scalper.js';
import { createBoss } from '../entities/boss.js';
import { createReserves } from '../weapons.js';
import { getDifficulty } from '../settings.js';
import { modesConfig } from './modes-run.js';

export function createEndlessState() {
  return { seconds: 0, wave: 1, budget: 0, bannerSeconds: 0, rewardText: '' };
}

// Called when the night is built, so the very first frame is already "night".
export function pinTheClock(world) {
  world.elapsedSeconds = modesConfig().endless.frozenProgress * CONFIG.night.durationSeconds;
  // The usual banner reads "0 SCALPERS INCOMING", which is wrong here.
  world.nightBannerTimer = 0;
}

export function updateEndless(world, deltaSeconds) {
  const cfg = modesConfig().endless;
  const state = world.fx.modes.endless;

  state.seconds += deltaSeconds;
  state.bannerSeconds = Math.max(0, state.bannerSeconds - deltaSeconds);
  pinTheClock(world);

  const wave = 1 + Math.floor(state.seconds / cfg.secondsPerWave);
  if (wave > state.wave) startWave(world, state, wave, cfg);

  spawnForThisFrame(world, state, deltaSeconds, cfg);
}

function startWave(world, state, wave, cfg) {
  state.wave = wave;
  world.day = wave;
  state.bannerSeconds = cfg.bannerSeconds;

  // Care package: always ammo and wall; sometimes a gun.
  world.guard.reserves = createReserves(0);
  const barricade = world.barricade;
  barricade.health = Math.min(barricade.maxHealth, barricade.health + barricade.maxHealth * cfg.wallHealFraction);
  barricade.isBroken = barricade.health <= 0;
  state.rewardText = 'AMMO AND WALL REPAIRS';

  if (wave % cfg.weaponEveryWaves === 0) {
    const next = CONFIG.weapons.find(
      (weapon) => weapon.cost > 0 && !world.profile.ownedWeapons.includes(weapon.id),
    );
    if (next) {
      world.profile.ownedWeapons.push(next.id);
      state.rewardText = `NEW GUN: ${next.name || next.id}`;
    }
  }

  if (wave % cfg.bossEveryWaves === 0 && !world.boss) {
    world.boss = createBoss(wave);
    state.rewardText = 'THE RESELLER IS HERE';
  }
}

function spawnForThisFrame(world, state, deltaSeconds, cfg) {
  const minutes = state.seconds / 60;
  const perSecond = Math.min(cfg.maxPerSecond, cfg.startPerSecond + cfg.growthPerMinute * minutes);

  // A full floor stops the queue growing, so the game cannot drown itself.
  if (world.scalpers.length >= cfg.maxOnFloor) return;
  state.budget += perSecond * deltaSeconds;

  const speed = Math.min(cfg.maxSpeedMultiplier, 1 + (state.wave - 1) * cfg.speedGrowthPerWave)
    * getDifficulty().speedScale;

  while (state.budget >= 1) {
    spawnScalper(world, speed);
    world.scalpersSpawnedTonight += 1;
    state.budget -= 1;
  }
}
