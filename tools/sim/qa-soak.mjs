// qa-soak.mjs — long runs for memory growth, runaway arrays, and per-frame cost.
//   * STANDARD: 20 nights back to back. The wall cannot fall and the machine is restocked
//     (a test harness cheat, so the run can last) while a pro bot shoots and shops.
//   * ENDLESS: the same, for 1200 sim-seconds (30 waves).
// Reports the largest size every watched array reached, heap growth, and ms per sim-second.
// Fails if an array passes its ceiling or one sim-second costs more than 8 ms on average.
//   node tools/sim/qa-soak.mjs [--nights 20] [--seconds 1200]
import { initGame, updateGame, getWorld, getProfile, startFreshCareer } from '../../src/game.js';
import { setInputOverride } from '../../src/input.js';
import { createBotInput } from '../../src/botinput.js';
import { setSeed } from '../../src/rng.js';
import { settings } from '../../src/settings.js';
import { GAME_STATE } from '../../src/world.js';
import { featureErrors } from '../../src/features/registry.js';
import { requestMode } from '../../src/features/modes-run.js';
import { SKILLS } from './skills.mjs';
import { createBotRng } from './botrng.mjs';
import { createBrain } from './brain.mjs';
import { createFlow } from './flow.mjs';
import { arraySizes, invariantProblems, DT, CONFIG } from './qa-lib.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? Number(args[i + 1]) : fallback; };
const NIGHTS = flag('--nights', 20);
const ENDLESS_SECONDS = flag('--seconds', 1200);
const CEILING = 400;             // no per-night array should ever hold more than this
const MAX_MS_PER_SIM_SECOND = 8; // 60 frames; a browser frame has a 16 ms budget for sim + draw

function soak(mode) {
  settings.difficultyId = 'nightshift';
  settings.devMode = false;
  settings.devInvincibleWall = true;     // walls cannot fall...
  setSeed(31);
  const bot = createBotInput();
  setInputOverride(bot);
  const rng = createBotRng(31);
  const brain = createBrain(bot, SKILLS.pro, rng);
  const flow = createFlow(bot, SKILLS.pro, rng, { grantCash: 900 });
  initGame();
  if (mode === 'endless') requestMode('endless');
  startFreshCareer();

  const peak = {};
  let nights = 0;
  let frames = 0;
  let lastState = null;
  const problems = new Set();
  const errorsBefore = featureErrors.length;
  const heapStart = process.memoryUsage().heapUsed;
  const started = process.hrtime.bigint();
  const limitFrames = mode === 'endless' ? ENDLESS_SECONDS * 60 : (NIGHTS + 2) * 90 * 60 * 3;

  while (frames++ < limitFrames) {
    const world = getWorld();
    const profile = getProfile();
    if (world.state === GAME_STATE.PLAYING) {
      world.machine.packsRemaining = CONFIG.machine.packCount;   // ...and the machine is restocked
      world.guard.reserves.pistol = Infinity;
      if (!flow.step(world, profile, 0)) brain.playFrame(world, profile, DT); else brain.idle();
    } else {
      if (flow.step(world, profile, 0)) brain.idle();
    }
    if (world.state === GAME_STATE.GAME_OVER) { world.state = GAME_STATE.PLAYING; }
    if (lastState === GAME_STATE.PLAYING && world.state === GAME_STATE.NIGHT_SURVIVED) nights++;
    lastState = world.state;
    updateGame(DT);
    if (frames % 120 === 0) {
      const now = getWorld();
      for (const [key, size] of Object.entries(arraySizes(now))) peak[key] = Math.max(peak[key] || 0, size);
      for (const p of invariantProblems(now, getProfile())) problems.add(p);
    }
    if (mode === 'standard' && nights >= NIGHTS) break;
  }
  const seconds = frames / 60;
  const ms = Number(process.hrtime.bigint() - started) / 1e6;
  const result = {
    mode, nights, seconds: Math.round(seconds), msPerSimSecond: +(ms / seconds).toFixed(2),
    heapGrowthMB: +((process.memoryUsage().heapUsed - heapStart) / 1048576).toFixed(1),
    peak, problems: [...problems], errors: featureErrors.slice(errorsBefore).length,
    profileSizes: { hiredGuards: getProfile().hiredGuards, perks: Object.keys((getProfile().fx.perks || {}).owned || {}).length },
  };
  settings.devInvincibleWall = false;
  setInputOverride(null);
  return result;
}

let failed = false;
for (const mode of ['standard', 'endless']) {
  const r = soak(mode);
  const biggest = Object.entries(r.peak).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k}=${v}`).join(' ');
  console.log(`${mode.padEnd(9)} ${r.nights} nights, ${r.seconds} sim-s, ${r.msPerSimSecond} ms per sim-second, heap +${r.heapGrowthMB} MB, feature errors ${r.errors}`);
  console.log(`          biggest arrays: ${biggest}`);
  if (r.problems.length) console.log(`          PROBLEMS: ${r.problems.join(' ; ')}`);
  if (Object.values(r.peak).some((v) => v > CEILING) || r.msPerSimSecond > MAX_MS_PER_SIM_SECOND || r.problems.length || r.errors) failed = true;
}
console.log(failed ? '\nSOAK FAILED' : '\nSoak ok.');
process.exit(failed ? 1 : 0);
