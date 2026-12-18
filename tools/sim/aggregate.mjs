// aggregate.mjs — turns a pile of finished careers into one summary per
// (difficulty, skill) pair. Pure number crunching; no game code in here.

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const median = (list) => {
  if (!list.length) return 0;
  const sorted = list.slice().sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};
const round = (value, places = 3) => Math.round(value * 10 ** places) / 10 ** places;
const sumObjects = (objects) => {
  const total = {};
  for (const object of objects) for (const [key, value] of Object.entries(object || {})) total[key] = (total[key] || 0) + value;
  return total;
};
const shares = (counts) => {
  const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
  return Object.fromEntries(Object.entries(counts).map(([id, value]) => [id, round(value / total)]));
};
const uniqueCounts = (messages) => {
  const counts = {};
  for (const message of messages) counts[message] = (counts[message] || 0) + 1;
  return Object.entries(counts).map(([message, count]) => ({ message, count }));
};

export function summariseCell(careers) {
  const first = careers[0];
  const nights = careers.flatMap((c) => c.nights);
  const cleared = nights.filter((n) => n.survived);
  const seconds = nights.reduce((sum, n) => sum + n.seconds, 0) || 1;
  const maxDay = Math.max(1, ...nights.map((n) => n.day));

  const survival = [];
  for (let day = 1; day <= maxDay; day++) {
    const reached = careers.filter((c) => c.nights.some((n) => n.day === day)).length;
    const clearedHere = careers.filter((c) => c.nights.some((n) => n.day === day && n.survived)).length;
    const here = nights.filter((n) => n.day === day);
    survival.push({
      night: day,
      reached,
      cleared: clearedHere,
      clearRate: reached ? round(clearedHere / reached) : null,       // of those who got here
      surviveFromStart: round(clearedHere / careers.length),          // of everyone who started
      avgWallDamage: round(mean(here.map((n) => n.wallDamageFraction))),
      avgKills: round(mean(here.map((n) => n.kills)), 1),
      avgEarned: round(mean(here.filter((n) => n.survived).map((n) => n.earned)), 0),
    });
  }

  const bossNights = nights.filter((n) => n.bossAppeared);
  const bossDefeated = bossNights.filter((n) => n.bossDefeated);
  const shotTotals = sumObjects(nights.map((n) => n.shots));
  const heldTotals = sumObjects(nights.map((n) => n.secondsHeld));

  const purchases = sumObjects(careers.map((c) => c.purchases));
  const perCareer = (total) => round(total / careers.length, 1);

  return {
    difficulty: first.difficultyId,
    skill: first.skillId,
    careers: careers.length,
    endReasons: uniqueCounts(careers.map((c) => c.endReason)).reduce((o, e) => ({ ...o, [e.message]: e.count }), {}),
    nightsCleared: {
      mean: round(mean(careers.map((c) => c.nightsCleared)), 2),
      median: median(careers.map((c) => c.nightsCleared)),
      max: Math.max(...careers.map((c) => c.nightsCleared)),
    },
    survival,
    wall: {
      avgDamageFractionPerNight: round(mean(nights.map((n) => n.wallDamageFraction))),
      avgDamageFractionClearedNights: round(mean(cleared.map((n) => n.wallDamageFraction))),
      nightsWallBroke: nights.filter((n) => n.brokenWall).length,
    },
    pacing: {
      idleFraction: round(nights.reduce((s, n) => s + n.idleFraction * n.seconds, 0) / seconds),
      panicFraction: round(nights.reduce((s, n) => s + n.panicFraction * n.seconds, 0) / seconds),
      closeCalls: cleared.filter((n) => n.closeCall).length,
      closeCallsPerClearedNight: round(cleared.length ? cleared.filter((n) => n.closeCall).length / cleared.length : 0),
    },
    weapons: { shotShare: shares(shotTotals), timeShare: shares(heldTotals) },
    economy: {
      earnedPerCareer: perCareer(nights.reduce((s, n) => s + n.earned, 0)),
      spentPerCareer: perCareer(careers.reduce((s, c) => s + c.cashSpent, 0)),
      cashLeftAtEnd: perCareer(careers.reduce((s, c) => s + c.finalCash, 0)),
      lootShareOfIncome: round(nights.reduce((s, n) => s + (n.lootIncome || 0), 0) / Math.max(1, nights.reduce((s, n) => s + n.earned, 0))),
      purchasesPerCareer: Object.fromEntries(Object.entries(purchases).map(([id, n]) => [id, perCareer(n)])),
    },
    boss: {
      encounters: bossNights.length,
      defeated: bossDefeated.length,
      defeatRate: bossNights.length ? round(bossDefeated.length / bossNights.length) : null,
      nightsClearedWithBoss: bossNights.filter((n) => n.survived).length,
    },
    fun: {
      tension: round(mean(nights.map((n) => n.tension))),
      killsPerMinute: round(mean(nights.map((n) => n.killsPerMinute)), 1),
      comebacksPerNight: round(mean(nights.map((n) => n.comebacks)), 2),
      score: round(mean(nights.map((n) => n.fun)), 1),
    },
    endless: first.endlessWave === undefined ? null : {
      meanWave: round(mean(careers.map((c) => c.endlessWave)), 1),
      medianWave: median(careers.map((c) => c.endlessWave)),
      maxWave: Math.max(...careers.map((c) => c.endlessWave)),
      reached10: round(careers.filter((c) => c.endlessWave >= 10).length / careers.length),
    },
    humanActions: {
      abilityUsesPerCareer: Object.fromEntries(['q', 'e', 'f'].map((k) => [k, perCareer(careers.reduce((a, c) => a + (c.humanStats ? c.humanStats.abilityUses[k] : 0), 0))])),
      pickupsTargetedPerCareer: perCareer(careers.reduce((a, c) => a + (c.humanStats ? c.humanStats.pickupsTargeted : 0), 0)),
    },
    health: {
      softlocks: careers.reduce((s, c) => s + c.softlocks.length, 0),
      softlockDetails: careers.flatMap((c) => c.softlocks.map((x) => ({ seed: c.seed, ...x }))).slice(0, 5),
      thrownErrors: uniqueCounts(careers.flatMap((c) => c.thrownErrors.map((e) => e.message + ' @ ' + e.stack))),
      featureErrors: uniqueCounts(careers.flatMap((c) => c.featureErrors.map((e) => `${e.feature}.${e.hook}: ${e.message}`))),
      screensSeen: sumObjects(careers.map((c) => c.statesSeen)),
    },
  };
}

export function summariseAll(careers, timing, settings) {
  const keys = [...new Set(careers.map((c) => `${c.difficultyId}/${c.skillId}`))];
  const cells = keys.map((key) => summariseCell(careers.filter((c) => `${c.difficultyId}/${c.skillId}` === key)));
  const simSeconds = careers.reduce((s, c) => s + c.simSeconds, 0);
  return {
    settings,
    speed: {
      careers: careers.length,
      simSeconds: Math.round(simSeconds),
      wallSeconds: round(timing.wallSeconds, 2),
      simSecondsPerWallSecond: Math.round(simSeconds / Math.max(timing.wallSeconds, 0.001)),
      framesPerSecond: Math.round((simSeconds * 60) / Math.max(timing.wallSeconds, 0.001)),
    },
    cells,
  };
}
