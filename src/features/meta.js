// =============================================================================
// features/meta.js — progress that outlives a single run.
//
// Saves your best night, high scores, lifetime stats, achievements and
// unlocked outfits. Pops a banner when something unlocks. Adds a RECORDS
// screen to the title menu to look it all up.
//
// Nothing here changes how a night plays. It only listens and writes it down.
//
// Developer mode switches all of this OFF, so cheated runs never earn
// achievements or pollute the high score table.
// =============================================================================

import { settings } from '../settings.js';
import { reduceHook, runHook, featureConfig } from './registry.js';
import { queueScreens } from '../game.js';
import { getSave, reloadSave, markDirty, flushSave } from './meta-store.js';
import { ACHIEVEMENTS, evaluateAchievements } from './meta-achievements.js';
import { unlockEarnedOutfits, applyOutfit } from './meta-cosmetics.js';
import { pushToast, updateToasts, drawToasts } from './meta-toasts.js';
import { recordsScreen } from './meta-screens.js';

const config = {
  toastSeconds: 3.2,
  saveEverySeconds: 5,
  scorePerKill: 10,
  scorePerNightSurvived: 150,
  highScoreSlots: 8,
};

let secondsSinceFlush = 0;

// Dev mode can be flipped on from the pause menu's options, cheated with, and
// flipped back off before dying. Remember that it was ever on during this career
// so such a run never counts for achievements or the high score table.
let cheatedThisCareer = false;

function isTracking() {
  return !settings.devMode && !cheatedThisCareer;
}

// Tunables live in CONFIG.features.meta (a copy of `config` below), so a
// designer's edits there win.
function cfg() {
  return featureConfig('meta');
}

// Open one hook-time scratch record for the night in progress.
function night(world) {
  return world.fx.meta;
}

function career(world) {
  return world.profile.fx.meta;
}

// Check every achievement and outfit; show a banner for anything new.
// Returns the achievements unlocked just now.
function award(world, ctx = {}) {
  if (!isTracking()) return [];
  const save = getSave();

  let unlocked = evaluateAchievements(save, ctx);
  const outfits = unlockEarnedOutfits(save);
  // Outfits can complete the "collector" achievement.
  if (outfits.length > 0) unlocked = unlocked.concat(evaluateAchievements(save, ctx));

  for (const achievement of unlocked) {
    pushToast('ACHIEVEMENT', achievement.name);
    const record = world && world.profile && career(world);
    if (record) record.unlockedThisRun.push(achievement.name);
  }
  for (const outfit of outfits) pushToast('NEW OUTFIT', outfit.name, '#7ae0b0');

  if (unlocked.length > 0 || outfits.length > 0) {
    markDirty();
    flushSave();
  }
  return unlocked;
}

function nightContext(world, survived) {
  const fx = night(world);
  const machineLeft = world.machine.packsRemaining;
  return {
    survived,
    packsLeft: machineLeft,
    packsLost: fx.packsLost,
    wallBroke: fx.wallBroke,
    wallFraction: world.barricade.health / Math.max(1, world.barricade.maxHealth),
    nightHeadshots: fx.headshots,
    mutatorCount: (world.profile.fx.modes && world.profile.fx.modes.mutators || []).length,
  };
}

function insertHighScore(save, lastRun, slots) {
  const entry = {
    score: lastRun.score,
    mode: lastRun.mode,
    nights: lastRun.nights,
    kills: lastRun.kills,
    seconds: Math.round(lastRun.seconds),
    date: lastRun.date,
  };
  save.highScores.push(entry);
  save.highScores.sort((a, b) => b.score - a.score);
  const rank = save.highScores.indexOf(entry);
  save.highScores.length = Math.min(save.highScores.length, slots);
  return rank >= 0 && rank < slots ? rank + 1 : null;
}

export default {
  id: 'meta',
  config,

  onBoot() {
    reloadSave();
    applyOutfit(getSave().cosmetics.equipped);
  },

  onProfileCreate(profile) {
    cheatedThisCareer = false;
    profile.fx.meta = { counted: false, unlockedThisRun: [], lastRun: null };
  },

  onWorldCreate(world) {
    world.fx.meta = { kills: 0, headshots: 0, packsLost: 0, wallBroke: false, started: false };
  },

  onFrame(world, deltaSeconds) {
    if (settings.devMode) cheatedThisCareer = true;
    updateToasts(deltaSeconds, cfg().toastSeconds);

    secondsSinceFlush += deltaSeconds;
    if (secondsSinceFlush >= cfg().saveEverySeconds) {
      secondsSinceFlush = 0;
      flushSave();
    }

    if (world.state !== 'playing' || !isTracking()) return;
    const save = getSave();
    save.stats.secondsPlayed += deltaSeconds;

    // The first frame of a real shift (not the title screen's idle world).
    if (!night(world).started) {
      night(world).started = true;
      if (!career(world).counted) {
        career(world).counted = true;
        save.stats.runs += 1;
      }
      markDirty();
    }
  },

  onScalperKilled(world) {
    if (!isTracking()) return;
    getSave().stats.scalpersStopped += 1;
    night(world).kills += 1;
    markDirty();
    award(world);
  },

  onScalperHit(world, scalper, info) {
    if (!isTracking() || !info.headshot) return;
    getSave().stats.headshots += 1;
    night(world).headshots += 1;
    markDirty();
  },

  onShotFired() {
    if (!isTracking()) return;
    getSave().stats.shotsFired += 1;
    markDirty();
  },

  onPackLost(world) {
    if (!isTracking()) return;
    getSave().stats.packsLost += 1;
    night(world).packsLost += 1;
    markDirty();
  },

  onBarricadeBroken(world) {
    night(world).wallBroke = true;
  },

  onBossDefeated() {
    if (!isTracking()) return;
    getSave().stats.bossesDefeated += 1;
    markDirty();
  },

  onNightSurvived(world) {
    if (!isTracking()) return;
    const save = getSave();
    save.stats.nightsSurvived += 1;
    save.bestNight = Math.max(save.bestNight, world.day);
    const mutated = (world.profile.fx.modes && world.profile.fx.modes.mutators || []).length > 0;
    if (mutated) save.stats.mutatedNightsSurvived += 1;
    markDirty();
    award(world, nightContext(world, true));
  },

  onPayCollected(world) {
    if (!isTracking() || !world.payslip) return;
    getSave().stats.cashEarned += Math.max(0, world.payslip.total);
    markDirty();
    award(world);
  },

  onNightFailed(world) {
    if (!isTracking()) return;
    const save = getSave();
    const profile = world.profile;
    save.stats.nightsFailed += 1;

    const kills = profile.totalScalpersStopped + world.scalpersStopped;
    const base = kills * cfg().scorePerKill + profile.nightsSurvived * cfg().scorePerNightSurvived;

    const lastRun = {
      score: 0,
      mode: 'standard',
      nights: profile.nightsSurvived,
      kills,
      seconds: world.finalStats.secondsSurvived,
      date: new Date().toISOString().slice(0, 10),
      unlocked: [],
      highScoreRank: null,
    };
    career(world).lastRun = lastRun;
    lastRun.score = Math.max(0, Math.round(reduceHook('runScore', base, world, profile)));

    // Other features (modes) add their own records before we award and save.
    runHook('onRunEnded', world, profile, lastRun);

    lastRun.highScoreRank = insertHighScore(save, lastRun, cfg().highScoreSlots);
    award(world, nightContext(world, false));
    lastRun.unlocked = career(world).unlockedThisRun.slice();
    markDirty();
    flushSave(true);
  },

  titleMenuItems() {
    const save = getSave();
    const done = Object.keys(save.achievements).length;
    return [{
      id: 'records',
      label: 'RECORDS',
      value: `${done}/${ACHIEVEMENTS.length}`,
      run() {
        queueScreens(['meta.records'], 'title');
      },
    }];
  },

  onDrawOverlay(ctx) {
    drawToasts(ctx, cfg().toastSeconds);
  },

  screens: {
    'meta.records': recordsScreen,
  },
};
