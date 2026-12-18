// =============================================================================
// features/guide.js — the GAME GUIDE: a multi-page rulebook, opened from the
// title menu and the pause menu.
//
// Every number in it is read from CONFIG and the other features' data when the
// guide opens, so it cannot drift out of date (see guide-content-*.js).
//
// Flip pages with LEFT/RIGHT, jump between sections with UP/DOWN, click the
// arrows or the dots, ESC goes back.
// =============================================================================

import { CONFIG } from '../config.js';
import { drawText } from '../font.js';
import { consumeMenuActions, consumeConfirm, consumeClick } from '../input.js';
import { leaveScreen } from '../game.js';
import { buildGuideSheets } from './guide-content.js';
import { PAGE } from './guide-text.js';

const TEXT_COLORS = {
  body: '#f4f0e4', dim: '#a0a6bc', head: '#ffd24a', gold: '#ffd24a', name: '#7ad8ff',
  good: '#7ae0b0', bad: '#ff7a6a', rare: '#5aa8ff',
};
const CONTENT_TOP_Y = 36;
const DOTS_Y = 193;
const DOT_SPACING = 6;
const SECTION_GAP = 4;
const BACK_BOX = { x: 6, y: 199, width: 34, height: 12 };
// The arrows sit either side of the dots, clear of the text.
const LEFT_ARROW_BOX = { x: 62, y: 185, width: 22, height: 16 };
const RIGHT_ARROW_BOX = { x: 300, y: 185, width: 22, height: 16 };

function inside(point, box) {
  return point.x >= box.x && point.x <= box.x + box.width && point.y >= box.y && point.y <= box.y + box.height;
}

// The sheets are built the first time the screen is shown and kept on the
// world for as long as it is open.
function getBook(world) {
  if (!world.screenData || !world.screenData.sheets) {
    world.screenData = { sheets: buildGuideSheets(), index: 0 };
  }
  return world.screenData;
}

function dotPositions(sheets) {
  const widths = sheets.map((sheet, index) => {
    const startsSection = index > 0 && sheet.sectionIndex !== sheets[index - 1].sectionIndex;
    return DOT_SPACING + (startsSection ? SECTION_GAP : 0);
  });
  const total = widths.reduce((sum, width) => sum + width, 0) - DOT_SPACING;
  let x = Math.round((CONFIG.screen.width - total) / 2);
  return widths.map((width, index) => {
    if (index > 0) x += width;
    return x;
  });
}

function goTo(book, index) {
  book.index = Math.max(0, Math.min(book.sheets.length - 1, index));
}

function jumpSection(book, direction) {
  const current = book.sheets[book.index].sectionIndex;
  const target = current + direction;
  const found = book.sheets.findIndex((sheet) => sheet.sectionIndex === target);
  if (found >= 0) book.index = found;
}

function handleClick(book, click) {
  if (inside(click, BACK_BOX)) { leaveScreen(); return; }
  if (inside(click, LEFT_ARROW_BOX)) { goTo(book, book.index - 1); return; }
  if (inside(click, RIGHT_ARROW_BOX)) { goTo(book, book.index + 1); return; }

  if (click.y >= DOTS_Y - 4 && click.y <= DOTS_Y + 8) {
    const positions = dotPositions(book.sheets);
    positions.forEach((x, index) => {
      if (Math.abs(click.x - (x + 1)) <= DOT_SPACING / 2) book.index = index;
    });
    return;
  }

  // Anywhere else on the page: left third flips back, the rest flips forward.
  goTo(book, click.x < CONFIG.screen.width / 3 ? book.index - 1 : book.index + 1);
}

function update(world) {
  const book = getBook(world);

  for (const action of consumeMenuActions()) {
    if (action === 'back') { leaveScreen(); return; }
    if (action === 'menuLeft') goTo(book, book.index - 1);
    if (action === 'menuRight') goTo(book, book.index + 1);
    if (action === 'menuUp') jumpSection(book, -1);
    if (action === 'menuDown') jumpSection(book, 1);
  }

  if (consumeConfirm()) {
    if (book.index >= book.sheets.length - 1) { leaveScreen(); return; }
    goTo(book, book.index + 1);
  }

  const click = consumeClick();
  if (click) handleClick(book, click);
}

// -----------------------------------------------------------------------------
// DRAWING
// -----------------------------------------------------------------------------

function drawBackdrop(ctx) {
  const { width, height } = CONFIG.screen;
  const tile = 12;
  ctx.fillStyle = CONFIG.colors.menuBackdrop;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = CONFIG.colors.menuBackdropAlt;
  for (let y = 0; y < height; y += tile) {
    for (let x = 0; x < width; x += tile) {
      if ((x / tile + y / tile) % 2 === 0) ctx.fillRect(x, y, tile, tile);
    }
  }
  // A dark veil so small text stays readable over the checks.
  ctx.fillStyle = 'rgba(8, 6, 14, 0.82)';
  ctx.fillRect(0, 0, width, height);
}

function drawLines(ctx, sheet) {
  let y = CONTENT_TOP_Y;
  for (const line of sheet.lines) {
    if (line.spacer) { y += PAGE.lineHeight / 2; continue; }
    if (line.label) {
      drawText(ctx, line.label, PAGE.marginX, y, { color: TEXT_COLORS[line.labelColor] || TEXT_COLORS.name });
    }
    drawText(ctx, line.text, line.x, y, {
      color: TEXT_COLORS[line.color] || TEXT_COLORS.body,
      bold: line.bold === true,
    });
    y += PAGE.lineHeight;
  }
}

function drawArrow(ctx, glyph, box, enabled) {
  drawText(ctx, glyph, box.x + box.width / 2, box.y + box.height / 2 - 7, {
    color: enabled ? '#ffd24a' : '#3a3f55',
    outlineColor: CONFIG.colors.inkOutline,
    bold: true,
    scale: 2,
    align: 'center',
  });
}

function drawDots(ctx, book) {
  const positions = dotPositions(book.sheets);
  book.sheets.forEach((sheet, index) => {
    const current = index === book.index;
    ctx.fillStyle = current ? '#ffd24a' : sheet.sectionIndex === book.sheets[book.index].sectionIndex ? '#9aa0b4' : '#4a4f66';
    if (current) ctx.fillRect(positions[index] - 1, DOTS_Y - 1, 5, 5);
    else ctx.fillRect(positions[index], DOTS_Y, 3, 3);
  });
}

function draw(ctx, world) {
  const book = getBook(world);
  const sheet = book.sheets[book.index];
  const { width, height } = CONFIG.screen;

  drawBackdrop(ctx);

  drawText(ctx, sheet.title, width / 2, 6, {
    color: CONFIG.colors.titleMain, outlineColor: CONFIG.colors.inkOutline, bold: true, scale: 2, align: 'center',
  });
  const part = sheet.partCount > 1 ? `  (${sheet.partNumber}/${sheet.partCount})` : '';
  drawText(ctx, `GAME GUIDE  ${book.index + 1}/${book.sheets.length}${part}`, width / 2, 25, {
    color: TEXT_COLORS.dim, align: 'center',
  });
  ctx.fillStyle = CONFIG.colors.titleMain;
  ctx.fillRect(12, 32, width - 24, 1);

  drawLines(ctx, sheet);
  drawDots(ctx, book);

  drawArrow(ctx, '<', LEFT_ARROW_BOX, book.index > 0);
  drawArrow(ctx, '>', RIGHT_ARROW_BOX, book.index < book.sheets.length - 1);

  ctx.fillStyle = '#2a2f45';
  ctx.fillRect(BACK_BOX.x, BACK_BOX.y, BACK_BOX.width, BACK_BOX.height);
  drawText(ctx, 'BACK', BACK_BOX.x + BACK_BOX.width / 2, BACK_BOX.y + 3, { color: TEXT_COLORS.body, align: 'center' });
  drawText(ctx, 'LEFT RIGHT FLIP   UP DOWN SECTION   ESC BACK', width / 2 + 16, height - 13, {
    color: TEXT_COLORS.dim, align: 'center',
  });
}

export default {
  id: 'guide',
  screens: { 'guide.book': { update, draw } },
};
