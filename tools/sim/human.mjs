// human.mjs — the parts of a "human-like" bot that the crude bots never do:
// walking the guard to loot, retreating to a sensible spot, and using the
// Q / E / F abilities at sensible moments.
//
// It only ever acts through the pretend keyboard/mouse (botinput), exactly like
// a person would. The `off` set lets balance experiments switch single habits
// off ("what if nobody ever picks up loot?"): 'loot', 'abilities', 'q', 'e', 'f'.
import { CONFIG } from '../../src/config.js';
import { getBarricadeBlockLine } from '../../src/entities/barricade.js';
import { getScalperHitBox, SCALPER_STATE, isInFrontOfMachine } from '../../src/entities/scalper.js';

const ARRIVE_PIXELS = 4;   // close enough to stop walking
const STEP_DEADZONE = 2;   // stops the guard jittering back and forth

export function createHuman(bot, skill, rng, off = new Set()) {
  const memory = { target: null, thinkTimer: 0, stats: { pickupsTargeted: 0, abilityUses: { q: 0, e: 0, f: 0 } } };

  // Where a human stands by default: right behind the wall, mid-floor, so the
  // whole lane is in range and loot flung over the wall lands next to him.
  function homeSpot(world) {
    const halfWidth = CONFIG.guard.width / 2;
    const x = getBarricadeBlockLine(world.barricade) - CONFIG.guard.clearance - halfWidth - 2;
    return { x, y: (CONFIG.world.walkTopY + CONFIG.world.walkBottomY) / 2 };
  }

  // --- loot ------------------------------------------------------------------
  function pickupValue(pickup, world) {
    const wallFraction = world.barricade.health / Math.max(1, world.barricade.maxHealth);
    switch (pickup.kind) {
      case 'cash': return pickup.data.value;
      case 'card': return { common: 1, rare: 5, holo: 20 }[pickup.data.rarity];
      case 'ammo': return world.guard.weaponId === 'pistol' ? 1 : 6;
      case 'repair': return wallFraction < 0.85 ? 6 + 20 * (1 - wallFraction) : 0.5;
      case 'powerup': return pickup.data.power === 'shield' && wallFraction < 0.5 ? 14 : 8;
      default: return 1;
    }
  }

  function chooseLoot(world) {
    const loot = world.fx.loot;
    if (off.has('loot') || !loot || !loot.pickups) return null;
    const guard = world.guard;
    const speed = world.stats.moveSpeed;
    let best = null;
    let bestScore = 0;
    for (const pickup of loot.pickups) {
      if (pickup.flight < 1) continue; // still in the air
      const dx = pickup.x - guard.x;
      const dy = (pickup.y - guard.y) / CONFIG.guard.verticalSpeedFactor;
      const travelSeconds = Math.hypot(dx, dy) / speed;
      if (travelSeconds > pickup.life - pickup.age - 0.2) continue; // it would vanish first
      // A casual player only notices what is close by; an expert scans the strip.
      if (skill.lootReach && Math.hypot(dx, dy) > skill.lootReach) continue;
      const score = pickupValue(pickup, world) / (1 + travelSeconds * 0.8);
      if (score > bestScore) { best = pickup; bestScore = score; }
    }
    // Ignore crumbs when there is nothing worth the walk.
    return bestScore >= (skill.lootMinScore || 0.8) ? best : null;
  }

  function steerToward(x, y, guard) {
    const dx = x - guard.x;
    const dy = y - guard.y;
    bot.state.move.x = Math.abs(dx) > STEP_DEADZONE ? Math.sign(dx) : 0;
    bot.state.move.y = Math.abs(dy) > STEP_DEADZONE ? Math.sign(dy) : 0;
  }

  function walk(world, dt) {
    memory.thinkTimer -= dt;
    if (memory.thinkTimer <= 0) {
      memory.thinkTimer = skill.thinkSeconds;
      memory.target = chooseLoot(world);
      if (memory.target) memory.stats.pickupsTargeted += 1;
    }
    const target = memory.target;
    const stillThere = target && world.fx.loot && world.fx.loot.pickups && world.fx.loot.pickups.includes(target);
    if (stillThere) {
      steerToward(target.x, target.y, world.guard);
    } else {
      memory.target = null;
      const home = homeSpot(world);
      const near = Math.hypot(home.x - world.guard.x, home.y - world.guard.y) < ARRIVE_PIXELS;
      if (near) { bot.state.move.x = 0; bot.state.move.y = 0; } else steerToward(home.x, home.y, world.guard);
    }
  }

  // --- abilities -------------------------------------------------------------
  function ready(state, key) {
    return state && state.cooldowns && state.cooldowns[key] <= 0 && !off.has('abilities') && !off.has(key);
  }

  // The tightest knot of walking scalpers: where a falling sale sign hurts most.
  function bestCluster(world) {
    const radius = CONFIG.features.tactics.abilities.f.blastRadius * 0.9;
    const walkers = world.scalpers.filter((s) => s.health > 0 && s.state === SCALPER_STATE.APPROACHING
      && s.x < CONFIG.screen.width - 10);
    let best = null;
    for (const anchor of walkers) {
      const a = getScalperHitBox(anchor);
      const ax = (a.left + a.right) / 2;
      const ay = (a.top + a.bottom) / 2;
      let count = 0;
      for (const other of walkers) {
        const b = getScalperHitBox(other);
        if (Math.hypot((b.left + b.right) / 2 - ax, (b.top + b.bottom) / 2 - ay) <= radius) count++;
      }
      if (!best || count > best.count) best = { x: ax, y: ay, count };
    }
    return best;
  }

  function useAbilities(world) {
    const state = world.fx.tactics;
    if (!state || !state.cooldowns) return;
    const wall = world.barricade;
    const wallFraction = wall.health / Math.max(1, wall.maxHealth);
    const attackers = world.scalpers.filter((s) => s.health > 0 && s.state === SCALPER_STATE.ATTACKING_BARRICADE).length;
    const buyers = world.scalpers.filter((s) => s.health > 0 && s.state === SCALPER_STATE.AT_MACHINE && isInFrontOfMachine(s)).length;
    const rule = skill.abilities;

    if (ready(state, 'e') && (wallFraction < rule.repairBelow || wall.isBroken) && (attackers > 0 || wall.isBroken)) {
      bot.pressTactic('e');
      memory.stats.abilityUses.e++;
    }
    if (ready(state, 'q') && !(world.enemyTimeScale === 0)
      && (buyers >= 2 || (wallFraction < rule.alarmBelow && attackers >= 2) || attackers >= rule.alarmCrowd)) {
      bot.pressTactic('q');
      memory.stats.abilityUses.q++;
    }
    if (ready(state, 'f')) {
      const cluster = bestCluster(world);
      if (cluster && cluster.count >= rule.saleClump) {
        // The sign lands where the crosshair is when F is pressed, so put it there for this one frame.
        bot.aimAt(cluster.x, cluster.y);
        bot.state.fire = false;
        bot.pressTactic('f');
        memory.stats.abilityUses.f++;
      }
    }
  }

  return {
    memory,
    // Legs: runs every frame of a night, before the shooting logic.
    move(world, dt) { walk(world, dt); },
    // Hands: runs after the aim is set this frame (F borrows the mouse).
    tactics(world) { useAbilities(world); },
    stop() { bot.state.move.x = 0; bot.state.move.y = 0; },
  };
}
