// =============================================================================
// rng.js — the game's dice.
//
// Two kinds of randomness, kept apart on purpose:
//
//   random()    GAMEPLAY dice. Seedable. Anything that changes what HAPPENS —
//               where a scalper spawns, how a shotgun spreads — uses this.
//               Seed it and the same night plays out the same way every time,
//               which is what lets the bot players run reproducible tests and
//               what makes a "daily challenge" possible.
//
//   Math.random()  COSMETIC dice. Particles, screen shake, audio jitter. These
//               must NOT draw from the seeded stream, or drawing a frame would
//               change how the night plays out.
// =============================================================================

// Turn any seed (number or text like '2026-12-15') into a starting number.
function hashSeed(seed) {
  const text = String(seed);
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

let state = hashSeed(Date.now());
let currentSeed = null;

export function setSeed(seed) {
  currentSeed = seed;
  state = hashSeed(seed);
}

export function getSeed() {
  return currentSeed;
}

// Uniform number from 0 up to (not including) 1. Same job as Math.random.
export function random() {
  // mulberry32: tiny, fast, and plenty random for a game.
  state = (state + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randomRange(low, high) {
  return low + random() * (high - low);
}

// Whole number from low to high, both included.
export function randomInt(low, high) {
  return Math.floor(randomRange(low, high + 1));
}

export function chance(probability) {
  return random() < probability;
}

export function pick(list) {
  return list[Math.floor(random() * list.length)];
}
