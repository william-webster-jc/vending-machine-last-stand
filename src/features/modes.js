// =============================================================================
// features/modes.js — other ways to play.
//
//   DAILY CHALLENGE  today's date seeds the dice and picks the mutators, so
//                    everybody gets the same game. Scores go on a per-day
//                    leaderboard (kept on this device).
//   ENDLESS MODE     no sunrise. Waves just keep coming, harder and harder.
//   MUTATORS         silly rule-bends (tiny scalpers, big heads, one pack,
//                    double speed) that add a score bonus.
//
// Also adds the run-summary page shown after you lose.
// =============================================================================

import { CONFIG } from '../config.js';
import { drawText } from '../font.js';
import { setSeed } from '../rng.js';
import { settings } from '../settings.js';
import { startFreshCareer, queueScreens } from '../game.js';
import { getSave, markDirty, flushSave } from './meta-store.js';
import {
  run, requestMode, takeRequestedMode, modesConfig, getScoreMultiplier, getChosenMutators,
} from './modes-run.js';
import {
  dailySeed, dailyMutatorIds, openTodaysBoard, submitDailyResult, getTodaysBest, todayKey,
} from './modes-daily.js';
import { createEndlessState, pinTheClock, updateEndless } from './modes-endless.js';
import { applyToNewNight, applyToNewScalper, drawBigHeads } from './modes-mutators.js';
import { mutatorsScreen, summaryScreen } from './modes-screens.js';
import { formatDuration } from './meta-ui.js';

const config = {
  daily: { leaderboardSlots: 10, daysRemembered: 30, secondMutatorPercent: 50 },

  endless: {
    // Where on the night clock we freeze it (0.35 = deep night, moon high).
    frozenProgress: 0.35,
    secondsPerWave: 40,
    // Scalpers per second at the start, how much that grows each minute, and
    // the ceiling. Night one of the normal game averages about 1.1 per second.
    startPerSecond: 0.8,
    growthPerMinute: 0.35,
    maxPerSecond: 3.6,
    maxOnFloor: 45,
    speedGrowthPerWave: 0.04,
    maxSpeedMultiplier: 1.8,
    wallHealFraction: 0.25,
    weaponEveryWaves: 2,
    bossEveryWaves: 4,
    bannerSeconds: 3,
    pointsPerSecond: 3,
  },

  tuning: { tinyFactor: 0.6, bigHeadScale: 1.8, onePackCount: 1, doubleSpeedFactor: 2 },

  mutators: [
    { id: 'tiny', name: 'TINY SCALPERS', blurb: 'EVERYONE SHRINKS. HARDER TO HIT.', scoreBonus: 0.25 },
    { id: 'bigheads', name: 'BIG HEADS', blurb: 'HUGE HEADS. HEADSHOTS GET EASY.', scoreBonus: 0.1 },
    { id: 'onepack', name: 'ONE PACK LEFT', blurb: 'THE MACHINE STARTS WITH ONE PACK.', scoreBonus: 0.75 },
    { id: 'double', name: 'DOUBLE SPEED', blurb: 'SCALPERS RUN TWICE AS FAST.', scoreBonus: 0.5 },
  ],
};

function beginMode(mode) {
  requestMode(mode);
  startFreshCareer();
}

function isEndless() {
  return run.mode === 'endless';
}

export default {
  id: 'modes',
  config,

  // Decide what kind of career this is, the moment it is created.
  onProfileCreate(profile) {
    const mode = takeRequestedMode();
    run.mode = mode;
    run.seed = mode === 'daily' ? dailySeed() : null;
    // A daily is the same game for everyone, so it ignores your own toggles.
    run.mutators = mode === 'daily' ? dailyMutatorIds(run.seed) : getChosenMutators();
    profile.fx.modes = { mode, seed: run.seed, mutators: run.mutators.slice() };

    if (mode === 'daily' && !settings.devMode) {
      openTodaysBoard(run.seed);
      flushSave();
    }
  },

  // Seeding per night keeps a daily reproducible even if you replay a night.
  // Runs before every other feature's onWorldCreate (they roll dice too).
  beforeWorldCreate(profile) {
    if (run.mode === 'daily') setSeed(`${run.seed}:night${profile.day}`);
  },

  onWorldCreate(world) {
    world.fx.modes = { endless: createEndlessState() };
    if (isEndless()) pinTheClock(world);
    applyToNewNight(world);
  },

  onUpdate(world, deltaSeconds) {
    if (isEndless() && world.state === 'playing') updateEndless(world, deltaSeconds);
  },

  onScalperSpawned(world, scalper) {
    applyToNewScalper(scalper);
  },

  // Endless spawns its own scalpers and never has a boss night.
  assaultSize(size) {
    return isEndless() ? 0 : size;
  },

  isBossNight(isBoss) {
    return isEndless() ? false : isBoss;
  },

  runScore(score, world, profile) {
    let base = score;
    if (isEndless()) {
      const state = world.fx.modes.endless;
      const kills = profile.totalScalpersStopped + world.scalpersStopped;
      base = kills * CONFIG.features.meta.scorePerKill + Math.round(state.seconds) * config.endless.pointsPerSecond;
    }
    return base * getScoreMultiplier();
  },

  // Meta calls this once a run is over, before it saves.
  onRunEnded(world, profile, lastRun) {
    const save = getSave();
    const previousBest = save.highScores.length > 0 ? save.highScores[0].score : 0;

    lastRun.mode = run.mode;
    lastRun.seed = run.seed;
    lastRun.mutators = run.mutators.slice();
    lastRun.newBest = lastRun.score > previousBest;

    if (isEndless()) {
      const state = world.fx.modes.endless;
      lastRun.seconds = state.seconds;
      lastRun.wave = state.wave;
      lastRun.nights = state.wave - 1;
      world.finalStats.secondsSurvived = state.seconds;
      save.stats.endlessBestSeconds = Math.max(save.stats.endlessBestSeconds, Math.floor(state.seconds));
      save.stats.endlessBestWave = Math.max(save.stats.endlessBestWave, state.wave);
    }
    if (run.mode === 'daily') lastRun.dailyRank = submitDailyResult(run.seed, lastRun);
    markDirty();
  },

  postRunScreens(world, profile) {
    const lastRun = profile.fx.meta && profile.fx.meta.lastRun;
    return lastRun ? ['modes.summary'] : [];
  },

  titleMenuItems() {
    const best = getTodaysBest();
    const save = getSave();
    const endlessBest = save.stats.endlessBestSeconds;
    const mutatorCount = getChosenMutators().length;
    return [
      { id: 'daily', label: 'DAILY CHALLENGE', value: best === null ? todayKey().slice(5) : `BEST ${best}`, run: () => beginMode('daily') },
      { id: 'endless', label: 'ENDLESS MODE', value: endlessBest ? formatDuration(endlessBest) : '', run: () => beginMode('endless') },
      { id: 'mutators', label: 'MUTATORS', value: mutatorCount ? `${mutatorCount} ON` : 'OFF', run: () => queueScreens(['modes.mutators'], 'title') },
    ];
  },

  onDrawWorld(ctx, world) {
    drawBigHeads(ctx, world);
  },

  onDrawHud(ctx, world) {
    if (!isEndless()) {
      if (run.mode === 'daily') {
        drawText(ctx, `DAILY ${todayKey().slice(5)}`, CONFIG.screen.width / 2, 4, { color: '#ffd24a', align: 'center', outlineColor: '#0d0a14' });
      }
      return;
    }
    const state = world.fx.modes.endless;
    // Cover the sunrise meter: in endless there is no sunrise to wait for.
    ctx.fillStyle = '#0c0b16';
    ctx.fillRect(4, 4, 78, 21);
    ctx.fillStyle = CONFIG.colors.hudPanel;
    ctx.fillRect(4, 4, 78, 21);
    ctx.fillStyle = CONFIG.colors.hudEdge;
    ctx.fillRect(4, 4, 78, 1);
    drawText(ctx, `WAVE ${state.wave}`, 8, 7, { color: CONFIG.colors.hudValue, bold: true });
    drawText(ctx, `${formatDuration(state.seconds)} NO SUNRISE`, 8, 17, { color: CONFIG.colors.hudLabel });

    if (state.bannerSeconds > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.bannerSeconds);
      drawText(ctx, `WAVE ${state.wave}`, CONFIG.screen.width / 2, 46, {
        color: CONFIG.colors.waveBanner, outlineColor: CONFIG.colors.inkOutline, bold: true, scale: 3, align: 'center',
      });
      drawText(ctx, state.rewardText, CONFIG.screen.width / 2, 74, {
        color: CONFIG.colors.gameOverText, outlineColor: CONFIG.colors.inkOutline, align: 'center',
      });
      ctx.restore();
    }
  },

  screens: {
    'modes.mutators': mutatorsScreen,
    'modes.summary': summaryScreen,
  },
};
