// botrng.mjs — the BOT's own dice, kept completely apart from the game's.
//
// WHY: the game's seeded random() decides where scalpers spawn. If a bot drew
// from the same stream, a noob's wobbly aim would change which scalpers show
// up, and "same seed, same night" would stop meaning anything. So bots roll
// their own.

export function createBotRng(seed) {
  let state = (Number(seed) * 2654435761 + 12345) >>> 0;

  function next() {
    // mulberry32 again — tiny and good enough for jittering a mouse.
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    // Bell-curve-ish number around 0 (sum of uniforms), scaled by `sigma`.
    wobble(sigma) {
      return (next() + next() + next() + next() - 2) * 1.7 * sigma;
    },
    chance: (p) => next() < p,
    pick: (list) => list[Math.floor(next() * list.length)],
  };
}
