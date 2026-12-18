// ablate.mjs — "what happens if this one thing is gone (or handed out free)?"
// Plays the SAME seeds with the SAME bot under many variations and prints how
// far each variation gets, against an untouched baseline. Big positive delta =
// that feature/perk/habit is strong; ~0 = it barely matters (or nobody uses it).
//
//   node tools/sim/ablate.mjs --skill expert --difficulty nightshift --seeds 16 --max-nights 15
//   node tools/sim/ablate.mjs --groups habits,features,shop      (default: all four groups)
//   node tools/sim/ablate.mjs --groups perks                      (grant each perk from night 1)
import { runCareer } from './career.mjs';
import { PERKS } from '../../src/features/perk-data.js';

const args = { skill: 'expert', difficulty: 'nightshift', seeds: 16, maxNights: 15, groups: ['habits', 'features', 'shop', 'perks'], seedBase: 1000, perks: null };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const v = () => argv[++i];
  if (argv[i] === '--skill') args.skill = v();
  else if (argv[i] === '--difficulty') args.difficulty = v();
  else if (argv[i] === '--seeds') args.seeds = Number(v());
  else if (argv[i] === '--max-nights') args.maxNights = Number(v());
  else if (argv[i] === '--seed-base') args.seedBase = Number(v());
  else if (argv[i] === '--perks') args.perks = v().split(',');   // only these perks in the perks group
  else if (argv[i] === '--groups') args.groups = v().split(',');
}

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const median = (xs) => xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)];

function play(variation) {
  const careers = [];
  for (let i = 0; i < args.seeds; i++) {
    careers.push(runCareer({ seed: args.seedBase + i, difficultyId: args.difficulty, skillId: args.skill, maxNights: args.maxNights, ...variation }));
  }
  const cleared = careers.map((c) => c.nightsCleared);
  const nights = careers.flatMap((c) => c.nights);
  const income = nights.reduce((s, n) => s + n.earned, 0) || 1;
  return {
    mean: mean(cleared), median: median(cleared),
    capped: careers.filter((c) => c.endReason === 'cap').length,
    lootShare: nights.reduce((s, n) => s + (n.lootIncome || 0), 0) / income,
    problems: careers.reduce((s, c) => s + c.thrownErrors.length + c.softlocks.length + c.featureErrors.length, 0),
  };
}

const variations = [{ name: 'BASELINE', group: 'base', options: {} }];
if (args.groups.includes('habits')) {
  for (const habit of ['loot', 'abilities', 'q', 'e', 'f', 'heads']) variations.push({ name: `bot never uses: ${habit}`, group: 'habits', options: { botOff: [habit] } });
}
if (args.groups.includes('features')) {
  for (const id of ['loot', 'tactics', 'perks', 'events', 'enemies']) variations.push({ name: `feature OFF: ${id}`, group: 'features', options: { disable: [id] } });
}
if (args.groups.includes('shop')) {
  for (const ban of ['tactics:', 'tactics:wet', 'tactics:barrel', 'tactics:tacks', 'hire', 'tech:turret', 'tech:drone', 'tech:mines',
    'weapon:shotgun', 'weapon:uzi', 'weapon:railgun', 'weapon:grenades', 'damage', 'firerate', 'reinforce', 'boots', 'ammobelt']) {
    variations.push({ name: `never buys: ${ban}`, group: 'shop', options: { shopBan: [ban] } });
  }
}
if (args.groups.includes('weapons')) {
  for (const id of ['shotgun', 'uzi', 'railgun', 'grenades']) variations.push({ name: `free weapon: ${id}`, group: 'weapons', options: { grantWeapons: [id], shopBan: ['weapon:'] } });
  variations.push({ name: 'no weapons ever bought', group: 'weapons', options: { shopBan: ['weapon:'] } });
}
if (args.groups.includes('perks')) {
  for (const perk of PERKS.filter((p) => !args.perks || args.perks.includes(p.id))) variations.push({ name: `free perk: ${perk.id} (${perk.rarity})`, group: 'perks', options: { grantPerks: [perk.id] } });
}

const rows = [];
let baseline = null;
for (const variation of variations) {
  const result = play(variation.options);
  if (variation.group === 'base') baseline = result;
  rows.push({ ...variation, result });
  process.stderr.write(`  ${variation.name}\n`);
}

console.log(`ABLATION  skill=${args.skill} difficulty=${args.difficulty} seeds=${args.seeds} cap=${args.maxNights}`);
console.log(`baseline: mean ${baseline.mean.toFixed(2)} median ${baseline.median} capped ${baseline.capped}/${args.seeds} loot-share ${(baseline.lootShare * 100).toFixed(0)}%`);
for (const group of ['habits', 'features', 'shop', 'weapons', 'perks']) {
  const list = rows.filter((r) => r.group === group).sort((a, b) => a.result.mean - b.result.mean);
  if (!list.length) continue;
  console.log(`\n-- ${group} (sorted: most harmful to lose / weakest first) --`);
  for (const r of list) {
    const delta = r.result.mean - baseline.mean;
    console.log(`${r.name.padEnd(40)} mean ${r.result.mean.toFixed(2).padStart(5)}  delta ${(delta >= 0 ? '+' : '') + delta.toFixed(2)}  median ${String(r.result.median).padStart(2)}  capped ${r.result.capped}${r.result.problems ? '  PROBLEMS ' + r.result.problems : ''}`);
  }
}
