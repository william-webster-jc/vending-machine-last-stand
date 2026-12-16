// =============================================================================
// sfx.js — the extra sound effects (pickups, combos, perks, alarms...).
//
// Same two ingredients as audio.js (tones and noise). Anything in the game can
// import one of these by name, or call playSfx('pickup') with a plain string —
// handy for features that don't want to care which file a sound lives in.
// Every function is silent in Node and before the browser has unlocked audio.
// =============================================================================

import { tone, noise, jitter } from './audio.js';

// A little run of notes, one after another.
function melody(notes, { seconds = 0.08, gap = 0.07, volume = 0.14, shape = 'square' } = {}) {
  notes.forEach((frequency, index) => {
    tone({ from: frequency, to: frequency, seconds, volume, shape, delay: index * gap });
  });
}

// A loot drop appears: a quick bright blip.
export function playPickup() {
  tone({ from: 880, to: 1320, seconds: 0.07, volume: 0.13, shape: 'square' });
}

export function playCoin() {
  tone({ from: 1320, to: 1320, seconds: 0.05, volume: 0.12, shape: 'square' });
  tone({ from: 1760, to: 1760, seconds: 0.14, volume: 0.12, shape: 'square', delay: 0.05 });
}

// Higher combo level = higher pitch, so a long streak audibly climbs.
export function playCombo(level = 1) {
  const step = Math.min(12, Math.max(0, level));
  const base = 520 * Math.pow(2, step / 12);
  tone({ from: base, to: base * 1.5, seconds: 0.09, volume: 0.14, shape: 'square' });
  tone({ from: base * 1.5, to: base * 2, seconds: 0.09, volume: 0.1, shape: 'triangle', delay: 0.05 });
}

export function playComboBroken() {
  tone({ from: 500, to: 180, seconds: 0.18, volume: 0.12, shape: 'sawtooth' });
}

// You picked a perk: a hopeful rising chord.
export function playPerk() {
  melody([523, 659, 784, 1047], { seconds: 0.12, gap: 0.07, volume: 0.13 });
  tone({ from: 1047, to: 1047, seconds: 0.35, volume: 0.1, shape: 'triangle', delay: 0.28 });
}

export function playRareDrop() {
  melody([784, 988, 1175, 1568, 1976], { seconds: 0.09, gap: 0.06, volume: 0.12 });
}

// An ability fires (grenade-style power): a whoosh with a punch.
export function playAbility() {
  noise({ seconds: 0.3, volume: 0.2, filterFrom: 300, filterTo: 3200, filterType: 'bandpass' });
  tone({ from: 220, to: 660, seconds: 0.25, volume: 0.15, shape: 'sawtooth' });
}

export function playAbilityReady() {
  melody([880, 1175], { seconds: 0.06, gap: 0.06, volume: 0.1, shape: 'triangle' });
}

export function playRepair() {
  tone({ from: 300 * jitter(0.1), to: 420, seconds: 0.06, volume: 0.12, shape: 'square' });
  tone({ from: 480, to: 640, seconds: 0.08, volume: 0.12, shape: 'square', delay: 0.07 });
}

export function playShield() {
  tone({ from: 400, to: 1200, seconds: 0.3, volume: 0.12, shape: 'sine' });
}

export function playLevelUp() {
  melody([392, 523, 659, 784, 1047, 1319], { seconds: 0.1, gap: 0.075, volume: 0.13 });
}

// THE RESELLER walks in: a long, low, ugly growl.
export function playBossRoar() {
  noise({ seconds: 1.1, volume: 0.4, filterFrom: 900, filterTo: 80, filterType: 'lowpass' });
  tone({ from: 140, to: 55, seconds: 0.9, volume: 0.3, shape: 'sawtooth' });
  tone({ from: 95, to: 38, seconds: 1.1, volume: 0.28, shape: 'square', delay: 0.1 });
}

export function playBossDefeated() {
  noise({ seconds: 0.6, volume: 0.3, filterFrom: 2600, filterTo: 150 });
  melody([330, 392, 494, 659, 784], { seconds: 0.16, gap: 0.1, volume: 0.15, shape: 'triangle' });
}

// The wall is nearly gone. Two harsh pips, repeated by the music feature.
export function playLowWallAlarm() {
  tone({ from: 880, to: 880, seconds: 0.12, volume: 0.17, shape: 'square' });
  tone({ from: 660, to: 660, seconds: 0.12, volume: 0.17, shape: 'square', delay: 0.16 });
}

export function playPackLost() {
  tone({ from: 600, to: 150, seconds: 0.25, volume: 0.16, shape: 'triangle' });
  noise({ seconds: 0.12, volume: 0.1, filterFrom: 3000, filterTo: 500 });
}

const BY_NAME = {
  pickup: playPickup, coin: playCoin, combo: playCombo, comboBroken: playComboBroken,
  perk: playPerk, rareDrop: playRareDrop, ability: playAbility, abilityReady: playAbilityReady,
  repair: playRepair, shield: playShield, levelUp: playLevelUp, bossRoar: playBossRoar,
  bossDefeated: playBossDefeated, lowWallAlarm: playLowWallAlarm, packLost: playPackLost,
};

export function playSfx(name, ...args) {
  const sound = BY_NAME[name];
  if (sound) sound(...args);
}

export function listSfxNames() {
  return Object.keys(BY_NAME);
}
