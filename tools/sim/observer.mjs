// observer.mjs — watches one night from the outside and keeps score.
// It only READS the game; it never changes anything.
import { CONFIG } from '../../src/config.js';
import { SCALPER_STATE, isInFrontOfMachine } from '../../src/entities/scalper.js';

// A "crisis" starts when this many scalpers are buying packs at once.
const CRISIS_BUYERS = 2;

export function createObserver(world, profile) {
  const night = {
    day: world.day,
    startWall: world.barricade.health,
    maxWall: world.barricade.maxHealth,
    startCash: profile.cash,
    seconds: 0,
    tensionSeconds: 0,   // wall between 20% and 60%
    idleSeconds: 0,      // nobody on the floor to shoot
    panicSeconds: 0,     // crowd at the machine, or wall under 25%
    minWallFraction: 1,
    minPacks: world.machine.packsRemaining,
    healed: 0,
    comebacks: 0,
    inCrisis: false,
    shots: {},           // rounds fired per weapon
    secondsHeld: {},     // time with each weapon in hand
    bossSeen: false,
    result: null,
  };
  const previous = { wall: world.barricade.health, mags: { ...world.guard.magazines } };

  return {
    night,

    sample(dt) {
      const wall = world.barricade;
      const fraction = wall.maxHealth > 0 ? wall.health / wall.maxHealth : 0;
      const alive = world.scalpers.filter((s) => s.health > 0);
      const bossAlive = Boolean(world.boss && world.boss.health > 0);
      const buyers = alive.filter((s) => s.state === SCALPER_STATE.AT_MACHINE && isInFrontOfMachine(s)).length;

      night.seconds += dt;
      if (fraction >= 0.2 && fraction <= 0.6) night.tensionSeconds += dt;
      if (alive.length === 0 && !bossAlive) night.idleSeconds += dt;
      if (buyers > 0 || fraction < 0.25) night.panicSeconds += dt;
      night.minWallFraction = Math.min(night.minWallFraction, fraction);
      night.minPacks = Math.min(night.minPacks, world.machine.packsRemaining);
      if (bossAlive) night.bossSeen = true;

      // Comebacks: a crowd got to the machine and was driven off again, or a
      // badly hurt wall was patched back up.
      if (buyers >= CRISIS_BUYERS) night.inCrisis = true;
      else if (buyers === 0 && night.inCrisis) { night.inCrisis = false; night.comebacks++; }
      const gained = wall.health - previous.wall;
      if (gained > 0) {
        night.healed += gained;
        if (fraction < 0.4 && gained > 0.5) night.comebacks += 0.05; // a drone patch is a small comeback
      }
      previous.wall = wall.health;

      // Shots = magazine going down. (Reloads push it up, which we ignore.)
      for (const id of Object.keys(world.guard.magazines)) {
        const drop = previous.mags[id] - world.guard.magazines[id];
        if (drop > 0) night.shots[id] = (night.shots[id] || 0) + drop;
        previous.mags[id] = world.guard.magazines[id];
      }
      const held = world.guard.weaponId;
      night.secondsHeld[held] = (night.secondsHeld[held] || 0) + dt;
    },

    // Called once, on the frame the night ends (survived or failed).
    finish(survived, profileAfter) {
      const wall = world.barricade;
      const damageTaken = Math.max(0, night.startWall - wall.health + night.healed);
      night.result = {
        survived,
        wallDamageFraction: night.maxWall > 0 ? damageTaken / night.maxWall : 0,
        wallEndFraction: night.maxWall > 0 ? wall.health / night.maxWall : 0,
        packsLeft: world.machine.packsRemaining,
        kills: world.scalpersStopped,
        killsPerMinute: night.seconds > 0 ? (world.scalpersStopped / night.seconds) * 60 : 0,
        bossAppeared: night.bossSeen,
        bossDefeated: Boolean(world.bossDefeated),
        brokenWall: wall.isBroken,
        earned: survived && world.payslip ? world.payslip.total : 0,
        // Money that came from picking things up (cash, combo, cards), to judge how much loot matters.
        lootIncome: survived && world.payslip
          ? world.payslip.lines.filter(([name]) => /^(LOOT CASH|COMBO|CARD BINDER|COMPLETE SET)/.test(name)).reduce((s, [, v]) => s + v, 0)
          : 0,
        tension: night.seconds > 0 ? night.tensionSeconds / night.seconds : 0,
        idleFraction: night.seconds > 0 ? night.idleSeconds / night.seconds : 0,
        panicFraction: night.seconds > 0 ? night.panicSeconds / night.seconds : 0,
        // Survived, but only just: a heart-in-mouth finish.
        closeCall: survived && (night.minWallFraction < 0.15 || night.minPacks <= 3),
        comebacks: Math.round(night.comebacks * 100) / 100,
      };
      void profileAfter;
      return night;
    },
  };
}

// A rough "was this night fun?" number from 0 to 100. Not science; a smoke
// alarm for nights that are dull (wall never threatened, nothing to shoot) or
// miserable (no way back). The three ingredients and their targets are
// tunable right here.
export const FUN_PROXY = {
  weights: { tension: 0.5, killsPerMinute: 0.3, comebacks: 0.2 },
  // Values that earn the full score for each ingredient.
  targets: { tension: 0.3, killsPerMinute: 40, comebacks: 2 },
};

export function funScore(night) {
  const { weights, targets } = FUN_PROXY;
  const part = (value, target) => Math.max(0, Math.min(1, value / target));
  return 100 * (
    weights.tension * part(night.tension, targets.tension)
    + weights.killsPerMinute * part(night.killsPerMinute, targets.killsPerMinute)
    + weights.comebacks * part(night.comebacks, targets.comebacks)
  );
}

export const NIGHT_SECONDS = () => CONFIG.night.durationSeconds;
