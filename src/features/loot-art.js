// =============================================================================
// loot-art.js — pixel art for everything a scalper can drop. All original.
// One letter = one pixel; see src/sprites.js. Feet at the bottom-centre.
// =============================================================================

import { defineSprite } from '../sprites.js';

const OUTLINE = '#0d0a14';

function card(id, palette, frames) {
  defineSprite(id, { palette, outline: OUTLINE, frames });
}

const CARD_A = [
  'ccccccc',
  'cwwwwwc',
  'cwbbbwc',
  'cwbbbwc',
  'cwwwwwc',
  'cwkkkwc',
  'cwwwwwc',
  'cwkkwwc',
  'ccccccc',
];
// Holo card: a second frame moves the glint so it shimmers.
const CARD_B = CARD_A.map((row, i) => (i === 2 ? 'cwbsbwc' : i === 3 ? 'cwbbbwc' : row));
const HOLO_A = CARD_A.map((row, i) => (i === 3 ? 'cwbbsbc' : row));

export function defineLootSprites() {
  defineSprite('loot_coin', {
    palette: { d: '#b07810', Y: '#ffd94a', w: '#fff3a0' },
    outline: OUTLINE,
    frames: {
      a: ['..ddd..', '.dYwYd.', 'dYwYYYd', 'dYYYYYd', 'dYYYYdd', '.dYYYd.', '..ddd..'],
      b: ['..ddd..', '..dYd..', '.dYwYd.', '.dYYYd.', '.dYYdd.', '..dYd..', '..ddd..'],
    },
  });

  card('loot_card_common', { c: '#8a93a6', w: '#e8ecf4', b: '#5b8fd0', k: '#9aa3b5', s: '#ffffff' }, { a: CARD_A });
  card('loot_card_rare', { c: '#e8b020', w: '#fff3d0', b: '#d04a6a', k: '#c9a050', s: '#ffffff' }, { a: CARD_A });
  card('loot_card_holo', { c: '#6fd8ff', w: '#f0e0ff', b: '#ff6ad0', k: '#b79cff', s: '#ffffff' }, { a: HOLO_A, b: CARD_B });

  defineSprite('loot_ammo', {
    palette: { o: '#2c3a20', G: '#5e7a3a', y: '#e8c53a', D: '#3f5428' },
    outline: OUTLINE,
    frames: {
      a: [
        'ooooooooo',
        'oGGGGGGGo',
        'oGyGyGyGo',
        'oGyGyGyGo',
        'oGGGGGGGo',
        'oDDDDDDDo',
        'ooooooooo',
      ],
    },
  });

  defineSprite('loot_repair', {
    palette: { h: '#8a93a6', r: '#d0403a', w: '#ffffff', d: '#7a1f1c' },
    outline: OUTLINE,
    frames: {
      a: [
        '..hhhhh..',
        '..h...h..',
        'rrrrrrrrr',
        'rrrrwrrrr',
        'rrrwwwrrr',
        'rrrrwrrrr',
        'rrrrrrrrr',
        'ddddddddd',
      ],
    },
  });

  const orb = (id, palette, icon) => defineSprite(id, {
    palette: { o: '#1a1424', ...palette },
    outline: OUTLINE,
    frames: { a: icon },
  });

  orb('loot_rapid', { a: '#e8b020', k: '#fff6b0' }, [
    '..ooooo..', '.oaaakao.', 'oaaakkaao', 'oaakkkkao', 'oaaakkaao',
    'oaakkaaao', 'oaakaaaao', '.oaaaaao.', '..ooooo..',
  ]);
  orb('loot_shield', { a: '#2a8ac0', k: '#bff0ff' }, [
    '..ooooo..', '.oaaaaao.', 'oakkkkkao', 'oakaaakao', 'oakaaakao',
    'oaakaakao', '.oaakaao.', '.oaaaaao.', '..ooooo..',
  ]);
  orb('loot_slowmo', { a: '#7a4ac0', k: '#e6d4ff' }, [
    '..ooooo..', '.oaaaaao.', 'oaaakaaao', 'oaaakaaao', 'oaaakkkao',
    'oaaaaaaao', '.oaaaaao.', '.oaaaaao.', '..ooooo..',
  ]);
}

defineLootSprites();
