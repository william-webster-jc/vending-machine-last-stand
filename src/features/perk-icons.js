// =============================================================================
// features/perk-icons.js — little pixel pictures for the perk draft cards.
//
// Eleven motifs cover all thirty perks (several perks share a picture, e.g. both
// clocks and both coin perks). Each icon is 11x11. Colours:
//   w light   g shade   y gold accent   r red accent
// The card draws them over a tile in the perk's rarity colour.
// =============================================================================

import { defineSprite, drawSprite } from '../sprites.js';

const PALETTE = { w: '#f4f0e4', g: '#8a94b4', y: '#ffd24a', r: '#ff5a5a' };

const MOTIFS = {
  bullet: [
    '.....w.....', '....www....', '...wwwww...', '...wwwww...', '...wwwww...', '...wwwww...',
    '...wwwww...', '...yyyyy...', '...yyyyy...', '...ggggg...', '...ggggg...',
  ],
  bolt: [
    '......yy...', '.....yy....', '....yyy....', '...yyyy....', '..yyyyyyy..', '.yyyyyyy...',
    '.....yyy...', '....yy.....', '...yy......', '...y.......', '..y........',
  ],
  boot: [
    '..wwww.....', '..wwww.....', '..wwww.....', '..wwww.....', '..wwww.....', '..wwwwww...',
    '..wwwwwwww.', '..wwwwwwwww', '.ggggggggg.', '.ggggggggg.', '...........',
  ],
  planks: [
    '...........', '.yyyyyyyyy.', '.ywwwwwwwy.', '.yyyyyyyyy.', '...........', '.yyyyyyyyy.',
    '.ywwwwwwwy.', '.yyyyyyyyy.', '...........', '.yyyyyyyyy.', '.yyyyyyyyy.',
  ],
  mag: [
    '...wwwww...', '...w...w...', '...wyyyw...', '...wyyyw...', '...wyyyw...', '...wyyyw...',
    '...wyyyw...', '...wyyyw...', '...wwwww...', '...ggggg...', '...........',
  ],
  cup: [
    '...........', '..w.w.w....', '...w.w.....', '.wwwwwwww..', '.wggggggww.', '.wggggggw.w',
    '.wggggggw.w', '.wggggggww.', '..wggggw...', '..wwwwww...', '...........',
  ],
  clock: [
    '...wwwww...', '..wggggww..', '.wggwgggww.', '.wggwgggwg.', '.wggwgggwg.', '.wggwwwgwg.',
    '.wgggggggg.', '.wgggggggg.', '..wgggggg..', '...wwwww...', '...........',
  ],
  dice: [
    '...........', '.wwwwwwwww.', '.wrwgggwrw.', '.wwwgrgwww.', '.wgwgggwgw.', '.wgggrgggw.',
    '.wgwgggwgw.', '.wwwgrgwww.', '.wrwgggwrw.', '.wwwwwwwww.', '...........',
  ],
  heart: [
    '...........', '..rrr.rrr..', '.rwrrrrrrr.', '.rrrrrrrrr.', '.rrrrrrrrr.', '..rrrrrrr..',
    '...rrrrr...', '....rrr....', '.....r.....', '...........', '...........',
  ],
  wave: [
    '...........', '...........', '.ww.....ww.', 'w..w...w..w', 'w..w...w..w', '....w.w....',
    '....www....', '...........', '.ww.....ww.', 'w..w...w..w', '...........',
  ],
  blast: [
    '.....y.....', '..y..y..y..', '...y.y.y...', '....yyy....', '.yyyyrrryyy', '....yyy....',
    '...y.y.y...', '..y..y..y..', '.....y.....', '...........', '...........',
  ],
  coin: [
    '...yyyyy...', '..yyyyyyy..', '.yyywwwyyy.', '.yywyyyyyy.', '.yyywwwyyy.', '.yyyyyywyy.',
    '.yyywwwyyy.', '.yyyyyyyyy.', '..yyyyyyy..', '...yyyyy...', '...........',
  ],
  crew: [
    '...........', '....www....', '...wwwww...', '...wwwww...', '....www....', '..yyyyyyy..',
    '.wyyyyyyyw.', '.wyyyyyyyw.', '..yyyyyyy..', '..yy...yy..', '..gg...gg..',
  ],
  crosshair: [
    '.....w.....', '.....w.....', '..wwwwwww..', '.ww.....ww.', '.w..r.r..w.', 'wwww.r.wwww',
    '.w..r.r..w.', '.ww.....ww.', '..wwwwwww..', '.....w.....', '.....w.....',
  ],
  skull: [
    '...........', '..wwwwwww..', '.wwwwwwwww.', '.wwwwwwwww.', '.wggwwwggw.', '.wggwwwggw.',
    '.wwwwrwwww.', '..wwwwwww..', '..wgwgwgw..', '..wwwwwww..', '...........',
  ],
  tape: [
    '...........', '..wwwwwww..', '.wwgggggww.', '.wggwwwggw.', '.wgwwwwwgw.', '.wggwwwggw.',
    '.wwgggggww.', '..wwwwwww..', '.....yyyyy.', '.....yyyyy.', '...........',
  ],
  cross: [
    '...........', '....rrr....', '....rwr....', '....rwr....', '.rrrrwrrrr.', '.rwwwwwwwr.',
    '.rrrrwrrrr.', '....rwr....', '....rwr....', '....rrr....', '...........',
  ],
};

// Which picture each perk uses.
const PERK_MOTIF = {
  hollow_points: 'bullet', piercing_rounds: 'bullet',
  quick_hands: 'bolt', hair_trigger: 'bolt',
  steel_toes: 'boot', extra_planks: 'planks',
  big_mags: 'mag', speed_loader: 'mag', coffee_run: 'cup',
  overtime: 'clock', prime_time: 'clock', bullet_time: 'clock', second_wind: 'clock',
  lucky_drops: 'dice', crit_chance: 'dice',
  night_repair: 'tape', vampiric_repair: 'heart', self_healing: 'cross',
  slow_aura: 'wave', explosive_kills: 'blast',
  bounty_hunter: 'coin', midas_round: 'coin', interest: 'coin',
  union_rep: 'crew', veteran_crew: 'crew', recruit: 'crew',
  sharpshooter: 'crosshair', executioner: 'crosshair',
  last_stand: 'skull', glass_cannon: 'skull',
};

for (const [name, rows] of Object.entries(MOTIFS)) {
  defineSprite(`perk_${name}`, { palette: PALETTE, frames: { a: rows } });
}

export function hasPerkIcon(perkId) {
  return Boolean(PERK_MOTIF[perkId]);
}

// Draws the icon centred on (centerX, topY). Returns false if the perk has none
// (the caller then falls back to its letter).
export function drawPerkIcon(ctx, perkId, centerX, topY) {
  const motif = PERK_MOTIF[perkId];
  if (!motif) return false;
  // drawSprite anchors at the bottom-centre of the art.
  drawSprite(ctx, `perk_${motif}`, 'a', Math.round(centerX), topY + 22, { scale: 2 });
  return true;
}
