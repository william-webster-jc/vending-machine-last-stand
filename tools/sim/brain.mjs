// brain.mjs — the part of a bot that plays a night: who to shoot, where to
// aim, which gun to hold, when to reload. All the "skill" lives in skills.mjs;
// this file just turns those numbers into mouse movement and key presses.
import { CONFIG } from '../../src/config.js';
import { getOwnedWeapons, getWeapon } from '../../src/weapons.js';
import { getScalperHitBox, getScalperHeadBox, SCALPER_STATE } from '../../src/entities/scalper.js';
import { createHuman } from './human.mjs';
import { getBossHitBox, getWeakPointBox, BOSS_STATE } from '../../src/entities/boss.js';

const SHOULDER_HEIGHT = () => CONFIG.guard.shoulderHeight;

function centreOf(box) {
  return { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
}

export function createBrain(bot, skill, rng, botOff = new Set()) {
  const human = skill.humanLike ? createHuman(bot, skill, rng, botOff) : null;
  // Everything the bot "remembers" between frames.
  const memory = {
    thinkTimer: 0,
    target: null,          // { kind: 'scalper'|'boss-weak'|'boss', ref }
    cursor: { x: CONFIG.screen.width / 2, y: CONFIG.screen.height / 2 },
    errorX: 0,
    errorY: 0,
    velocities: new WeakMap(),
    fireToggle: false,
    bossWindowCommit: null, // decided once per weak-point window
    lastSwapAt: -99,
  };

  // --- seeing how things move, so a bot can lead its shots -----------------
  function trackVelocities(world, dt) {
    for (const scalper of world.scalpers) {
      const old = memory.velocities.get(scalper);
      if (!old) {
        memory.velocities.set(scalper, { x: scalper.x, y: scalper.y, vx: 0, vy: 0 });
        continue;
      }
      const smooth = 0.3;
      old.vx += ((scalper.x - old.x) / dt - old.vx) * smooth;
      old.vy += ((scalper.y - old.y) / dt - old.vy) * smooth;
      old.x = scalper.x;
      old.y = scalper.y;
    }
  }

  // --- choosing a target ---------------------------------------------------
  function threatScore(scalper) {
    if (scalper.state === SCALPER_STATE.AT_MACHINE) return -1000 + scalper.health;
    if (scalper.state === SCALPER_STATE.HEADING_FOR_MACHINE) return -500 + scalper.x;
    if (scalper.state === SCALPER_STATE.ATTACKING_BARRICADE) return -200 + scalper.health;
    return scalper.x;
  }

  function scoreFor(scalper, guard) {
    switch (skill.targeting) {
      case 'threat': return threatScore(scalper);
      case 'nearest-to-wall': return scalper.x;
      default: return Math.hypot(scalper.x - guard.x, scalper.y - guard.y);
    }
  }

  function chooseTarget(world) {
    const boss = world.boss && world.boss.health > 0 ? world.boss : null;
    const windowOpen = boss && (boss.state === BOSS_STATE.WINDING_UP || boss.state === BOSS_STATE.STAGGERED);

    if (windowOpen) {
      // One coin-flip per window, so a "60%" bot misses whole windows rather
      // than flickering on and off.
      const key = boss.state + ':' + boss.windupCountdown.toFixed(1) + ':' + boss.maxHealth;
      if (memory.bossWindowCommit === null || memory.bossWindowCommit.key !== key) {
        memory.bossWindowCommit = { key, go: rng.chance(skill.usesBossWeakPoint) };
      }
      if (memory.bossWindowCommit.go) return { kind: 'boss-weak', ref: boss };
    } else {
      memory.bossWindowCommit = null;
    }

    const onScreen = world.scalpers.filter((s) => s.health > 0 && s.x <= CONFIG.screen.width + 4);

    // Noobs keep hammering whatever they picked until it drops.
    if (skill.targeting === 'nearest-to-guard' && memory.target && memory.target.kind === 'scalper'
      && onScreen.includes(memory.target.ref)) {
      return memory.target;
    }

    let best = null;
    let bestScore = Infinity;
    for (const scalper of onScreen) {
      const score = scoreFor(scalper, world.guard);
      if (score < bestScore) { best = scalper; bestScore = score; }
    }
    if (best) return { kind: 'scalper', ref: best };

    // Nothing else to shoot. Only the unskilled bother hosing the armour.
    if (boss && skill.targeting === 'nearest-to-guard') return { kind: 'boss', ref: boss };
    return null;
  }

  // --- where to point the mouse -------------------------------------------
  function aimPointFor(target, world, weapon) {
    const shoulder = { x: world.guard.x, y: world.guard.y - SHOULDER_HEIGHT() };
    let centre;
    let vx = 0;
    let vy = 0;

    if (target.kind === 'boss-weak') centre = centreOf(getWeakPointBox(target.ref));
    else if (target.kind === 'boss') centre = centreOf(getBossHitBox(target.ref));
    else {
      // Heads: the only real way through riot plates, and a small bonus elsewhere.
      // Spread weapons (shotgun, uzi) and lobbed grenades just aim at the body.
      const precise = weapon.kind !== 'grenade' && weapon.spreadDegrees <= 3;
      const wantsHead = precise && !botOff.has('heads')
        && (skill.headAim === 'always' || (skill.headAim === 'armored' && target.ref.armored));
      centre = centreOf(wantsHead ? getScalperHeadBox(target.ref) : getScalperHitBox(target.ref));
      const velocity = memory.velocities.get(target.ref);
      if (velocity) { vx = velocity.vx; vy = velocity.vy; }
    }

    const speed = weapon.kind === 'grenade' ? weapon.throwSpeed : weapon.bulletSpeed;
    const flightSeconds = Math.hypot(centre.x - shoulder.x, centre.y - shoulder.y) / speed;
    return {
      x: centre.x + vx * flightSeconds * skill.leadFactor,
      y: centre.y + vy * flightSeconds * skill.leadFactor,
    };
  }

  // --- choosing a weapon ---------------------------------------------------
  function hasAmmo(guard, weapon) {
    return guard.magazines[weapon.id] > 0 || guard.reserves[weapon.id] > 0;
  }

  function wantedWeapon(world, profile, target) {
    const guard = world.guard;
    const usable = getOwnedWeapons(profile).filter((w) => hasAmmo(guard, w));
    const byId = (id) => usable.find((w) => w.id === id);
    const pistol = byId('pistol') || usable[0];
    const live = world.scalpers.filter((s) => s.health > 0 && s.x <= CONFIG.screen.width);

    if (!skill.swapsWeapons) {
      // The unskilled fiddle now and then, and fall back when a gun runs dry.
      if (!hasAmmo(guard, getWeapon(guard.weaponId))) return pistol;
      return rng.chance(0.03) ? rng.pick(usable) : getWeapon(guard.weaponId);
    }

    const near = target && target.kind === 'scalper'
      ? Math.hypot(target.ref.x - guard.x, target.ref.y - guard.y) : 999;

    if (!skill.smartWeaponChoice) {
      if (byId('shotgun') && near < 100) return byId('shotgun');
      if (byId('uzi') && live.length >= 4) return byId('uzi');
      return pistol;
    }

    // Pro: weak-point windows want accuracy; crowds want grenades or the
    // railgun; close and personal wants the shotgun.
    if (target && target.kind === 'boss-weak') {
      // A piercing round goes through the crowd standing in front of him.
      const loaded = usable.filter((w) => guard.magazines[w.id] > 0);
      return loaded.find((w) => w.id === 'railgun') || loaded.find((w) => w.id === 'pistol') || pistol;
    }
    if (byId('grenades') && target && target.kind === 'scalper' && near < 140) {
      const clustered = live.filter((s) => Math.hypot(s.x - target.ref.x, s.y - target.ref.y) < 30).length;
      if (clustered >= 4) return byId('grenades');
    }
    if (byId('railgun') && target && target.kind === 'scalper'
      && (target.ref.armored || live.filter((s) => s.state === SCALPER_STATE.ATTACKING_BARRICADE).length >= 3)) {
      return byId('railgun');
    }
    if (byId('shotgun') && near < 90) return byId('shotgun');
    if (byId('uzi') && live.length >= 6) return byId('uzi');
    return pistol;
  }

  function applyWeapon(world, profile, target) {
    const guard = world.guard;
    const wanted = wantedWeapon(world, profile, target);
    if (!wanted || wanted.id === guard.weaponId) return;

    // Swapping throws away a reload in progress and costs a moment, so
    // nobody swaps while reloading, into an empty gun, or twice in a row.
    // (Out of ammo entirely is the exception: you must swap then.)
    const current = getWeapon(guard.weaponId);
    const currentUsable = hasAmmo(guard, current);
    const settleSeconds = skill.smartWeaponChoice ? 1.2 : 2.5;
    const urgent = target && target.kind === 'boss-weak' && guard.magazines[wanted.id] > 0;
    if (currentUsable && !urgent) {
      if (guard.reloadTimer > 0) return;
      if (guard.magazines[wanted.id] <= 0) return;
      if (world.elapsedSeconds - memory.lastSwapAt < settleSeconds) return;
    }
    const index = getOwnedWeapons(profile).findIndex((w) => w.id === wanted.id);
    if (index >= 0) {
      bot.pressDigit(index + 1);
      memory.lastSwapAt = world.elapsedSeconds;
    }
  }

  // --- reloading on purpose ------------------------------------------------
  function maybeReload(world, target) {
    if (!skill.reloadWhenCalmBelow) return;
    const guard = world.guard;
    const weapon = getWeapon(guard.weaponId);
    if (guard.reloadTimer > 0 || weapon.magazineSize <= 0) return;
    const fraction = guard.magazines[weapon.id] / weapon.magazineSize;

    // Pro habit: top up just before the boss rears back, so the whole
    // weak-point window is spent shooting rather than reloading.
    const boss = world.boss && world.boss.health > 0 ? world.boss : null;
    if (skill.smartWeaponChoice && boss && boss.windupCountdown < 3 && fraction < 0.8
      && boss.state !== 'winding-up' && boss.state !== 'staggered') {
      bot.pressReload();
      return;
    }
    // "Calm" = nobody is attacking anything and the nearest scalper is still
    // far off. Reloading any earlier just wastes the gun when it is needed.
    const pressing = world.scalpers.some((s) => s.health > 0
      && (s.state !== SCALPER_STATE.APPROACHING || s.x < guard.x + 190));
    const calm = !pressing && !(world.boss && world.boss.health > 0);
    if (calm && fraction < skill.reloadWhenCalmBelow) bot.pressReload();
  }

  // One decision: runs every `thinkSeconds`, like a human reaction time.
  function decide(world, profile) {
    memory.target = chooseTarget(world);
    memory.errorX = rng.wobble(skill.aimErrorPixels);
    memory.errorY = rng.wobble(skill.aimErrorPixels);
    if (skill.swapsWeapons || rng.chance(0.1)) applyWeapon(world, profile, memory.target);
    maybeReload(world, memory.target);
  }

  return {
    human,
    // Called every frame while a night is being played.
    playFrame(world, profile, dt) {
      if (human) human.move(world, dt);
      this.shoot(world, profile, dt);
      if (human) human.tactics(world);
    },

    shoot(world, profile, dt) {
      trackVelocities(world, dt);
      memory.thinkTimer -= dt;
      if (memory.thinkTimer <= 0) {
        memory.thinkTimer = skill.thinkSeconds;
        decide(world, profile);
      }

      const target = memory.target;
      const dead = !target || target.ref.health <= 0 || !world.scalpers.concat(world.boss ? [world.boss] : []).includes(target.ref);
      if (dead) {
        memory.target = null;
        bot.state.fire = false;
        return;
      }

      const weapon = getWeapon(world.guard.weaponId);
      const aim = aimPointFor(target, world, weapon);
      const goalX = aim.x + memory.errorX;
      const goalY = aim.y + memory.errorY;

      // Swing the crosshair toward the goal, no faster than the skill allows.
      const dx = goalX - memory.cursor.x;
      const dy = goalY - memory.cursor.y;
      const distance = Math.hypot(dx, dy);
      const maxStep = skill.aimSpeed * dt;
      const step = Math.min(1, maxStep / (distance || 1));
      memory.cursor.x += dx * step;
      memory.cursor.y += dy * step;
      bot.aimAt(memory.cursor.x, memory.cursor.y);

      const aimed = Math.hypot(goalX - memory.cursor.x, goalY - memory.cursor.y) <= skill.fireTolerancePixels;
      if (!aimed) { bot.state.fire = false; return; }

      // Semi-auto guns need the button released between shots.
      if (weapon.autoFire) bot.state.fire = true;
      else { memory.fireToggle = !memory.fireToggle; bot.state.fire = memory.fireToggle; }
    },

    // Called on frames where we are NOT in a night: let go of the trigger.
    idle() {
      if (human) human.stop();
      bot.state.fire = false;
      memory.target = null;
      memory.thinkTimer = 0;
    },
  };
}
