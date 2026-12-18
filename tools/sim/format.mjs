// format.mjs — the readable side of the report: plain text tables.
const pad = (value, width) => String(value).padEnd(width);
const padLeft = (value, width) => String(value).padStart(width);
const percent = (value) => (value === null || value === undefined ? '  - ' : `${Math.round(value * 100)}%`.padStart(4));
const shareLine = (shares) => Object.entries(shares).sort((a, b) => b[1] - a[1]).map(([id, v]) => `${id} ${Math.round(v * 100)}%`).join('  ') || '-';

export function formatReport(report) {
  const out = [];
  const { speed, settings } = report;
  out.push('=== BOT PLAYTEST REPORT ===');
  out.push(`seeds/cell: ${settings.seeds}   max nights: ${settings.maxNights}   difficulties: ${settings.difficulties.join(', ')}   skills: ${settings.skills.join(', ')}`);
  if (settings.overrides && settings.overrides.length) out.push(`WHAT-IF CONFIG overrides: ${settings.overrides.join('  ')}`);
  if (settings.grantCash) out.push(`DRILL MODE: bots are handed ${settings.grantCash} free cash at every shop visit (not a normal economy)`);
  out.push(`speed: ${speed.careers} careers, ${speed.simSeconds} sim-seconds in ${speed.wallSeconds}s wall  =  ${speed.simSecondsPerWallSecond}x real time (${speed.framesPerSecond} frames/s)`);
  out.push('');

  // One compact overview first: how far does each bot get?
  out.push('--- OVERVIEW: nights cleared (mean / median / max)  |  night-1 clear  |  fun score ---');
  for (const cell of report.cells) {
    const night1 = cell.survival[0];
    out.push(`${pad(cell.difficulty, 11)} ${pad(cell.skill, 8)} ${padLeft(cell.nightsCleared.mean.toFixed(2), 5)} / ${padLeft(cell.nightsCleared.median, 2)} / ${padLeft(cell.nightsCleared.max, 2)}   night1 ${percent(night1.clearRate)}   fun ${padLeft(cell.fun.score, 5)}   boss defeat ${percent(cell.boss.defeatRate)}   problems: ${cell.health.softlocks} softlock, ${cell.health.thrownErrors.length} thrown, ${cell.health.featureErrors.length} feature`);
  }

  for (const cell of report.cells) {
    out.push('');
    out.push(`=== ${cell.difficulty.toUpperCase()} / ${cell.skill.toUpperCase()}  (${cell.careers} careers; ends: ${JSON.stringify(cell.endReasons)}) ===`);
    out.push('night  reached  cleared  clear%  from-start%  wall-dmg  kills  cash-earned');
    for (const row of cell.survival) {
      out.push(`${padLeft(row.night, 5)}  ${padLeft(row.reached, 7)}  ${padLeft(row.cleared, 7)}  ${padLeft(percent(row.clearRate), 6)}  ${padLeft(percent(row.surviveFromStart), 11)}  ${padLeft(percent(row.avgWallDamage), 8)}  ${padLeft(row.avgKills, 5)}  ${padLeft(row.avgEarned, 11)}`);
    }
    out.push(`wall damage/night: ${percent(cell.wall.avgDamageFractionPerNight)} (cleared nights ${percent(cell.wall.avgDamageFractionClearedNights)}); nights wall broke: ${cell.wall.nightsWallBroke}`);
    out.push(`pacing: idle ${percent(cell.pacing.idleFraction)}   panic ${percent(cell.pacing.panicFraction)}   close calls ${cell.pacing.closeCalls} (${percent(cell.pacing.closeCallsPerClearedNight)} of cleared nights)`);
    out.push(`fun proxy: score ${cell.fun.score}/100   tension(wall 20-60%) ${percent(cell.fun.tension)}   kills/min ${cell.fun.killsPerMinute}   comebacks/night ${cell.fun.comebacksPerNight}`);
    out.push(`weapon shots: ${shareLine(cell.weapons.shotShare)}`);
    out.push(`weapon time : ${shareLine(cell.weapons.timeShare)}`);
    out.push(`economy/career: earned ${cell.economy.earnedPerCareer}  spent ${cell.economy.spentPerCareer}  left over ${cell.economy.cashLeftAtEnd}   bought: ${Object.entries(cell.economy.purchasesPerCareer).map(([k, v]) => `${k} x${v}`).join(', ') || 'nothing'}`);
    out.push(`loot share of income: ${percent(cell.economy.lootShareOfIncome)}   human actions/career: abilities ${JSON.stringify(cell.humanActions.abilityUsesPerCareer)}, pickups targeted ${cell.humanActions.pickupsTargetedPerCareer}`);
    if (cell.endless) out.push(`ENDLESS: wave reached mean ${cell.endless.meanWave} / median ${cell.endless.medianWave} / max ${cell.endless.maxWave}; reached wave 10: ${percent(cell.endless.reached10)}`);
    out.push(`boss: ${cell.boss.encounters} fights, ${cell.boss.defeated} won (${percent(cell.boss.defeatRate)}), ${cell.boss.nightsClearedWithBoss} boss nights cleared`);
    out.push(`screens/states seen: ${JSON.stringify(cell.health.screensSeen)}`);
    for (const e of cell.health.thrownErrors) out.push(`  THROWN x${e.count}: ${e.message}`);
    for (const e of cell.health.featureErrors) out.push(`  FEATURE ERROR x${e.count}: ${e.message}`);
    for (const s of cell.health.softlockDetails) out.push(`  SOFTLOCK seed ${s.seed}: stuck in "${s.state}" on night ${s.day}`);
  }
  return out.join('\n');
}
