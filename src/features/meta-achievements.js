// =============================================================================
// meta-achievements.js — the list of things worth bragging about.
//
// Each achievement is { id, name, desc, test(stats, save, ctx) }. `stats` are
// the lifetime totals from the save. `ctx` describes the night that just
// finished (or {} when checking in the middle of play):
//
//   survived       true if the night ended at sunrise
//   packsLeft      packs still in the machine at the end
//   packsLost      packs lost during the night
//   wallBroke      the barricade fell at some point tonight
//   wallFraction   barricade health at the end, 0 to 1
//   nightHeadshots headshots landed tonight
//   mutatorCount   how many mutators were switched on
//   mode           'standard' | 'daily' | 'endless'
// =============================================================================

export const ACHIEVEMENTS = [
  { id: 'first_blood', name: 'FIRST BLOOD', desc: 'STOP YOUR FIRST SCALPER', test: (s) => s.scalpersStopped >= 1 },
  { id: 'fifty', name: 'CROWD CONTROL', desc: 'STOP 50 SCALPERS', test: (s) => s.scalpersStopped >= 50 },
  { id: 'hundred', name: 'CENTURION', desc: 'STOP 100 SCALPERS', test: (s) => s.scalpersStopped >= 100 },
  { id: 'five_hundred', name: 'WALL OF SHAME', desc: 'STOP 500 SCALPERS', test: (s) => s.scalpersStopped >= 500 },
  { id: 'thousand', name: 'EXTINCTION EVENT', desc: 'STOP 1000 SCALPERS', test: (s) => s.scalpersStopped >= 1000 },

  { id: 'night_owl', name: 'NIGHT OWL', desc: 'SURVIVE A NIGHT', test: (s) => s.nightsSurvived >= 1 },
  { id: 'night_three', name: 'SETTLING IN', desc: 'SURVIVE NIGHT 3', test: (s, save) => save.bestNight >= 3 },
  { id: 'night_five', name: 'VETERAN', desc: 'SURVIVE NIGHT 5', test: (s, save) => save.bestNight >= 5 },
  { id: 'night_ten', name: 'LEGEND OF AISLE 9', desc: 'SURVIVE NIGHT 10', test: (s, save) => save.bestNight >= 10 },

  { id: 'boss_one', name: 'RESELLER RESELD', desc: 'DEFEAT THE RESELLER', test: (s) => s.bossesDefeated >= 1 },
  { id: 'boss_five', name: 'BOSS FATIGUE', desc: 'DEFEAT THE RESELLER 5 TIMES', test: (s) => s.bossesDefeated >= 5 },

  { id: 'flawless', name: 'FLAWLESS', desc: 'SURVIVE A NIGHT LOSING NO PACKS', test: (s, save, c) => c.survived && c.packsLost === 0 },
  { id: 'nail_biter', name: 'NAIL BITER', desc: 'SURVIVE A NIGHT WITH ONE PACK LEFT', test: (s, save, c) => c.survived && c.packsLeft === 1 },
  { id: 'fortress', name: 'FORTRESS', desc: 'END A NIGHT WITH THE WALL OVER 90 PERCENT', test: (s, save, c) => c.survived && c.wallFraction >= 0.9 },
  { id: 'phoenix', name: 'BACK FROM THE BRINK', desc: 'SURVIVE A NIGHT AFTER THE WALL FELL', test: (s, save, c) => c.survived && c.wallBroke },

  { id: 'sharpshooter', name: 'SHARPSHOOTER', desc: 'LAND 50 HEADSHOTS', test: (s) => s.headshots >= 50 },
  { id: 'headhunter', name: 'HEADHUNTER', desc: '10 HEADSHOTS IN ONE NIGHT', test: (s, save, c) => (c.nightHeadshots || 0) >= 10 },
  { id: 'trigger_happy', name: 'TRIGGER HAPPY', desc: 'FIRE 1000 SHOTS', test: (s) => s.shotsFired >= 1000 },

  { id: 'big_earner', name: 'BIG EARNER', desc: 'EARN 1000 DOLLARS IN TOTAL', test: (s) => s.cashEarned >= 1000 },
  { id: 'persistent', name: 'NO QUITTER', desc: 'START 10 SHIFTS', test: (s) => s.runs >= 10 },
  { id: 'clocked_in', name: 'CLOCKED IN', desc: 'PLAY FOR 30 MINUTES TOTAL', test: (s) => s.secondsPlayed >= 1800 },

  { id: 'daily_first', name: 'DAILY DRIVER', desc: 'PLAY A DAILY CHALLENGE', test: (s) => s.dailiesPlayed >= 1 },
  { id: 'daily_five', name: 'CREATURE OF HABIT', desc: 'PLAY 5 DAILY CHALLENGES', test: (s) => s.dailiesPlayed >= 5 },

  { id: 'endless_two', name: 'DEAD OF NIGHT', desc: 'LAST 2 MINUTES IN ENDLESS', test: (s) => s.endlessBestSeconds >= 120 },
  { id: 'endless_five', name: 'SUNRISE IS A MYTH', desc: 'LAST 5 MINUTES IN ENDLESS', test: (s) => s.endlessBestSeconds >= 300 },
  { id: 'endless_wave_ten', name: 'WAVE RIDER', desc: 'REACH WAVE 10 IN ENDLESS', test: (s) => s.endlessBestWave >= 10 },

  { id: 'mutant', name: 'MUTANT', desc: 'SURVIVE A NIGHT WITH A MUTATOR ON', test: (s, save, c) => c.survived && c.mutatorCount >= 1 },
  { id: 'chaos', name: 'CHAOS THEORY', desc: 'SURVIVE A NIGHT WITH 3 MUTATORS ON', test: (s, save, c) => c.survived && c.mutatorCount >= 3 },

  { id: 'collector', name: 'WELL DRESSED', desc: 'UNLOCK 4 LOCKER ITEMS', test: (s, save) => save.cosmetics.unlocked.length >= 4 },
];

export function getAchievement(id) {
  return ACHIEVEMENTS.find((entry) => entry.id === id) || null;
}

// Unlock anything newly earned. Returns the achievements unlocked just now.
export function evaluateAchievements(save, ctx = {}) {
  const unlockedNow = [];
  const today = new Date().toISOString().slice(0, 10);

  // The caller runs this twice when needed: the collector achievement depends
  // on locker items, which are themselves unlocked by achievements.
  for (const achievement of ACHIEVEMENTS) {
    if (save.achievements[achievement.id]) continue;
    if (!achievement.test(save.stats, save, ctx)) continue;
    save.achievements[achievement.id] = today;
    unlockedNow.push(achievement);
  }
  return unlockedNow;
}
