// =============================================================================
// meta-toasts.js — little pop-up banners ("ACHIEVEMENT UNLOCKED").
//
// A toast slides in at the top-right, stays a few seconds, then slides out.
// They queue up, so unlocking three things at once shows them one after
// another instead of drawing on top of each other.
// =============================================================================

import { CONFIG } from '../config.js';
import { drawText } from '../font.js';

const SLIDE_SECONDS = 0.35;
const MAX_VISIBLE = 2;

const waiting = [];
const visible = [];

export function pushToast(heading, text, color = '#ffd24a') {
  waiting.push({ heading, text, color, age: 0 });
}

export function clearToasts() {
  waiting.length = 0;
  visible.length = 0;
}

export function activeToastCount() {
  return waiting.length + visible.length;
}

export function updateToasts(deltaSeconds, holdSeconds) {
  for (const toast of visible) toast.age += deltaSeconds;

  for (let i = visible.length - 1; i >= 0; i--) {
    if (visible[i].age >= holdSeconds + SLIDE_SECONDS * 2) visible.splice(i, 1);
  }

  while (visible.length < MAX_VISIBLE && waiting.length > 0) {
    visible.push(waiting.shift());
  }
}

// 0 = fully off-screen, 1 = fully in place.
function slideAmount(toast, holdSeconds) {
  if (toast.age < SLIDE_SECONDS) return toast.age / SLIDE_SECONDS;
  const outStart = holdSeconds + SLIDE_SECONDS;
  if (toast.age > outStart) return Math.max(0, 1 - (toast.age - outStart) / SLIDE_SECONDS);
  return 1;
}

export function drawToasts(ctx, holdSeconds) {
  const panelWidth = 132;
  const panelHeight = 24;

  visible.forEach((toast, index) => {
    const slide = slideAmount(toast, holdSeconds);
    const x = Math.round(CONFIG.screen.width - panelWidth * slide);
    const y = 4 + index * (panelHeight + 3);

    ctx.fillStyle = '#0d0a14';
    ctx.fillRect(x - 1, y - 1, panelWidth + 2, panelHeight + 2);
    ctx.fillStyle = '#1d1830';
    ctx.fillRect(x, y, panelWidth, panelHeight);
    ctx.fillStyle = toast.color;
    ctx.fillRect(x, y, 3, panelHeight);

    drawText(ctx, toast.heading, x + 8, y + 3, { color: toast.color });
    drawText(ctx, toast.text, x + 8, y + 13, { color: '#f4f0e4' });
  });
}
