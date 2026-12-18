// =============================================================================
// loot-draw.js — everything loot puts on screen: pickups, floating text, the
// combo meter, power-up timers and the shield shimmer.
// =============================================================================

import { CONFIG } from '../config.js';
import { drawSprite } from '../sprites.js';
import { drawText, measureText } from '../font.js';
import { cfg, lootState } from './loot-state.js';

const SPRITE_BY_KIND = { cash: 'loot_coin', ammo: 'loot_ammo', repair: 'loot_repair' };

function spriteFor(p) {
  if (p.kind === 'card') return `loot_card_${p.data.rarity}`;
  if (p.kind === 'powerup') return `loot_${p.data.power}`;
  return SPRITE_BY_KIND[p.kind];
}

function glowColor(p) {
  if (p.kind === 'powerup') return cfg().powerups[p.data.power].color;
  if (p.kind === 'card') return { common: '#8a93a6', rare: '#ffd94a', holo: '#ff9ae8' }[p.data.rarity];
  return '#ffd94a';
}

// Soft ring and shadow on the floor so a pickup reads from across the room.
export function drawFloorLayer(ctx, world) {
  const t = world.elapsedSeconds;
  for (const p of lootState(world).pickups) {
    if (isBlinkedOff(p)) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(Math.round(p.x) - 4, Math.round(p.y) - 1, 8, 2);
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 6 + p.x);
    ctx.fillStyle = glowColor(p);
    ctx.fillRect(Math.round(p.x) - 6, Math.round(p.y) - 1, 12, 2);
    ctx.globalAlpha = 1;
  }
}

// When about to vanish, a pickup flickers so the player can hurry.
function isBlinkedOff(p) {
  const remaining = p.life - p.age;
  return remaining < cfg().pickupBlinkSeconds && Math.floor(remaining * 8) % 2 === 0;
}

// Depth-sorted with characters, so a guard standing in front hides a coin.
export function pickupDrawables(world, ctx) {
  return lootState(world).pickups.map((p) => ({
    y: p.y,
    draw: () => {
      if (isBlinkedOff(p)) return;
      const bob = p.z > 0 ? 0 : Math.round(Math.sin(world.elapsedSeconds * 5 + p.x) * 1.5) + 1;
      const animated = p.kind === 'cash' || (p.kind === 'card' && p.data.rarity === 'holo');
      const frame = animated && Math.floor(world.elapsedSeconds * 4 + p.x) % 2 ? 'b' : 'a';
      drawSprite(ctx, spriteFor(p), frame, p.x, p.y - p.z - bob);
    },
  }));
}

export function drawWorldOverlay(ctx, world) {
  const s = lootState(world);

  // Shield: a shimmering cyan sheet over the barricade line.
  if (s.effects.shield > 0) {
    const x = CONFIG.barricade.x;
    ctx.globalAlpha = 0.25 + 0.15 * Math.sin(world.elapsedSeconds * 14);
    ctx.fillStyle = cfg().powerups.shield.color;
    ctx.fillRect(x - 3, CONFIG.world.horizonY - 14, 6, CONFIG.world.walkBottomY - CONFIG.world.horizonY + 22);
    ctx.globalAlpha = 1;
  }

  for (const p of s.popups) {
    const t = p.age / cfg().popupSeconds;
    ctx.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
    // Keep wide text on screen (a tier name popped by a scalper at the right edge was cut off).
    const half = measureText(p.text, p.scale) / 2 + 2;
    const popupX = Math.max(half, Math.min(CONFIG.screen.width - half, p.x));
    drawText(ctx, p.text, popupX, p.y - 8 - p.age * 22, {
      color: p.color, scale: p.scale, align: 'center', outlineColor: '#0d0a14',
    });
    ctx.globalAlpha = 1;
  }

  // Slow-mo: violet vignette on the edges of the screen.
  if (s.effects.slowmo > 0) {
    const { width, height } = CONFIG.screen;
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = cfg().powerups.slowmo.color;
    ctx.fillRect(0, 0, width, 3);
    ctx.fillRect(0, height - 3, width, 3);
    ctx.fillRect(0, 0, 3, height);
    ctx.fillRect(width - 3, 0, 3, height);
    ctx.globalAlpha = 1;
  }
}

export function drawLootHud(ctx, world) {
  const s = lootState(world);
  const { width } = CONFIG.screen;
  const right = width - 5;
  let y = 30;

  const { combo } = s;
  if (combo.count >= 2) {
    const tierDef = combo.tier > 0 ? cfg().comboTiers[combo.tier - 1] : null;
    const color = tierDef ? tierDef.color : '#ffffff';
    const pulse = combo.flash > 0 ? 3 : 2;
    drawText(ctx, `x${combo.count}`, right, y, { color, scale: pulse, align: 'right', outlineColor: '#0d0a14' });
    y += pulse * 7 + 2;
    if (tierDef) {
      drawText(ctx, tierDef.name, right, y, { color, align: 'right', outlineColor: '#0d0a14' });
      y += 9;
    }
    // Drain bar: shrinks to nothing when the streak is about to break.
    const barWidth = 60;
    ctx.fillStyle = '#0d0a14';
    ctx.fillRect(right - barWidth - 1, y - 1, barWidth + 2, 5);
    ctx.fillStyle = color;
    ctx.fillRect(right - barWidth, y, Math.round(barWidth * Math.max(0, combo.timer / cfg().comboWindowSeconds)), 3);
    y += 8;
  }

  const cards = s.cards.common + s.cards.rare + s.cards.holo;
  if (s.cashBanked > 0 || cards > 0) {
    drawText(ctx, `PAID AT DAWN $${s.cashBanked + s.comboBanked}  CARDS ${cards}`, right, y, {
      color: '#cfd6e6', align: 'right', outlineColor: '#0d0a14',
    });
    y += 11;
  }

  for (const [id, remaining] of Object.entries(s.effects)) {
    if (remaining <= 0) continue;
    const def = cfg().powerups[id];
    drawSprite(ctx, `loot_${id}`, 'a', right - measureText(def.label) - 8, y + 9);
    drawText(ctx, def.label, right, y, { color: def.color, align: 'right', outlineColor: '#0d0a14' });
    ctx.fillStyle = def.color;
    ctx.fillRect(right - 52, y + 8, Math.round(52 * remaining / def.seconds), 2);
    y += 13;
  }
}
