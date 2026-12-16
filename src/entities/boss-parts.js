// =============================================================================
// boss-parts.js — the pieces THE RESELLER is assembled from.
//
// He's 60 wide x 88 tall, drawn centred on column 30, feet on the bottom row.
// Each function draws one part onto a Grid in letters (see boss-art.js for the
// palette). Poses (boss-sprites.js) decide which parts go where.
//
// DESIGN: a trench-coated kingpin. Huge steel shoulder plates, slicked hair,
// shades, a gold chain with a price-tag medallion, and a tower of stolen
// booster cases strapped to his back so his silhouette has a "crown". The
// chest is a steel shutter hiding a glowing cavity where he keeps the stock.
// That cavity is THE WEAK POINT: shut = dull steel slot, open = a blazing
// red-gold hole ringed with glow, with three stolen packs floating inside.
// =============================================================================

import { makeLegs } from './art-compose.js';

export const BOSS_W = 66;   // 60 of art plus a margin on the right for leaning back
export const BOSS_H = 88;
export const CX = 30;
export const ANCHOR_X = 30;

// Where the weak point sits, in sprite pixels. boss.js's hitbox puts it at
// rows 28-46, columns 19-41 of the 52-wide body, i.e. the same place here.
export const CORE = { x: 19, y: 28, w: 22, h: 19 };

function caseBlock(grid, x, y, w, h, light, fill, dark) {
  grid.rect(x, y, w, h, fill);
  grid.rect(x, y, w, 1, light);
  grid.rect(x, y + h - 1, w, 1, dark);
  grid.rect(x + 2, y + Math.floor(h / 2), w - 4, 2, 'f');
}

export function drawBackpackTower(grid, yOff) {
  grid.rect(41, 24 + yOff, 17, 24, 'X');                    // the pack frame
  caseBlock(grid, 43, 3 + yOff, 9, 8, 'b', 'b', 'B');
  caseBlock(grid, 46, 10 + yOff, 10, 8, 'n', 'n', 'N');
  caseBlock(grid, 42, 17 + yOff, 10, 8, 'r', 'r', 'R');
  caseBlock(grid, 47, 24 + yOff, 9, 8, 'v', 'v', 'V');
  caseBlock(grid, 43, 32 + yOff, 11, 8, 'b', 'b', 'B');
}

export function drawLegs(grid, frontFoot, backFoot, liftFront, liftBack, topY) {
  const legs = makeLegs({
    width: BOSS_W, height: BOSS_H - topY, thickness: 9, shoeLength: 13,
    hipFront: 20, hipBack: 31, footFront: frontFoot, footBack: backFoot,
    liftFront, liftBack, chars: { front: 'T', back: 't', shoe: 'z', sole: 'Z' },
  });
  grid.stamp(legs, 0, topY);
}

export function drawCoat(grid, yOff) {
  const top = 26 + yOff;
  const bottom = 72 + yOff;
  grid.shape(top, bottom, (y) => {
    const half = Math.round(16 + ((y - top) * 7) / (bottom - top));
    return [CX - half, CX + half];
  }, 'c');
  // Shaded back side, lit lapel edge, dark hem, belt and gold buckle.
  grid.shape(top, bottom, (y) => {
    const half = Math.round(16 + ((y - top) * 7) / (bottom - top));
    return [CX + half - 5, CX + half];
  }, 'C');
  grid.shape(top, bottom, (y) => {
    const half = Math.round(16 + ((y - top) * 7) / (bottom - top));
    return [CX - half, CX - half + 2];
  }, 'l');
  grid.rect(CX - 22, bottom - 3, 45, 4, 'C');
  grid.rect(CX - 1, 56 + yOff, 2, 16, 'C');                 // the vent in the coat
  grid.rect(14, 53 + yOff, 33, 3, 'X');
  grid.rect(27, 52 + yOff, 7, 5, 'G');
  grid.rect(29, 54 + yOff, 3, 1, 'Q');
}

export function drawPauldron(grid, cx, yOff) {
  grid.ellipse(cx, 27 + yOff, 9, 8, 'A');
  grid.ellipse(cx + 2, 30 + yOff, 7, 5, 'a');
  grid.ellipse(cx, 26 + yOff, 7, 5, 'A');
  grid.rect(cx - 5, 21 + yOff, 6, 1, 'P');
  grid.rect(cx - 6, 22 + yOff, 3, 1, 'P');
  // Gold price-tag studs along the rim: he's wearing his stock.
  for (const [dx, dy] of [[-7, 29], [-2, 34], [4, 33], [7, 28]]) {
    grid.rect(cx + dx, dy + yOff, 2, 2, 'G');
  }
}

// The weak point. state: 'shut' | 'open0' | 'open1'.
export function drawCore(grid, state, yOff) {
  const { x, y, w, h } = CORE;
  const top = y + yOff;

  if (state === 'shut') {
    grid.rect(x, top, w, h, 'a');
    grid.rect(x + 1, top + 1, w - 2, h - 2, 'A');
    // Rivets, and a dull slot with one dim warning light.
    for (const [rx, ry] of [[x + 2, top + 2], [x + w - 4, top + 2], [x + 2, top + h - 4], [x + w - 4, top + h - 4]]) {
      grid.rect(rx, ry, 2, 2, 'P');
    }
    grid.rect(x + 3, top + 7, w - 6, 5, 'a');
    grid.rect(x + 4, top + 8, w - 8, 3, 'u');
    grid.rect(x + w - 6, top + 8, 2, 3, 'D');
    return;
  }

  // Open: glow halo first (dithered so it reads as light, not as paint), then
  // a gold-rimmed cavity burning red with a white-hot centre.
  const pulse = state === 'open0' ? 0 : 1;
  for (let j = -4; j < h + 4; j++) {
    for (let i = -5; i < w + 5; i++) {
      const edge = i < 0 || j < 0 || i >= w || j >= h;
      if (edge && (i + j + pulse) % 2 === 0) grid.set(x + i, top + j, 'y');
    }
  }
  grid.rect(x - 1, top - 1, w + 2, h + 2, 'G');
  grid.rect(x, top, w, h, 'a');
  grid.rect(x + 1, top + 1, w - 2, h - 2, 'o');
  grid.ellipse(x + w / 2, top + h / 2, 8 + pulse, 6 + pulse, 'y');
  grid.ellipse(x + w / 2, top + h / 2, 4, 3, 'w');
  // The stolen stock, bobbing inside.
  const bob = pulse;
  grid.rect(x + 3, top + 3 + bob, 3, 4, 'b');
  grid.rect(x + w - 6, top + 4 - bob, 3, 4, 'n');
  grid.rect(x + 8, top + h - 6 + bob, 3, 4, 'r');
}

// pose: 'up' normal, 'down' dizzy and slumped (staggered).
export function drawHead(grid, pose, yOff) {
  const down = pose === 'down';
  const hx = down ? CX - 6 : CX - 1;
  const hy = (down ? 12 : 2) + yOff;

  // Popped collar and gold chain with a price-tag medallion.
  grid.rect(hx - 9, hy + 17, 19, 6, 'l');
  grid.rect(hx - 8, hy + 20, 17, 1, 'G');
  grid.rect(hx - 2, hy + 21, 5, 5, 'w');
  grid.rect(hx - 1, hy + 22, 3, 1, 'r');
  grid.rect(hx - 1, hy + 24, 3, 1, 'r');

  grid.ellipse(hx, hy + 9, 9, 10, 's');
  grid.rect(hx + 5, hy + 11, 4, 8, 'S');                    // shaded jaw
  grid.ellipse(hx + 1, hy + 2, 9, 4, 'k');                      // slicked hair
  grid.rect(hx + 5, hy + 3, 5, 7, 'k');
  grid.rect(hx - 10, hy + 9, 2, 3, 's');                    // nose poking left
  grid.rect(hx - 11, hy + 11, 2, 2, 'S');

  if (down) {
    // Dizzy: shades knocked crooked, X-ed out eyes, tongue out.
    grid.rect(hx - 8, hy + 8, 6, 5, 'e');
    grid.rect(hx + 1, hy + 8, 6, 5, 'e');
    for (const ex of [hx - 7, hx + 2]) {
      grid.line(ex, hy + 8, ex + 4, hy + 12, 1, 'k');
      grid.line(ex + 4, hy + 8, ex, hy + 12, 1, 'k');
    }
    grid.rect(hx - 6, hy + 15, 8, 2, 'm');
    grid.rect(hx - 3, hy + 17, 3, 2, 'o');
    return;
  }
  // Sunglasses with a glint, and a self-satisfied smirk with one gold tooth.
  grid.rect(hx - 8, hy + 8, 6, 4, 'k');                      // two lenses with a bridge
  grid.rect(hx - 2, hy + 8, 3, 1, 'k');
  grid.rect(hx + 1, hy + 8, 6, 4, 'k');
  grid.rect(hx - 7, hy + 8, 2, 1, 'i');
  grid.rect(hx - 6, hy + 9, 1, 1, 'i');
  grid.rect(hx + 2, hy + 8, 2, 1, 'i');
  grid.rect(hx - 6, hy + 15, 9, 1, 'm');
  grid.rect(hx - 6, hy + 14, 1, 1, 'm');
  grid.rect(hx - 4, hy + 16, 2, 1, 'G');
}

// An arm: shoulder -> elbow -> glove, each a fat line, with a gold cuff.
export function drawArm(grid, from, elbow, hand, glove = 'K') {
  grid.line(from[0], from[1], elbow[0], elbow[1], 7, 'c');
  grid.line(elbow[0], elbow[1], hand[0], hand[1], 6, 'c');
  grid.line(elbow[0] + 1, elbow[1] + 1, hand[0] + 1, hand[1], 2, 'C');
  grid.ellipse(hand[0], hand[1], 4, 4, glove);
  grid.rect(hand[0] - 2, hand[1] - 2, 2, 1, 'l');
}

// The briefcase: leather, brass corners, a latch. It is overflowing with cards.
export function drawCase(grid, x, y, open) {
  grid.rect(x, y, 15, 17, 'X');
  grid.rect(x + 1, y + 1, 13, 15, 'x');
  grid.rect(x, y, 15, 1, 'G');
  grid.rect(x, y + 16, 15, 1, 'G');
  grid.rect(x + 6, y + 8, 3, 3, 'G');
  grid.rect(x + 5, y - 3, 5, 3, 'X');                       // handle
  if (open) {
    grid.rect(x + 1, y - 4, 4, 4, 'r');
    grid.rect(x + 6, y - 6, 4, 5, 'y');
    grid.rect(x + 10, y - 4, 4, 4, 'b');
  }
}
