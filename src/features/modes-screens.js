// =============================================================================
// modes-screens.js — two screens owned by the modes feature:
//
//   modes.mutators   switch mutators on and off (from the title menu)
//   modes.summary    the "how did that run go?" page, shown after you lose
// =============================================================================

import { CONFIG } from '../config.js';
import { drawText } from '../font.js';
import { consumeMenuActions, consumeConfirm, consumeClick, consumeAnyPress } from '../input.js';
import { leaveScreen } from '../game.js';
import { getSave, markDirty, flushSave } from './meta-store.js';
import { drawBackdrop, drawRow, drawFooter, formatDuration } from './meta-ui.js';
import { getMutatorDefinitions, getScoreMultiplier } from './modes-run.js';
import { getLeaderboard } from './modes-daily.js';

const FIRST_ROW_Y = 50;
const ROW_SPACING = 14;

function toggleMutator(id) {
  const save = getSave();
  const at = save.mutators.indexOf(id);
  if (at >= 0) save.mutators.splice(at, 1);
  else save.mutators.push(id);
  markDirty();
  flushSave();
}

function updateMutators(world) {
  const definitions = getMutatorDefinitions();
  const wantsConfirm = consumeConfirm();
  const click = consumeClick();

  if (click) {
    const row = Math.floor((click.y - (FIRST_ROW_Y - 3)) / ROW_SPACING);
    if (row >= 0 && row < definitions.length) {
      world.menuIndex = row;
      toggleMutator(definitions[row].id);
    }
  }

  for (const action of consumeMenuActions()) {
    if (action === 'back') {
      leaveScreen();
      return;
    }
    if (action === 'menuUp') world.menuIndex = (world.menuIndex + definitions.length - 1) % definitions.length;
    if (action === 'menuDown') world.menuIndex = (world.menuIndex + 1) % definitions.length;
    if (action === 'menuLeft' || action === 'menuRight') toggleMutator(definitions[world.menuIndex].id);
  }

  if (wantsConfirm) toggleMutator(definitions[world.menuIndex].id);
}

function drawMutators(ctx, world) {
  const definitions = getMutatorDefinitions();
  const chosen = getSave().mutators;

  drawBackdrop(ctx, 'MUTATORS', 'BEND THE RULES. HARDER MEANS MORE SCORE.');
  definitions.forEach((definition, index) => {
    const on = chosen.includes(definition.id);
    drawRow(ctx, FIRST_ROW_Y + index * ROW_SPACING, definition.name, on ? 'ON' : 'OFF',
      index === world.menuIndex, { valueColor: on ? '#7ae0b0' : '#7a809a' });
  });

  const picked = definitions[world.menuIndex] || definitions[0];
  drawText(ctx, picked.blurb, CONFIG.screen.width / 2, 130, { color: '#f4f0e4', align: 'center' });
  const bonus = Math.round(picked.scoreBonus * 100);
  drawText(ctx, `SCORE BONUS +${bonus} PERCENT`, CONFIG.screen.width / 2, 142, { color: '#ffd24a', align: 'center' });

  const total = Math.round((getScoreMultiplier(chosen) - 1) * 100);
  drawText(ctx, `TOTAL BONUS: +${total} PERCENT`, CONFIG.screen.width / 2, 164, { color: '#ffd24a', align: 'center' });
  drawFooter(ctx, 'ENTER TOGGLES    ESC BACK');
}

// -----------------------------------------------------------------------------

function getSummaryUi(world) {
  if (!world.screenData) world.screenData = { age: 0 };
  return world.screenData;
}

function updateSummary(world, profile, deltaSeconds) {
  const ui = getSummaryUi(world);
  ui.age += deltaSeconds;
  // A short beat first, so the key you were mashing does not skip the page.
  if (ui.age > 0.8 && consumeAnyPress()) leaveScreen();
}

const MODE_TITLES = { standard: 'SHIFT OVER', daily: 'DAILY CHALLENGE', endless: 'ENDLESS MODE' };

function drawSummary(ctx, world) {
  const { width } = CONFIG.screen;
  const run = world.profile.fx.meta && world.profile.fx.meta.lastRun;
  if (!run) return;

  drawBackdrop(ctx, MODE_TITLES[run.mode] || 'SHIFT OVER');

  const lines = [['SCORE', String(run.score)], ['SCALPERS STOPPED', String(run.kills)]];
  if (run.mode === 'endless') {
    lines.push(['TIME', formatDuration(run.seconds)], ['WAVE REACHED', String(run.wave || 1)]);
  } else {
    lines.push(['NIGHTS SURVIVED', String(run.nights)], ['TIME ON FINAL NIGHT', formatDuration(run.seconds)]);
  }
  const mutators = run.mutators || [];
  if (mutators.length > 0) {
    const names = getMutatorDefinitions().filter((d) => mutators.includes(d.id)).map((d) => d.name);
    lines.push(['MUTATORS', names.join(' + ')]);
  }

  lines.forEach(([label, value], index) => {
    const y = 34 + index * 11;
    drawText(ctx, label, 60, y, { color: '#9aa0b4' });
    drawText(ctx, value, width - 60, y, { color: '#ffffff', align: 'right' });
  });

  let y = 34 + lines.length * 11 + 6;
  if (run.newBest) {
    drawText(ctx, 'NEW PERSONAL BEST!', width / 2, y, { color: '#ffd24a', align: 'center', outlineColor: '#0d0a14' });
    y += 12;
  }
  if (run.mode === 'daily' && run.dailyRank) {
    const board = getLeaderboard(run.seed).length;
    drawText(ctx, `TODAY'S BOARD: PLACE ${run.dailyRank} OF ${board}`, width / 2, y, { color: '#7ae0b0', align: 'center' });
    y += 12;
  }
  if (run.highScoreRank) {
    drawText(ctx, `HIGH SCORE TABLE: NUMBER ${run.highScoreRank}`, width / 2, y, { color: '#7ae0b0', align: 'center' });
    y += 12;
  }
  for (const name of (run.unlocked || []).slice(0, 4)) {
    drawText(ctx, `UNLOCKED: ${name}`, width / 2, y, { color: '#ffd24a', align: 'center' });
    y += 10;
  }

  if (getSummaryUi(world).age > 0.8) {
    drawFooter(ctx, 'PRESS ANY KEY TO WORK ANOTHER NIGHT');
  }
}

export const mutatorsScreen = { update: updateMutators, draw: drawMutators };
export const summaryScreen = { update: updateSummary, draw: drawSummary };
