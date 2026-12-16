// =============================================================================
// meta-cosmetics.js — the LOCKER: colour schemes for your guard.
//
// Each outfit is a handful of colours that replace the guard's normal ones.
// They are unlocked by achievements and by how many achievements you hold.
// Hired crew keep their own colours, so you can still pick yourself out.
// =============================================================================

import { CONFIG } from '../config.js';

export const OUTFITS = [
  { id: 'olive', name: 'OLIVE DRAB', hint: 'STANDARD ISSUE', unlock: null },
  { id: 'navy', name: 'MIDNIGHT NAVY', hint: 'SURVIVE A NIGHT', unlock: { achievement: 'night_owl' },
    colors: { guardUniform: '#3a4f8a', guardUniformDark: '#222f5c', guardVisor: '#7fd0ff', guardCap: '#161a2e' } },
  { id: 'desert', name: 'DESERT TAN', hint: 'SURVIVE NIGHT 5', unlock: { achievement: 'night_five' },
    colors: { guardUniform: '#b89a62', guardUniformDark: '#7d6638', guardVisor: '#ffd27a', guardCap: '#3b2f1c' } },
  { id: 'hazard', name: 'HAZARD ORANGE', hint: 'DEFEAT THE RESELLER', unlock: { achievement: 'boss_one' },
    colors: { guardUniform: '#e07a1f', guardUniformDark: '#a04e0c', guardVisor: '#fff1a0', guardCap: '#2a1a0c' } },
  { id: 'pink', name: 'PINK PANIC', hint: 'PLAY A DAILY CHALLENGE', unlock: { achievement: 'daily_first' },
    colors: { guardUniform: '#d95fa0', guardUniformDark: '#9a3a70', guardVisor: '#a8fff0', guardCap: '#2a1030' } },
  { id: 'chrome', name: 'CHROME DOME', hint: 'STOP 500 SCALPERS', unlock: { achievement: 'five_hundred' },
    colors: { guardUniform: '#aeb6c4', guardUniformDark: '#707889', guardVisor: '#ffffff', guardCap: '#454c5c' } },
  { id: 'gold', name: 'GOLD PLATED', hint: 'HOLD 15 ACHIEVEMENTS', unlock: { achievementCount: 15 },
    colors: { guardUniform: '#e8c040', guardUniformDark: '#a8861c', guardVisor: '#fff6c0', guardCap: '#4a3a10' } },
];

// The game's own colours, remembered the first time we change anything so
// "OLIVE DRAB" can always put them back exactly.
let originalColors = null;
const COLOR_KEYS = ['guardUniform', 'guardUniformDark', 'guardVisor', 'guardCap'];

export function getOutfit(id) {
  return OUTFITS.find((outfit) => outfit.id === id) || OUTFITS[0];
}

export function applyOutfit(id) {
  if (!originalColors) {
    originalColors = {};
    for (const key of COLOR_KEYS) originalColors[key] = CONFIG.colors[key];
  }
  const outfit = getOutfit(id);
  const source = outfit.colors || originalColors;
  for (const key of COLOR_KEYS) CONFIG.colors[key] = source[key];
}

function isEarned(outfit, save) {
  if (!outfit.unlock) return true;
  if (outfit.unlock.achievement) return Boolean(save.achievements[outfit.unlock.achievement]);
  if (outfit.unlock.achievementCount) {
    return Object.keys(save.achievements).length >= outfit.unlock.achievementCount;
  }
  return false;
}

// Add any outfits the save has now earned. Returns the ones just unlocked.
export function unlockEarnedOutfits(save) {
  const added = [];
  for (const outfit of OUTFITS) {
    if (save.cosmetics.unlocked.includes(outfit.id)) continue;
    if (!isEarned(outfit, save)) continue;
    save.cosmetics.unlocked.push(outfit.id);
    added.push(outfit);
  }
  return added;
}

export function equipOutfit(save, id) {
  if (!save.cosmetics.unlocked.includes(id)) return false;
  save.cosmetics.equipped = id;
  applyOutfit(id);
  return true;
}
