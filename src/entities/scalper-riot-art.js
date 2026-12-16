// =============================================================================
// scalper-riot-art.js — THE RIOT BUYER: "Shield Wall Sally".
//
// Silhouette: a tall flat SLAB (a riot shield) pushed out in front of a
// shoulder-padded steel body. Prop: the see-through shield with a hazard-
// striped rim and a "LIMIT 1" sticker slapped on it. The soft spot is the one
// obviously bare thing: an angry bare head with swim goggles shoved up on the
// forehead — everything below the chin is plate, so you know where to aim.
//
// 24 wide x 43 tall. Shield on the LEFT, head right-of-centre.
// =============================================================================

import { defineSprite } from '../sprites.js';
import { stack, overlay, makeLegs, makeDeathFrames, blankRows } from './art-compose.js';

const W = 24;
const H = 43;

const palette = {
  A: '#98a2b8', a: '#5a6274', P: '#c4ccdc', K: '#343a4a',  // plate, plate shade, plate shine, dark joints
  q: '#7ac8e8', Q: '#4a90b8', G: '#e8f8ff',                // shield glass, glass edge, glare
  z: '#f2c23a', Z: '#14141c',                              // hazard stripe yellow / black
  s: '#e8aa7c', S: '#b87850', e: '#ffffff', p: '#1a1226', m: '#4a1830',
  k: '#3a2a22',                                           // hair
  o: '#ff9a3c', O: '#c06018',                             // goggles
  d: '#3a4a78', D: '#262f52', x: '#2c2c3a', y: '#6a6a80', // trousers, boots
  r: '#ff5a4a',                                           // angry visor-glow in the eyes
  n: '#2a2a3a', t: '#f4ecc8',                             // sticker ink, sticker paper
};

// The bare head: spiky hair, goggles pushed up, furious open mouth.
const head = [
  '.....kkkkkkkk...........',
  '....kkkkkkkkkk..........',
  '....kOOOOOOOOk..........',
  '....kOGOOOGOOk..........',
  '....ssssssssss..........',
  '...ssrpessrpess.........',
  '...ssssssssssSS.........',
  '...sSSmmmmmmSsS.........',
  '....ssmeemeemSs.........',
  '.....SsmmmmSS...........',
].map((row) => row.padEnd(W, '.'));

// Armoured body, 14 wide, x offset applied when assembling. Pauldrons at the
// shoulders, a breastplate with a dark cross-strap, belt, tassets.
const bodyRows = [
  'aPAAAAAAAAAAPa',
  'PPAAAAAAAAAAPP',
  'PAAAKAAAAAKAAA',
  'aAAAAKAAAKAAAa',
  '.aAPPAKAKAPPAa',
  '.aAPAAAKAAAPAa',
  '.aAAAAAAAAAAAa',
  '.aAAAAAAAAAAAa',
  '.aAPPPAAAPPPAa',
  '.aAAAAAAAAAAAa',
  '.KKKKKKKKKKKKK',
  '.aAAAAAAAAAAAa',
  '.aAPAAAAAAPAAa',
  '..aAAAAAAAAAa.',
].map((row) => row.padEnd(14, '.'));

// The shield: a tall pane with hazard rim, glare lines and a sticker.
function buildShield(heightRows) {
  const w = 10;
  let rows = Array.from({ length: heightRows }, () => 'a' + 'q'.repeat(w - 2) + 'a');
  rows[0] = 'a'.repeat(w);
  rows[heightRows - 1] = 'a'.repeat(w);
  // Hazard stripes along the bottom rim so it reads as "industrial".
  rows[heightRows - 2] = 'zZzZzZzZzZ';
  rows[heightRows - 3] = 'QQQQQQQQQQ';
  // Glare: two diagonal streaks.
  for (let i = 0; i < heightRows - 4; i++) {
    const g1 = 2 + ((i * 0.5) | 0);
    rows[1 + i] = rows[1 + i].split('').map((ch, x) => (ch === 'q' && (x === g1 || x === g1 + 1) && i % 9 < 6 ? 'G' : ch)).join('');
  }
  // A sticker slapped on, as if they bought a sign to wave at you.
  const sticker = ['tttttt', 'tnnnnt', 'tttttt', 'tnnttt', 'tttttt'];
  rows = overlay(rows, sticker, 2, Math.floor(heightRows / 2) - 2);
  return rows;
}

function assemble(shieldX, bodyX, legRows, bob) {
  const top = bob ? 1 : 0;
  let rows = blankRows(W, H);
  rows = overlay(rows, head, bodyX - 8 + 0, top);   // head built for bodyX=8 → shifts with the body
  rows = overlay(rows, bodyRows, bodyX, 10 + top);
  rows = overlay(rows, legRows, bodyX, 24 + top);
  rows = overlay(rows, buildShield(30), shieldX, 12);
  // Hand and forearm gripping the shield's inner edge.
  rows = overlay(rows, ['PPPaa', 'sssaa'], shieldX + 8, 22);
  return rows;
}

function legs(frontFoot, backFoot, liftFront, liftBack) {
  return makeLegs({
    width: 14, height: H - 24, thickness: 4, shoeLength: 5,
    hipFront: 3, hipBack: 8, footFront: frontFoot, footBack: backFoot,
    liftFront, liftBack, chars: { front: 'd', back: 'D', shoe: 'x', sole: 'y' },
  });
}

const frames = {
  walk0: assemble(2, 9, legs(1, 10, 0, 1), false),
  walk1: assemble(2, 9, legs(4, 7, 0, 2), true),
  walk2: assemble(2, 9, legs(2, 10, 1, 0), false),
  walk3: assemble(2, 9, legs(4, 7, 2, 0), true),
  // Wound up, then the shield bash: the whole slab lunges left into the wall.
  attack0: assemble(3, 10, legs(2, 10, 0, 1), false),
  attack1: assemble(0, 8, legs(4, 7, 0, 0), true),
};

defineSprite('scalper-armored', { palette, outline: '#0d0a14', frames });

const death = makeDeathFrames(frames.walk0);
defineSprite('scalper-armored-die', {
  palette, outline: '#0d0a14', frames: death,
  anchorX: Math.floor(death.hit[0].length / 2),
});
