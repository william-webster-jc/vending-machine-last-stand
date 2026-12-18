// policy.mjs — how the human-like bots SPEND and CHOOSE: shop order and perk
// drafting. Plain data plus two tiny scoring functions. Tuned to look like a
// thoughtful player, not an optimiser.
import { PERK_BY_ID, SYNERGIES } from '../../src/features/perk-data.js';
import { copies } from '../../src/features/perk-state.js';

// Shop wish lists. The same id twice means "the 2nd level comes later".
// 'repair' is always first: damage carries over between nights.
export const HUMAN_SHOP = {
  human: ['repair', 'damage', 'firerate', 'weapon:shotgun', 'reinforce', 'tech:turret', 'damage', 'tactics:wet',
    'weapon:railgun', 'firerate', 'tech:drone', 'weapon:grenades', 'tactics:barrel', 'reinforce', 'ammobelt',
    'weapon:uzi', 'tactics:tacks', 'boots', 'tech:mines', 'hire'],
  expert: ['repair', 'damage', 'firerate', 'weapon:shotgun', 'damage', 'tech:turret', 'reinforce', 'firerate',
    'weapon:railgun', 'tactics:barrel', 'tech:drone', 'weapon:grenades', 'reinforce', 'tactics:tacks', 'hire',
    'ammobelt', 'tactics:wet', 'tech:mines', 'weapon:uzi', 'boots'],
};

// How good a sensible player thinks each perk is (0-10). Hand-judged from the
// card text, NOT from simulation results, so the ablation runs can show where
// player intuition and reality disagree.
const PERK_SENSE = {
  prime_time: 10, bullet_time: 8, hollow_points: 8, quick_hands: 7, explosive_kills: 7, self_healing: 7,
  second_wind: 7, extra_planks: 6, piercing_rounds: 6, slow_aura: 6, recruit: 6, midas_round: 6,
  hair_trigger: 5, vampiric_repair: 5, crit_chance: 5, executioner: 5, overtime: 5, glass_cannon: 4,
  night_repair: 4, big_mags: 4, speed_loader: 4, sharpshooter: 4, interest: 4, steel_toes: 3,
  lucky_drops: 3, bounty_hunter: 3, last_stand: 3, coffee_run: 3, veteran_crew: 3, union_rep: 2,
};

// Pick which of the offered perk ids to take. `noise` > 0 makes it a person who
// goes partly by gut; the bot's own dice keep it deterministic.
export function chooseDraftPerk(choices, profile, skill, rng) {
  let bestIndex = 0;
  let bestScore = -Infinity;
  choices.forEach((id, index) => {
    const perk = PERK_BY_ID[id];
    let score = PERK_SENSE[id] ?? 3;
    if (id === 'coffee_run' || id === 'veteran_crew' || id === 'union_rep') score += 1.5 * profile.hiredGuards;
    if (id === 'sharpshooter' && skill.headAim === 'always') score += 2;
    score -= copies(profile, id) * 1.5;                    // diminishing returns on a stack
    for (const synergy of SYNERGIES) {                     // finishing a combo is exciting
      if (synergy.needs.includes(id) && synergy.needs.every((n) => n === id || copies(profile, n) > 0)) score += 3;
    }
    if (skill.perkPolicy === 'human') score += rng.wobble(1.4) + (perk.rarity === 'legendary' ? 1 : 0);
    if (score > bestScore) { bestScore = score; bestIndex = index; }
  });
  return bestIndex;
}
