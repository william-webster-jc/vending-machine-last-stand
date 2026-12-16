// =============================================================================
// critter-art.js — the collectible creatures on the trading cards.
//
// The scalpers are after the CARDS in the vending machine. Each pack holds
// cards of original monster-collector creatures — round, expressive, elemental
// — in the spirit of the genre, but every design here is OUR OWN.
//
// HOUSE RULES FOR THIS FILE (these matter, please keep them):
//   * No real franchise characters, names, silhouettes or signature colour
//     combinations. Genre conventions (cute round creatures, elemental types,
//     foil cards, rarity stars) are fair game; specific characters are not.
//   * No red-and-white capture ball, no lightning-tailed yellow rodent, no
//     "Pocket Monsters"-style naming, and no copying any real pack's layout.
//   * The in-universe brand is GLIMMERBEASTS.
//
// THE PUBLIC API (other files code against this; keep the signatures stable):
//   CRITTER_TYPES            { typeId: { name, color, dark, light } }
//   CRITTERS                 [{ id, name, type, rarity }]  rarity 1..4 (4 = rare)
//   getCritter(id)
//   drawCritter(ctx, id, x, y, options)         feet at (x, y). options: flip, scale, flash
//   drawCardFace(ctx, id, x, y, w, h, options)  a full little card, top-left at (x, y)
//   drawPackFront(ctx, index, x, y, w, h, options)  a foil pack, top-left at (x, y);
//                                                   `index` picks which critter stars on it
//   getPackCritterId(index)  which critter a given pack shows
//
// DESIGN DIRECTION — GO WILD. Nobody has specified these creatures, on purpose.
// Invent them. Make them strange, funny, unsettling-cute, over-the-top: a
// stack of three stacked mushroom caps with one big eye, a flaming pigeon in a
// tiny suit, a jellyfish made of old receipts. Mix animals, objects, food and
// mall-life. Odd proportions, big heads, tiny limbs, expressive faces. Aim for
// "I could not tell you exactly what it is, but I want one." Add as many
// creatures as you like (target 24+), each with its own idea, not a recolour.
//
// The designs themselves live in critter-designs-a.js and critter-designs-b.js
// (28 creatures). This file turns them into sprites, and draws cards and packs.
// =============================================================================

import { defineSprite, drawSprite, hasSprite } from './sprites.js';
import { DESIGNS_A } from './critter-designs-a.js';
import { DESIGNS_B } from './critter-designs-b.js';

export const CRITTER_TYPES = {
  flame:  { name: 'FLAME',  color: '#ef6a3a', dark: '#9a3220', light: '#ffc27a' },
  leaf:   { name: 'LEAF',   color: '#5fbf4e', dark: '#2f7a30', light: '#c4f08a' },
  tide:   { name: 'TIDE',   color: '#4a9be0', dark: '#265a9a', light: '#a8dcff' },
  spark:  { name: 'SPARK',  color: '#f0d23a', dark: '#a8861c', light: '#fff4a0' },
  frost:  { name: 'FROST',  color: '#8ad8e8', dark: '#4a98b0', light: '#e4faff' },
  shade:  { name: 'SHADE',  color: '#8a5fc8', dark: '#4a2f7a', light: '#cfa8f5' },
  stone:  { name: 'STONE',  color: '#a89070', dark: '#6a5640', light: '#dccaa8' },
  gust:   { name: 'GUST',   color: '#b8c8e0', dark: '#7a8aa8', light: '#f0f6ff' },
};

const INK = '#1a1424';
const DESIGNS = [...DESIGNS_A, ...DESIGNS_B];

export const CRITTERS = DESIGNS.map(({ id, name, type, rarity, note }) => ({ id, name, type, rarity, note }));

export function getCritter(id) {
  return CRITTERS.find((c) => c.id === id) || null;
}

// Which critter a given pack shows. Stepping by 5 (which shares no factor with
// 28) spreads neighbouring packs across different types, so a full machine
// looks like a mixed set rather than a row of identical wrappers.
export function getPackCritterId(index) {
  const n = CRITTERS.length;
  return CRITTERS[(((index * 5) % n) + n) % n].id;
}

// --- Building sprites from the designs ----------------------------------------

// Pad short rows with clear pixels so one typo can't break a whole creature.
function squareUp(rows) {
  const width = Math.max(...rows.map((row) => row.length));
  return rows.map((row) => row.padEnd(width, '.'));
}

// A half-size copy for tiny places (the packs behind the machine glass). Each
// 2x2 block becomes one pixel: pupils win so faces survive, otherwise the most
// common colour wins.
function shrinkHalf(rows) {
  const padded = rows.length % 2 ? [...rows, '.'.repeat(rows[0].length)] : rows;
  const out = [];
  for (let y = 0; y < padded.length; y += 2) {
    let line = '';
    for (let x = 0; x < padded[0].length; x += 2) {
      const block = [padded[y][x], padded[y][x + 1], padded[y + 1][x], padded[y + 1][x + 1]]
        .map((ch) => ch || '.');
      const solid = block.filter((ch) => ch !== '.');
      if (solid.length < 2) { line += '.'; continue; }
      if (solid.includes('k')) { line += 'k'; continue; }
      const counts = {};
      for (const ch of solid) counts[ch] = (counts[ch] || 0) + 1;
      line += Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    }
    out.push(line);
  }
  return out;
}

for (const design of DESIGNS) {
  const t = CRITTER_TYPES[design.type];
  const palette = { b: t.color, d: t.dark, l: t.light, w: '#ffffff', k: INK, ...design.colors };
  const rows = squareUp(design.rows);
  defineSprite(`critter-${design.id}`, { palette, outline: INK, frames: { idle: rows } });
  defineSprite(`critter-mini-${design.id}`, { palette, outline: INK, frames: { idle: shrinkHalf(rows) } });
}

// --- Drawing ------------------------------------------------------------------

// options: flip, scale, flash, mini (use the half-size art), bob (seconds; makes
// it hop gently so a creature on screen feels alive)
export function drawCritter(ctx, id, x, y, options = {}) {
  const spriteId = options.mini ? `critter-mini-${id}` : `critter-${id}`;
  if (!hasSprite(spriteId)) return false;
  const lift = options.bob === undefined ? 0 : Math.round(Math.abs(Math.sin(options.bob * 4)) * 2);
  return drawSprite(ctx, spriteId, 'idle', x, y - lift, options);
}

function drawStar(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y - 1, 1, 3);
  ctx.fillRect(x - 1, y, 3, 1);
}

// Each type gets its own backdrop pattern so cards read by type at a glance.
function drawTypeBackdrop(ctx, type, x, y, w, h) {
  const t = CRITTER_TYPES[type];
  ctx.fillStyle = t.light;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = t.color;
  if (type === 'flame') for (let i = 0; i < w; i += 4) ctx.fillRect(x + i, y + h - 3 - (i % 8) / 2, 2, 6);
  else if (type === 'leaf') for (let i = 0; i < h; i += 4) ctx.fillRect(x + (i % 8 ? 1 : 3), y + i, 3, 1);
  else if (type === 'tide') for (let i = 2; i < h; i += 4) for (let j = (i % 8) / 2; j < w; j += 6) ctx.fillRect(x + j, y + i, 3, 1);
  else if (type === 'spark') for (let i = 0; i < w; i += 5) ctx.fillRect(x + i, y + ((i * 3) % h), 2, 2);
  else if (type === 'frost') for (let i = 3; i < w; i += 7) drawStar(ctx, x + i, y + 3 + ((i * 5) % Math.max(4, h - 6)), '#ffffff');
  else if (type === 'shade') for (let i = 0; i < h; i += 3) ctx.fillRect(x, y + i, w, 1);
  else if (type === 'stone') for (let i = 0; i < w; i += 6) ctx.fillRect(x + i, y + h - 2 - (i % 4), 3, 2);
  else for (let i = 1; i < h; i += 5) ctx.fillRect(x + (i % 10), y + i, w - 4, 1);
}

// A trading card: ink border, a type-coloured frame, a patterned window with
// the creature in it, a name strip, and rarity stars (rare cards get foil).
// options: time (seconds; drives the foil shimmer and the bob), flash.
export function drawCardFace(ctx, id, x, y, w, h, options = {}) {
  const critter = getCritter(id);
  const t = CRITTER_TYPES[critter ? critter.type : 'gust'];
  const rarity = critter ? critter.rarity : 1;
  const time = options.time || 0;

  ctx.fillStyle = INK;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = rarity === 4 ? '#f6d860' : t.color;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = t.dark;
  ctx.fillRect(x, y + h - 1, w, 1);

  const windowX = x + 2;
  const windowY = y + 2;
  const windowW = w - 4;
  const windowH = h - 9;
  drawTypeBackdrop(ctx, critter ? critter.type : 'gust', windowX, windowY, windowW, windowH);

  // Fit the creature to the window: whole-number scale, or the mini art when tight.
  const fitScale = Math.floor(Math.min(windowW / 18, windowH / 18));
  const useMini = fitScale < 1;
  const artSize = useMini ? 10 : 18 * fitScale;
  const baseY = windowY + windowH - Math.floor((windowH - artSize) / 2) - 1;
  ctx.save();
  ctx.beginPath();
  ctx.rect(windowX, windowY, windowW, windowH);
  ctx.clip();
  drawCritter(ctx, id, windowX + Math.floor(windowW / 2), baseY, {
    ...options, mini: useMini, scale: useMini ? 1 : fitScale,
  });
  ctx.restore();

  ctx.fillStyle = INK;
  ctx.fillRect(windowX - 1, windowY + windowH, windowW + 2, 1);

  // Rarity stars along the name strip.
  for (let i = 0; i < rarity; i++) drawStar(ctx, x + 3 + i * 4, y + h - 4, '#fff4a0');

  // Foil: a diagonal glint that sweeps across rare cards.
  if (rarity >= 3) {
    const sweep = Math.floor(((time * 14) % (w + h)) - h);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let row = 0; row < windowH; row += 2) {
      const gx = windowX + sweep + (windowH - row);
      if (gx >= windowX && gx < windowX + windowW) ctx.fillRect(gx, windowY + row, 2, 2);
    }
  }
}

// A foil booster pack. Original layout: crimped zig-zag ends, a diagonal colour
// split, the star creature on a spotlight, and a GLIMMERBEASTS band. It is NOT
// any real pack's design.
export function drawPackFront(ctx, index, x, y, w, h, options = {}) {
  const id = getPackCritterId(index);
  const critter = getCritter(id);
  const t = CRITTER_TYPES[critter.type];

  ctx.fillStyle = INK;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  // Foil body: two-tone diagonal split.
  ctx.fillStyle = t.dark;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = t.color;
  for (let row = 0; row < h; row++) {
    const edge = Math.max(0, Math.min(w, w - Math.floor(row * w / h) + Math.floor(w / 3)));
    ctx.fillRect(x, y + row, edge, 1);
  }
  // Crimped ends: alternate pixels, like a heat-sealed wrapper.
  ctx.fillStyle = '#e8ecf5';
  for (let i = 0; i < w; i += 2) {
    ctx.fillRect(x + i, y, 1, 1);
    ctx.fillRect(x + i + 1, y + h - 1, 1, 1);
  }
  // Spotlight behind the creature.
  const spotY = y + 2;
  const spotH = h - 6;
  ctx.fillStyle = t.light;
  ctx.fillRect(x + 1, spotY, w - 2, spotH);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 2, spotY + 1, 1, 1);
  if (w >= 13) ctx.fillRect(x + w - 3, spotY + 2, 1, 1);

  const small = w < 16;
  const scale = small ? 1 : Math.max(1, Math.floor((w - 2) / 18));
  drawCritter(ctx, id, x + Math.floor(w / 2), spotY + spotH, { mini: small, scale, ...options });

  // Title band, and a rarity pip for rare packs.
  ctx.fillStyle = INK;
  ctx.fillRect(x, y + h - 4, w, 3);
  ctx.fillStyle = critter.rarity === 4 ? '#ffd24a' : '#e8ecf5';
  ctx.fillRect(x + 1, y + h - 3, w - 2, 1);
}
