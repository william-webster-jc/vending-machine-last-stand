// =============================================================================
// events-art.js — everything the night events draw: the darkness, the fog,
// the manager, the ammo crate, the radio ticker and the briefing icons.
//
// Overlays (darkness, fog) are drawn on top of the world but under the HUD, so
// your health and ammo never disappear into the dark.
// =============================================================================

import { CONFIG } from '../config.js';
import { defineSprite, drawSprite } from '../sprites.js';
import { drawText, measureText } from '../font.js';
import { getMousePosition } from '../input.js';

// -----------------------------------------------------------------------------
// SPRITES
// -----------------------------------------------------------------------------

// The store manager: white shirt, loud tie, clipboard. Faces left.
defineSprite('events-manager', {
  palette: {
    k: '#14101a', s: '#e2b48c', h: '#4a3020', w: '#e8e8e8', g: '#a8aab8',
    t: '#d02a2a', p: '#2a3a5a', b: '#0c0c10', c: '#c9a24a',
  },
  outline: '#0a0810',
  frames: {
    walkA: [
      '...hhhh...',
      '..hhhhhh..',
      '..ssssss..',
      '..skssks..',
      '..ssssss..',
      '...ssss...',
      '..wwttww..',
      '.wwwttwww.',
      '.wwwttwwwc',
      '.swwwtwwcc',
      '..wwwwww..',
      '..wwwwww..',
      '..pppppp..',
      '..pppppp..',
      '..pp..pp..',
      '..pp..pp..',
      '..bb..bb..',
    ],
    walkB: [
      '...hhhh...',
      '..hhhhhh..',
      '..ssssss..',
      '..skssks..',
      '..ssssss..',
      '...ssss...',
      '..wwttww..',
      '.wwwttwww.',
      '.wwwttwwwc',
      '.swwwtwwcc',
      '..wwwwww..',
      '..wwwwww..',
      '..pppppp..',
      '..pppppp..',
      '..ppp.pp..',
      '..ppp.pp..',
      '..bbb.bb..',
    ],
  },
});

// A cardboard ammo crate with a green cross-strap so it reads as supplies.
defineSprite('events-crate', {
  palette: { o: '#3a2a14', b: '#b8864a', l: '#d8a868', g: '#2fa84a', y: '#ffe066' },
  outline: '#0a0810',
  frames: {
    idle: [
      '.oooooooooo.',
      'oblllllllllo',
      'obbbggggbbbo',
      'obbbggggbbbo',
      'oggggyyggggo',
      'obbbggggbbbo',
      'obbbggggbbbo',
      'oooooooooooo',
    ],
  },
});

// -----------------------------------------------------------------------------
// DARKNESS (blackout, flickering lights)
// -----------------------------------------------------------------------------

let darknessLayer = null;

// A scratch canvas the size of the screen. Created once, reused every frame.
function getDarknessLayer() {
  if (darknessLayer) return darknessLayer;
  const { width, height } = CONFIG.screen;
  if (typeof OffscreenCanvas !== 'undefined') darknessLayer = new OffscreenCanvas(width, height);
  else if (typeof document !== 'undefined') {
    darknessLayer = document.createElement('canvas');
    darknessLayer.width = width;
    darknessLayer.height = height;
  }
  return darknessLayer;
}

// Cuts a soft hole of light out of the darkness.
function carveLight(layerCtx, x, y, radius, strength) {
  const glow = layerCtx.createRadialGradient(x, y, 2, x, y, radius);
  glow.addColorStop(0, `rgba(0,0,0,${strength})`);
  glow.addColorStop(0.6, `rgba(0,0,0,${strength * 0.7})`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  layerCtx.fillStyle = glow;
  layerCtx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// Dark everywhere except: a flashlight circle around the crosshair, a faint
// glow round the guard, and the vending machine (it has its own light, and
// the player must always be able to see what they are protecting).
export function drawDarkness(ctx, world, cfg, darkness) {
  const { width, height } = CONFIG.screen;
  const layer = getDarknessLayer();

  if (!layer) {
    ctx.fillStyle = `rgba(2,3,10,${darkness * 0.6})`;
    ctx.fillRect(-12, -12, width + 24, height + 24);
    return;
  }

  const layerCtx = layer.getContext('2d');
  layerCtx.globalCompositeOperation = 'source-over';
  layerCtx.clearRect(0, 0, width, height);
  layerCtx.fillStyle = `rgba(2,3,12,${darkness})`;
  layerCtx.fillRect(0, 0, width, height);

  layerCtx.globalCompositeOperation = 'destination-out';
  const mouse = getMousePosition();
  const machine = CONFIG.machine;
  carveLight(layerCtx, mouse.x, mouse.y, cfg.flashlightRadius, 1);
  carveLight(layerCtx, world.guard.x, world.guard.y - 14, cfg.guardGlowRadius, 0.55);
  carveLight(layerCtx, machine.x + machine.width / 2, machine.footY - machine.height / 2, cfg.machineGlowRadius, 0.7);
  layerCtx.globalCompositeOperation = 'source-over';

  ctx.drawImage(layer, -0, -0);
}

// Scalper eyes glow through the dark, so you know something is out there even
// when you cannot see the rest of it.
export function drawGlowingEyes(ctx, world) {
  for (const scalper of world.scalpers) {
    const eyeY = Math.round(scalper.y - scalper.height * 0.78);
    const eyeX = Math.round(scalper.x - scalper.width * 0.22);
    const blink = Math.floor((world.elapsedSeconds + scalper.walkCycle) * 3) % 11 === 0;
    if (blink) continue;
    ctx.fillStyle = '#ff2a2a';
    ctx.fillRect(eyeX, eyeY, 1, 1);
    ctx.fillRect(eyeX + 3, eyeY, 1, 1);
    ctx.fillStyle = 'rgba(255,42,42,0.25)';
    ctx.fillRect(eyeX - 1, eyeY - 1, 6, 3);
  }
}

// -----------------------------------------------------------------------------
// FOG
// -----------------------------------------------------------------------------

// Clear near you, thick toward the scalpers' side, with soft banks drifting.
export function drawFog(ctx, world, cfg) {
  const { width, height } = CONFIG.screen;
  const thickness = cfg.thickness;

  const wash = ctx.createLinearGradient(0, 0, width, 0);
  wash.addColorStop(0, 'rgba(170,185,205,0)');
  wash.addColorStop(0.3, `rgba(170,185,205,${thickness * 0.4})`);
  wash.addColorStop(1, `rgba(176,190,210,${thickness})`);
  ctx.fillStyle = wash;
  ctx.fillRect(-12, -12, width + 24, height + 24);

  // Drifting banks: wide, pale, slow. The motion is what sells "fog".
  ctx.fillStyle = `rgba(214,224,236,${thickness * 0.22})`;
  for (let bank = 0; bank < 6; bank++) {
    const drift = (world.elapsedSeconds * (6 + bank * 2.5) + bank * 97) % (width + 140);
    const bankX = width - drift;
    const bankY = 100 + bank * 17;
    ctx.fillRect(bankX, bankY, 90, 6);
    ctx.fillRect(bankX + 14, bankY - 3, 56, 3);
    ctx.fillRect(bankX + 20, bankY + 6, 62, 3);
  }
  void height;
}

// -----------------------------------------------------------------------------
// ACTORS: the manager, the ammo crate, flank warnings
// -----------------------------------------------------------------------------

export function drawManager(ctx, manager, elapsed) {
  const step = Math.floor(elapsed * 6) % 2 === 0 ? 'walkA' : 'walkB';
  const bob = manager.walking ? (step === 'walkA' ? 0 : -1) : 0;
  drawSprite(ctx, 'events-manager', manager.walking ? step : 'walkA', manager.x, manager.y + bob, { flip: manager.vx > 0, scale: 2 });

  if (manager.paying) {
    const text = `+$${manager.bonus}`;
    const bubbleWidth = measureText(text) + 8;
    const bubbleX = Math.round(manager.x - bubbleWidth / 2);
    const bubbleY = Math.round(manager.y - 44);
    ctx.fillStyle = '#f4f0d8';
    ctx.fillRect(bubbleX, bubbleY, bubbleWidth, 11);
    ctx.fillRect(Math.round(manager.x) - 1, bubbleY + 11, 3, 3);
    ctx.fillStyle = '#0a0810';
    ctx.fillRect(bubbleX, bubbleY + 10, bubbleWidth, 1);
    drawText(ctx, text, manager.x, bubbleY + 2, { color: '#168a3a', align: 'center', bold: true });
  }
}

export function drawCrate(ctx, crate, elapsed) {
  const bounce = Math.abs(Math.sin(elapsed * 4)) * 3;
  drawSprite(ctx, 'events-crate', 'idle', crate.x, crate.y, { scale: 2 });
  // A bobbing arrow so nobody misses it, plus a blink when it is about to go.
  if (crate.timeLeft < 4 && Math.floor(elapsed * 6) % 2 === 0) return;
  ctx.fillStyle = '#ffe066';
  const ax = Math.round(crate.x);
  const ay = Math.round(crate.y - 22 - bounce);
  ctx.fillRect(ax - 2, ay, 5, 1);
  ctx.fillRect(ax - 1, ay + 1, 3, 1);
  ctx.fillRect(ax, ay + 2, 1, 1);
}

// Red arrows pulsing at both screen edges just before a flank rush.
export function drawFlankWarning(ctx, elapsed) {
  if (Math.floor(elapsed * 5) % 2 === 0) return;
  const { width } = CONFIG.screen;
  const y = CONFIG.world.walkBottomY - 30;
  ctx.fillStyle = '#ff3030';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(width - 6 - i * 2, y + i, 2, 7 - i * 2);
    ctx.fillRect(4 + i * 2, y + i, 2, 7 - i * 2);
  }
  drawText(ctx, '!', width - 18, y + 1, { color: '#ff3030', bold: true, outlineColor: '#0a0810' });
  drawText(ctx, '!', 12, y + 1, { color: '#ff3030', bold: true, outlineColor: '#0a0810' });
}

// -----------------------------------------------------------------------------
// RADIO TICKER
// -----------------------------------------------------------------------------

// A slim bar under the HUD. The message types itself out, holds, then clears.
export function drawTicker(ctx, ticker, elapsed, y = 29) {
  if (!ticker.current) return;
  // The strip sits BETWEEN the wall panel (left) and the loot/combo stack
  // (right). QA: a full-width bar used to cover the WALL label and the combo
  // counter. Long lines scroll: the newest letters stay visible at the right.
  const x = 96;
  const barWidth = 176;

  const fadeOut = Math.min(1, ticker.holdLeft / 0.6);
  ctx.save();
  ctx.globalAlpha = fadeOut;

  ctx.fillStyle = 'rgba(8,10,16,0.82)';
  ctx.fillRect(x, y, barWidth, 11);
  ctx.fillStyle = ticker.urgent ? '#ff5a3c' : '#4cd86a';
  ctx.fillRect(x, y, 2, 11);

  const lit = Math.floor(elapsed * 2) % 2 === 0;
  drawText(ctx, 'RADIO', x + 5, y + 2, { color: lit ? '#4cd86a' : '#256a36' });

  const shown = ticker.current.slice(0, Math.floor(ticker.typed));
  const textLeft = x + 40;
  const textRoom = barWidth - 42;
  ctx.beginPath();
  ctx.rect(textLeft, y, textRoom, 11);
  ctx.clip();
  const overflow = Math.max(0, measureText(shown) - textRoom);
  drawText(ctx, shown, textLeft - overflow, y + 2, { color: ticker.urgent ? '#ffd0c0' : '#e8f0e0' });
  ctx.restore();
}

// -----------------------------------------------------------------------------
// BRIEFING ICONS — small pixel pictures, one per modifier, drawn in a 32x32 box
// -----------------------------------------------------------------------------

export function drawModifierIcon(ctx, id, x, y, color, elapsed) {
  const px = (ox, oy, w, h, fill) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x + ox, y + oy, w, h);
  };

  px(0, 0, 32, 32, '#0a0c12');
  px(0, 0, 32, 1, color);
  px(0, 31, 32, 1, color);
  px(0, 0, 1, 32, color);
  px(31, 0, 1, 32, color);

  switch (id) {
    case 'blackFriday':
      px(6, 8, 20, 16, '#d02a2a');
      px(6, 8, 20, 2, '#ff7a5a');
      px(9, 12, 3, 3, '#0a0c12');
      drawText(ctx, '50', x + 14, y + 14, { color: '#ffffff' });
      break;
    case 'blackout':
      px(4, 4, 24, 24, '#04060c');
      // A flashlight at the top, throwing a cone of light that widens downward.
      for (let row = 0; row < 18; row++) {
        px(15 - Math.floor(row * 0.6), 10 + row, 2 + Math.floor(row * 1.2), 1, `rgba(255,240,160,${0.85 - row * 0.04})`);
      }
      px(13, 4, 6, 5, '#8896aa');
      px(14, 8, 4, 2, '#ffee99');
      break;
    case 'restock':
      px(5, 18, 10, 9, '#b8864a');
      px(17, 18, 10, 9, '#b8864a');
      px(11, 8, 10, 9, '#d8a868');
      px(5, 18, 10, 1, '#6a4a22');
      px(17, 18, 10, 1, '#6a4a22');
      px(11, 8, 10, 1, '#6a4a22');
      drawText(ctx, 'X2', x + 12, y + 20, { color: '#ffe066', outlineColor: '#0a0c12' });
      break;
    case 'bargainBin':
      px(5, 18, 22, 9, '#2fa84a');
      px(5, 18, 22, 2, '#7affa8');
      for (let i = 0; i < 3; i++) {
        const shift = Math.floor(elapsed * 6 + i) % 2;
        px(7 + i * 7, 8 + shift, 4, 6, '#ffe066');
        px(8 + i * 7, 6 + shift, 2, 2, '#ffe066');
      }
      break;
    case 'fog':
      for (let band = 0; band < 5; band++) {
        const sway = Math.round(Math.sin(elapsed * 1.4 + band) * 2);
        px(5 + sway + band, 6 + band * 5, 18, 3, band % 2 ? '#8896aa' : '#b8c4d4');
      }
      break;
    default:
      break;
  }
}
