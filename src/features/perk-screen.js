// =============================================================================
// features/perk-screen.js — the draft screen ("pick 1 of 3") and the HUD strip.
// =============================================================================

import { CONFIG } from '../config.js';
import { drawText } from '../font.js';
import { consumeDigits, consumeClick, consumeMenuActions, consumeConfirm, getMousePosition } from '../input.js';
import { leaveScreen } from '../game.js';
import { playMenuMove, playPurchase } from '../audio.js';
import { drawPerkIcon } from './perk-icons.js';
import { PERK_BY_ID, RARITIES } from './perk-data.js';
import { rollDraft, addPerk, copies, getOwnedOrder, synergiesCompletedBy } from './perk-state.js';

const CARD_WIDTH = 96;
const CARD_HEIGHT = 132;
const CARD_GAP = 8;
const CARD_TOP = 46;
const WRAP_CHARS = 15;

function cardBox(index, count) {
  const total = count * CARD_WIDTH + (count - 1) * CARD_GAP;
  const left = Math.round((CONFIG.screen.width - total) / 2);
  return { x: left + index * (CARD_WIDTH + CARD_GAP), y: CARD_TOP, width: CARD_WIDTH, height: CARD_HEIGHT };
}

function wrapWords(text, maxChars) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line && (line + ' ' + word).length > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? line + ' ' + word : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function takePerk(draft, profile, index) {
  const perkId = draft.choices[index];
  addPerk(profile, perkId);
  // A recruit joins the crew the moment they're picked.
  if (perkId === 'recruit') profile.hiredGuards = Math.min(CONFIG.help.maxHires, profile.hiredGuards + 1);
  draft.takenIndex = index;
  draft.closeTimer = CONFIG.features.perks.closeDelaySeconds;
  playPurchase();
}

function updateDraft(world, profile, dt) {
  const cfg = CONFIG.features.perks;

  // The first frame on this screen rolls the offer, using the seeded dice.
  if (!world.screenData || !world.screenData.choices) {
    world.screenData = { choices: rollDraft(profile, cfg.choices), cursor: 1, age: 0, takenIndex: -1, closeTimer: 0, hover: -1 };
  }
  const draft = world.screenData;
  if (draft.choices.length === 0) {
    leaveScreen();
    return;
  }

  draft.age += dt;

  if (draft.takenIndex >= 0) {
    draft.closeTimer -= dt;
    if (draft.closeTimer <= 0) leaveScreen();
    return;
  }

  const count = draft.choices.length;
  draft.cursor = Math.min(draft.cursor, count - 1);

  // Hover follows the mouse; keyboard moves the highlight.
  const mouse = getMousePosition();
  for (let i = 0; i < count; i++) {
    const box = cardBox(i, count);
    if (mouse.x >= box.x && mouse.x <= box.x + box.width && mouse.y >= box.y && mouse.y <= box.y + box.height) {
      if (draft.hover !== i) draft.cursor = i;
      draft.hover = i;
      break;
    }
    if (i === count - 1) draft.hover = -1;
  }

  // Always drain input so keys pressed during the delay don't leak through.
  const digits = consumeDigits();
  const click = consumeClick();
  const actions = consumeMenuActions();
  const confirmed = consumeConfirm();
  if (draft.age < cfg.inputDelaySeconds) return;

  for (const digit of digits) {
    if (digit >= 1 && digit <= count) { takePerk(draft, profile, digit - 1); return; }
  }
  if (click) {
    for (let i = 0; i < count; i++) {
      const box = cardBox(i, count);
      if (click.x >= box.x && click.x <= box.x + box.width && click.y >= box.y && click.y <= box.y + box.height) {
        takePerk(draft, profile, i);
        return;
      }
    }
  }
  for (const action of actions) {
    if (action === 'menuLeft') { draft.cursor = (draft.cursor + count - 1) % count; playMenuMove(); }
    if (action === 'menuRight') { draft.cursor = (draft.cursor + 1) % count; playMenuMove(); }
  }
  if (confirmed) takePerk(draft, profile, draft.cursor);
}

function drawBackdrop(ctx) {
  const { width, height } = CONFIG.screen;
  ctx.fillStyle = '#0d1020';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#131830';
  for (let y = 0; y < height; y += 12) {
    for (let x = (y / 12) % 2 === 0 ? 0 : 12; x < width; x += 24) ctx.fillRect(x, y, 12, 12);
  }
}

function drawCard(ctx, perk, box, profile, index, selected, taken, dimmed) {
  const rarity = RARITIES[perk.rarity];
  const lift = selected ? -3 : 0;
  const x = box.x;
  const y = box.y + lift;

  ctx.fillStyle = rarity.color;
  ctx.fillRect(x - 2, y - 2, box.width + 4, box.height + 4);
  ctx.fillStyle = dimmed ? '#12141c' : selected || taken ? '#2a3050' : '#1b2036';
  ctx.fillRect(x, y, box.width, box.height);

  drawText(ctx, `${index + 1}`, x + 4, y + 4, { color: '#ffe27a' });
  drawText(ctx, rarity.label, x + box.width - 4, y + 4, { color: rarity.color, align: 'right' });

  // A pixel icon on a tile in the rarity colour (letter only as a fallback).
  const tileX = x + Math.round(box.width / 2) - 14;
  ctx.fillStyle = rarity.color;
  ctx.fillRect(tileX - 1, y + 17, 30, 34);
  ctx.fillStyle = '#0d1020';
  ctx.fillRect(tileX, y + 18, 28, 32);
  if (!drawPerkIcon(ctx, perk.id, x + box.width / 2, y + 23)) {
    drawText(ctx, perk.glyph, x + box.width / 2, y + 22, { color: rarity.color, scale: 3, align: 'center', bold: true });
  }

  drawText(ctx, perk.name, x + box.width / 2, y + 58, { color: '#ffffff', align: 'center' });

  const lines = wrapWords(perk.desc.join(' '), WRAP_CHARS);
  lines.forEach((line, row) => {
    drawText(ctx, line, x + box.width / 2, y + 72 + row * 9, { color: '#cdd6ec', align: 'center' });
  });

  const stacks = perk.stacks || 1;
  if (stacks > 1) {
    drawText(ctx, `OWNED ${copies(profile, perk.id)}/${stacks}`, x + box.width / 2, y + 104, { color: '#7f8aa8', align: 'center' });
  }

  const synergy = synergiesCompletedBy(profile, perk.id)[0];
  if (synergy) {
    drawText(ctx, `+ ${synergy.name}`, x + box.width / 2, y + 114, { color: '#ffb02e', align: 'center' });
    drawText(ctx, synergy.text, x + box.width / 2, y + 122, { color: '#ffb02e', align: 'center' });
  }
}

function drawDraft(ctx, world) {
  const { width, height } = CONFIG.screen;
  const draft = world.screenData;
  if (!draft || !draft.choices) return;
  const profile = world.profile;

  drawBackdrop(ctx);
  drawText(ctx, 'CHOOSE A PERK', width / 2, 12, { color: '#ffd479', outlineColor: CONFIG.colors.inkOutline, bold: true, scale: 2, align: 'center' });
  drawText(ctx, `SHIFT ${world.day} SURVIVED. KEEP ONE.`, width / 2, 32, { color: '#f4f0e4', align: 'center' });

  draft.choices.forEach((perkId, i) => {
    const taken = draft.takenIndex === i;
    const dimmed = draft.takenIndex >= 0 && !taken;
    drawCard(ctx, PERK_BY_ID[perkId], cardBox(i, draft.choices.length), profile, i, draft.cursor === i && draft.takenIndex < 0, taken, dimmed);
  });

  const hint = draft.takenIndex >= 0 ? 'PERK ACQUIRED' : 'CLICK A CARD, OR PRESS 1 2 3';
  drawText(ctx, hint, width / 2, 186, { color: '#ffe27a', align: 'center' });
  if (draft.takenIndex < 0) drawText(ctx, 'ARROWS + ENTER ALSO WORK', width / 2, 197, { color: '#7f8aa8', align: 'center' });
  drawText(ctx, `PERKS OWNED ${getOwnedOrder(profile).length}`, 6, 205, { color: '#7f8aa8' });
}

export const perkScreens = {
  'perks.draft': { update: updateDraft, draw: drawDraft },
};

// Compact strip of owned perks, bottom left: one coloured chip per perk with
// its letter, plus a pip under the chip for every extra copy.
export function drawPerkHud(ctx, world) {
  const order = getOwnedOrder(world.profile);
  if (order.length === 0) return;

  const perRow = CONFIG.features.perks.hudChipsPerRow;
  const chip = 9;
  const step = chip + 1;
  const baseY = CONFIG.screen.height - 4 - chip;

  order.forEach((perkId, i) => {
    const perk = PERK_BY_ID[perkId];
    const color = RARITIES[perk.rarity].color;
    const row = Math.floor(i / perRow);
    const x = 4 + (i % perRow) * step;
    const y = baseY - row * (chip + 3);

    ctx.fillStyle = '#0d0a14';
    ctx.fillRect(x - 1, y - 1, chip + 2, chip + 2);
    ctx.fillStyle = '#1b2036';
    ctx.fillRect(x, y, chip, chip);
    drawText(ctx, perk.glyph, x + 2, y + 1, { color });

    ctx.fillStyle = color;
    const owned = copies(world.profile, perkId);
    for (let pip = 1; pip < owned; pip++) ctx.fillRect(x + chip - 2 * pip, y + chip - 1, 1, 1);
  });
}
