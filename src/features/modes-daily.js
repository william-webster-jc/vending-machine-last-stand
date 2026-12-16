// =============================================================================
// modes-daily.js — the DAILY CHALLENGE.
//
// Everyone playing on the same date gets the same game: the dice are seeded
// from the date, and the date also picks the day's mutators. So "today's
// run" means the same thing on every machine, and the leaderboard compares
// like with like. (It is a leaderboard of runs on THIS device, keyed by seed.)
// =============================================================================

import { getSave, markDirty } from './meta-store.js';
import { getMutatorDefinitions, modesConfig } from './modes-run.js';

let dateOverride = null;

// Tests pin the date so they are repeatable.
export function setTodayForTests(isoDate) {
  dateOverride = isoDate;
}

export function todayKey() {
  if (dateOverride) return dateOverride;
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function dailySeed(dateKey = todayKey()) {
  return `daily-${dateKey}`;
}

function hashText(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
}

// The date picks one mutator, and (about half the days) a second. Same date,
// same answer, everywhere.
export function dailyMutatorIds(seed) {
  const ids = getMutatorDefinitions().map((definition) => definition.id);
  const hash = hashText(seed);
  const first = ids[hash % ids.length];
  const picked = [first];

  const wantsSecond = (hash >>> 8) % 100 < modesConfig().daily.secondMutatorPercent;
  if (wantsSecond) {
    const second = ids[(hash >>> 4) % ids.length];
    if (second !== first) picked.push(second);
  }
  return picked;
}

export function getLeaderboard(seed) {
  return getSave().daily[seed] || [];
}

export function getTodaysBest() {
  const board = getLeaderboard(dailySeed());
  return board.length > 0 ? board[0].score : null;
}

// First time this date is played on this device: start its board.
// Returns true if it was new (counts toward "dailies played").
export function openTodaysBoard(seed) {
  const save = getSave();
  if (save.daily[seed]) return false;
  save.daily[seed] = [];
  save.stats.dailiesPlayed += 1;

  // Keep the save small: only the most recent days are remembered.
  const keys = Object.keys(save.daily).sort();
  while (keys.length > modesConfig().daily.daysRemembered) delete save.daily[keys.shift()];
  markDirty();
  return true;
}

// Add a result; returns its 1-based place on the day's board (or null).
export function submitDailyResult(seed, lastRun) {
  const save = getSave();
  const board = save.daily[seed] || (save.daily[seed] = []);
  const entry = {
    score: lastRun.score,
    kills: lastRun.kills,
    nights: lastRun.nights,
    seconds: Math.round(lastRun.seconds),
  };
  board.push(entry);
  board.sort((a, b) => b.score - a.score);
  const place = board.indexOf(entry) + 1;
  board.length = Math.min(board.length, modesConfig().daily.leaderboardSlots);
  markDirty();
  return place <= board.length ? place : null;
}
