// =============================================================================
// features/events.js — night modifiers, mid-night events and the radio.
//
//   MODIFIER   a rule for the whole night (BLACK FRIDAY, BLACKOUT...). Rolled
//              when the night is built, announced on a briefing screen.
//   EVENTS     things that happen at set moments (a manager's bonus, a flank
//              rush, an ammo drop...). Scheduled when the night is built.
//   RADIO      a ticker of jokes, and the voice that announces events.
//
// Every number is in `config` below, which lands in CONFIG.features.events.
// =============================================================================

import { CONFIG } from '../config.js';
import { random, pick } from '../rng.js';
import { calculatePay, getNightlyWages } from '../shop.js';
import { GAME_STATE } from '../world.js';
import { MODIFIERS, BOSS_NIGHT_MODIFIERS } from './events-data.js';
import { briefingScreen } from './events-screen.js';
import {
  createTicker, createSchedule, announceModifier, updateNightEvents,
} from './events-mid.js';
import {
  drawDarkness, drawGlowingEyes, drawFog, drawManager, drawCrate, drawFlankWarning, drawTicker,
} from './events-art.js';

const config = {
  enabled: true,

  // Nights before this one never get a modifier (night 1 teaches the basics).
  firstModifierNight: 2,
  // Chance that a night after that has a modifier at all.
  modifierChance: 0.7,
  // Dev panel / testing: force a modifier id (e.g. 'blackout'), or null.
  forceModifier: null,

  blackFriday: { assaultScale: 1.35, speedScale: 1.2, bonusPerScalper: 1 },
  blackout: { darkness: 0.92, enemySpeed: 0.85 },
  restock: { assaultScale: 1.2 },
  bargainBin: { assaultScale: 1.25, runnerWeightScale: 6, runnerHealthScale: 0.6, shopperWeightScale: 0.7 },
  fog: { thickness: 0.8, enemySpeed: 0.8, assaultScale: 1.1 },

  // Light shown through the dark (blackout and power flickers), in pixels.
  flashlightRadius: 56,
  guardGlowRadius: 24,
  machineGlowRadius: 58,

  // Mid-night events.
  firstEventAt: 0.14,
  lastEventAt: 0.88,
  thirdEventChance: 0.4,
  managerBonusBase: 12,
  managerBonusPerDay: 4,
  managerWalkSpeed: 34,
  managerPauseSeconds: 3,
  flickerSeconds: 6,
  rushWarningSeconds: 2.5,
  rushBaseEachSide: 3,
  crateLifetimeSeconds: 16,
  crateReach: 14,
  wetFloorSeconds: 7,
  wetFloorSpeed: 0.55,

  // Radio ticker.
  typeCharsPerSecond: 38,
  holdSeconds: 3.2,
  chatterMinSeconds: 11,
  chatterMaxSeconds: 19,
};

function cfg() {
  return CONFIG.features.events;
}

// The hooks for scalar rules don't receive the world, so remember the current
// night's modifier here (set every time a night is built).
let activeModifier = null;

function rollModifier(day) {
  const settings = cfg();
  if (settings.forceModifier && MODIFIERS[settings.forceModifier]) return settings.forceModifier;
  if (day < settings.firstModifierNight) return null;
  if (random() >= settings.modifierChance) return null;

  const isBoss = day % CONFIG.boss.everyNights === 0;
  const pool = Object.keys(MODIFIERS).filter((id) => {
    if (isBoss) return BOSS_NIGHT_MODIFIERS.includes(id);
    // The stampede is all about runners, who don't appear until night 2.
    return true;
  });
  return pick(pool);
}

// Rolled once per night per career: rebuilding a night (developer panel)
// keeps the same twist instead of re-rolling it.
function modifierFor(profile, day) {
  const memory = profile.fx.events;
  memory.rolls = memory.rolls || {};
  if (!(day in memory.rolls) || cfg().forceModifier) memory.rolls[day] = rollModifier(day);
  return memory.rolls[day];
}

function currentState(world) {
  return world && world.fx ? world.fx.events : null;
}

function isInNight(world) {
  return world.state === GAME_STATE.PLAYING || world.state === GAME_STATE.PAUSED;
}

export default {
  id: 'events',
  config,

  onWorldCreate(world, profile) {
    const state = world.fx.events;
    state.modifier = modifierFor(profile, world.day);
    state.schedule = createSchedule(world.day, cfg());
    state.active = [];
    state.ticker = createTicker();
    state.nextChatterIn = 9;
    state.bonusCash = 0;
    state.briefingSeconds = 0;
    activeModifier = state.modifier;
    announceModifier(state, state.modifier);
  },

  // --- the rules of the night ------------------------------------------------

  assaultSize(size) {
    const rule = activeModifier && cfg()[activeModifier];
    return rule && rule.assaultScale ? size * rule.assaultScale : size;
  },

  spawnSpeedMultiplier(speed) {
    return activeModifier === 'blackFriday' ? speed * cfg().blackFriday.speedScale : speed;
  },

  spawnWeight(weight, type, day, world) {
    const state = currentState(world);
    if (!state || state.modifier !== 'bargainBin') return weight;
    const rule = cfg().bargainBin;
    if (type.id === 'runner') return weight * rule.runnerWeightScale;
    if (type.id === 'shopper') return weight * rule.shopperWeightScale;
    return weight;
  },

  scalperHealthMultiplier(multiplier, type, world) {
    const state = currentState(world);
    if (state && state.modifier === 'bargainBin' && type.id === 'runner') {
      return multiplier * cfg().bargainBin.runnerHealthScale;
    }
    return multiplier;
  },

  onUpdate(world, deltaSeconds) {
    const state = currentState(world);
    if (!state) return;

    // Darkness and fog make scalpers slower; applied as a ceiling so other
    // features that slow enemies still win when they slow them more.
    const rule = state.modifier && cfg()[state.modifier];
    if (rule && rule.enemySpeed) world.enemyTimeScale = Math.min(world.enemyTimeScale, rule.enemySpeed);

    updateNightEvents(world, state, deltaSeconds, cfg());
  },

  // --- pay -----------------------------------------------------------------

  payLines(world) {
    const state = currentState(world);
    if (!state) return [];
    const lines = [];

    if (state.bonusCash > 0) lines.push(['MANAGER BONUS', state.bonusCash]);

    if (state.modifier === 'blackFriday') {
      lines.push(['BLACK FRIDAY BONUS', world.scalpersStopped * cfg().blackFriday.bonusPerScalper]);
    }

    if (state.modifier === 'restock') {
      // Doubles what you earned from the night itself (wages stay as they are).
      const base = calculatePay(world.finalStats, getNightlyWages(world.profile));
      const earned = base.lines.reduce((sum, [, amount]) => sum + Math.max(0, amount), 0);
      lines.push(['RESTOCK RUMOR x2', earned]);
    }
    return lines;
  },

  // --- the briefing ----------------------------------------------------------

  preNightScreens(world) {
    const state = currentState(world);
    return state && state.modifier ? ['events.briefing'] : [];
  },

  screens: { 'events.briefing': briefingScreen },

  // --- drawing -----------------------------------------------------------------

  // The manager is drawn on the floor layer, i.e. BEFORE the wall and the crowd,
  // so he walks along the back lane behind them instead of over them.
  onDrawFloorLayer(ctx, world) {
    const state = currentState(world);
    if (!state || !isInNight(world)) return;
    for (const event of state.active) {
      if (event.type === 'manager') drawManager(ctx, event, world.elapsedSeconds);
    }
  },

  onDrawWorld(ctx, world) {
    const state = currentState(world);
    if (!state || !isInNight(world)) return;
    const settings = cfg();

    if (state.modifier === 'fog') drawFog(ctx, world, settings.fog);

    const flicker = state.active.find((event) => event.type === 'flicker');
    if (state.modifier === 'blackout') {
      drawDarkness(ctx, world, settings, settings.blackout.darkness);
      drawGlowingEyes(ctx, world);
    } else if (flicker) {
      drawDarkness(ctx, world, settings, flickerDarkness(flicker));
      drawGlowingEyes(ctx, world);
    }

    // Ammo crates are drawn above the dark: you must always be able to find them.
    for (const event of state.active) {
      if (event.type === 'ammo') drawCrate(ctx, event, world.elapsedSeconds);
    }
  },

  onDrawHud(ctx, world) {
    const state = currentState(world);
    if (!state) return;

    const rush = state.active.find((event) => event.type === 'rush');
    if (rush) drawFlankWarning(ctx, world.elapsedSeconds);

    // The ticker is a small strip under the HUD panels (see drawTicker).
    // While the boss bar is up it owns the top strip, so the ticker drops below it.
    const bossBarUp = world.boss && world.boss.health > 0;
    drawTicker(ctx, state.ticker, world.elapsedSeconds, bossBarUp ? 40 : 29);
  },
};

// Lights stutter on and off, then settle back to normal in the last moments.
function flickerDarkness(flicker) {
  const t = flicker.total - flicker.timeLeft;
  if (flicker.timeLeft < 0.8) return 0.95 * (flicker.timeLeft / 0.8) * 0.5;
  const lightsOn = Math.sin(t * 23) + Math.sin(t * 7.3) > 0.4 && t > 0.3;
  return lightsOn ? 0.15 : 0.94;
}
