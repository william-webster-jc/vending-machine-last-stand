// =============================================================================
// meta-screens.js — the RECORDS screen: achievements, high scores, lifetime
// stats and the outfit locker, on four tabs.
//
// Keys: LEFT/RIGHT change tab, UP/DOWN move, ENTER equips an outfit,
// ESC goes back to the title.
// =============================================================================

import { CONFIG } from '../config.js';
import { drawText } from '../font.js';
import { consumeMenuActions, consumeConfirm } from '../input.js';
import { leaveScreen } from '../game.js';
import { getSave, markDirty, flushSave } from './meta-store.js';
import { ACHIEVEMENTS } from './meta-achievements.js';
import { OUTFITS, equipOutfit } from './meta-cosmetics.js';
import { drawBackdrop, drawRow, drawFooter, formatDuration } from './meta-ui.js';

const TABS = ['ACHIEVEMENTS', 'HIGH SCORES', 'STATS', 'LOCKER'];
const FIRST_ROW_Y = 44;
const ROW_SPACING = 11;
const VISIBLE_ROWS = 13;

function getUi(world) {
  if (!world.screenData) world.screenData = { tab: 0, cursor: 0, scroll: 0 };
  return world.screenData;
}

function rowCountFor(tab) {
  if (tab === 0) return ACHIEVEMENTS.length;
  if (tab === 3) return OUTFITS.length;
  return 0;
}

function update(world) {
  const ui = getUi(world);
  const wantsConfirm = consumeConfirm();

  for (const action of consumeMenuActions()) {
    if (action === 'back') {
      leaveScreen();
      return;
    }
    if (action === 'menuLeft' || action === 'menuRight') {
      ui.tab = (ui.tab + (action === 'menuRight' ? 1 : TABS.length - 1)) % TABS.length;
      ui.cursor = 0;
      ui.scroll = 0;
    }
    const count = rowCountFor(ui.tab);
    if (count > 0 && (action === 'menuUp' || action === 'menuDown')) {
      ui.cursor = (ui.cursor + (action === 'menuDown' ? 1 : count - 1)) % count;
      if (ui.cursor < ui.scroll) ui.scroll = ui.cursor;
      if (ui.cursor >= ui.scroll + VISIBLE_ROWS) ui.scroll = ui.cursor - VISIBLE_ROWS + 1;
    }
  }

  if (wantsConfirm && ui.tab === 3) {
    const save = getSave();
    if (equipOutfit(save, OUTFITS[ui.cursor].id)) {
      markDirty();
      flushSave();
    }
  }
}

function drawTabs(ctx, ui) {
  const { width } = CONFIG.screen;
  const slot = width / TABS.length;
  TABS.forEach((name, index) => {
    const selected = index === ui.tab;
    if (selected) {
      ctx.fillStyle = CONFIG.colors.menuHighlightBar;
      ctx.fillRect(Math.round(index * slot) + 2, 29, Math.round(slot) - 4, 11);
    }
    drawText(ctx, name, Math.round(index * slot + slot / 2), 31, {
      color: selected ? '#ffffff' : '#7a809a',
      align: 'center',
    });
  });
}

function drawAchievements(ctx, ui, save) {
  const slice = ACHIEVEMENTS.slice(ui.scroll, ui.scroll + VISIBLE_ROWS);
  slice.forEach((achievement, offset) => {
    const index = ui.scroll + offset;
    const earned = Boolean(save.achievements[achievement.id]);
    drawRow(ctx, FIRST_ROW_Y + offset * ROW_SPACING, achievement.name,
      earned ? save.achievements[achievement.id] : 'LOCKED', index === ui.cursor, { dim: !earned });
  });
  const picked = ACHIEVEMENTS[ui.cursor];
  drawFooter(ctx, picked.desc);
}

function drawHighScores(ctx, save) {
  if (save.highScores.length === 0) {
    drawText(ctx, 'NO RUNS YET. GO DEFEND THE MACHINE.', CONFIG.screen.width / 2, 90, { color: '#9aa0b4', align: 'center' });
    return;
  }
  save.highScores.forEach((entry, index) => {
    const detail = entry.mode === 'endless'
      ? formatDuration(entry.seconds)
      : `NIGHT ${entry.nights + 1}`;
    drawRow(ctx, FIRST_ROW_Y + index * ROW_SPACING,
      `${index + 1}. ${String(entry.score)}  ${entry.mode.toUpperCase()}`, detail, false);
  });
}

function drawStats(ctx, save) {
  const s = save.stats;
  const lines = [
    ['BEST NIGHT SURVIVED', save.bestNight],
    ['SHIFTS STARTED', s.runs],
    ['NIGHTS SURVIVED', s.nightsSurvived],
    ['NIGHTS LOST', s.nightsFailed],
    ['SCALPERS STOPPED', s.scalpersStopped],
    ['HEADSHOTS', s.headshots],
    ['SHOTS FIRED', s.shotsFired],
    ['PACKS LOST', s.packsLost],
    ['RESELLERS DEFEATED', s.bossesDefeated],
    ['CASH EARNED', `$${s.cashEarned}`],
    ['TIME ON THE JOB', formatDuration(s.secondsPlayed)],
    ['DAILIES PLAYED', s.dailiesPlayed],
    ['ENDLESS BEST', `${formatDuration(s.endlessBestSeconds)} WAVE ${s.endlessBestWave}`],
  ];
  lines.forEach(([label, value], index) => drawRow(ctx, FIRST_ROW_Y + index * ROW_SPACING, label, String(value), false));
}

function drawLocker(ctx, ui, save) {
  OUTFITS.forEach((outfit, index) => {
    const unlocked = save.cosmetics.unlocked.includes(outfit.id);
    const equipped = save.cosmetics.equipped === outfit.id;
    const value = equipped ? 'WORN' : unlocked ? 'OWNED' : 'LOCKED';
    drawRow(ctx, FIRST_ROW_Y + index * ROW_SPACING, outfit.name, value, index === ui.cursor, { dim: !unlocked });

    // A colour chip so you can see what you are picking.
    const chip = (outfit.colors || {}).guardUniform || CONFIG.colors.guardUniform;
    ctx.fillStyle = chip;
    ctx.fillRect(176, FIRST_ROW_Y + index * ROW_SPACING, 9, 7);
  });
  const picked = OUTFITS[ui.cursor];
  const unlocked = save.cosmetics.unlocked.includes(picked.id);
  drawFooter(ctx, unlocked ? 'ENTER TO WEAR THIS' : `TO UNLOCK: ${picked.hint}`);
}

function draw(ctx, world) {
  const ui = getUi(world);
  const save = getSave();
  drawBackdrop(ctx, 'RECORDS');
  drawTabs(ctx, ui);

  if (ui.tab === 0) drawAchievements(ctx, ui, save);
  else if (ui.tab === 1) drawHighScores(ctx, save);
  else if (ui.tab === 2) drawStats(ctx, save);
  else drawLocker(ctx, ui, save);

  if (ui.tab === 1 || ui.tab === 2) drawFooter(ctx, 'LEFT RIGHT TABS    ESC BACK');
}

export const recordsScreen = { update, draw };
