// =============================================================================
// environment-art.js — The store itself: ceiling, high windows (the night's clock), hanging signs,
// shelving, polished floor and the pools of light on it.
// =============================================================================

import { CONFIG } from './config.js';
import { mixColors } from './pixel.js';
import { getSkyState, getMoonVisibility, getSunRise, getDawnWashAlpha } from './night.js';


// The store, from the ceiling down to where the shelves meet the floor.
//
// The layout top to bottom: strip lights, a band of high windows, hanging
// department signs, then shelving.
//
// Those windows are not decoration. They are the CLOCK — the only way you
// know how much night is left — so the sky stays visible even though we're
// indoors now. Big-box stores really do have windows up there, which is
// convenient.
export function drawBackWall(ctx, nightProgress) {
  const { width } = CONFIG.screen;
  const { horizonY } = CONFIG.world;
  const c = CONFIG.colors;

  // BLEED is how far the background is drawn past the edge of the screen.
  // Without it, screen shake would slide the picture over and reveal bare
  // canvas along the edges.
  const bleed = CONFIG.juice.shakeMax + 2;

  ctx.fillStyle = c.wallBack;
  ctx.fillRect(-bleed, -bleed, width + bleed * 2, horizonY + bleed);

  // A short wash of brighter wall directly under each working fixture. Kept
  // shallow because the shelving covers everything below it anyway.
  ctx.fillStyle = c.wallLit;
  for (let i = 0; i < LIGHT_COUNT; i++) {
    if (!isLightAlive(i)) continue;
    const centre = getLightCentre(i);

    for (let step = 0; step < 8; step++) {
      const halfWidth = 17 + step * 2;
      ctx.fillRect(centre - halfWidth, 15 + step * 5, halfWidth * 2, 5);
    }
  }

  drawCeiling(ctx, bleed);
  drawWindows(ctx, nightProgress);
  drawHangingSigns(ctx);
  drawShelving(ctx);

  ctx.fillStyle = c.wallBaseboard;
  ctx.fillRect(-bleed, horizonY - 5, width + bleed * 2, 5);
}

// Suspended ceiling with fluorescent strips. Two tones on each strip so they
// read as lit tubes rather than white rectangles.
function drawCeiling(ctx, bleed) {
  const { width } = CONFIG.screen;
  const c = CONFIG.colors;

  ctx.fillStyle = c.ceiling;
  ctx.fillRect(-bleed, -bleed, width + bleed * 2, 14 + bleed);

  // Ribs across the ceiling.
  ctx.fillStyle = c.ceilingRib;
  for (let x = -bleed; x < width + bleed; x += 14) {
    ctx.fillRect(x, 0, 1, 14);
  }

  // The fixtures. Not all of them work — a dead tube every so often is what
  // turns "a lit shop" into "a shop at 3am with half the lights out", and it
  // costs one if statement.
  for (let i = 0; i < LIGHT_COUNT; i++) {
    const x = LIGHT_FIRST_X + i * LIGHT_SPACING;
    const alive = isLightAlive(i);

    if (!alive) {
      ctx.fillStyle = c.fluorescentDead;
      ctx.fillRect(x, 5, LIGHT_LENGTH, 4);
      continue;
    }

    ctx.fillStyle = c.fluorescentGlow;
    ctx.fillRect(x - 1, 4, LIGHT_LENGTH + 2, 7);
    ctx.fillStyle = c.fluorescent;
    ctx.fillRect(x, 5, LIGHT_LENGTH, 4);
    ctx.fillStyle = c.fluorescentGlow;
    ctx.fillRect(x + 2, 14, LIGHT_LENGTH - 4, 2);
  }
}

// Where the ceiling fixtures are. Everything that needs to know where the
// light falls — the wall wash, the shelf highlights, the floor pools — reads
// these, so the lighting can never disagree with itself.
const LIGHT_FIRST_X = 8;

const LIGHT_SPACING = 62;

const LIGHT_LENGTH = 32;

const LIGHT_COUNT = 7;

// A fixed pattern rather than random, so the same tubes are dead every frame.
function isLightAlive(index) {
  return index % 3 !== 1;
}

function getLightCentre(index) {
  return LIGHT_FIRST_X + index * LIGHT_SPACING + LIGHT_LENGTH / 2;
}

// High windows along the back. The sky in them is the night's clock.
function drawWindows(ctx, nightProgress) {
  const { width } = CONFIG.screen;
  const c = CONFIG.colors;

  const windowY = 20;
  const windowHeight = 22;
  const windowWidth = 46;
  const gap = 16;
  const step = windowWidth + gap;

  const sky = getSkyState(nightProgress);
  const skyColor = mixColors(sky.earlierColor, sky.laterColor, sky.blend);
  const moonVisibility = getMoonVisibility(nightProgress);
  const sunRise = getSunRise(nightProgress);

  // Stars and the moon fade by being mixed TOWARD the sky behind them rather
  // than going transparent. At this size that reads better, and it keeps
  // everything to flat opaque pixels like the rest of the game.
  const starColor = mixColors(skyColor, c.star, sky.starVisibility);
  const moonColor = mixColors(skyColor, c.moon, moonVisibility);

  const count = Math.ceil(width / step) + 1;
  const startX = Math.round((width - (count * step - gap)) / 2);

  for (let i = 0; i < count; i++) {
    const x = startX + i * step;
    if (x + windowWidth < 0 || x > width) continue;

    ctx.fillStyle = c.windowFrame;
    ctx.fillRect(x - 2, windowY - 2, windowWidth + 4, windowHeight + 4);

    ctx.fillStyle = skyColor;
    ctx.fillRect(x, windowY, windowWidth, windowHeight);

    if (sky.starVisibility > 0.02) {
      ctx.fillStyle = starColor;
      ctx.fillRect(x + 7 + (i % 3) * 6, windowY + 5, 1, 1);
      ctx.fillRect(x + 30 - (i % 2) * 8, windowY + 12, 1, 1);
      ctx.fillRect(x + 17 + (i % 4) * 4, windowY + 17, 1, 1);
    }

    if (i === 1 && moonVisibility > 0.02) {
      ctx.fillStyle = moonColor;
      ctx.fillRect(x + 30, windowY + 4, 6, 6);
      ctx.fillStyle = skyColor;
      ctx.fillRect(x + 28, windowY + 3, 4, 5);
    }

    if (i === 4 && sunRise > 0) {
      drawRisingSun(ctx, x, windowY, windowWidth, windowHeight, sunRise);
    }

    // Mullions.
    ctx.fillStyle = c.windowFrame;
    ctx.fillRect(x + Math.round(windowWidth / 2) - 1, windowY, 2, windowHeight);
  }
}

// Department signs hanging on poles from the ceiling. The lettering is
// deliberately illegible blocks — at this size real words would be mush, and
// a blue sign with white bars reads as retail signage instantly.
function drawHangingSigns(ctx) {
  const { width } = CONFIG.screen;
  const c = CONFIG.colors;

  const signY = 50;
  const signWidth = 40;
  const signHeight = 13;

  for (let i = 0; i < 4; i++) {
    const x = 26 + i * 96;
    if (x > width) continue;

    // Pole up to the ceiling.
    ctx.fillStyle = c.signPole;
    ctx.fillRect(x + 8, 14, 1, signY - 14);
    ctx.fillRect(x + signWidth - 9, 14, 1, signY - 14);

    ctx.fillStyle = c.signBlueDark;
    ctx.fillRect(x - 1, signY - 1, signWidth + 2, signHeight + 2);
    ctx.fillStyle = c.signBlue;
    ctx.fillRect(x, signY, signWidth, signHeight);

    // A bay number block and a line of "text".
    ctx.fillStyle = c.signText;
    ctx.fillRect(x + 3, signY + 3, 7, 7);
    for (let bar = 0; bar < 4; bar++) {
      ctx.fillRect(x + 13 + bar * 6, signY + 4, 4, 2);
      ctx.fillRect(x + 13 + bar * 6, signY + 8, 3, 2);
    }
  }
}

// Gondola shelving along the back wall, stacked with product.
//
// The product is just coloured blocks in rows, but varying their height and
// colour per column is what stops it reading as wallpaper.
// One pool of light on the floor.
//
// The edges are DITHERED — a checker of lit and unlit pixels — rather than
// cut straight. A hard rectangle of pale grey reads as a platform you could
// stand on; a scattered edge reads as light falling off. It's the oldest
// trick in pixel art and it costs one modulo.
function drawLightPool(ctx, centre, horizonY, screenHeight) {
  const c = CONFIG.colors;
  const rows = 22;

  for (let step = 0; step < rows; step++) {
    const y = horizonY + step * 3;
    if (y > screenHeight) break;

    // Narrow at the back, spreading as it comes forward.
    const halfWidth = Math.round(13 + step * 2.1);
    const fade = step / rows;

    // Solid core.
    const coreHalf = Math.round(halfWidth * (1 - fade * 0.55));
    ctx.fillStyle = step < 6 ? c.floorPool : c.floorLight;
    ctx.fillRect(centre - coreHalf, y, coreHalf * 2, 3);

    // Dithered fringe on both sides.
    ctx.fillStyle = c.floorLight;
    for (let x = coreHalf; x < halfWidth; x += 2) {
      if ((x + step) % 3 === 0) continue;
      ctx.fillRect(centre + x, y, 1, 3);
      ctx.fillRect(centre - x - 1, y, 1, 3);
    }
  }

  // The specular streak: the actual reflection of the tube in the polish,
  // narrowing and breaking up as it stretches toward you.
  for (let step = 0; step < 9; step++) {
    const y = horizonY + 2 + step * 5;
    if (y > screenHeight) break;

    const halfWidth = Math.max(1, 13 - step * 2);
    ctx.fillStyle = CONFIG.colors.floorSheen;

    if (step < 5) {
      ctx.fillRect(centre - halfWidth, y, halfWidth * 2, 1);
    } else {
      for (let x = -halfWidth; x < halfWidth; x += 2) {
        ctx.fillRect(centre + x, y, 1, 1);
      }
    }
  }
}

// Is this column of the store under a live fixture?
function isUnderLight(x) {
  for (let i = 0; i < LIGHT_COUNT; i++) {
    if (!isLightAlive(i)) continue;
    if (Math.abs(x - getLightCentre(i)) < 26) return true;
  }
  return false;
}

function drawShelving(ctx) {
  const { width } = CONFIG.screen;
  const { horizonY } = CONFIG.world;
  const c = CONFIG.colors;

  const shelfTop = 68;
  const shelfBottom = horizonY - 5;
  const rowHeight = 13;

  ctx.fillStyle = c.shelfBack;
  ctx.fillRect(0, shelfTop, width, shelfBottom - shelfTop);

  // Upright frames every so often, so it reads as separate bays.
  ctx.fillStyle = c.shelfFrameDark;
  for (let x = 0; x < width; x += 48) {
    ctx.fillRect(x, shelfTop, 3, shelfBottom - shelfTop);
  }

  let row = 0;
  for (let y = shelfTop + 2; y + rowHeight <= shelfBottom; y += rowHeight) {
    // Product sitting on this shelf.
    for (let x = 4; x < width - 3; x += 7) {
      // A fixed scramble rather than random, so the store doesn't reshuffle
      // itself every frame.
      const pick = (x * 7 + row * 13) % c.productColors.length;
      const tall = (x + row) % 3 === 0;

      // Stock directly under a working fixture keeps its real colour;
      // everything else sits in its shadowed version.
      const palette = isUnderLight(x) ? c.productLitColors : c.productColors;
      ctx.fillStyle = palette[pick];
      ctx.fillRect(x, y + (tall ? 1 : 3), 5, rowHeight - (tall ? 5 : 7));
      ctx.fillStyle = c.shelfShadow;
      ctx.fillRect(x, y + rowHeight - 4, 5, 1);
    }

    // The shelf itself.
    ctx.fillStyle = c.shelfFrame;
    ctx.fillRect(0, y + rowHeight - 3, width, 2);
    ctx.fillStyle = c.shelfFrameDark;
    ctx.fillRect(0, y + rowHeight - 1, width, 1);

    row++;
  }
}

function drawRisingSun(ctx, x, windowY, windowWidth, windowHeight, rise) {
  const c = CONFIG.colors;

  const sunRadius = 5;
  const centerX = Math.round(x + windowWidth / 2);

  // Starts below the sill and climbs to the upper third of the window.
  const bottom = windowY + windowHeight + sunRadius;
  const top = windowY + windowHeight * 0.3;
  const centerY = Math.round(bottom + (top - bottom) * rise);

  ctx.fillStyle = c.sunGlow;
  ctx.fillRect(centerX - sunRadius - 1, centerY - sunRadius + 1, sunRadius * 2 + 2, sunRadius * 2 - 2);
  ctx.fillRect(centerX - sunRadius + 1, centerY - sunRadius - 1, sunRadius * 2 - 2, sunRadius * 2 + 2);

  ctx.fillStyle = c.sun;
  ctx.fillRect(centerX - sunRadius + 1, centerY - sunRadius + 2, sunRadius * 2 - 2, sunRadius * 2 - 4);
  ctx.fillRect(centerX - sunRadius + 2, centerY - sunRadius + 1, sunRadius * 2 - 4, sunRadius * 2 - 2);

  // Clip anything that would spill below the sill, so it genuinely rises
  // out of the horizon rather than floating in front of the frame.
  ctx.fillStyle = CONFIG.colors.wallBack;
  ctx.fillRect(x - 2, windowY + windowHeight, windowWidth + 4, sunRadius + 3);
}

// Polished store floor: big pale tiles, with a sheen streak under each strip
// light. The sheen is what sells "waxed floor under fluorescents" rather than
// "grey squares".
export function drawFloor(ctx) {
  const { width, height } = CONFIG.screen;
  const { horizonY, tileSize } = CONFIG.world;
  const c = CONFIG.colors;

  const bleed = CONFIG.juice.shakeMax + 2;

  for (let y = horizonY; y < height + bleed; y += tileSize) {
    for (let x = -tileSize; x < width + bleed; x += tileSize) {
      const tileRow = Math.floor((y - horizonY) / tileSize);
      const tileCol = Math.floor(x / tileSize);
      const isDarkTile = (tileRow + tileCol) % 2 === 0;

      ctx.fillStyle = isDarkTile ? c.floorDark : c.floorLight;
      ctx.fillRect(x, y, tileSize, tileSize);

      ctx.fillStyle = c.floorGrout;
      ctx.fillRect(x, y, tileSize, 1);
      ctx.fillRect(x, y, 1, tileSize);
    }
  }

  // POOLS of light on the floor under the working fixtures. This is the bit
  // that sells a dark store: the floor isn't evenly lit, it has bright
  // islands with shadow between them, and you walk in and out of them.
  for (let i = 0; i < LIGHT_COUNT; i++) {
    if (!isLightAlive(i)) continue;
    drawLightPool(ctx, getLightCentre(i), horizonY, height);
  }

  // Contact shadow where the shelving meets the floor.
  ctx.fillStyle = c.floorContactShadow;
  ctx.fillRect(-bleed, horizonY, width + bleed * 2, 3);
}

// Warm light spilling over the mall as the sun comes up.
export function drawDawnWash(ctx, nightProgress) {
  const alpha = getDawnWashAlpha(nightProgress);
  if (alpha <= 0) return;

  ctx.fillStyle = `rgba(${CONFIG.sky.dawnWashColor}, ${alpha})`;
  ctx.fillRect(0, 0, CONFIG.screen.width, CONFIG.screen.height);
}
