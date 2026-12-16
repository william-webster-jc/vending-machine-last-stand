// =============================================================================
// meta-ui.js — small drawing helpers shared by the RECORDS, MUTATORS and
// run-summary screens, so they all look like one family.
// =============================================================================

import { CONFIG } from '../config.js';
import { drawText } from '../font.js';

export function drawBackdrop(ctx, title, subtitle = '') {
  const { width, height } = CONFIG.screen;
  ctx.fillStyle = 'rgba(8, 6, 14, 0.93)';
  ctx.fillRect(0, 0, width, height);

  drawText(ctx, title, width / 2, 8, {
    color: CONFIG.colors.gameOverTitle,
    outlineColor: CONFIG.colors.inkOutline,
    bold: true,
    scale: 2,
    align: 'center',
  });
  if (subtitle) {
    drawText(ctx, subtitle, width / 2, 28, { color: '#9aa0b4', align: 'center' });
  }
}

// One highlighted list row, in the same pink bar style as the real menus.
export function drawRow(ctx, y, label, value, selected, options = {}) {
  const { width } = CONFIG.screen;
  const c = CONFIG.colors;
  const dim = options.dim === true;

  if (selected) {
    ctx.fillStyle = c.menuHighlightEdge;
    ctx.fillRect(0, y - 2, width, 11);
    ctx.fillStyle = c.menuHighlightBar;
    ctx.fillRect(0, y - 1, width, 9);
  }
  const textColor = selected ? c.menuItemSelected : dim ? '#5d6275' : c.menuItem;
  drawText(ctx, label, 14, y, { color: textColor, outlineColor: c.inkOutline });
  if (value) {
    drawText(ctx, value, width - 14, y, {
      color: selected ? c.menuHighlightAccent : options.valueColor || textColor,
      outlineColor: c.inkOutline,
      align: 'right',
    });
  }
}

export function drawFooter(ctx, text) {
  drawText(ctx, text, CONFIG.screen.width / 2, CONFIG.screen.height - 12, {
    color: '#7ae0b0',
    align: 'center',
  });
}

export function formatDuration(totalSeconds) {
  const whole = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}
