// =============================================================================
// title-art.js — the box art.
//
// Modelled on the DOOM cover, which is a very specific piece of composition:
//
//   1. The hero is dead centre, low down, seen from slightly BELOW so he
//      towers. He is mid-action, not posing.
//   2. He is BACKLIT — a hot glow behind him throws his outline forward, which
//      is what makes one figure read against a crowd.
//   3. The horde comes from the BOTTOM EDGE, reaching up into frame. You are
//      looking at him from where they are.
//   4. Everything he's protecting is behind him, lit, and slightly smaller.
//
// So: guard centre, gun up, backlit by the one working light over the vending
// machine. Crew behind him. Scalpers clawing in from the bottom corners.
// =============================================================================

import { CONFIG } from './config.js';
import { drawGuard } from './entities/guard-art.js';

// The composition, top to bottom. Everything reads these rather than each
// function guessing, so moving the baseline moves the whole scene together.
const HERO_SCALE = 3;
const FLOOR_Y = 158;
const GLOW_X = 210;
const GLOW_Y = 106;

export function drawTitleScene(ctx, seconds) {
  drawBackdrop(ctx, seconds);
  drawCrew(ctx);
  drawTheMachine(ctx, seconds);
  drawHero(ctx, seconds);
  drawHorde(ctx, seconds);
  drawVignette(ctx);
}

// -----------------------------------------------------------------------------
// BACKGROUND
// -----------------------------------------------------------------------------

// A dark store with one hot light behind the machine. The glow is drawn as
// concentric bands rather than a gradient, because banding IS the look — a
// smooth gradient would stop it reading as pixel art.
function drawBackdrop(ctx, seconds) {
  const { width, height } = CONFIG.screen;
  const c = CONFIG.colors;

  ctx.fillStyle = '#0a0c12';
  ctx.fillRect(0, 0, width, height);

  const glowX = GLOW_X;
  const glowY = GLOW_Y;

  // A slow flicker, so the store feels like it's barely holding on.
  const flicker = 1 + Math.sin(seconds * 7.3) * 0.04 + Math.sin(seconds * 2.1) * 0.03;

  const bands = [
    { radius: 128, color: '#1a1526' },
    { radius: 104, color: '#2a1c33' },
    { radius: 82, color: '#48263a' },
    { radius: 62, color: '#7a3a3a' },
    { radius: 44, color: '#b05a32' },
    { radius: 28, color: '#d98a3a' },
    { radius: 15, color: '#f0c05a' },
  ];

  for (const band of bands) {
    drawPixelDisc(ctx, glowX, glowY, Math.round(band.radius * flicker), band.color);
  }

  // Shelving silhouettes down both sides, so it still reads as a store.
  ctx.fillStyle = '#0d1018';
  for (let x = 0; x < 60; x += 16) {
    ctx.fillRect(x, 40, 11, FLOOR_Y - 40);
  }
  for (let x = width - 60; x < width; x += 16) {
    ctx.fillRect(x, 40, 11, FLOOR_Y - 40);
  }

  // Floor.
  ctx.fillStyle = '#080a0f';
  ctx.fillRect(0, FLOOR_Y, width, height - FLOOR_Y);
  ctx.fillStyle = '#141824';
  ctx.fillRect(0, FLOOR_Y, width, 2);
}

// A filled circle made of horizontal bars — chunky on purpose.
function drawPixelDisc(ctx, centreX, centreY, radius, color) {
  ctx.fillStyle = color;

  for (let y = -radius; y <= radius; y += 2) {
    const half = Math.round(Math.sqrt(Math.max(0, radius * radius - y * y)));
    if (half <= 0) continue;
    ctx.fillRect(centreX - half, centreY + y, half * 2, 2);
  }
}

// -----------------------------------------------------------------------------
// THE THING HE'S PROTECTING
// -----------------------------------------------------------------------------

function drawTheMachine(ctx, seconds) {
  const c = CONFIG.colors;
  const x = 108;
  const y = FLOOR_Y - 74;
  const w = 44;
  const h = 74;

  ctx.fillStyle = '#12151d';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = c.machineDark;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = c.machineBody;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);

  // Lit sign band.
  ctx.fillStyle = c.machineTrim;
  ctx.fillRect(x + 4, y + 4, w - 8, 8);

  // Glass full of packs, glowing from inside.
  ctx.fillStyle = '#0d1426';
  ctx.fillRect(x + 4, y + 15, 26, 52);

  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 3; col++) {
      const pulse = Math.sin(seconds * 3 + row + col) * 0.5 + 0.5;
      ctx.fillStyle = c.packColors[(row * 3 + col) % c.packColors.length];
      ctx.fillRect(x + 6 + col * 8, y + 17 + row * 10, 6, 8);
      if (pulse > 0.7) {
        ctx.fillStyle = c.packFoilShine;
        ctx.fillRect(x + 6 + col * 8, y + 17 + row * 10, 6, 1);
      }
    }
  }

  ctx.fillStyle = c.machineDark;
  ctx.fillRect(x + 33, y + 15, 8, 52);
}

// -----------------------------------------------------------------------------
// THE CREW
// Two of them, well behind and deliberately dim. They're support, and the
// composition only works if exactly one figure is fully lit.
// -----------------------------------------------------------------------------

function drawCrew(ctx) {
  drawCrewMember(ctx, 76, FLOOR_Y - 4, 'riot', 1, 0.1);
  drawCrewMember(ctx, 306, FLOOR_Y - 6, 'sniper', -1, Math.PI - 0.12);
}

// Crew are drawn by the real in-game art at 2x. First as a flat dark
// silhouette, then the real colours faintly on top — so they read as figures
// standing in the gloom, not as cut-outs, and never out-shine the hero.
function drawCrewMember(ctx, x, footY, kind, facing, aimAngle) {
  const crew = { x: 0, y: 0, facing, aimAngle, crewKind: kind, muzzleFlash: 0 };

  ctx.save();
  ctx.translate(x, footY);
  ctx.scale(2, 2);

  drawGuard(ctx, { ...crew, tintColor: '#0f1722' });
  ctx.globalAlpha = 0.4;
  drawGuard(ctx, crew);

  ctx.restore();
}

// -----------------------------------------------------------------------------
// THE HERO
// The real in-game guard, scaled up 3x, braced with the shotgun up and
// firing, seen from slightly below. He is the biggest thing on screen.
//
// THE BACKLIGHT: he's drawn three extra times in glow colour, nudged left,
// right and up, BEFORE the real figure. Those offset copies peek out round his
// edges as a rim of light — which is how one figure separates from a glow.
// -----------------------------------------------------------------------------

const HERO_AIM_ANGLE = -0.62;

function drawHero(ctx, seconds) {
  const baseX = 210;
  const footY = FLOOR_Y + 2;

  // Flicker the muzzle on and off a few times a second: gunfire, not a lamp.
  const firing = Math.floor(seconds * 14) % 3 !== 0;
  const hero = {
    x: 0, y: 0, facing: 1, aimAngle: HERO_AIM_ANGLE,
    weaponId: 'shotgun', reloadTimer: 0,
    muzzleFlash: firing ? 0.04 : 0,
  };

  ctx.save();
  ctx.translate(baseX, footY);
  ctx.scale(HERO_SCALE, HERO_SCALE);

  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) {
    ctx.save();
    ctx.translate(dx, dy);
    drawGuard(ctx, { ...hero, muzzleFlash: 0, tintColor: '#f0a848' });
    ctx.restore();
  }
  drawGuard(ctx, hero);

  ctx.restore();
}

// -----------------------------------------------------------------------------
// THE HORDE
// Coming up out of the bottom edge, in silhouette. You are looking at the
// guard from where they are.
// -----------------------------------------------------------------------------

function drawHorde(ctx, seconds) {
  const { width, height } = CONFIG.screen;

  // Back rank: small, far apart, barely more than heads and hands.
  for (let i = 0; i < 10; i++) {
    const x = 8 + i * 42;
    const bob = Math.sin(seconds * 2 + i) * 2;
    drawHordeFigure(ctx, x, 182 + bob, 0.85, '#181c2a', '#33384a');
  }

  // Front rank: bigger, overlapping, clawing up out of the bottom edge.
  for (let i = 0; i < 8; i++) {
    const x = -14 + i * 58;
    const bob = Math.sin(seconds * 2.6 + i * 1.7) * 3;
    drawHordeFigure(ctx, x, 202 + bob, 1.35, '#07080e', '#4a3040');
  }
}

function drawHordeFigure(ctx, x, footY, scale, color, rim) {
  const s = (v) => Math.round(v * scale);

  // A RIM LIGHT along the top of every shape, picking out the edge facing the
  // glow. Without it a black silhouette on a near-black floor disappears; with
  // it you read a crowd of shoulders and raised hands.
  const parts = [
    [x - s(7), footY - s(26), s(14), s(20)],   // body
    [x - s(5), footY - s(36), s(10), s(11)],   // head
    [x - s(13), footY - s(40), s(5), s(16)],   // left arm
    [x + s(8), footY - s(38), s(5), s(15)],    // right arm
    [x - s(14), footY - s(45), s(6), s(6)],    // left hand
    [x + s(8), footY - s(43), s(6), s(6)],     // right hand
  ];

  ctx.fillStyle = rim;
  for (const [px, py, pw, ph] of parts) {
    ctx.fillRect(px, py - 1, pw, ph + 1);
  }

  ctx.fillStyle = color;
  for (const [px, py, pw, ph] of parts) {
    ctx.fillRect(px, py, pw, ph);
  }
}

// A dark frame around the edges, which pushes your eye to the middle.
function drawVignette(ctx) {
  const { width, height } = CONFIG.screen;

  ctx.fillStyle = 'rgba(5, 6, 10, 0.55)';
  ctx.fillRect(0, 0, width, 10);
  ctx.fillRect(0, 0, 14, height);
  ctx.fillRect(width - 14, 0, 14, height);

  ctx.fillStyle = 'rgba(5, 6, 10, 0.3)';
  ctx.fillRect(0, 10, width, 6);
  ctx.fillRect(14, 0, width - 28, 4);
}
