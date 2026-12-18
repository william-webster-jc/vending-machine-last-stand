// =============================================================================
// boss-entrance.js — how THE RESELLER arrives: from BEHIND the horde.
//
// A stockroom door in the back wall rattles under a warning banner, then bursts
// open. Only at that moment does the boss exist (world.boss is created), so the
// boss bar, the boss music and the roar all start on the same beat as the bang.
// =============================================================================

import { CONFIG } from '../config.js';
import { addShake, spawnSplinters } from '../juice.js';
import { playBarricadeHit, playBossSlam } from '../audio.js';
import { drawText } from '../font.js';
import { createBoss } from './boss.js';

export function getBossLaneY() {
  return CONFIG.world.walkTopY - CONFIG.boss.laneBehindCrowd;
}

// Called once, when the night reaches the boss's arrival point.
export function startBossEntrance(world) {
  if (world.bossEntrance) return;
  world.bossEntrance = { timer: 0, burst: false, lastThump: -1 };
}

export function updateBossEntrance(world, deltaSeconds) {
  const entrance = world.bossEntrance;
  if (!entrance || entrance.burst) return;

  entrance.timer += deltaSeconds;

  // Heavy thumps from the other side of the door, getting closer together.
  const thumpNumber = Math.floor(Math.pow(entrance.timer, 1.4) * 1.3);
  if (thumpNumber !== entrance.lastThump && entrance.timer < CONFIG.boss.doorRattleSeconds) {
    entrance.lastThump = thumpNumber;
    addShake(world, 1.5);
    playBarricadeHit();
  }

  if (entrance.timer >= CONFIG.boss.doorRattleSeconds) burstOpen(world, entrance);
}

function burstOpen(world, entrance) {
  entrance.burst = true;
  entrance.openTimer = 0;
  world.boss = createBoss(world.day);

  addShake(world, CONFIG.juice.shakeOnBossSlam);
  playBossSlam();
  for (let i = 0; i < 8; i++) {
    spawnSplinters(world, CONFIG.boss.doorX + (i - 4) * 5, getBossLaneY() - 10 - i * 8);
  }
}

// Seconds since the door burst (0 before), for the swing-open animation.
export function tickBossDoor(world, deltaSeconds) {
  const entrance = world.bossEntrance;
  if (entrance && entrance.burst) entrance.openTimer += deltaSeconds;
}

// True while the warning is up and he has not yet arrived.
export function isBossIncoming(world) {
  return Boolean(world.bossEntrance) && !world.bossEntrance.burst;
}

// -----------------------------------------------------------------------------
// DRAWING
// -----------------------------------------------------------------------------

const DOOR_WIDTH = 50;
const DOOR_HEIGHT = 96;

// The stockroom door. Closed and shuddering during the warning, then a dark
// open doorway with the door leaf hanging off its hinge.
export function drawBossDoor(ctx, world) {
  const entrance = world.bossEntrance;
  if (!entrance) return;

  const centerX = CONFIG.boss.doorX;
  const baseY = getBossLaneY() + 3;
  const left = Math.round(centerX - DOOR_WIDTH / 2);
  const top = baseY - DOOR_HEIGHT;

  // Frame and the dark stockroom beyond.
  ctx.fillStyle = '#14101c';
  ctx.fillRect(left - 3, top - 3, DOOR_WIDTH + 6, DOOR_HEIGHT + 3);
  ctx.fillStyle = entrance.burst ? '#05030a' : '#1c1626';
  ctx.fillRect(left, top, DOOR_WIDTH, DOOR_HEIGHT);

  if (!entrance.burst) {
    const jitter = Math.floor(entrance.timer * 40) % 2 === 0 ? 1 : -1;
    const closeness = entrance.timer / CONFIG.boss.doorRattleSeconds;
    drawDoorLeaf(ctx, left + (jitter > 0 ? Math.round(closeness * 2) : 0), top, DOOR_WIDTH);
    drawWarningLight(ctx, centerX, top - 8, entrance.timer);
    return;
  }

  // Red glow spilling out, then the leaf swung back against the wall.
  const glow = Math.max(0, 1 - entrance.openTimer / 2.5);
  ctx.fillStyle = `rgba(255, 60, 80, ${0.35 * glow})`;
  ctx.fillRect(left, top, DOOR_WIDTH, DOOR_HEIGHT);
  drawDoorLeaf(ctx, left + DOOR_WIDTH - 6, top, 6);
  drawWarningLight(ctx, centerX, top - 8, entrance.openTimer * 0.5);
}

function drawDoorLeaf(ctx, x, y, width) {
  ctx.fillStyle = '#4a4f60';
  ctx.fillRect(x, y, width, DOOR_HEIGHT);
  ctx.fillStyle = '#343848';
  ctx.fillRect(x, y, width, 3);
  if (width > 20) {
    ctx.fillStyle = '#ffd24a';
    for (let stripe = 0; stripe < 6; stripe++) ctx.fillRect(x + stripe * 9, y + DOOR_HEIGHT - 10, 4, 4);
    ctx.fillStyle = '#2a2e3c';
    ctx.fillRect(x + width - 8, y + 48, 4, 8);
  }
}

function drawWarningLight(ctx, x, y, time) {
  const on = Math.floor(time * 6) % 2 === 0;
  ctx.fillStyle = '#12080f';
  ctx.fillRect(x - 5, y - 1, 10, 7);
  ctx.fillStyle = on ? '#ff3a4a' : '#6a2030';
  ctx.fillRect(x - 4, y, 8, 5);
}

// The banner across the top while the door is rattling.
export function drawBossWarning(ctx, world) {
  if (!isBossIncoming(world)) return;
  const flashOn = Math.floor(world.bossEntrance.timer * 5) % 2 === 0;

  // Only as wide as the gap between the machine area and the loot readout on
  // the right, so it never lies on top of the HUD.
  const bannerLeft = 96;
  const bannerWidth = 176;
  const centerX = bannerLeft + bannerWidth / 2;
  ctx.fillStyle = 'rgba(40, 0, 10, 0.6)';
  ctx.fillRect(bannerLeft, 92, bannerWidth, 22);
  drawText(ctx, 'WARNING', centerX, 95, {
    color: flashOn ? '#ff4d6a' : '#ffd479',
    outlineColor: CONFIG.colors.inkOutline,
    bold: true,
    align: 'center',
  });
  drawText(ctx, 'THE RESELLER IS BREAKING IN', centerX, 105, {
    color: '#f2e9ff',
    outlineColor: CONFIG.colors.inkOutline,
    align: 'center',
  });
}
