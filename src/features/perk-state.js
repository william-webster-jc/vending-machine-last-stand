// =============================================================================
// features/perk-state.js — what the player owns, and how the draft is rolled.
//
// Ownership lives on the PROFILE (it lasts the whole career, across nights):
//   profile.fx.perks = { owned: { perkId: copies }, order: [perkId, ...] }
// =============================================================================

import { random, runInStream } from '../rng.js';
import { CONFIG } from '../config.js';
import { PERKS, PERK_BY_ID, RARITIES, SYNERGIES } from './perk-data.js';

export function resetPerks(profile) {
  profile.fx.perks = { owned: {}, order: [] };
}

function state(profile) {
  if (!profile.fx.perks || !profile.fx.perks.owned) resetPerks(profile);
  return profile.fx.perks;
}

// How many copies of this perk the player has (0 if none).
export function copies(profile, perkId) {
  return state(profile).owned[perkId] || 0;
}

// The perk's tunable number times copies owned. 0 copies gives 0.
export function perkValue(profile, perkId) {
  return PERK_BY_ID[perkId].value * copies(profile, perkId);
}

export function getOwnedOrder(profile) {
  return state(profile).order;
}

export function addPerk(profile, perkId) {
  const owned = state(profile);
  owned.owned[perkId] = (owned.owned[perkId] || 0) + 1;
  if (!owned.order.includes(perkId)) owned.order.push(perkId);
}

// Is this synergy fully assembled right now?
export function hasSynergy(profile, synergyId) {
  const synergy = SYNERGIES.find((s) => s.id === synergyId);
  return Boolean(synergy) && synergy.needs.every((id) => copies(profile, id) > 0);
}

// Synergies that would become active if the player took `perkId` next.
export function synergiesCompletedBy(profile, perkId) {
  return SYNERGIES.filter(
    (s) =>
      s.needs.includes(perkId) &&
      copies(profile, perkId) === 0 &&
      s.needs.every((id) => id === perkId || copies(profile, id) > 0),
  );
}

// Synergies the player could still build toward with this perk (has some, not all).
function synergyPartnersOwned(profile, perkId) {
  return SYNERGIES.some(
    (s) => s.needs.includes(perkId) && s.needs.some((id) => id !== perkId && copies(profile, id) > 0),
  );
}

function perkWeight(profile, perk) {
  const cfg = CONFIG.features.perks;
  let weight = RARITIES[perk.rarity].weight;
  if (synergiesCompletedBy(profile, perk.id).length > 0) weight *= cfg.synergyCompleteBoost;
  else if (synergyPartnersOwned(profile, perk.id)) weight *= cfg.synergyHintBoost;
  return weight;
}

// Maxed-out perks aren't offered, and neither is a recruit when the crew is full.
export function canOffer(profile, perk) {
  if (copies(profile, perk.id) >= (perk.stacks || 1)) return false;
  if (perk.id === 'recruit' && profile.hiredGuards >= CONFIG.help.maxHires) return false;
  return true;
}

// Roll `count` different perks, weighted by rarity and favouring synergies.
// Uses the seeded random() so a given seed always offers the same draft.
export function rollDraft(profile, count) {
  // Own dice stream, so the offer depends on the seed and what you own, not on how many shots you fired.
  return runInStream('draft', () => rollDraftOnStream(profile, count));
}

function rollDraftOnStream(profile, count) {
  const pool = PERKS.filter((perk) => canOffer(profile, perk));
  const picks = [];

  while (picks.length < count && pool.length > 0) {
    const weights = pool.map((perk) => perkWeight(profile, perk));
    const total = weights.reduce((sum, w) => sum + w, 0);
    let roll = random() * total;
    let index = 0;
    while (index < pool.length - 1 && roll >= weights[index]) {
      roll -= weights[index];
      index += 1;
    }
    picks.push(pool[index].id);
    pool.splice(index, 1);
  }
  return picks;
}
