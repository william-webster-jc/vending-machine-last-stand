// =============================================================================
// tech-art.js — what the barricade tech looks like.
//
// All three have to read instantly from across the floor: a turret should
// obviously be a gun, an armed mine should obviously be dangerous, and the
// drone should obviously be helping. None of them get more than a dozen
// pixels to do it in.
// =============================================================================

import { CONFIG } from '../config.js';
import { drawPixelLine } from '../pixel.js';

const INK = '#12101a';

export function drawTech(ctx, world) {
  drawMines(ctx, world);
  drawTurrets(ctx, world);
  drawDrone(ctx, world);
  drawMineBlasts(ctx, world);
}

// Sentry guns clamped to the wall: a steel base plate, a domed housing with a
// glowing green eye, and a twin barrel that swings to track its target. A
// little ammo belt hangs off the back so it reads as a GUN, not a lump.
function drawTurrets(ctx, world) {
  const c = CONFIG.colors;
  const blink = Math.floor(Date.now() / 300) % 2 === 0;

  for (const turret of world.tech.turrets) {
    const x = Math.round(turret.x);
    const y = Math.round(turret.y);
    const aimX = Math.cos(turret.aimAngle);
    const aimY = Math.sin(turret.aimAngle);

    // Base plate bolted to the pallets.
    ctx.fillStyle = INK;
    ctx.fillRect(x - 7, y - 1, 14, 6);
    ctx.fillStyle = c.turretBodyDark;
    ctx.fillRect(x - 6, y, 12, 4);
    ctx.fillStyle = '#c8cedc';
    ctx.fillRect(x - 5, y + 1, 1, 1);
    ctx.fillRect(x + 4, y + 1, 1, 1);

    // Twin barrels (two lines, nudged apart), drawn under the dome.
    const nudgeX = -aimY * 1.6;
    const nudgeY = aimX * 1.6;
    for (const sign of [-1, 1]) {
      drawPixelLine(
        ctx,
        { x: turret.x + nudgeX * sign, y: turret.y - 2 + nudgeY * sign },
        { x: turret.x + nudgeX * sign + aimX * 11, y: turret.y - 2 + nudgeY * sign + aimY * 11 },
        sign < 0 ? c.turretBarrel : '#9aa4bc',
      );
    }
    // Muzzle brake.
    ctx.fillStyle = INK;
    ctx.fillRect(Math.round(turret.x + aimX * 11) - 1, Math.round(turret.y - 2 + aimY * 11) - 1, 2, 2);

    // Dome housing.
    ctx.fillStyle = INK;
    ctx.fillRect(x - 5, y - 6, 10, 7);
    ctx.fillRect(x - 3, y - 7, 6, 1);
    ctx.fillStyle = c.turretBody;
    ctx.fillRect(x - 4, y - 5, 8, 5);
    ctx.fillRect(x - 2, y - 6, 4, 1);
    ctx.fillStyle = c.turretBarrel;
    ctx.fillRect(x - 3, y - 5, 3, 1);

    // The eye: a glowing slit that blinks, so you can see it's awake.
    ctx.fillStyle = blink ? '#5fe0b0' : '#2a7a5a';
    ctx.fillRect(x - 1, y - 3, 4, 1);

    // Ammo belt dangling behind.
    ctx.fillStyle = '#d8b04a';
    ctx.fillRect(x - 7, y + 4, 1, 1);
    ctx.fillRect(x - 8, y + 5, 1, 1);
    ctx.fillRect(x - 7, y + 6, 1, 1);
  }
}

// A round pressure plate wrapped in hazard stripes, with a light on top. The
// blink is the whole design: a mine you can't see feels unfair when it goes off.
function drawMines(ctx, world) {
  const c = CONFIG.colors;

  for (const mine of world.tech.mines) {
    const x = Math.round(mine.x);
    const y = Math.round(mine.y);

    ctx.fillStyle = c.floorContactShadow;
    ctx.fillRect(x - 5, y, 10, 2);

    // Disc: ink outline, dark red body, yellow hazard band round the middle.
    ctx.fillStyle = INK;
    ctx.fillRect(x - 5, y - 3, 10, 4);
    ctx.fillRect(x - 3, y - 4, 6, 1);
    ctx.fillStyle = c.mineBody;
    ctx.fillRect(x - 4, y - 3, 8, 3);
    ctx.fillRect(x - 2, y - 4, 4, 1);
    ctx.fillStyle = '#f2c230';
    for (let i = -4; i < 4; i += 2) ctx.fillRect(x + i, y - 1, 1, 1);
    ctx.fillStyle = '#9a4a4a';
    ctx.fillRect(x - 3, y - 3, 2, 1);

    // Armed mines blink slowly. A triggered one blinks fast, which is your
    // half-second of warning to get clear.
    const rate = mine.armed ? 1 : 6;
    const lit = Math.sin(mine.blinkPhase * rate) > 0;
    ctx.fillStyle = lit ? c.mineLight : c.mineLightDim;
    ctx.fillRect(x - 1, y - 6, 2, 2);
    if (lit) {
      ctx.fillStyle = 'rgba(255,90,74,0.25)';
      ctx.fillRect(x - 3, y - 8, 6, 5);
    }
  }
}

function drawMineBlasts(ctx, world) {
  const c = CONFIG.colors;

  for (const blast of world.tech.blasts) {
    const through = 1 - blast.life / blast.totalLife;
    const radius = Math.round(blast.radius * (0.4 + through * 0.6));

    ctx.fillStyle = through < 0.5 ? c.blastInner : c.blastOuter;
    for (let offsetY = -radius; offsetY <= radius; offsetY += 2) {
      const half = Math.round(Math.sqrt(Math.max(0, radius * radius - offsetY * offsetY)));
      if (half <= 0) continue;
      ctx.fillRect(Math.round(blast.x - half), Math.round(blast.y + offsetY), half * 2, 2);
    }
  }
}

// A little repair drone: a rounded blue body with a big friendly camera eye,
// spinning rotors and a welding arm. When it is mending the wall it shoots a
// dotted beam down to it and throws sparks.
function drawDrone(ctx, world) {
  const drone = world.tech.drone;
  if (!drone) return;

  const c = CONFIG.colors;
  const bob = Math.sin(drone.driftPhase) * 3;
  const x = Math.round(drone.x);
  const y = Math.round(drone.y + bob);

  const barricade = world.barricade;
  const working = !barricade.isBroken && barricade.health < barricade.maxHealth;

  if (working) {
    ctx.fillStyle = c.droneBeam;
    for (let step = 0; step < 10; step++) {
      if (step % 2 === 0) continue;
      ctx.fillRect(x + 5 + step, y + 3 + step, 2, 1);
    }
    // Weld sparks at the end of the arm.
    if (Math.floor(drone.driftPhase * 12) % 2 === 0) {
      ctx.fillStyle = '#fff4a0';
      ctx.fillRect(x + 15, y + 13, 2, 2);
    }
  }

  // Rotor arms and spinning blades; the blades alternate width to look spun.
  const spin = Math.floor(drone.driftPhase * 9) % 2 === 0;
  ctx.fillStyle = INK;
  ctx.fillRect(x - 7, y - 3, 3, 2);
  ctx.fillRect(x + 4, y - 3, 3, 2);
  ctx.fillStyle = c.droneRotor;
  ctx.fillRect(x - (spin ? 8 : 7), y - 4, spin ? 6 : 4, 1);
  ctx.fillRect(x + (spin ? 3 : 4), y - 4, spin ? 6 : 4, 1);

  // Body: outline, shell, belly shadow.
  ctx.fillStyle = INK;
  ctx.fillRect(x - 5, y - 2, 11, 7);
  ctx.fillRect(x - 4, y - 3, 9, 1);
  ctx.fillRect(x - 4, y + 5, 9, 1);
  ctx.fillStyle = c.droneBody;
  ctx.fillRect(x - 4, y - 2, 9, 6);
  ctx.fillRect(x - 3, y - 3, 7, 1);
  ctx.fillStyle = c.droneBodyDark;
  ctx.fillRect(x - 4, y + 3, 9, 1);
  ctx.fillStyle = '#8ac4e8';
  ctx.fillRect(x - 3, y - 2, 3, 1);

  // Camera eye: white lens, bright pupil looking toward the wall.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 1, y - 1, 4, 3);
  ctx.fillStyle = c.droneBeam;
  ctx.fillRect(x + 1, y, 2, 2);

  // Welding arm.
  ctx.fillStyle = INK;
  ctx.fillRect(x + 4, y + 3, 3, 1);
  ctx.fillRect(x + 6, y + 3, 1, 3);
}
