// qa-adversarial.mjs — three bots that do NOT play the way the designer hoped,
// to find strategies that break the game's intent.
//
//   TURTLE   never shoots. Buys repair only (and a variant that hires crew + tech and
//            still never shoots). Intent: you must fight; standing still must lose fast.
//   SPAMMER  mashes Q/E/F every frame, in menus, paused and mid-night, while shooting
//            like a pro. Intent: abilities are limited by their cooldowns, nothing breaks.
//   EXPLOITER hunts dominant strategies with a pro's aim: picks the perks that stack best,
//            farms combos, and measures where the money comes from. Intent: nothing
//            should make the wall untouchable or the cash unlimited.
//
//   node tools/sim/qa-adversarial.mjs                 20 seeds each, 8 nights max
//   node tools/sim/qa-adversarial.mjs --seeds 6 --nights 5
// Prints one table. Exit code 1 only if an invariant (NaN, negative cash...) broke.
import { initGame, updateGame, getWorld, getProfile } from '../../src/game.js';
import { setInputOverride } from '../../src/input.js';
import { createBotInput } from '../../src/botinput.js';
import { setSeed } from '../../src/rng.js';
import { settings } from '../../src/settings.js';
import { GAME_STATE } from '../../src/world.js';
import { getShopRows } from '../../src/shop.js';
import { featureErrors } from '../../src/features/registry.js';
import { SKILLS } from './skills.mjs';
import { createBotRng } from './botrng.mjs';
import { createBrain } from './brain.mjs';
import { invariantProblems, DT, CONFIG } from './qa-lib.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? Number(args[i + 1]) : fallback; };
const SEEDS = flag('--seeds', 20);
const MAX_NIGHTS = flag('--nights', 8);
const SEED_BASE = 4200;

// Shop wish lists (ids from getShopRows). A row is bought when it is affordable and not maxed.
const WISHES = {
  repairOnly: ['repair'],
  idleCrew: ['repair', 'tech:turret', 'hire', 'tech:drone', 'hire', 'tech:mines', 'tech:turret', 'hire', 'tech:drone', 'hire'],
  pro: ['repair', 'damage', 'firerate', 'reinforce', 'weapon:shotgun', 'tech:turret', 'damage', 'firerate', 'weapon:railgun', 'tech:drone', 'ammobelt', 'hire'],
};
// Best-guess strongest perks first (the exploiter reads the draft and takes the first of these on offer).
const PERK_PRIORITY = ['prime_time', 'second_wind', 'self_healing', 'executioner', 'bullet_time', 'veteran_crew', 'vampiric_repair',
  'slow_aura', 'hollow_points', 'quick_hands', 'extra_planks', 'explosive_kills', 'piercing_rounds', 'midas_round', 'night_repair'];

const STRATEGIES = {
  baseline: { shoots: true, wishes: 'pro', abilities: 'none', perks: 'first' },
  turtle: { shoots: false, wishes: 'repairOnly', abilities: 'none', perks: 'first' },
  turtleCrew: { shoots: false, wishes: 'idleCrew', abilities: 'none', perks: 'first' },
  // Rich turtle: starts with 3000 cash and gets 600 each shop visit, buys crew + tech, never fires a shot.
  // Tests "can automation alone carry the game?" which would make the player optional.
  idleRich: { shoots: false, wishes: 'idleCrew', abilities: 'none', perks: 'first', startCash: 3000, shopGrant: 600 },
  // Same money, but a pro who also shoots and buys guns/upgrades: the yardstick for idleRich.
  baselineRich: { shoots: true, wishes: 'pro', abilities: 'none', perks: 'first', startCash: 3000, shopGrant: 600 },
  spammer: { shoots: true, wishes: 'pro', abilities: 'spam', perks: 'first' },
  spammerTurtle: { shoots: false, wishes: 'repairOnly', abilities: 'spam', perks: 'first' },
  exploiter: { shoots: true, wishes: 'pro', abilities: 'smart', perks: 'best' },
};

function runCareer(strategy, seed) {
  const rng = createBotRng(seed);
  settings.difficultyId = 'nightshift';
  settings.devMode = false;
  settings.devInvincibleWall = false;
  setSeed(seed);
  const bot = createBotInput();
  setInputOverride(bot);
  const brain = createBrain(bot, SKILLS.pro, rng);
  const errorsBefore = featureErrors.length;
  initGame();

  const result = { nights: 0, died: false, problems: new Set(), cashLog: [], pay: {}, abilityUses: { q: 0, e: 0, f: 0 }, perkPicks: [], playFrames: 0, up: { rapid: 0, shield: 0, slowmo: 0, frozen: 0 } };
  let frame = 0;
  let lastState = null;
  let wishIndex = 0;
  let perkDecided = null;
  const maxFrames = (MAX_NIGHTS + 2) * (CONFIG.night.durationSeconds + 90) * 60;

  while (frame++ < maxFrames) {
    const world = getWorld();
    const profile = getProfile();
    const state = world.state;
    if (state !== lastState) {
      lastState = state; wishIndex = 0; perkDecided = null;
      if (state === GAME_STATE.SHOP && strategy.shopGrant) profile.cash += strategy.shopGrant;
    }
    // Rich start: jump straight to the shop once, with the cash, before the first night plays.
    if (strategy.startCash && !result.startedRich && state === GAME_STATE.PLAYING) {
      result.startedRich = true;
      profile.cash += strategy.startCash;
      world.state = GAME_STATE.SHOP;
      continue;
    }

    if (state === GAME_STATE.PLAYING) {
      if (strategy.shoots) brain.playFrame(world, profile, DT); else bot.state.fire = false;
      if (strategy.abilities === 'spam') { for (const k of ['q', 'e', 'f']) bot.pressTactic(k); }
      if (strategy.abilities === 'smart') {
        // Use each ability when it matters: repair under 50%, alarm when 6+ at the machine, sale under a crowd.
        const wall = world.barricade;
        if (wall.health < wall.maxHealth * 0.5) bot.pressTactic('e');
        if (world.scalpers.filter((s) => s.state === 'at-machine').length >= 4) bot.pressTactic('q');
        if (world.scalpers.length >= 6) bot.pressTactic('f');
      }
    } else if (strategy.abilities === 'spam' && frame % 2 === 0) {
      for (const k of ['q', 'e', 'f']) bot.pressTactic(k); // spam outside the night too
    }

    if (state === GAME_STATE.TITLE) { if (frame % 10 === 0) bot.pressConfirm(); }
    else if (state === GAME_STATE.NIGHT_SURVIVED || state === GAME_STATE.GAME_OVER) { if (frame % 6 === 0) bot.pressConfirm(); }
    else if (state === GAME_STATE.SHOP) {
      if (frame % 4 === 0) {
        const wishes = WISHES[strategy.wishes];
        const rows = getShopRows(profile);
        const want = rows.findIndex((row) => row.affordable && !row.maxed && wishes.includes(row.id));
        if (want >= 0 && wishIndex++ < 60) bot.pressDigit(want + 1); else bot.pressConfirm();
      }
    } else if (state === 'feature:perks.draft') {
      const draft = world.screenData;
      if (draft && draft.choices && perkDecided === null && frame % 5 === 0) {
        let pick = 0;
        if (strategy.perks === 'best') {
          const ranked = draft.choices.map((id, i) => ({ i, rank: PERK_PRIORITY.indexOf(id) < 0 ? 99 : PERK_PRIORITY.indexOf(id) }));
          pick = ranked.sort((a, b) => a.rank - b.rank)[0].i;
        }
        perkDecided = pick;
        result.perkPicks.push(draft.choices[pick]);
        setTimeout(() => {}, 0);
      }
      if (perkDecided !== null && frame % 5 === 0) bot.pressDigit(perkDecided + 1);
    } else if (state !== GAME_STATE.PLAYING) {
      if (frame % 12 === 0) { bot.pressConfirm(); bot.pressDigit(1); }
    }

    const nightBefore = world;
    if (state === GAME_STATE.PLAYING) {
      result.playFrames++;
      const fx = world.fx.loot && world.fx.loot.effects;
      if (fx) for (const k of ['rapid', 'shield', 'slowmo']) if (fx[k] > 0) result.up[k]++;
      if (world.enemyTimeScale === 0) result.up.frozen++;
    }
    updateGame(DT);
    const now = getWorld();

    if (frame % 60 === 0) for (const p of invariantProblems(now, getProfile())) result.problems.add(p);
    if (now !== nightBefore && state === GAME_STATE.NIGHT_SURVIVED) { /* world rebuilt after the shop; counted below */ }
    if (state === GAME_STATE.PLAYING && now.state === GAME_STATE.NIGHT_SURVIVED) {
      result.nights += 1;
      for (const [name, amount] of now.payslip.lines) result.pay[name.replace(/ \(.*/, '').replace(/ x\d+/, '')] = (result.pay[name.replace(/ \(.*/, '').replace(/ x\d+/, '')] || 0) + amount;
      const t = now.fx.tactics; if (t && t.uses) for (const k of ['q', 'e', 'f']) result.abilityUses[k] += t.uses[k];
      result.cashLog.push(Math.round(getProfile().cash));
      if (result.nights >= MAX_NIGHTS) break;
    }
    if (state === GAME_STATE.PLAYING && now.state === GAME_STATE.GAME_OVER) { result.died = true; const t = now.fx.tactics; if (t && t.uses) for (const k of ['q', 'e', 'f']) result.abilityUses[k] += t.uses[k]; break; }
  }
  for (const e of featureErrors.slice(errorsBefore)) result.problems.add(`feature error ${e.feature}.${e.hook}: ${e.message}`);
  setInputOverride(null);
  return result;
}

const table = [];
let broke = 0;
for (const [name, strategy] of Object.entries(STRATEGIES)) {
  const runs = [];
  for (let i = 0; i < SEEDS; i++) runs.push(runCareer(strategy, SEED_BASE + i));
  const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
  const pay = {};
  for (const r of runs) for (const [k, v] of Object.entries(r.pay)) pay[k] = (pay[k] || 0) + v;
  const nightsTotal = runs.reduce((a, r) => a + r.nights, 0) || 1;
  const problems = new Set(runs.flatMap((r) => [...r.problems]));
  broke += problems.size;
  table.push({
    name,
    nightsMean: mean(runs.map((r) => r.nights)).toFixed(2),
    reachedCap: `${runs.filter((r) => !r.died).length}/${runs.length}`,
    night1: `${Math.round(100 * runs.filter((r) => r.nights >= 1).length / runs.length)}%`,
    payPerNight: Object.entries(pay).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k}:${Math.round(v / nightsTotal)}`).join(' '),
    uptime: ['rapid', 'shield', 'slowmo', 'frozen'].map((k) => `${k} ${(100 * runs.reduce((a, r) => a + r.up[k], 0) / Math.max(1, runs.reduce((a, r) => a + r.playFrames, 0))).toFixed(1)}%`).join('  '),
    abilities: ['q', 'e', 'f'].map((k) => (runs.reduce((a, r) => a + r.abilityUses[k], 0) / runs.length).toFixed(1)).join('/'),
    perks: [...new Set(runs.flatMap((r) => r.perkPicks))].slice(0, 5).join(','),
    problems: [...problems].slice(0, 3).join(' ; '),
  });
}
console.log(`qa-adversarial: ${SEEDS} seeds x ${Object.keys(STRATEGIES).length} strategies, up to ${MAX_NIGHTS} nights, NIGHT SHIFT\n`);
for (const row of table) {
  console.log(`${row.name.padEnd(14)} nights ${row.nightsMean} | survived-all ${row.reachedCap} | clears n1 ${row.night1} | q/e/f uses ${row.abilities}`);
  console.log(`${''.padEnd(14)} uptime of: ${row.uptime}`);
  console.log(`${''.padEnd(14)} pay/night: ${row.payPerNight}`);
  if (row.perks) console.log(`${''.padEnd(14)} perks seen: ${row.perks}`);
  if (row.problems) console.log(`${''.padEnd(14)} PROBLEMS: ${row.problems}`);
}
process.exit(broke ? 1 : 0);
