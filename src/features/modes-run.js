// =============================================================================
// modes-run.js — "what kind of run is this?"
//
// One run is one career, from the first night to losing. This file remembers
// the answer for the career in progress: which MODE it is (standard, daily,
// endless) and which MUTATORS are switched on.
//
// It is kept in one small place because several game rules (how many scalpers
// turn up, whether a boss arrives) are asked WITHOUT being handed the world,
// so they have to look the answer up from here.
// =============================================================================

import { featureConfig } from './registry.js';
import { getSave } from './meta-store.js';

export const run = { mode: 'standard', seed: null, mutators: [] };

// The title menu says "start a daily" a moment BEFORE the career (and its
// profile) exists; this holds the request across that gap.
let requestedMode = null;

export function requestMode(mode) {
  requestedMode = mode;
}

export function takeRequestedMode() {
  const mode = requestedMode || 'standard';
  requestedMode = null;
  return mode;
}

export function modesConfig() {
  return featureConfig('modes');
}

export function getMutatorDefinitions() {
  return modesConfig().mutators;
}

export function isMutatorOn(id) {
  return run.mutators.includes(id);
}

// A run with 2 mutators on earns more score than one with none.
export function getScoreMultiplier(mutatorIds = run.mutators) {
  let multiplier = 1;
  for (const definition of getMutatorDefinitions()) {
    if (mutatorIds.includes(definition.id)) multiplier += definition.scoreBonus;
  }
  return multiplier;
}

// The mutators the player has chosen to keep on, ignoring any unknown ids a
// stale save might hold.
export function getChosenMutators() {
  const known = getMutatorDefinitions().map((definition) => definition.id);
  return getSave().mutators.filter((id) => known.includes(id));
}
