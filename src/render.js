// =============================================================================
// render.js — draws one complete frame of the game.
//
// The order things are drawn in matters: each thing paints over whatever was
// drawn before it. Back wall first, floor next, then the objects standing on
// the floor, then the debug readout on top of everything.
// =============================================================================

import { CONFIG } from './config.js';
import { drawMachine } from './entities/machine-art.js';
import { drawBarricade } from './entities/barricade-art.js';
import { drawGuard, getHirePalette } from './entities/guard-art.js';
import { drawScalper } from './entities/scalper-art.js';
import { drawBoss } from './entities/boss-art.js';
import { drawBossDoor, drawBossWarning } from './entities/boss-entrance.js';
import { drawCorpse } from './entities/corpses.js';
import { drawTech } from './entities/tech-art.js';
import { drawBullets } from './entities/bullet.js';
import { drawGrenades, drawExplosions } from './entities/grenade.js';
import { getShakeOffset, drawParticles } from './juice.js';
import { GAME_STATE, getFeatureScreenId } from './world.js';
import { runHook, collectHook, firstHook, getScreen, featureErrors } from './features/registry.js';
import { getNightProgress } from './night.js';
import { drawBackWall, drawFloor, drawDawnWash } from './environment-art.js';
import { drawHud, drawWeaponBar, drawBossBar, drawNightBanner, drawDebugReadout, drawCrosshair } from './hud.js';
import { drawDevPanel, drawPauseScreen, drawTitleScreen, drawInstructionsScreen, drawOptionsScreen, drawShopScreen, drawGameOverScreen, drawNightSurvivedScreen } from './screens.js';


export function drawScene(ctx, world, fps) {
  const nightProgress = getNightProgress(world);

  // The whole WORLD is shoved around by screen shake — but the HUD and menus
  // below are drawn afterwards, outside it, so your ammo count never wobbles.
  const shake = getShakeOffset(world);
  ctx.save();
  ctx.translate(shake.x, shake.y);

  drawBackWall(ctx, nightProgress);
  drawFloor(ctx);

  // Decals, pickups and anything else that lies flat on the floor.
  runHook('onDrawFloorLayer', ctx, world);

  drawMachine(ctx, world.machine);
  drawBarricade(ctx, world.barricade);
  drawTech(ctx, world);
  drawCharacters(ctx, world);

  // Bullets go on top of the barricade, because you're shooting OVER your own
  // wall at whatever is on the far side of it.
  drawGrenades(ctx, world);
  drawBullets(ctx, world);
  drawExplosions(ctx, world);
  drawParticles(ctx, world);

  // Anything a feature wants drawn in the world (it shakes with everything else).
  runHook('onDrawWorld', ctx, world);

  ctx.restore();

  // Warm dawn light over the whole mall, so the room brightens along with the
  // sky instead of staying pitch dark behind a sunrise-coloured window.
  drawDawnWash(ctx, nightProgress);

  if (world.state === GAME_STATE.PLAYING || world.state === GAME_STATE.PAUSED) {
    drawHud(ctx, world, nightProgress);
    drawWeaponBar(ctx, world);

    if (world.boss && world.boss.health > 0) {
      drawBossBar(ctx, world.boss);
    }

    drawBossWarning(ctx, world);
    runHook('onDrawHud', ctx, world);
  }

  if (world.nightBannerTimer > 0 && world.state === GAME_STATE.PLAYING) {
    drawNightBanner(ctx, world);
  }

  const featureScreenId = getFeatureScreenId(world.state);

  if (featureScreenId) {
    drawFeatureScreen(ctx, world, featureScreenId);
    drawCrosshair(ctx);
  } else if (world.state === GAME_STATE.DEV_PANEL) {
    drawDevPanel(ctx, world);
    drawCrosshair(ctx);
  } else if (world.state === GAME_STATE.PAUSED) {
    drawPauseScreen(ctx, world);
    drawCrosshair(ctx);
  } else if (world.state === GAME_STATE.TITLE) {
    drawTitleScreen(ctx, world);
    drawCrosshair(ctx);
  } else if (world.state === GAME_STATE.INSTRUCTIONS) {
    drawInstructionsScreen(ctx);
    drawCrosshair(ctx);
  } else if (world.state === GAME_STATE.OPTIONS) {
    drawOptionsScreen(ctx, world);
    drawCrosshair(ctx);
  } else if (world.state === GAME_STATE.SHOP) {
    drawShopScreen(ctx, world);
    drawCrosshair(ctx);
  } else if (world.state === GAME_STATE.NIGHT_SURVIVED) {
    drawNightSurvivedScreen(ctx, world);
  } else if (world.state === GAME_STATE.GAME_OVER) {
    drawGameOverScreen(ctx, world);
  } else {
    drawCrosshair(ctx);
  }

  // The corner readouts would sit on top of the menu screens, so they're only
  // drawn while you're actually playing.
  if (CONFIG.debug.showDebug && world.state === GAME_STATE.PLAYING) {
    drawDebugReadout(ctx, world, fps);
  }

  // Always last, so pop-ups (achievement toasts) sit above every screen.
  runHook('onDrawOverlay', ctx, world);
}

// A full-screen screen owned by a feature. If it throws, the failure is
// recorded and the game carries on rather than freezing on a broken frame.
function drawFeatureScreen(ctx, world, screenId) {
  const screen = getScreen(screenId);
  if (!screen || typeof screen.draw !== 'function') return;

  try {
    screen.draw(ctx, world);
  } catch (error) {
    featureErrors.push({ feature: screenId, hook: 'screen.draw', message: String(error && error.message) });
    console.error(`[screen:${screenId}] draw threw:`, error);
  }
}

// Everybody standing on the floor, drawn back-to-front.
//
// Sorting by y before drawing is what makes depth work: whoever is nearer the
// camera (larger y) gets painted last, so they appear in front. Without this,
// a scalper standing behind you could be drawn on top of you.
function drawCharacters(ctx, world) {
  const everyone = [
    { y: world.guard.y, draw: () => drawGuard(ctx, world.guard) },
  ];

  // The stockroom door is part of the back wall, so it sorts behind everyone.
  if (world.bossEntrance) {
    everyone.push({ y: CONFIG.world.walkTopY - 60, draw: () => drawBossDoor(ctx, world) });
  }

  if (world.boss && world.boss.health > 0) {
    everyone.push({ y: world.boss.y, draw: () => drawBoss(ctx, world.boss) });
  }

  // Hired guards are drawn by the exact same code as you, just handed a
  // different set of colours.
  const hirePalette = getHirePalette();
  for (const hire of world.hires) {
    everyone.push({ y: hire.y, draw: () => drawGuard(ctx, hire, hirePalette) });
  }

  for (const scalper of world.scalpers) {
    everyone.push({ y: scalper.y, draw: () => { if (firstHook('drawScalper', ctx, scalper) !== true) drawScalper(ctx, scalper); } });
  }

  // Enemies mid-fall. Sorted with everyone else so they drop behind or in
  // front of whoever is nearer the camera.
  for (const corpse of world.corpses || []) {
    everyone.push({ y: corpse.y - 0.1, draw: () => drawCorpse(ctx, corpse) });
  }

  // Features can add their own depth-sorted things: { y, draw() }.
  for (const extra of collectHook('drawables', world, ctx)) {
    if (extra && typeof extra.draw === 'function') everyone.push(extra);
  }

  everyone.sort((a, b) => a.y - b.y);
  for (const character of everyone) {
    character.draw();
  }
}
