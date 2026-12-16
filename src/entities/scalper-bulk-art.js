// =============================================================================
// scalper-bulk-art.js — THE BULK BUYER: "Trolley Titan".
//
// Silhouette: the WIDEST thing on the floor — a round, hunched man in a
// beanie shoving a shopping trolley piled with a tower of booster-pack cases
// that rises higher than his head. Prop: the trolley and its tower. Slow,
// unstoppable, hilarious. Orange hoodie with a hi-vis band.
//
// 32 wide x 62 tall (matches the in-game hitbox of ~31x63). The trolley is on
// the LEFT (he's heading left), the man on the right.
// =============================================================================

import { defineSprite } from '../sprites.js';
import { stack, overlay, blankRows, makeLegs, makeDeathFrames } from './art-compose.js';

const W = 32;
const H = 62;

const palette = {
  h: '#c0522e', H: '#7a2c16', o: '#e8743c',   // hoodie, shade, light
  y: '#f2c23a', Y: '#fff08a',                 // hi-vis band + beanie trim
  s: '#e0a478', S: '#b87850', e: '#ffffff', p: '#1a1226', m: '#4a1830',
  M: '#b4bccc', N: '#6a7284', K: '#2c3040',   // trolley metal, shade, wheel
  r: '#e8505a', R: '#9c2a38',                 // pack cases...
  b: '#4aa0ee', B: '#2a64a8',
  g: '#5fd65f', G: '#2f8a3a',
  v: '#a86ae8', V: '#6a3aa8',
  f: '#fff4a0', w: '#ffffff',
  d: '#3a4a78', D: '#262f52', x: '#f4f4fa', z: '#9a9ab0',
};

// One pack case: a coloured block with a lighter top edge, a darker underside
// and a little foil label so they read as "trading cards" not "bricks".
function packCase(width, height, light, fill, dark) {
  const rows = [];
  for (let y = 0; y < height; y++) {
    let ch = fill;
    if (y === 0) ch = light;
    if (y === height - 1) ch = dark;
    rows.push(ch.repeat(width));
  }
  const labelY = Math.floor(height / 2);
  rows[labelY] = fill + 'f'.repeat(Math.max(1, width - 3)) + fill.repeat(2).slice(0, width - (width - 3) - 1);
  return rows.map((row) => row.slice(0, width).padEnd(width, fill));
}

// The tower: cases stacked with a wobble, taller on the left than the right.
function buildPile() {
  let canvas = blankRows(16, 44);
  const place = (rows, x, y) => { canvas = overlay(canvas, rows, x, y); };
  place(packCase(6, 6, 'b', 'b', 'B'), 5, 0);
  place(packCase(7, 7, 'g', 'g', 'G'), 4, 6);
  place(packCase(6, 6, 'r', 'r', 'R'), 6, 13);
  place(packCase(7, 7, 'v', 'v', 'V'), 3, 19);
  place(packCase(7, 6, 'r', 'r', 'R'), 8, 26);
  place(packCase(7, 7, 'b', 'b', 'B'), 1, 26);
  place(packCase(6, 6, 'g', 'g', 'G'), 9, 20);
  return canvas;
}

// The man. 20 wide. Beanie, tiny face, enormous hoodie belly with a hi-vis band.
// The head is hand-drawn; the belly is built from a width profile so it can be
// as tall as the hitbox needs without 34 rows of copy-paste.
const manHead = [
  '.....HHHHHHHH.......',
  '....HhhhhhhhhH......',
  '....HhhhhhhhhH......',
  '....yYyYyYyYyY......',
  '....ssssssssss......',
  '...sspessspesss.....',
  '...ssssssssssS......',
  '...sssmmmmmsssS.....',
  '....SSSSSSSSSS......',
];

function buildBelly(rowCount) {
  const rows = [];
  for (let i = 0; i < rowCount; i++) {
    // Width swells from shoulders to a big round middle, then tucks in at the hem.
    const t = i / (rowCount - 1);
    const half = 5 + Math.round(5 * Math.sin(Math.min(1, t * 0.9 + 0.12) * Math.PI));
    const left = Math.max(0, 10 - half);
    const right = Math.min(19, 9 + half);
    let row = '.'.repeat(left) + 'h'.repeat(right - left + 1);
    row = row.padEnd(20, '.').split('');
    row[right] = 'H';
    if (right - 1 >= left) row[right - 1] = 'H';
    if (i === 1 || i === 2) { row[left + 2] = 'o'; row[left + 3] = 'o'; }
    if (i >= 15 && i <= 18) row = row.map((ch) => (ch === '.' ? '.' : i === 16 ? 'Y' : 'y'));
    if (i === rowCount - 1 || i === rowCount - 2) row = row.map((ch) => (ch === 'h' ? 'H' : ch));
    rows.push(row.join(''));
  }
  // A pocket and a dangling hoodie string, so the belly isn't a blank slab.
  rows[22] = rows[22].slice(0, 5) + 'HHHHHHHHH' + rows[22].slice(14);
  rows[27] = rows[27].slice(0, 5) + 'HHHHHHHHH' + rows[27].slice(14);
  return rows;
}

const man = stack(manHead, buildBelly(34));   // 43 rows

// Trolley: wire basket, handle bar at the back, tower on top.
function buildTrolley() {
  let canvas = blankRows(18, 30);
  const basket = [
    'MMMMMMMMMMMMMMMMMM',
    'MNMNMNMNMNMNMNMNMM',
    'MNNNNNNNNNNNNNNNNM',
    'MMMMMMMMMMMMMMMMMM',
    'MNMNMNMNMNMNMNMNMM',
    'MNNNNNNNNNNNNNNNNM',
    'MMMMMMMMMMMMMMMMMM',
    '.NNNNNNNNNNNNNNNN.',
    '..NNNNNNNNNNNNNN..',
  ];
  canvas = overlay(canvas, basket, 0, 0);
  return canvas.slice(0, 9);
}

function assembleBody(grip) {
  let canvas = blankRows(W, 48);
  canvas = overlay(canvas, buildPile(), 0, 0);
  canvas = overlay(canvas, buildTrolley(), 0, 38 - 8);
  canvas = overlay(canvas, man, 12, 5);
  // Handle bar between the trolley and his hands, and the grip arm over it.
  canvas = overlay(canvas, ['MMMMM', 'NNNNN'], 15, 24 + grip);
  canvas = overlay(canvas, ['hhhhh', 'hsssh'], 13, 22 + grip);
  return canvas;
}

// Short, thick legs, set wide: braced, not strolling. The trolley wheels are
// part of the legs block so they roll along with the shuffle.
function legsFrame(frontFoot, backFoot, liftFront, liftBack) {
  const legs = makeLegs({
    width: W, height: 14, thickness: 6, shoeLength: 8,
    hipFront: 14, hipBack: 22, footFront: frontFoot, footBack: backFoot,
    liftFront, liftBack, chars: { front: 'd', back: 'D', shoe: 'x', sole: 'z' },
  });
  // Trolley wheels, always on the floor.
  return overlay(legs, ['.KK.', 'KMMK', '.KK.'], 2, 11);
}

function assemble(grip, legRows, bob) {
  const bodyRows = bob ? stack(blankRows(W, 1), assembleBody(grip).slice(0, 47)) : assembleBody(grip);
  return stack(bodyRows, legRows);
}

const frames = {
  walk0: assemble(0, legsFrame(11, 21, 0, 1), false),
  walk1: assemble(0, legsFrame(14, 17, 0, 2), true),
  walk2: assemble(0, legsFrame(12, 21, 1, 0), false),
  walk3: assemble(0, legsFrame(14, 17, 2, 0), true),
  // Shoving the trolley into the wall: the grip arm jerks forward on beat 2.
  attack0: assemble(0, legsFrame(11, 21, 0, 1), false),
  attack1: assemble(1, legsFrame(14, 17, 0, 2), true),
};

defineSprite('scalper-bulkbuyer', { palette, outline: '#0d0a14', frames });

const death = makeDeathFrames(frames.walk0);
defineSprite('scalper-bulkbuyer-die', {
  palette, outline: '#0d0a14', frames: death,
  anchorX: Math.floor(death.hit[0].length / 2),
});
