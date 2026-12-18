// =============================================================================
// hud.js — The in-shift HUD: night meter, barricade, cash, weapon bar, ammo, boss bar,
// banners, crosshair and the debug readout.
// =============================================================================

import { CONFIG } from './config.js';
import { BOSS_STATE } from './entities/boss.js';
import { getWeapon, getRoundsLeft, getReserveLeft, isReloading, getReloadProgress, ownsWeapon } from './weapons.js';
import { drawWeaponIcon, getIconSize } from './weapon-icons.js';
import { getMousePosition } from './input.js';
import { drawText } from './font.js';
import { getNightProgress, getAssaultSize } from './night.js';
import { settings } from './settings.js';


// =============================================================================
// THE HUD
//
// Four things, and no more: how long until sunrise, how the wall is holding,
// what you've earned, and what's in your gun.
//
// Everything else the game knows is either already visible in the world — the
// wall splinters, the machine empties, the sky lightens — or isn't worth
// taking your eyes off the floor for. A HUD competes with the game for your
// attention, so it has to earn every pixel.
// =============================================================================

export function drawHud(ctx, world, nightProgress) {
  drawNightPanel(ctx, world, nightProgress);
  drawWallPanel(ctx, world);
  drawPursePanel(ctx, world);
}

// Top left: which night, and how much of it is left.
//
// The sky is still the real clock — this is the precise version for when you
// need to know whether to spend your last grenade or save it.
function drawNightPanel(ctx, world, nightProgress) {
  const c = CONFIG.colors;

  const x = 4;
  const y = 4;
  const width = 88;

  panel(ctx, x, y, width, 21);

  drawText(ctx, `NIGHT ${world.day}`, x + 4, y + 3, {
    color: c.hudValue,
    bold: true,
  });

  // The exact time left until sunrise, as m:ss. It goes dawn-orange for the
  // last stretch, matching the bar, so "almost there" is felt before it's read.
  const secondsLeft = Math.max(0, Math.ceil(CONFIG.night.durationSeconds * (1 - nightProgress)));
  const clock = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`;
  drawText(ctx, clock, x + width - 4, y + 3, {
    color: nightProgress > 0.75 ? c.hudNightBarDawn : c.hudValue,
    bold: true,
    align: 'right',
  });

  // Sunrise meter. It turns dawn-orange as it fills, so the colour tells you
  // the same story as the length.
  const barX = x + 4;
  const barY = y + 13;
  const barWidth = width - 8;

  ctx.fillStyle = c.hudNightBarTrack;
  ctx.fillRect(barX, barY, barWidth, 4);

  const filled = Math.round(barWidth * nightProgress);
  ctx.fillStyle = nightProgress > 0.75 ? c.hudNightBarDawn : c.hudNightBarFill;
  ctx.fillRect(barX, barY, filled, 4);

  // A tick where the sun starts coming up, so 'nearly there' is a place on
  // the bar rather than a feeling.
  ctx.fillStyle = c.hudNightBarDawn;
  ctx.fillRect(barX + Math.round(barWidth * CONFIG.sky.sunRisesAt), barY - 1, 1, 6);
}

// Under it: the barricade, because it is your health bar and it is the thing
// you most need to know about without looking away from the crowd.
function drawWallPanel(ctx, world) {
  const c = CONFIG.colors;
  const barricade = world.barricade;

  const x = 4;
  const y = 27;
  const width = 88;

  panel(ctx, x, y, width, 19);

  const fraction = Math.max(0, barricade.health / barricade.maxHealth);
  const broken = barricade.isBroken;
  const critical = broken || fraction < 0.3;

  const color = critical
    ? c.hudWallCritical
    : fraction < 0.6
      ? c.hudWallWarn
      : c.hudWallGood;

  // Below 30% the whole plate throbs, because this is the one number that
  // ends the night. Reduced-flashing mode keeps it solid instead of blinking.
  const throb = critical && !settings.reducedFlashing && Math.floor(performance.now() / 280) % 2 === 0;
  if (critical && !broken) {
    ctx.fillStyle = throb ? color : c.hudEdge;
    ctx.fillRect(x, y, 1, 19);
    ctx.fillRect(x + width - 1, y, 1, 19);
  }

  drawText(ctx, broken ? 'WALL DOWN' : 'WALL', x + 4, y + 3, {
    color: broken ? c.hudWallCritical : c.hudLabel,
    bold: broken,
  });

  // The percentage in words as well as colour, so it never depends on telling
  // two similar hues apart.
  drawText(ctx, broken ? '0%' : `${Math.ceil(fraction * 100)}%`, x + width - 4, y + 3, {
    color,
    bold: true,
    align: 'right',
  });

  const barX = x + 4;
  const barY = y + 12;
  const barWidth = width - 8;

  ctx.fillStyle = c.inkOutline;
  ctx.fillRect(barX - 1, barY - 1, barWidth + 2, 6);
  ctx.fillStyle = c.hudNightBarTrack;
  ctx.fillRect(barX, barY, barWidth, 4);
  ctx.fillStyle = color;
  ctx.fillRect(barX, barY, Math.round(barWidth * fraction), 4);

  // Notches at the quarters make a bar easy to read as "about a third left".
  ctx.fillStyle = c.inkOutline;
  for (const mark of [0.25, 0.5, 0.75]) {
    ctx.fillRect(barX + Math.round(barWidth * mark), barY, 1, 4);
  }
}

// Top right: what tonight has been worth so far.
function drawPursePanel(ctx, world) {
  const c = CONFIG.colors;
  const { width: screenWidth } = CONFIG.screen;

  const width = 66;
  const x = screenWidth - width - 4;
  const y = 4;

  panel(ctx, x, y, width, 21);

  drawText(ctx, 'CASH', x + 4, y + 3, { color: c.hudLabel });
  drawText(ctx, `${world.profile.cash}`, x + width - 4, y + 3, {
    color: c.cash,
    bold: true,
    align: 'right',
  });

  drawText(ctx, 'STOPPED', x + 4, y + 12, { color: c.hudLabel });
  drawText(ctx, `${world.scalpersStopped}`, x + width - 4, y + 12, {
    color: c.hudValue,
    align: 'right',
  });
}

// A dim plate with a lighter top edge, so panels sit ON the scene rather than
// floating over it as raw text.
function panel(ctx, x, y, width, height) {
  const c = CONFIG.colors;

  ctx.fillStyle = c.hudPanel;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = c.hudEdge;
  ctx.fillRect(x, y, width, 1);
}

// The weapon bar, bottom right: one slot per weapon in the game, always all
// of them. Locked slots stay visible and empty so you can see what there is
// to buy and which number it'll be — the numbers never shuffle around as you
// unlock things.
export function drawWeaponBar(ctx, world) {
  const { width, height } = CONFIG.screen;
  const guard = world.guard;

  const slotWidth = 18;
  const slotHeight = 15;
  const gap = 2;

  const totalWidth = CONFIG.weapons.length * slotWidth + (CONFIG.weapons.length - 1) * gap;
  const startX = width - 4 - totalWidth;
  const slotY = height - 4 - slotHeight;

  CONFIG.weapons.forEach((weapon, index) => {
    const x = startX + index * (slotWidth + gap);
    const owned = ownsWeapon(world.profile, weapon.id);
    const active = guard.weaponId === weapon.id;

    drawWeaponSlot(ctx, weapon, x, slotY, slotWidth, slotHeight, index, owned, active);
  });

  drawAmmoReadout(ctx, world, width - 4, slotY - 11);
}

function drawWeaponSlot(ctx, weapon, x, y, slotWidth, slotHeight, index, owned, active) {
  const c = CONFIG.colors;

  ctx.fillStyle = active ? c.slotEdgeActive : c.slotEdge;
  ctx.fillRect(x - 1, y - 1, slotWidth + 2, slotHeight + 2);

  ctx.fillStyle = owned ? c.slotFilled : c.slotEmpty;
  ctx.fillRect(x, y, slotWidth, slotHeight);

  drawText(ctx, `${index + 1}`, x + 2, y + 2, {
    color: active ? c.slotNumberActive : c.slotNumber,
  });

  // Empty slots stay empty. Seeing a blank 3 and 4 is what tells you there's
  // more to buy without spoiling what it looks like.
  if (!owned) return;

  const icon = getIconSize();
  drawWeaponIcon(
    ctx,
    weapon.id,
    x + Math.round((slotWidth - icon.width) / 2) + 1,
    y + Math.round((slotHeight - icon.height) / 2),
  );
}

// What's left in the gun you're holding, sitting just above the slots.
//
// Rounds are drawn as individual ticks rather than a number, because at a
// glance "nearly empty" is what matters, not the exact count. Above about
// twenty rounds that stops being readable, so those fall back to a figure.
function drawAmmoReadout(ctx, world, right, baseY) {
  const c = CONFIG.colors;
  const guard = world.guard;
  const weapon = getWeapon(guard.weaponId);
  const rounds = getRoundsLeft(guard);

  if (isReloading(guard)) {
    const barWidth = 52;
    const barX = right - barWidth;

    ctx.fillStyle = c.inkOutline;
    ctx.fillRect(barX - 1, baseY + 1, barWidth + 2, 6);
    ctx.fillStyle = c.reloadBarTrack;
    ctx.fillRect(barX, baseY + 2, barWidth, 4);
    ctx.fillStyle = c.reloadBar;
    ctx.fillRect(barX, baseY + 2, Math.round(barWidth * getReloadProgress(guard)), 4);

    drawText(ctx, 'RELOADING', barX - 4, baseY, {
      color: c.reloadBar,
      outlineColor: c.inkOutline,
      align: 'right',
    });
    return;
  }

  drawReserveCount(ctx, guard, weapon, right, baseY - 10);

  const lowThreshold = Math.max(1, Math.ceil(weapon.magazineSize * 0.25));
  const color = rounds === 0 ? c.ammoEmpty : rounds <= lowThreshold ? c.ammoLow : c.ammoFull;

  if (weapon.magazineSize <= 20) {
    // The exact count beside the ticks: ticks say "nearly empty" at a glance,
    // the number says how many shots you can still afford.
    drawText(ctx, `${rounds}`, right - 4 - weapon.magazineSize * 4, baseY + 1, {
      color,
      outlineColor: c.inkOutline,
      bold: true,
      align: 'right',
    });
    for (let i = 0; i < weapon.magazineSize; i++) {
      const x = right - 3 - i * 4;
      ctx.fillStyle = c.inkOutline;
      ctx.fillRect(x - 1, baseY, 4, 8);
      ctx.fillStyle = i < rounds ? color : c.reloadBarTrack;
      ctx.fillRect(x, baseY + 1, 2, 6);
    }
    return;
  }

  drawText(ctx, `${rounds} / ${weapon.magazineSize}`, right, baseY + 1, {
    color,
    outlineColor: c.inkOutline,
    bold: true,
    align: 'right',
  });
}

// Spare rounds behind the magazine, above the ammo ticks.
//
// The pistol says nothing at all, because it never runs out and a permanent
// infinity symbol is just noise.
function drawReserveCount(ctx, guard, weapon, right, y) {
  const c = CONFIG.colors;
  const reserve = getReserveLeft(guard);

  if (reserve === Infinity) return;

  const color = reserve === 0
    ? c.reserveAmmoOut
    : reserve <= weapon.magazineSize
      ? c.reserveAmmoLow
      : c.reserveAmmo;

  drawText(ctx, reserve === 0 ? 'NO SPARE' : `+${reserve}`, right, y, {
    color,
    outlineColor: c.inkOutline,
    align: 'right',
  });
}

// =============================================================================
// TITLE, PAUSE, INSTRUCTIONS AND OPTIONS
// =============================================================================

// THE RESELLER's health, across the top, plus whatever he's about to do.
//
// The state caption matters more than the bar. A health bar tells you how the
// fight is going; the caption tells you what to do in the next second.
export function drawBossBar(ctx, boss) {
  const { width } = CONFIG.screen;
  const c = CONFIG.colors;

  // Along the very top, in the gap BETWEEN the night/wall panel (left) and the
  // cash/combo stack (right). It used to sit at y=56, right on the boss's head
  // and under the loot readout.
  const barWidth = 176;
  const barHeight = 6;
  const barX = Math.round((width - barWidth) / 2);
  const barY = 13;

  drawText(ctx, CONFIG.boss.name, width / 2, barY - 10, {
    color: boss.enraged ? c.weakPointOpen : c.ammoFull,
    outlineColor: c.inkOutline,
    bold: true,
    align: 'center',
  });

  const healthPercent = Math.max(0, Math.ceil((boss.health / boss.maxHealth) * 100));
  drawText(ctx, `${healthPercent}%`, barX, barY - 10, {
    color: c.hudValue,
    outlineColor: c.inkOutline,
    bold: true,
  });
  drawText(ctx, boss.enraged ? 'P2' : 'P1', barX + barWidth, barY - 10, {
    color: boss.enraged ? c.weakPointOpen : c.hudLabel,
    outlineColor: c.inkOutline,
    bold: true,
    align: 'right',
  });

  ctx.fillStyle = c.bossBarEdge;
  ctx.fillRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4);
  ctx.fillStyle = c.bossBarTrack;
  ctx.fillRect(barX, barY, barWidth, barHeight);

  const fraction = Math.max(0, boss.health / boss.maxHealth);
  ctx.fillStyle = c.bossBarFill;
  ctx.fillRect(barX, barY, Math.round(barWidth * fraction), barHeight);

  // The halfway mark, so you can see the second gear coming.
  ctx.fillStyle = c.bossBarEdge;
  ctx.fillRect(barX + Math.round(barWidth * CONFIG.boss.enragedAtHealthFraction), barY, 1, barHeight);

  drawBossCaption(ctx, boss, barY + barHeight + 3);
  drawBossAnnouncement(ctx, boss);
}

// Short flash for the moments the caption does not already say (the roar into
// phase 2, the boss shouting for backup). Sits under the radio ticker.
function drawBossAnnouncement(ctx, boss) {
  if (!boss.announcement || boss.announcementTimer <= 0) return;
  if (boss.announcement !== 'ENRAGED' && boss.announcement !== 'CALLING FRIENDS') return;
  if (Math.floor(boss.announcementTimer * 8) % 2 === 1) return;
  drawText(ctx, boss.announcement, CONFIG.screen.width / 2, 56, {
    color: CONFIG.colors.weakPointOpen,
    outlineColor: CONFIG.colors.inkOutline,
    bold: true,
    scale: 2,
    align: 'center',
  });
}

function drawBossCaption(ctx, boss, y) {
  const { width } = CONFIG.screen;
  const c = CONFIG.colors;

  const caption = getBossCaption(boss);
  if (!caption) return;

  drawText(ctx, caption.text, width / 2, y, {
    color: caption.color,
    outlineColor: c.inkOutline,
    bold: caption.loud,
    align: 'center',
  });

  // While the window is open, a countdown bar shows exactly how long is left.
  // Knowing you have half a second rather than 'some time' is the difference
  // between committing to the shot and dithering.
  if (boss.state !== BOSS_STATE.WINDING_UP) return;

  const window = boss.enraged
    ? CONFIG.boss.windupSecondsEnraged
    : CONFIG.boss.windupSeconds;
  const left = Math.max(0, 1 - boss.stateTimer / window);

  const barWidth = 70;
  const barX = Math.round((width - barWidth) / 2);

  ctx.fillStyle = c.inkOutline;
  ctx.fillRect(barX - 1, y + 10, barWidth + 2, 5);
  ctx.fillStyle = c.bossBarTrack;
  ctx.fillRect(barX, y + 11, barWidth, 3);
  ctx.fillStyle = c.weakPointGlow;
  ctx.fillRect(barX, y + 11, Math.round(barWidth * left), 3);
}

function getBossCaption(boss) {
  const c = CONFIG.colors;

  switch (boss.state) {
    case BOSS_STATE.WINDING_UP:
      return { text: 'SHOOT THE WEAK POINT', color: c.weakPointGlow, loud: true };
    case BOSS_STATE.CHARGING:
      return { text: 'INCOMING', color: c.weakPointOpen, loud: true };
    case BOSS_STATE.STAGGERED:
      return { text: 'STAGGERED - HIT HIM', color: c.cash, loud: true };
    case BOSS_STATE.RAIDING:
      return { text: 'HE IS AT THE MACHINE', color: c.weakPointOpen, loud: true };
    case BOSS_STATE.ATTACKING:
      return { text: 'HE IS ON THE BARRICADE', color: c.ammoLow, loud: false };
    default:
      return boss.enraged
        ? { text: 'ENRAGED', color: c.weakPointOpen, loud: false }
        : null;
  }
}

// "NIGHT 3" across the middle of the screen as a shift begins, with how many
// are coming. Fades out rather than snapping away mid-fight.
export function drawNightBanner(ctx, world) {
  const { width } = CONFIG.screen;
  const c = CONFIG.colors;

  const fadeOverSeconds = 0.8;
  const fade = Math.min(world.nightBannerTimer / fadeOverSeconds, 1);

  ctx.save();
  ctx.globalAlpha = fade;

  drawText(ctx, `NIGHT ${world.day}`, width / 2, 46, {
    color: c.waveBanner,
    outlineColor: c.inkOutline,
    bold: true,
    scale: 3,
    align: 'center',
  });

  drawText(ctx, `${getAssaultSize(world.day)} SCALPERS INCOMING`, width / 2, 74, {
    color: c.gameOverText,
    outlineColor: c.inkOutline,
    align: 'center',
  });

  ctx.restore();
}

// Small corner readouts. These are for you, not the player — they get switched
// off with CONFIG.debug.showDebug.
export function drawDebugReadout(ctx, world, fps) {
  const { height } = CONFIG.screen;
  const c = CONFIG.colors;

  const lines = [`${fps} FPS`];

  if (CONFIG.debug.showPosition) {
    lines.push(`X ${Math.round(world.guard.x)} Y ${Math.round(world.guard.y)}`);
  }
  if (CONFIG.debug.showBulletCount) {
    lines.push(`BULLETS ${world.bullets.length}`);
  }
  if (CONFIG.debug.showScalperCount) {
    lines.push(`SCALPERS ${world.scalpers.length}`);
    lines.push(`STOPPED ${world.scalpersStopped}`);
    lines.push(`PACKS ${world.machine.packsRemaining}`);
    lines.push(
      `NIGHT ${world.day} ${Math.round(getNightProgress(world) * 100)}% IN ${world.scalpersSpawnedTonight}/${getAssaultSize(world.day)} $${world.profile.cash}`,
    );
  }

  // Tucked under the HUD panels so the two don't fight for the same corner.
  lines.forEach((line, index) => {
    drawText(ctx, line, 4, 48 + index * 9, { color: c.debugText });
  });

  drawText(ctx, CONFIG.debug.buildLabel, 4, height - 11, { color: c.debugLabel });
}

// An 8-bit crosshair drawn where your mouse is. The real cursor is hidden by
// CSS, so this is the only pointer you see over the game.
export function drawCrosshair(ctx) {
  const mouse = getMousePosition();
  const x = Math.round(mouse.x);
  const y = Math.round(mouse.y);

  ctx.fillStyle = CONFIG.colors.crosshair;

  // Four short ticks with a gap in the middle, so the thing you're aiming at
  // stays visible instead of being covered by your own crosshair.
  ctx.fillRect(x - 5, y, 3, 1);
  ctx.fillRect(x + 3, y, 3, 1);
  ctx.fillRect(x, y - 5, 1, 3);
  ctx.fillRect(x, y + 3, 1, 3);
}
