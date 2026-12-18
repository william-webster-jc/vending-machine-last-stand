// run.mjs — the bot playtest harness. Plays whole careers with bots of three
// skill levels through the real game and prints a balance report.
//
//   npm run sim                              default: 10 seeds, all difficulties, all skills
//   npm run sim -- --seeds 30 --max-nights 15
//   npm run sim -- --difficulty nightshift --skills pro,noob
//   npm run sim -- --quick                   3 seeds, 5 nights: a fast health check
//   npm run sim -- --grant-cash 1500        DRILL: free cash every shop visit, to reach late nights + the boss
//   npm run sim -- --set night.assaultGrowthPerNight=15 --set scalper.extraBulletsPerNight=0.5
//                                           WHAT-IF: override any CONFIG number for this run only
//   npm run sim -- --skills human,expert --bot-off loot      EXPERIMENT: switch a bot habit off (loot,abilities,q,e,f,heads)
//   npm run sim -- --disable loot --grant-perk prime_time --shop-ban tactics:   feature / perk / shop ablations
//   npm run sim -- --json out.json --text out.txt
//
// Exit code is 1 if any bot crashed, threw, softlocked or tripped a feature
// error, so other agents can use `npm run sim -- --quick` as a gate.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { runCareer } from './career.mjs';
import { summariseAll } from './aggregate.mjs';
import { formatReport } from './format.mjs';
import { SKILL_ORDER } from './skills.mjs';
import { CONFIG } from '../../src/config.js';

function readArgs(argv) {
  const args = { seeds: 10, maxNights: 12, seedBase: 1000, difficulties: ['quiet', 'nightshift', 'blackfriday'], skills: SKILL_ORDER, grantCash: 0, json: null, overrides: [], text: null, quiet: false, botOff: [], grantPerks: [], disable: [], shopBan: [], mode: 'standard' };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const value = () => argv[++i];
    if (flag === '--seeds') args.seeds = Number(value());
    else if (flag === '--max-nights') args.maxNights = Number(value());
    else if (flag === '--seed-base') args.seedBase = Number(value());
    else if (flag === '--difficulty') args.difficulties = value().split(',');
    else if (flag === '--skills') args.skills = value().split(',');
    else if (flag === '--set') args.overrides.push(value());
    else if (flag === '--grant-cash') args.grantCash = Number(value());
    else if (flag === '--json') args.json = value();
    else if (flag === '--text') args.text = value();
    else if (flag === '--bot-off') args.botOff = value().split(',');       // loot,abilities,q,e,f,heads
    else if (flag === '--grant-perk') args.grantPerks = value().split(',');
    else if (flag === '--disable') args.disable = value().split(',');       // feature ids: loot, tactics, perks, ...
    else if (flag === '--shop-ban') args.shopBan = value().split(',');      // e.g. tactics:,hire,tech:turret
    else if (flag === '--mode') args.mode = value();                         // standard | endless
    else if (flag === '--quiet') args.quiet = true;
    else if (flag === '--quick') { args.seeds = 3; args.maxNights = 5; }
    else { console.error(`unknown option ${flag}`); process.exit(2); }
  }
  return args;
}

const args = readArgs(process.argv.slice(2));

// --set a.b.c=value changes CONFIG for this run only (never touches the file).
for (const override of args.overrides) {
  const [path, raw] = override.split('=');
  const keys = path.split('.');
  const last = keys.pop();
  const target = keys.reduce((object, key) => object[key], CONFIG);
  if (!(last in target)) { console.error(`--set: no such CONFIG field "${path}"`); process.exit(2); }
  target[last] = Number(raw);
}
const careers = [];
const started = process.hrtime.bigint();

for (const difficultyId of args.difficulties) {
  for (const skillId of args.skills) {
    for (let i = 0; i < args.seeds; i++) {
      // Same seed list for every skill, so skills face identical crowds.
      careers.push(runCareer({ seed: args.seedBase + i, difficultyId, skillId, maxNights: args.maxNights, grantCash: args.grantCash, botOff: args.botOff, grantPerks: args.grantPerks, disable: args.disable, shopBan: args.shopBan, mode: args.mode }));
    }
    if (!args.quiet) process.stderr.write(`  ${difficultyId}/${skillId} done\n`);
  }
}

const wallSeconds = Number(process.hrtime.bigint() - started) / 1e9;
const report = summariseAll(careers, { wallSeconds }, {
  overrides: args.overrides, grantCash: args.grantCash, seeds: args.seeds, maxNights: args.maxNights, seedBase: args.seedBase, difficulties: args.difficulties, skills: args.skills,
});
const text = formatReport(report);
console.log(text);

for (const [path, content] of [[args.json, JSON.stringify(report, null, 2)], [args.text, text]]) {
  if (!path) continue;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content + '\n');
}

const broken = report.cells.some((c) => c.health.softlocks || c.health.thrownErrors.length || c.health.featureErrors.length
  || c.endReasons.crash || c.endReasons.softlock);
process.exit(broken ? 1 : 0);
