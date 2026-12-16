// =============================================================================
// features/tactics-art.js — pixel art for the tactics feature (traps and sign).
// Sprites follow the house rule: x = centre of the feet, y = the floor line.
// =============================================================================

import { defineSprite } from '../sprites.js';

defineSprite('tactics-wet-floor', {
  palette: { y: '#e8c020', Y: '#a07c10', k: '#2a2a2a', w: '#f4f0d8' },
  outline: '#0d0a14',
  frames: {
    idle: [
      '...yy...',
      '..yyyy..',
      '..ykky..',
      '.yykkyy.',
      '.yykkyy.',
      '.yyyyyy.',
      'yyykkyyy',
      'yYyyyyYy',
    ],
  },
});

defineSprite('tactics-barrel', {
  palette: { r: '#b8321f', R: '#7a1f12', g: '#6b6f78', y: '#e8c020', k: '#2a2a2a' },
  outline: '#0d0a14',
  frames: {
    idle: [
      '..gggggg..',
      '.rrrrrrrr.',
      '.rykykykr.',
      '.rrrrrrrr.',
      '.gggggggg.',
      '.rrRrrRrr.',
      '.ryyyyyyr.',
      '.rykkkkyr.',
      '.rrrrrrrr.',
      '.RRRRRRRR.',
      '.gggggggg.',
      '..RRRRRR..',
    ],
  },
});

defineSprite('tactics-tacks', {
  palette: { s: '#cfd4dc', S: '#7d838f' },
  frames: {
    idle: [
      '..s....s.....',
      '.sSs..sSs.s..',
      '.......S.sSs.',
      's...s.....S..',
      'SsSsSsSsSsSsS',
    ],
  },
});

// The big FLASH SALE sign that falls on the crowd.
defineSprite('tactics-sale-sign', {
  palette: { r: '#d02a20', R: '#7f1810', w: '#fff6c8', y: '#ffd23a', g: '#6b6f78' },
  outline: '#0d0a14',
  frames: {
    idle: [
      'RRRRRRRRRRRRRRRR',
      'rrrrrrrrrrrrrrrr',
      'rwwrwwwrwwrwwwwr',
      'rwrrwrrrwrrwrrrr',
      'rwwrwwrrwwwwwwrr',
      'rrrwwrrrwrrwrrrr',
      'rwwrwwwrwrrwwwwr',
      'rrrrrrrrrrrrrrrr',
      'ryyyyyyyyyyyyyyr',
      'rryyrrrrrrrryyrr',
      'rrrrrrrrrrrrrrrr',
      'RRRRRRRRRRRRRRRR',
      '.......gg.......',
      '.......gg.......',
    ],
  },
});
