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
// This file ships a PLACEHOLDER set so the rest of the game can be built
// against the API; the art agent replaces the designs, not the API.
// =============================================================================

import { defineSprite, drawSprite, hasSprite } from './sprites.js';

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

export const CRITTERS = [
  { id: 'blobbit',  name: 'BLOBBIT',  type: 'tide',  rarity: 1 },
  { id: 'sproutle', name: 'SPROUTLE', type: 'leaf',  rarity: 1 },
  { id: 'cindrick', name: 'CINDRICK', type: 'flame', rarity: 2 },
  { id: 'zapnub',   name: 'ZAPNUB',   type: 'spark', rarity: 2 },
  { id: 'frostik',  name: 'FROSTIK',  type: 'frost', rarity: 3 },
  { id: 'gloomp',   name: 'GLOOMP',   type: 'shade', rarity: 4 },
];

export function getCritter(id) {
  return CRITTERS.find((c) => c.id === id) || null;
}

export function getPackCritterId(index) {
  return CRITTERS[((index % CRITTERS.length) + CRITTERS.length) % CRITTERS.length].id;
}

// --- PLACEHOLDER ART: a round blob with eyes, tinted by type ------------------
for (const critter of CRITTERS) {
  const t = CRITTER_TYPES[critter.type];
  defineSprite(`critter-${critter.id}`, {
    palette: { o: '#1a1424', b: t.color, d: t.dark, l: t.light, w: '#ffffff', k: '#1a1424' },
    frames: {
      idle: [
        '..ooooo..',
        '.obbbbbo.',
        'obbllbbbo',
        'obwkbwkbo',
        'obbbbbbbo',
        'obbdddbbo',
        '.obbbbbo.',
        '..o...o..',
      ],
    },
  });
}

export function drawCritter(ctx, id, x, y, options = {}) {
  const spriteId = `critter-${id}`;
  if (!hasSprite(spriteId)) return false;
  return drawSprite(ctx, spriteId, 'idle', x, y, options);
}

// A little trading card: type-coloured frame, a window with the critter, a
// rarity row along the bottom.
export function drawCardFace(ctx, id, x, y, w, h, options = {}) {
  const critter = getCritter(id);
  const t = CRITTER_TYPES[critter ? critter.type : 'gust'];

  ctx.fillStyle = '#12101a';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = t.color;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = t.light;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 5);
  drawCritter(ctx, id, x + Math.floor(w / 2), y + h - 6, options);

  const stars = critter ? critter.rarity : 1;
  ctx.fillStyle = '#fff4a0';
  for (let i = 0; i < stars; i++) ctx.fillRect(x + 2 + i * 3, y + h - 3, 2, 2);
}

// A foil booster pack. Original layout: a crimped top, a diagonal colour split,
// the star critter, and a dark label band — NOT any real pack's design.
export function drawPackFront(ctx, index, x, y, w, h, options = {}) {
  const id = getPackCritterId(index);
  const critter = getCritter(id);
  const t = CRITTER_TYPES[critter.type];

  ctx.fillStyle = '#12101a';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#dde3ee';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = t.color;
  ctx.fillRect(x + 1, y + 3, w - 2, h - 7);
  ctx.fillStyle = t.light;
  ctx.fillRect(x + 1, y + 3, w - 2, 2);
  drawCritter(ctx, id, x + Math.floor(w / 2), y + h - 5, { scale: 1 });
  ctx.fillStyle = '#1d2440';
  ctx.fillRect(x + 1, y + h - 4, w - 2, 2);
}
