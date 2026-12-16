// =============================================================================
// features/perk-data.js — the catalogue of perks, rarities and synergies.
//
// This file is pure data: no game logic. Every number a perk uses is in its
// `value` so it can be retuned here without touching how perks are applied.
//
// A perk:
//   id        short unique name
//   name      shown on the card (keep it under ~14 characters, the font is wide)
//   glyph     one letter drawn on the HUD chip
//   rarity    'common' | 'uncommon' | 'rare' | 'legendary'
//   stacks    how many times it can be taken (default 1)
//   desc      two short lines for the card
//   value     the tunable number(s); `perkValue()` multiplies by stacks owned
// =============================================================================

export const RARITIES = {
  common: { label: 'COMMON', weight: 60, color: '#b8c4d8' },
  uncommon: { label: 'UNCOMMON', weight: 28, color: '#6ad06a' },
  rare: { label: 'RARE', weight: 10, color: '#5aa8ff' },
  legendary: { label: 'LEGENDARY', weight: 2.5, color: '#ffb02e' },
};

export const PERKS = [
  // --- common ----------------------------------------------------------------
  { id: 'hollow_points', name: 'HOLLOW POINTS', glyph: 'H', rarity: 'common', stacks: 3,
    desc: ['+12% DAMAGE', 'PER COPY'], value: 0.12 },
  { id: 'quick_hands', name: 'QUICK HANDS', glyph: 'Q', rarity: 'common', stacks: 3,
    desc: ['FIRE 8% FASTER', 'PER COPY'], value: 0.08 },
  { id: 'steel_toes', name: 'STEEL TOES', glyph: 'T', rarity: 'common', stacks: 3,
    desc: ['+14 MOVE SPEED', 'PER COPY'], value: 14 },
  { id: 'extra_planks', name: 'EXTRA PLANKS', glyph: 'P', rarity: 'common', stacks: 3,
    desc: ['+15% WALL HEALTH', 'PER COPY'], value: 0.15 },
  { id: 'big_mags', name: 'BIG MAGS', glyph: 'M', rarity: 'common', stacks: 3,
    desc: ['+25% MAGAZINE', 'SIZE PER COPY'], value: 0.25 },
  { id: 'speed_loader', name: 'SPEED LOADER', glyph: 'L', rarity: 'common', stacks: 3,
    desc: ['RELOAD 20% FASTER', 'PER COPY'], value: 0.2 },
  { id: 'coffee_run', name: 'COFFEE RUN', glyph: 'C', rarity: 'common', stacks: 3,
    desc: ['CREW FIRES 12%', 'FASTER PER COPY'], value: 0.12 },
  { id: 'overtime', name: 'OVERTIME', glyph: 'O', rarity: 'common', stacks: 3,
    desc: ['+15 CASH EVERY', 'NIGHT PER COPY'], value: 15 },
  { id: 'lucky_drops', name: 'LUCKY DROPS', glyph: 'D', rarity: 'common', stacks: 3,
    desc: ['KILLS DROP +$6', 'AT 10% PER COPY'], value: 0.1, cash: 6 },
  { id: 'night_repair', name: 'DUCT TAPE', glyph: 'B', rarity: 'common', stacks: 3,
    desc: ['WALL STARTS EACH', 'NIGHT +10% HEALTH'], value: 0.1 },

  // --- uncommon --------------------------------------------------------------
  { id: 'piercing_rounds', name: 'PIERCING', glyph: 'I', rarity: 'uncommon', stacks: 2,
    desc: ['BULLETS PASS', 'THROUGH +1 BODY'], value: 1 },
  { id: 'vampiric_repair', name: 'VAMPIRIC WALL', glyph: 'V', rarity: 'uncommon', stacks: 2,
    desc: ['EACH KILL HEALS', 'THE WALL +2'], value: 2 },
  { id: 'slow_aura', name: 'SLOW AURA', glyph: 'A', rarity: 'uncommon', stacks: 2,
    desc: ['SCALPERS NEAR THE', 'WALL 18% SLOWER'], value: 0.18, radius: 90 },
  { id: 'explosive_kills', name: 'EXPLOSIVE', glyph: 'E', rarity: 'uncommon', stacks: 3,
    desc: ['25% OF KILLS BLOW', 'UP NEARBY SCALPERS'], value: 0.25, radius: 34, damage: 14 },
  { id: 'crit_chance', name: 'LUCKY SHOT', glyph: 'K', rarity: 'uncommon', stacks: 3,
    desc: ['10% CHANCE TO', 'DEAL DOUBLE HIT'], value: 0.1 },
  { id: 'bounty_hunter', name: 'BOUNTY HUNTER', glyph: 'U', rarity: 'uncommon', stacks: 2,
    desc: ['ARMORED KILLS', 'PAY +$10'], value: 10 },
  { id: 'union_rep', name: 'UNION REP', glyph: 'N', rarity: 'uncommon', stacks: 2,
    desc: ['CREW WAGES', 'CUT BY 30%'], value: 0.3 },
  { id: 'sharpshooter', name: 'SHARPSHOOTER', glyph: 'S', rarity: 'uncommon', stacks: 2,
    desc: ['HEADSHOTS DEAL', '+40% EXTRA'], value: 0.4 },
  { id: 'last_stand', name: 'LAST STAND', glyph: 'W', rarity: 'uncommon', stacks: 2,
    desc: ['+35% DAMAGE WHILE', 'WALL BELOW 40%'], value: 0.35 },
  { id: 'interest', name: 'INTEREST', glyph: 'R', rarity: 'uncommon', stacks: 2,
    desc: ['+4% OF YOUR CASH', 'EVERY NIGHT'], value: 0.04 },
  { id: 'veteran_crew', name: 'VETERAN CREW', glyph: 'G', rarity: 'uncommon', stacks: 3,
    desc: ['CREW DAMAGE', '+30% PER COPY'], value: 0.3 },

  // --- rare ------------------------------------------------------------------
  { id: 'glass_cannon', name: 'GLASS CANNON', glyph: 'X', rarity: 'rare', stacks: 1,
    desc: ['+60% DAMAGE BUT', 'WALL HEALTH -35%'], value: 0.6, wallPenalty: 0.35 },
  { id: 'second_wind', name: 'SECOND WIND', glyph: 'Y', rarity: 'rare', stacks: 1,
    desc: ['A BROKEN WALL RISES', 'AT 40% ONCE A NIGHT'], value: 0.4 },
  { id: 'recruit', name: 'FREE RECRUIT', glyph: 'F', rarity: 'rare', stacks: 1,
    desc: ['A GUARD JOINS', 'YOUR CREW NOW'], value: 1 },
  { id: 'executioner', name: 'EXECUTIONER', glyph: '!', rarity: 'rare', stacks: 1,
    desc: ['HITS FINISH ANY', 'SCALPER UNDER 20%'], value: 0.2 },
  { id: 'hair_trigger', name: 'HAIR TRIGGER', glyph: 'J', rarity: 'rare', stacks: 1,
    desc: ['FIRE 30% FASTER', 'BUT -15% DAMAGE'], value: 0.3, penalty: 0.15 },
  { id: 'self_healing', name: 'SELF-HEALING', glyph: '+', rarity: 'rare', stacks: 2,
    desc: ['THE WALL REGAINS', '1 HEALTH A SECOND'], value: 1 },

  // --- legendary -------------------------------------------------------------
  { id: 'prime_time', name: 'PRIME TIME', glyph: '%', rarity: 'legendary', stacks: 1,
    desc: ['+30% DAMAGE, +20%', 'FIRE RATE AND SPEED'], value: 0.3 },
  { id: 'midas_round', name: 'MIDAS ROUND', glyph: '$', rarity: 'legendary', stacks: 1,
    desc: ['EVERY KILL PAYS', '+$3 AT SUNRISE'], value: 3 },
  { id: 'bullet_time', name: 'BULLET TIME', glyph: 'Z', rarity: 'legendary', stacks: 1,
    desc: ['ALL SCALPERS', 'WALK 15% SLOWER'], value: 0.15 },
];

// Pairs (or trios) of perks that do something extra when you own them all.
// `unlocks` is the perk id the effect hangs off; effects live in perks.js.
export const SYNERGIES = [
  { id: 'shrapnel', name: 'SHRAPNEL', needs: ['piercing_rounds', 'explosive_kills'], text: 'BLASTS HIT HARDER' },
  { id: 'bloodthirsty', name: 'BLOODTHIRSTY', needs: ['vampiric_repair', 'glass_cannon'], text: 'WALL HEALS DOUBLE' },
  { id: 'squad_goals', name: 'SQUAD GOALS', needs: ['veteran_crew', 'coffee_run'], text: 'CREW +25% DAMAGE' },
  { id: 'high_roller', name: 'HIGH ROLLER', needs: ['lucky_drops', 'crit_chance'], text: 'LUCK DOUBLES' },
  { id: 'gold_rush', name: 'GOLD RUSH', needs: ['midas_round', 'bounty_hunter'], text: 'BOUNTIES DOUBLE' },
  { id: 'killing_floor', name: 'KILLING FLOOR', needs: ['slow_aura', 'explosive_kills'], text: 'BLASTS REACH FARTHER' },
];

export const PERK_BY_ID = Object.fromEntries(PERKS.map((perk) => [perk.id, perk]));
