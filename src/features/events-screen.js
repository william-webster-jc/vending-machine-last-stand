// =============================================================================
// events-screen.js — the briefing you see before a night that has a twist.
//
// "Screens" are full-screen pages a feature owns. The game shows this one
// between the shop and the night, and moves on when we call leaveScreen().
// =============================================================================

import { CONFIG } from '../config.js';
import { drawText, drawTextWithShadow, measureText } from '../font.js';
import { consumeAnyPress } from '../input.js';
import { leaveScreen } from '../game.js';
import { MODIFIERS } from './events-data.js';
import { drawModifierIcon } from './events-art.js';

const MIN_SECONDS_BEFORE_SKIP = 0.5;
// A bot (or a distracted human) never gets stuck here forever.
const AUTO_CONTINUE_SECONDS = 20;

function getBriefingState(world) {
  return world.fx && world.fx.events ? world.fx.events : null;
}

function update(world, profile, deltaSeconds) {
  const state = getBriefingState(world);
  if (!state) {
    leaveScreen();
    return;
  }
  state.briefingSeconds = (state.briefingSeconds || 0) + deltaSeconds;

  const pressed = consumeAnyPress();
  const canSkip = state.briefingSeconds > MIN_SECONDS_BEFORE_SKIP;
  if ((pressed && canSkip) || state.briefingSeconds > AUTO_CONTINUE_SECONDS) leaveScreen();
}

// Pick the largest title size that fits the screen.
function titleScale(text, maxWidth) {
  for (const scale of [4, 3, 2]) {
    if (measureText(text, scale, true) <= maxWidth) return scale;
  }
  return 1;
}

function drawBulletLines(ctx, lines, x, y, sign, color) {
  lines.forEach((line, index) => {
    drawText(ctx, sign, x, y + index * 11, { color, bold: true });
    drawText(ctx, line, x + 10, y + index * 11, { color: '#d8dce8' });
  });
}

function draw(ctx, world) {
  const state = getBriefingState(world);
  const modifier = state && MODIFIERS[state.modifier];
  if (!modifier) return;

  const { width, height } = CONFIG.screen;
  const seconds = state.briefingSeconds || 0;

  ctx.fillStyle = '#07080d';
  ctx.fillRect(0, 0, width, height);

  // Faint scan lines: it is a memo off an old printer.
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < height; y += 3) ctx.fillRect(0, y, width, 1);

  // Coloured stripe top and bottom, hazard-tape style.
  for (let x = 0; x < width; x += 12) {
    ctx.fillStyle = (x / 12) % 2 === 0 ? modifier.color : '#07080d';
    ctx.fillRect(x, 0, 6, 4);
    ctx.fillRect(x + 6, height - 4, 6, 4);
  }

  drawText(ctx, `NIGHT ${world.day} BRIEFING`, width / 2, 14, { color: '#8a90a8', align: 'center' });

  const scale = titleScale(modifier.title, width - 60);
  drawTextWithShadow(ctx, modifier.title, width / 2, 28, {
    color: modifier.color, scale, bold: true, align: 'center', shadowColor: '#000000',
  });

  const afterTitle = 28 + 7 * scale + 8;
  drawText(ctx, modifier.tagline, width / 2, afterTitle, { color: '#e8e4d0', align: 'center' });

  const boxTop = afterTitle + 18;
  drawModifierIcon(ctx, state.modifier, 24, boxTop, modifier.color, seconds);

  const textX = 70;
  drawText(ctx, 'AGAINST YOU', textX, boxTop, { color: '#ff7a6a' });
  drawBulletLines(ctx, modifier.cons, textX, boxTop + 10, '-', '#ff7a6a');

  const prosTop = boxTop + 12 + modifier.cons.length * 11;
  drawText(ctx, 'IN YOUR FAVOUR', textX, prosTop, { color: '#6aff9a' });
  drawBulletLines(ctx, modifier.pros, textX, prosTop + 10, '+', '#6aff9a');

  drawText(ctx, `TIP: ${modifier.tip}`, width / 2, height - 36, { color: '#a0a8c0', align: 'center' });

  if (Math.floor(seconds * 2) % 2 === 0) {
    drawText(ctx, 'PRESS ANY KEY TO CLOCK ON', width / 2, height - 20, {
      color: '#ffffff', align: 'center', outlineColor: '#000000',
    });
  }
}

export const briefingScreen = { update, draw };
