// =============================================================================
// guide-content-c.js — guide pages 8-11: night modifiers and events, modes and
// mutators, the money, and achievements. Numbers are read live.
// =============================================================================

import { CONFIG } from '../config.js';
import { featureConfig } from './registry.js';
import { MODIFIERS, BOSS_NIGHT_MODIFIERS } from './events-data.js';
import { ACHIEVEMENTS } from './meta-achievements.js';
import { percent, money, plain } from './guide-text.js';

// -----------------------------------------------------------------------------
// 8. NIGHT MODIFIERS AND EVENTS
// -----------------------------------------------------------------------------

// The exact numbers behind each modifier's wording, read from the events config.
function modifierNumbers(id, events) {
  const rule = events[id] || {};
  const parts = [];
  if (rule.assaultScale) parts.push(`${plain(rule.assaultScale)}X SCALPERS`);
  if (rule.speedScale) parts.push(`${plain(rule.speedScale)}X SPEED`);
  if (rule.enemySpeed) parts.push(`${plain(rule.enemySpeed)}X SPEED`);
  if (rule.bonusPerScalper) parts.push(`+${money(rule.bonusPerScalper)} PER KILL`);
  if (id === 'restock') parts.push('EARNINGS X2 (NOT WAGES)');
  if (id === 'bargainBin') parts.push(`RUNNERS ${plain(rule.runnerWeightScale)}X MORE LIKELY`);
  return parts.join(', ');
}

export function eventsSection() {
  const events = featureConfig('events');
  const bossNightList = BOSS_NIGHT_MODIFIERS.map((id) => MODIFIERS[id].title).join(' OR ');

  const blocks = [
    { kind: 'text', text: `FROM NIGHT ${events.firstModifierNight}, A NIGHT HAS A ${percent(events.modifierChance)} CHANCE OF ONE MODIFIER. A BRIEFING SCREEN TELLS YOU FIRST. BOSS NIGHTS ONLY ROLL ${bossNightList}.` },
    { kind: 'gap' },
  ];

  for (const [id, modifier] of Object.entries(MODIFIERS)) {
    const lines = [
      ...modifier.cons.map((text) => ({ text: `- ${text}`, color: 'bad' })),
      ...modifier.pros.map((text) => ({ text: text.startsWith('+') ? text : `+ ${text}`, color: 'good' })),
    ];
    const numbers = modifierNumbers(id, events);
    if (numbers) lines.push({ text: numbers, color: 'dim' });
    blocks.push({ kind: 'item', name: modifier.title, text: lines, nameColor: 'gold' });
  }

  blocks.push({ kind: 'gap' });
  blocks.push({ kind: 'head', text: 'MID-NIGHT EVENTS' });
  blocks.push({ kind: 'text', text: `NIGHT 1 HAS ONE EVENT, LATER NIGHTS TWO (SOMETIMES THREE), SPREAD BETWEEN ${percent(events.firstEventAt)} AND ${percent(events.lastEventAt)} OF THE NIGHT. THE RADIO ANNOUNCES EACH ONE.` });
  blocks.push({ kind: 'item', name: 'MANAGER', text: `WALKS ACROSS THE FLOOR TO YOU, PAYS A BONUS OF ${money(events.managerBonusBase)} PLUS ${money(events.managerBonusPerDay)} PER NIGHT NUMBER, THEN LEAVES.` });
  blocks.push({ kind: 'item', name: 'FLICKER', text: `THE LIGHTS GO OUT FOR ${events.flickerSeconds}S. YOU CAN HARDLY SEE.` });
  blocks.push({ kind: 'item', name: 'AMMO', text: `A CRATE LANDS NEAR THE WALL FOR ${events.crateLifetimeSeconds}S. WALK ONTO IT FOR +50% OF EACH GUN'S SPARE ROUNDS.` });
  blocks.push({ kind: 'item', name: 'WET FLOOR', text: `FROM NIGHT 2. ${events.wetFloorSeconds}S WHERE SCALPERS MOVE AT ${percent(events.wetFloorSpeed)} SPEED.` });
  blocks.push({ kind: 'item', name: 'RUSH', text: `FROM NIGHT 2, NOT ON BOSS NIGHTS. ${events.rushWarningSeconds}S OF WARNING, THEN SCALPERS FROM BOTH SIDES. THE LEFT GROUP STARTS BEHIND YOUR WALL AND HEADS FOR THE MACHINE.`, nameColor: 'bad' });
  return { title: 'MODIFIERS AND EVENTS', nameColumn: 14, blocks };
}

// -----------------------------------------------------------------------------
// 9. MODES AND MUTATORS
// -----------------------------------------------------------------------------

export function modesSection() {
  const modes = featureConfig('modes');
  const meta = featureConfig('meta');
  const endless = modes.endless;

  const blocks = [
    { kind: 'item', name: 'STANDARD', text: `START SHIFT. NIGHT AFTER NIGHT, UNTIL THE MACHINE RUNS DRY. SCORE IS ${meta.scorePerKill} PER SCALPER AND ${meta.scorePerNightSurvived} PER NIGHT, TIMES YOUR MUTATOR BONUS.` },
    { kind: 'item', name: 'DAILY', text: `EVERYONE GETS THE SAME DICE TODAY. THE DATE PICKS A MUTATOR, AND ABOUT ${modes.daily.secondMutatorPercent}% OF DAYS A SECOND. YOUR OWN SWITCHES ARE IGNORED. TOP ${modes.daily.leaderboardSlots} SCORES PER DAY ARE KEPT ON THIS DEVICE.` },
    { kind: 'item', name: 'ENDLESS', text: `NO SUNRISE, NO SHOP, NO LETUP. A NEW WAVE EVERY ${endless.secondsPerWave}S REFILLS YOUR AMMO AND MENDS ${percent(endless.wallHealFraction)} OF THE WALL. A NEW GUN EVERY ${endless.weaponEveryWaves} WAVES. THE BOSS EVERY ${endless.bossEveryWaves}. AT MOST ${endless.maxOnFloor} SCALPERS AT ONCE. SCORE IS ${meta.scorePerKill} PER KILL AND ${endless.pointsPerSecond} PER SECOND.` },
    { kind: 'gap' },
    { kind: 'head', text: 'MUTATORS (TITLE MENU, EXTRA SCORE)', color: 'gold' },
  ];

  for (const mutator of modes.mutators) {
    blocks.push({ kind: 'item', name: mutator.name, text: `${mutator.blurb} +${percent(mutator.scoreBonus)} SCORE.`, nameColor: 'gold' });
  }
  blocks.push({ kind: 'text', text: 'BONUSES ADD UP. TURNING ON TWO GIVES BOTH.', color: 'dim' });
  blocks.push({ kind: 'gap' });
  blocks.push({ kind: 'head', text: 'DIFFICULTY (OPTIONS)' });

  for (const preset of CONFIG.difficulty.presets) {
    blocks.push({
      kind: 'item',
      name: preset.name,
      text: `${preset.blurb}. ${plain(preset.assaultScale)}X SCALPERS, ${plain(preset.speedScale)}X SPEED, ${plain(preset.wallScale)}X WALL.`,
    });
  }
  return { title: 'MODES AND MUTATORS', nameColumn: 14, blocks };
}

// -----------------------------------------------------------------------------
// 10. THE MONEY
// -----------------------------------------------------------------------------

// What one upgrade level does, in words. Unknown upgrades fall back to their blurb.
function upgradeEffect(item) {
  const effects = {
    reinforce: `+${item.effectPerLevel} MAX WALL HEALTH`,
    damage: `+${percent(item.effectPerLevel)} DAMAGE`,
    firerate: `${percent(1 - item.effectPerLevel)} LESS TIME BETWEEN SHOTS`,
    ammobelt: `+${percent(item.effectPerLevel)} SPARE ROUNDS`,
    boots: `+${item.effectPerLevel} MOVE SPEED`,
  };
  return effects[item.id] || item.blurb;
}

export function moneySection() {
  const pay = CONFIG.economy;
  const help = CONFIG.help;
  const loot = featureConfig('loot');

  const blocks = [
    { kind: 'head', text: 'SUNRISE PAYSLIP' },
    { kind: 'item', name: 'SHIFT PAY', text: `${money(pay.basePayPerNight)} FOR SHOWING UP.` },
    { kind: 'item', name: 'SCALPERS', text: `${money(pay.payPerScalperStopped)} EACH STOPPED.` },
    { kind: 'item', name: 'PACKS', text: `${money(pay.payPerPackSaved)} FOR EACH PACK STILL IN THE MACHINE.` },
    { kind: 'item', name: 'WALL HELD', text: `${money(pay.barricadeHeldBonus)} IF THE WALL IS STANDING AT SUNRISE.` },
    { kind: 'item', name: 'BOSS', text: `${money(CONFIG.boss.bounty)} BOUNTY FOR DOWNING THE RESELLER.` },
    { kind: 'item', name: 'EXTRAS', text: `LOOT CASH, COMBO BONUS, CARD BINDER (SETS PAY +${money(loot.completeSetBonus)}), MANAGER BONUS, PERK INCOME.` },
    { kind: 'item', name: 'WAGES', text: `MINUS ${money(help.wagePerNight)} PER HIRED GUARD, EVERY NIGHT.`, nameColor: 'bad' },
    { kind: 'text', text: 'NO PAYSLIP IF YOU LOSE. ABANDONING ENDS THE WHOLE RUN.', color: 'dim' },
    { kind: 'gap' },
    { kind: 'head', text: 'THE SHOP' },
    { kind: 'item', name: 'REPAIR', text: `${money(pay.repairCostPerPoint)} PER MISSING POINT OF WALL HEALTH. DAMAGE CARRIES OVER, SO THE BILL DOES TOO.` },
    { kind: 'item', name: 'GUNS ETC', text: 'WEAPONS, TRAPS AND TECH: SEE THEIR PAGES.' },
  ];

  for (const item of pay.items) {
    blocks.push({
      kind: 'item',
      name: item.name,
      text: `${upgradeEffect(item)} PER LEVEL, MAX ${item.maxLevel}. ${money(item.baseCost)}, +${money(item.costGrowth)} EACH LEVEL.`,
    });
  }

  blocks.push({ kind: 'gap' });
  blocks.push({ kind: 'head', text: 'HIRED CREW (UPKEEP)' });
  blocks.push({ kind: 'text', text: `INTERVIEW A GUARD FOR ${money(help.hireBaseCost)}. EACH NEXT ONE COSTS ${money(help.hireCostGrowth)} MORE. MAX ${help.maxHires}.` });
  blocks.push({ kind: 'text', text: `A HIRE SHOOTS ON ITS OWN: ${help.damage} DAMAGE EVERY ${plain(help.fireIntervalSeconds)}S, WORSE AIM THAN YOU. IT COSTS ${money(help.wagePerNight)} EVERY NIGHT FOREVER.` });
  blocks.push({ kind: 'text', text: 'CANNOT COVER THE WAGES? YOUR CASH DROPS TO ZERO AND YOUR NEWEST GUARD QUITS.', color: 'bad' });
  return { title: 'THE MONEY', nameColumn: 16, blocks };
}

// -----------------------------------------------------------------------------
// 11. ACHIEVEMENTS (auto-listed from meta-achievements.js)
// -----------------------------------------------------------------------------

export function achievementsSection() {
  const blocks = [
    { kind: 'text', text: `${ACHIEVEMENTS.length} TO EARN. THEY SAVE BETWEEN GAMES. CHECK THEM UNDER RECORDS ON THE TITLE SCREEN. SOME UNLOCK LOCKER ITEMS.` },
    { kind: 'gap' },
  ];
  for (const achievement of ACHIEVEMENTS) {
    blocks.push({ kind: 'item', name: achievement.name, text: achievement.desc, nameColor: 'gold' });
  }
  return { title: 'ACHIEVEMENTS', nameColumn: 20, blocks };
}
