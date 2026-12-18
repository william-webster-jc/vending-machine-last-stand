// =============================================================================
// registry.js — how features plug into the game.
//
// A FEATURE is one self-contained slice of the game (loot drops, perks, night
// events...). It lives in its own file, exports a plain object, and is listed
// in features/index.js. The core game never imports a feature directly; it just
// announces what is happening ("a scalper died", "the night ended") and every
// feature that cares gets to react.
//
// That is what lets a dozen things be built at the same time without anyone
// editing the same lines of the same files.
//
// FOUR KINDS OF HOOK
//   runHook     "this happened" — every feature that has the hook runs.
//   collectHook "give me your items" — results from all features are joined.
//   reduceHook  "adjust this number" — each feature may change it in turn.
//   firstHook   "can anyone handle this?" — the first feature to answer wins.
//
// SAFETY: every call is wrapped. If a feature throws, the error is recorded in
// `featureErrors` and the game carries on without it. The bot players read that
// list, so a failure is never silent — it just never takes the whole game down.
// =============================================================================

import { CONFIG } from '../config.js';
import { FEATURES } from './index.js';

export const featureErrors = [];
const MAX_RECORDED_ERRORS = 500;
const alreadyLogged = new Set();

// Each feature may ship default settings in `config`. They land in
// CONFIG.features[<id>] so every tunable number still lives under CONFIG.
//
// This happens the first time anything asks for the feature list, NOT when this
// file loads. Features import this file, and this file imports the feature
// list, so doing it at load time only worked if the "right" file happened to be
// loaded first (a circular import). Doing it lazily works from any starting file.
CONFIG.features = CONFIG.features || {};
let configsMerged = false;

function mergeFeatureConfigs() {
  if (configsMerged) return;
  configsMerged = true;
  for (const feature of FEATURES) {
    if (feature.config) {
      CONFIG.features[feature.id] = {
        ...JSON.parse(JSON.stringify(feature.config)),
        ...(CONFIG.features[feature.id] || {}),
      };
    }
  }
}

export function getFeatures() {
  mergeFeatureConfigs();
  return FEATURES;
}

export function featureConfig(id) {
  mergeFeatureConfigs();
  return CONFIG.features[id];
}

// Switch a feature off (or on) at runtime. Used by the bot players to measure
// what a feature actually contributes, and by the developer panel.
export function setFeatureEnabled(id, enabled) {
  CONFIG.features[id] = CONFIG.features[id] || {};
  CONFIG.features[id].enabled = enabled;
}

function isActive(feature) {
  if (feature.enabled === false) return false;
  const cfg = CONFIG.features[feature.id];
  return !(cfg && cfg.enabled === false);
}

function call(feature, hookName, args) {
  try {
    return feature[hookName](...args);
  } catch (error) {
    // Capped: a hook that throws every frame must not grow this list forever.
    if (featureErrors.length < MAX_RECORDED_ERRORS) featureErrors.push({
      feature: feature.id,
      hook: hookName,
      message: String(error && error.message),
      stack: String(error && error.stack).split('\n').slice(0, 4).join(' | '),
    });
    const key = `${feature.id}:${hookName}`;
    if (!alreadyLogged.has(key)) {
      alreadyLogged.add(key);
      console.error(`[feature:${feature.id}] ${hookName} threw:`, error);
    }
    return undefined;
  }
}

function eachWithHook(hookName) {
  return getFeatures().filter((f) => typeof f[hookName] === 'function' && isActive(f));
}

// "This happened." Returns nothing.
export function runHook(hookName, ...args) {
  for (const feature of eachWithHook(hookName)) call(feature, hookName, args);
}

// "Give me your items." Each feature returns an array (or nothing); the
// arrays are joined in feature order.
export function collectHook(hookName, ...args) {
  const out = [];
  for (const feature of eachWithHook(hookName)) {
    const result = call(feature, hookName, args);
    if (Array.isArray(result)) out.push(...result);
    else if (result !== undefined && result !== null) out.push(result);
  }
  return out;
}

// "Adjust this value." Each feature gets the running value first, then any
// extra arguments, and returns the new value (or nothing to leave it alone).
export function reduceHook(hookName, value, ...args) {
  let current = value;
  for (const feature of eachWithHook(hookName)) {
    const result = call(feature, hookName, [current, ...args]);
    if (result !== undefined) current = result;
  }
  return current;
}

// "Can anyone handle this?" First feature to return something other than
// undefined wins.
export function firstHook(hookName, ...args) {
  for (const feature of eachWithHook(hookName)) {
    const result = call(feature, hookName, args);
    if (result !== undefined) return result;
  }
  return undefined;
}

// Features can own whole full-screen screens (a perk draft, a night briefing).
// A screen is { update(world, profile, dt), draw(ctx, world) } registered under
// an id like 'perks.draft'. The game enters it with enterScreen('perks.draft').
export function getScreen(screenId) {
  for (const feature of getFeatures()) {
    if (feature.screens && feature.screens[screenId] && isActive(feature)) {
      return feature.screens[screenId];
    }
  }
  return null;
}

// Every feature gets its own scratch space on the world (cleared each night)
// and on the profile (kept for the whole career). Features read and write
// world.fx[<id>] and profile.fx[<id>] rather than adding fields to the core.
export function prepareScratch(target) {
  target.fx = {};
  for (const feature of getFeatures()) target.fx[feature.id] = {};
}
