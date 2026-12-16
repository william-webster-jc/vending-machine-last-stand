// =============================================================================
// meta-store.js — the save file.
//
// Everything that should survive closing the tab lives in ONE object, saved as
// one piece of text under one key. In a browser that text goes into
// localStorage. Where there is no localStorage (the bot players run in Node, a
// private window may refuse it) we fall back to a variable in memory — it
// forgets when the program ends, but it still behaves like a real save while
// the program runs, so tests can check "does it persist?" honestly.
// =============================================================================

const SAVE_KEY = 'vmls.save.v1';

// The text of the save when there is no real storage.
let memoryText = null;

// The live, parsed save. Loaded on first use.
let save = null;
let dirty = false;

function getBackend() {
  try {
    const storage = globalThis.localStorage;
    if (!storage) return null;
    // Some browsers hand you the object but throw when you use it.
    storage.getItem(SAVE_KEY);
    return storage;
  } catch {
    return null;
  }
}

function readText() {
  const backend = getBackend();
  if (backend) {
    try {
      return backend.getItem(SAVE_KEY);
    } catch {
      return memoryText;
    }
  }
  return memoryText;
}

function writeText(text) {
  // Always keep the memory copy too, so a storage that starts failing
  // half-way through a session loses nothing.
  memoryText = text;
  const backend = getBackend();
  if (!backend) return;
  try {
    backend.setItem(SAVE_KEY, text);
  } catch {
    // Storage full or blocked: the memory copy still holds this session.
  }
}

export function createEmptySave() {
  return {
    version: 1,
    bestNight: 0,
    // Best runs, highest score first. Each: { score, mode, nights, kills, seconds, date }
    highScores: [],
    stats: {
      runs: 0,
      nightsSurvived: 0,
      nightsFailed: 0,
      scalpersStopped: 0,
      headshots: 0,
      shotsFired: 0,
      packsLost: 0,
      bossesDefeated: 0,
      cashEarned: 0,
      secondsPlayed: 0,
      dailiesPlayed: 0,
      endlessBestSeconds: 0,
      endlessBestWave: 0,
      mutatedNightsSurvived: 0,
    },
    // { achievementId: dateUnlocked }
    achievements: {},
    cosmetics: { equipped: 'olive', unlocked: ['olive'] },
    // Daily challenge results, by seed: { 'daily-2026-12-15': [entries] }
    daily: {},
    // Which mutators the player has switched on.
    mutators: [],
  };
}

// Fill any gaps so a save from an older version (or a hand-edited one) can
// never leave the game reading something that is not there.
function mergeWithDefaults(loaded) {
  const base = createEmptySave();
  const merged = { ...base, ...loaded };
  merged.stats = { ...base.stats, ...(loaded.stats || {}) };
  merged.cosmetics = { ...base.cosmetics, ...(loaded.cosmetics || {}) };
  if (!Array.isArray(merged.cosmetics.unlocked)) merged.cosmetics.unlocked = ['olive'];
  if (!Array.isArray(merged.highScores)) merged.highScores = [];
  if (!Array.isArray(merged.mutators)) merged.mutators = [];
  if (!merged.achievements || typeof merged.achievements !== 'object') merged.achievements = {};
  if (!merged.daily || typeof merged.daily !== 'object') merged.daily = {};
  return merged;
}

// Throw away the in-memory copy and read from storage again. The game calls
// this at boot; tests call it to prove a save really round-trips.
export function reloadSave() {
  try {
    const text = readText();
    save = text ? mergeWithDefaults(JSON.parse(text)) : createEmptySave();
  } catch {
    // A corrupt save must never stop the game starting.
    save = createEmptySave();
  }
  dirty = false;
  return save;
}

export function getSave() {
  if (!save) reloadSave();
  return save;
}

// Say "something changed". The actual write is batched by flushSave so a
// busy fight does not write to disk on every kill.
export function markDirty() {
  dirty = true;
}

export function flushSave(force = false) {
  if (!save || (!dirty && !force)) return;
  writeText(JSON.stringify(save));
  dirty = false;
}

// For tests only: wipe everything, including the memory fallback.
export function resetSaveForTests() {
  memoryText = null;
  save = createEmptySave();
  dirty = false;
  const backend = getBackend();
  try {
    if (backend) backend.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}
