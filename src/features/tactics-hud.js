// =============================================================================
// features/tactics-hud.js — drawing for the tactics feature: cooldown icons
// (bottom left), floor traps, and the falling sale sign.
// =============================================================================

import { CONFIG } from '../config.js';
import { drawText } from '../font.js';
import { drawSprite } from '../sprites.js';
import { ABILITY_KEYS, abilityConfig } from './tactics-abilities.js';
import './tactics-art.js';

const SLOT_W = 26;
const SLOT_H = 24;

export function drawTacticsHud(ctx, world, state, traps, stock) {
  // Sits above the core's bottom-left control hint line.
  const y = CONFIG.screen.height - 16 - SLOT_H;

  ABILITY_KEYS.forEach((key, i) => {
    const x = 4 + i * (SLOT_W + 3);
    const cfg = abilityConfig(key);
    const left = state.cooldowns[key];
    const ready = left <= 0;

    ctx.fillStyle = ready ? cfg.color : '#0d0a14';
    ctx.fillRect(x - 1, y - 1, SLOT_W + 2, SLOT_H + 2);
    ctx.fillStyle = '#1c2030';
    ctx.fillRect(x, y, SLOT_W, SLOT_H);

    drawAbilityGlyph(ctx, key, x, y, ready ? cfg.color : '#5a6070');

    // Cooldown sweeps upward off the icon as it recharges.
    if (!ready) {
      const covered = Math.round(SLOT_H * Math.min(1, left / cfg.cooldownSeconds));
      ctx.fillStyle = 'rgba(8,8,16,0.72)';
      ctx.fillRect(x, y + SLOT_H - covered, SLOT_W, covered);
      drawText(ctx, `${Math.ceil(left)}`, x + SLOT_W - 2, y + 2, { color: '#f4f0d8', outlineColor: '#0d0a14', align: 'right' });
    }

    drawText(ctx, key.toUpperCase(), x + 2, y + 2, { color: ready ? '#f4f0d8' : '#8a90a0' });
    drawText(ctx, cfg.shortName, x + SLOT_W / 2, y + SLOT_H - 8, { color: ready ? '#f4f0d8' : '#6a7080', align: 'center' });
  });

  // How many traps are waiting on the floor, so you know what's in play.
  if (traps.length > 0) {
    drawText(ctx, `TRAPS ${traps.length}`, 4, y - 9, { color: '#e8c020', outlineColor: '#0d0a14' });
  }

  if (state.alarmTimer > 0 && Math.floor(state.alarmTimer * 8) % 2 === 0) {
    ctx.fillStyle = 'rgba(210,40,32,0.18)';
    ctx.fillRect(0, 0, CONFIG.screen.width, CONFIG.screen.height);
  }
  if (state.alarmTimer > 0) {
    drawText(ctx, 'ALARM!', CONFIG.screen.width / 2, 30, { color: '#ff5040', outlineColor: '#0d0a14', bold: true, align: 'center' });
  }
}

// Tiny icons built from rectangles: bell, wrench-cross, sale tag.
function drawAbilityGlyph(ctx, key, x, y, color) {
  const cx = x + SLOT_W / 2;
  const cy = y + 12;
  ctx.fillStyle = color;
  if (key === 'q') {
    ctx.fillRect(cx - 3, cy - 4, 6, 6);
    ctx.fillRect(cx - 5, cy + 1, 10, 2);
    ctx.fillRect(cx - 1, cy + 3, 2, 2);
  } else if (key === 'e') {
    ctx.fillRect(cx - 5, cy - 1, 10, 3);
    ctx.fillRect(cx - 1, cy - 5, 3, 10);
  } else {
    ctx.fillRect(cx - 6, cy - 3, 12, 7);
    ctx.fillStyle = '#1c2030';
    ctx.fillRect(cx - 4, cy - 1, 2, 3);
  }
}

export function drawTrapsOnFloor(ctx, traps) {
  const spriteOf = { wet: 'tactics-wet-floor', barrel: 'tactics-barrel', tacks: 'tactics-tacks' };
  for (const trap of traps) {
    const blink = trap.triggered && Math.floor(trap.fuse * 10) % 2 === 0;
    drawSprite(ctx, spriteOf[trap.type], 'idle', Math.round(trap.x), Math.round(trap.y), { flash: blink });
  }
}

export function drawSigns(ctx, state) {
  const cfg = abilityConfig('f');
  for (const sign of state.signs) {
    const left = Math.max(0, sign.timer / cfg.lureSeconds);

    // Target ring grows as the sign comes down so you can see the danger zone.
    ctx.strokeStyle = 'rgba(255,210,58,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(sign.x, sign.y, cfg.blastRadius * (1 - left * 0.4), cfg.blastRadius * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();

    drawSprite(ctx, 'tactics-sale-sign', 'idle', Math.round(sign.x), Math.round(sign.y - left * 140));
    drawText(ctx, 'ATTENTION SHOPPERS! SALE!', sign.x, sign.y - 24, { color: '#ffd23a', outlineColor: '#0d0a14', align: 'center' });
  }
}
