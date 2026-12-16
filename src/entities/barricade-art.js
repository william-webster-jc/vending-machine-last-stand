// =============================================================================
// barricade-art.js — what the barricade looks like.
//
// It's built from what a store has lying around: stacked wooden pallets held
// between two steel uprights, with yellow-and-black hazard tape slapped across.
// Damage reads in three stages — hole opens in the middle, tape tears, then a
// hazard light starts flashing — so you can judge the wall without the bar.
// =============================================================================

import { CONFIG } from '../config.js';
import { drawHealthBar } from '../pixel.js';

const INK = '#1a120c';

export function drawBarricade(ctx, barricade) {
  const { x, width, topY, bottomY, plankHeight } = CONFIG.barricade;
  const c = CONFIG.colors;

  if (barricade.isBroken) {
    drawRubble(ctx);
    return;
  }

  const healthFraction = barricade.health / barricade.maxHealth;

  // Dark backing so smashed-out gaps read as shadow, not see-through nothing.
  ctx.fillStyle = INK;
  ctx.fillRect(x - 1, topY, width + 2, bottomY - topY);

  drawPallets(ctx, healthFraction, x, width, topY, bottomY, plankHeight);
  drawHazardTape(ctx, healthFraction, x, width, topY, bottomY);
  drawSteelUprights(ctx, healthFraction, x, width, topY, bottomY);
  if (healthFraction < 0.34) drawWarningLight(ctx, x, width, topY);

  ctx.fillStyle = c.floorContactShadow;
  ctx.fillRect(x - 4, bottomY, width + 8, 3);

  drawBarricadeHealthBar(ctx, barricade);
}

// Each "plank row" is one side-on pallet: a top deck board, three wooden blocks
// you can see daylight between, and a bottom deck board. Rows go missing from
// the MIDDLE outward — that's where the scalpers hit — so a hole opens and
// widens as health drops.
function drawPallets(ctx, healthFraction, x, width, topY, bottomY, rowHeight) {
  const c = CONFIG.colors;
  const rowCount = Math.ceil((bottomY - topY) / rowHeight);
  const middle = (rowCount - 1) / 2;
  const holeRadius = (1 - healthFraction) * (rowCount / 2);

  for (let row = 0; row < rowCount; row++) {
    const y = topY + row * rowHeight;
    const height = Math.min(rowHeight - 1, bottomY - y);
    if (height <= 0) break;

    const distance = Math.abs(row - middle);
    if (distance < holeRadius) continue;

    // Alternate rows shift slightly, like pallets stacked in a hurry.
    const shift = [0, 1, -1, 0, 1][row % 5];
    const left = x + shift + 2;
    const innerWidth = width - 4;
    const light = row % 2 === 0 ? c.barricadeWoodLight : c.barricadeWood;

    // Top and bottom deck boards.
    ctx.fillStyle = light;
    ctx.fillRect(left, y, innerWidth, 2);
    ctx.fillStyle = c.barricadeWoodDark;
    ctx.fillRect(left, y + 2, innerWidth, 1);
    ctx.fillStyle = c.barricadeWood;
    ctx.fillRect(left, y + height - 2, innerWidth, 2);

    // Three blocks between them, with shadow showing in the gaps.
    ctx.fillStyle = c.barricadeWood;
    for (const blockX of [0, Math.floor(innerWidth / 2) - 2, innerWidth - 4]) {
      ctx.fillRect(left + blockX, y + 3, 4, height - 5);
      ctx.fillStyle = c.barricadeWoodDark;
      ctx.fillRect(left + blockX + 3, y + 3, 1, height - 5);
      ctx.fillStyle = c.barricadeWood;
    }

    // Cracks on the rows next in line to go.
    if (distance < holeRadius + 1) {
      ctx.fillStyle = INK;
      ctx.fillRect(left + 7, y, 1, 3);
      ctx.fillRect(left + 8, y + 3, 1, 2);
      ctx.fillRect(left + 14, y + height - 3, 1, 3);
    }
  }
}

// Yellow-and-black tape crossing corner to corner. It tears away from the
// middle with the pallets, and the first thing to go is the tape.
function drawHazardTape(ctx, healthFraction, x, width, topY, bottomY) {
  const height = bottomY - topY;
  const tearRadius = (1 - healthFraction) * 0.5;

  for (let step = 0; step < height; step++) {
    const progress = step / height;
    if (Math.abs(progress - 0.5) < tearRadius) continue;
    // Frayed: a few steps are missing once it is below 70%.
    if (healthFraction < 0.7 && step % 17 === 0) continue;

    const tapeX = Math.round(x + 1 + progress * (width - 6));
    const tapeY = bottomY - 1 - step;
    ctx.fillStyle = Math.floor(step / 3) % 2 === 0 ? '#f2c230' : INK;
    ctx.fillRect(tapeX, tapeY, 4, 1);
  }
}

// Two steel uprights the pallets are clamped between, with bolts. Past 50%
// damage the right one bends outward.
function drawSteelUprights(ctx, healthFraction, x, width, topY, bottomY) {
  const postWidth = 3;
  const bend = healthFraction < 0.5 ? 1 : 0;

  for (const [postX, side] of [[x, 0], [x + width - postWidth, 1]]) {
    for (let y = topY; y < bottomY; y++) {
      const offset = side && bend && y > topY + 30 && y < bottomY - 30 ? 1 : 0;
      ctx.fillStyle = '#4a5468';
      ctx.fillRect(postX + offset, y, postWidth, 1);
    }
    ctx.fillStyle = '#7d8aa6';
    ctx.fillRect(postX, topY, 1, bottomY - topY);
    ctx.fillStyle = '#2a303c';
    ctx.fillRect(postX + postWidth - 1, topY, 1, bottomY - topY);

    ctx.fillStyle = '#c8cedc';
    for (let y = topY + 5; y < bottomY - 3; y += 18) ctx.fillRect(postX + 1, y, 1, 1);
  }

  // Caps on the uprights.
  ctx.fillStyle = '#7d8aa6';
  ctx.fillRect(x - 1, topY - 2, 5, 2);
  ctx.fillRect(x + width - 4, topY - 2, 5, 2);
}

// A little blinking amber beacon on top: "this will not hold much longer".
function drawWarningLight(ctx, x, width, topY) {
  const lit = Math.floor(Date.now() / 250) % 2 === 0;
  ctx.fillStyle = INK;
  ctx.fillRect(x + width / 2 - 3, topY - 5, 6, 4);
  ctx.fillStyle = lit ? '#ff8a2a' : '#6a3a14';
  ctx.fillRect(x + width / 2 - 2, topY - 4, 4, 2);
  if (lit) {
    ctx.fillStyle = 'rgba(255,160,60,0.25)';
    ctx.fillRect(x + width / 2 - 6, topY - 7, 12, 8);
  }
}

// What's left once it fails: bent stumps, loose pallet boards, and a trailing
// scrap of tape. Low enough that scalpers clearly walk over it.
function drawRubble(ctx) {
  const { x, width, bottomY } = CONFIG.barricade;
  const c = CONFIG.colors;

  // Bent steel stumps.
  ctx.fillStyle = '#4a5468';
  ctx.fillRect(x, bottomY - 15, 3, 15);
  ctx.fillRect(x + width - 3, bottomY - 9, 3, 9);
  ctx.fillStyle = '#7d8aa6';
  ctx.fillRect(x, bottomY - 15, 1, 15);
  ctx.fillRect(x + width - 3, bottomY - 9, 1, 9);

  // A stack of broken pallet boards.
  ctx.fillStyle = INK;
  ctx.fillRect(x - 8, bottomY - 8, width + 15, 9);
  ctx.fillStyle = c.barricadeWoodLight;
  ctx.fillRect(x - 7, bottomY - 7, width + 12, 2);
  ctx.fillStyle = c.barricadeWood;
  ctx.fillRect(x - 3, bottomY - 5, width + 8, 2);
  ctx.fillRect(x + 6, bottomY - 9, 9, 2);
  ctx.fillStyle = c.barricadeWoodDark;
  ctx.fillRect(x - 5, bottomY - 3, width + 8, 2);
  ctx.fillRect(x + 2, bottomY - 8, 3, 1);

  // Loose tape.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = Math.floor(i / 2) % 2 === 0 ? '#f2c230' : INK;
    ctx.fillRect(x + 12 + i, bottomY - 12 + (i % 3), 1, 2);
  }

  ctx.fillStyle = c.floorContactShadow;
  ctx.fillRect(x - 10, bottomY + 1, width + 18, 2);
}

function drawBarricadeHealthBar(ctx, barricade) {
  const cfg = CONFIG.barricade;
  const fraction = barricade.health / barricade.maxHealth;

  const barX = Math.round(cfg.x + cfg.width / 2 - cfg.healthBarWidth / 2);
  const barY = cfg.topY - cfg.healthBarOffsetY;

  drawHealthBar(ctx, barX, barY, cfg.healthBarWidth, cfg.healthBarHeight, fraction);
}
