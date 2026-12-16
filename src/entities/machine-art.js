// =============================================================================
// machine-art.js — what the vending machine and its booster packs look like.
//
// The cabinet is a chunky retro GLIMMERBEASTS dispenser: a glowing marquee on
// top, a lit glass front with the packs racked behind it, a control column on
// the right and a flap at the bottom. The packs ARE the stock, so every pack
// you can see is one you still have.
// =============================================================================

import { CONFIG } from '../config.js';
import { drawHealthBar } from '../pixel.js';
import { drawText } from '../font.js';
import { drawPackFront } from '../critter-art.js';

const INK = '#150d12';

export function drawMachine(ctx, machine) {
  const { x, width, height, footY } = CONFIG.machine;
  const c = CONFIG.colors;
  const top = footY - height;

  // Floor shadow first, so the cabinet sits ON the floor rather than over it.
  ctx.fillStyle = c.floorContactShadow;
  ctx.fillRect(x - 3, footY - 1, width + 7, 4);

  drawCabinet(ctx, x, top, width, height);
  drawMarquee(ctx, x, top, width);
  drawGlassAndPacks(ctx, x, top, machine);
  drawControlColumn(ctx, x, top, machine);
  drawDispenserFlap(ctx, x, top);
  drawStockBar(ctx, machine);
}

// The red body, with the light coming from the left: a bright edge down the
// left, a deep shadow down the right, and clipped corners so it isn't a brick.
function drawCabinet(ctx, x, top, width, height) {
  const c = CONFIG.colors;

  ctx.fillStyle = INK;
  ctx.fillRect(x - 1, top, width + 2, height);
  ctx.fillRect(x, top - 1, width, 1);

  ctx.fillStyle = c.machineBody;
  ctx.fillRect(x, top, width, height);

  ctx.fillStyle = '#f2685a';              // lit left edge
  ctx.fillRect(x, top + 1, 2, height - 6);
  ctx.fillStyle = c.machineDark;          // shaded right edge
  ctx.fillRect(x + width - 3, top + 1, 3, height - 2);
  ctx.fillStyle = '#a82a2c';              // darker band along the bottom
  ctx.fillRect(x, top + height - 5, width, 5);

  // Clipped top corners.
  ctx.fillStyle = INK;
  ctx.fillRect(x - 1, top - 1, 2, 2);
  ctx.fillRect(x + width - 1, top - 1, 2, 2);

  // Kick plate and feet.
  ctx.fillStyle = INK;
  ctx.fillRect(x + 2, top + height - 3, width - 4, 3);
  ctx.fillRect(x + 3, top + height, 6, 2);
  ctx.fillRect(x + width - 9, top + height, 6, 2);
}

// The lit sign. Bulbs chase around the edge so the machine reads as "open for
// business" even from across the dark store.
function drawMarquee(ctx, x, top, width) {
  const c = CONFIG.colors;
  const signX = x + 3;
  const signY = top + 2;
  const signW = width - 6;

  ctx.fillStyle = INK;
  ctx.fillRect(signX - 1, signY - 1, signW + 2, 14);
  ctx.fillStyle = '#2a2a6a';
  ctx.fillRect(signX, signY, signW, 12);
  ctx.fillStyle = '#4a3aa0';
  ctx.fillRect(signX, signY, signW, 5);

  drawText(ctx, 'GLIMMER', signX + signW / 2, signY + 3, { align: 'center', color: '#fff4a0' });

  // Little stars either side of the name.
  ctx.fillStyle = '#7affd8';
  for (const starX of [signX + 6, signX + signW - 8]) {
    ctx.fillRect(starX, signY + 4, 3, 1);
    ctx.fillRect(starX + 1, signY + 3, 1, 3);
  }

  const chase = Math.floor(Date.now() / 220) % 3;
  for (let i = 0; i < 9; i++) {
    const lit = (i + chase) % 3 === 0;
    ctx.fillStyle = lit ? '#fff4a0' : c.machineDark;
    ctx.fillRect(signX + 3 + i * 6, signY - 1, 2, 1);
    ctx.fillRect(signX + 3 + i * 6, signY + 12, 2, 1);
  }
}

function drawStockBar(ctx, machine) {
  const cfg = CONFIG.machine;
  const fraction = machine.packsRemaining / cfg.packCount;

  const barX = Math.round(cfg.x + cfg.width / 2 - cfg.stockBarWidth / 2);
  const barY = cfg.footY - cfg.height - cfg.stockBarOffsetY;

  drawHealthBar(ctx, barX, barY, cfg.stockBarWidth, cfg.stockBarHeight, fraction);
}

// The glass front: a deep-blue lit interior with chrome shelves.
function drawGlassAndPacks(ctx, x, top, machine) {
  const c = CONFIG.colors;

  const glassX = x + 4;
  const glassY = top + 16;
  const glassW = 42;
  const glassH = 58;

  ctx.fillStyle = INK;
  ctx.fillRect(glassX - 1, glassY - 1, glassW + 2, glassH + 2);
  ctx.fillStyle = c.machineGlass;
  ctx.fillRect(glassX, glassY, glassW, glassH);
  // Interior glow: lighter near the top where the strip light is.
  ctx.fillStyle = '#243a64';
  ctx.fillRect(glassX, glassY, glassW, 3);
  ctx.fillStyle = '#1c2e52';
  ctx.fillRect(glassX, glassY + 3, glassW, 4);

  drawPackRacks(ctx, glassX, glassY, glassW, glassH, machine);

  // Two shine streaks across the glass so it reads as glass, not a hole.
  ctx.fillStyle = 'rgba(160,200,255,0.30)';
  for (let i = 0; i < 20; i++) ctx.fillRect(glassX + 5 + i, glassY + glassH - 6 - i, 3, 1);
  ctx.fillStyle = 'rgba(160,200,255,0.18)';
  for (let i = 0; i < 12; i++) ctx.fillRect(glassX + 20 + i, glassY + glassH - 6 - i, 2, 1);
}

// Three columns, four rows. Only the packs still in stock get drawn, so the
// machine visibly empties from the bottom up as the crowd buys it out.
function drawPackRacks(ctx, glassX, glassY, glassW, glassH, machine) {
  const columns = 3;
  const rows = 4;
  const packW = 12;
  const packH = 12;

  const spacingX = Math.floor((glassW - columns * packW) / (columns + 1));
  const spacingY = Math.floor((glassH - rows * packH) / (rows + 1));

  let packIndex = 0;
  for (let row = 0; row < rows; row++) {
    const packTop = glassY + spacingY + row * (packH + spacingY);

    // Chrome shelf with a shadow under it.
    ctx.fillStyle = '#9aa6c0';
    ctx.fillRect(glassX + 1, packTop + packH + 1, glassW - 2, 1);
    ctx.fillStyle = '#0c1226';
    ctx.fillRect(glassX + 1, packTop + packH + 2, glassW - 2, 1);

    for (let col = 0; col < columns; col++) {
      if (packIndex < machine.packsRemaining) {
        drawPackFront(ctx, packIndex, glassX + spacingX + col * (packW + spacingX), packTop, packW, packH);
      }
      packIndex++;
    }
  }
}

// Right-hand column: a little LCD showing how many packs are left, a keypad,
// a card reader with a blinking light, and a coin slot.
function drawControlColumn(ctx, x, top, machine) {
  const c = CONFIG.colors;
  const colX = x + 49;
  const colY = top + 16;

  ctx.fillStyle = INK;
  ctx.fillRect(colX - 1, colY - 1, 13, 60);
  ctx.fillStyle = '#2a2430';
  ctx.fillRect(colX, colY, 11, 58);

  // LCD.
  ctx.fillStyle = '#12301e';
  ctx.fillRect(colX + 1, colY + 2, 9, 7);
  drawText(ctx, String(machine.packsRemaining).padStart(2, '0'), colX + 5.5, colY + 3, { align: 'center', color: '#6aff9a' });

  // Keypad: 3 x 4 little buttons.
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      ctx.fillStyle = '#d8d0b8';
      ctx.fillRect(colX + 1 + col * 3, colY + 12 + row * 4, 2, 3);
      ctx.fillStyle = '#8a8470';
      ctx.fillRect(colX + 1 + col * 3, colY + 14 + row * 4, 2, 1);
    }
  }

  // Card reader with a light that blinks when someone is buying.
  ctx.fillStyle = c.machineSlot;
  ctx.fillRect(colX + 1, colY + 30, 9, 5);
  ctx.fillStyle = Math.floor(Date.now() / 400) % 2 ? '#5fe0b0' : '#1c5a44';
  ctx.fillRect(colX + 2, colY + 31, 2, 1);
  ctx.fillStyle = '#f4f1e4';
  ctx.fillRect(colX + 2, colY + 33, 7, 1);

  // Coin slot with a bright rim.
  ctx.fillStyle = '#c8c4b4';
  ctx.fillRect(colX + 3, colY + 40, 5, 6);
  ctx.fillStyle = INK;
  ctx.fillRect(colX + 5, colY + 41, 1, 4);

  // Coin return.
  ctx.fillStyle = INK;
  ctx.fillRect(colX + 2, colY + 50, 7, 4);
  ctx.fillStyle = '#4a4458';
  ctx.fillRect(colX + 3, colY + 51, 5, 2);
}

// The pack drop flap at the bottom, with a hazard strip so it's obviously the
// place the stock leaves from.
function drawDispenserFlap(ctx, x, top) {
  const flapX = x + 4;
  const flapY = top + 77;
  const flapW = 42;

  ctx.fillStyle = INK;
  ctx.fillRect(flapX - 1, flapY - 1, flapW + 2, 10);
  ctx.fillStyle = CONFIG.colors.machineSlot;
  ctx.fillRect(flapX, flapY, flapW, 8);
  ctx.fillStyle = '#3a3448';               // the flap itself, hinged at the top
  ctx.fillRect(flapX + 2, flapY + 1, flapW - 4, 5);
  ctx.fillStyle = '#5a5470';
  ctx.fillRect(flapX + 2, flapY + 1, flapW - 4, 1);
  ctx.fillStyle = '#ffd24a';
  for (let i = 0; i < flapW - 4; i += 4) ctx.fillRect(flapX + 2 + i, flapY + 7, 2, 1);
}
