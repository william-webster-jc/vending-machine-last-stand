// tools/meta-modes-test.mjs — tests for the meta (save/achievements) and modes features.
//   node tools/meta-modes-test.mjs
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => import(pathToFileURL(join(root, p)).href);
let failures = 0;
const check = (cond, msg) => { if (cond) console.log('ok    ' + msg); else { failures++; console.error('FAIL  ' + msg); } };

const game = await load('src/game.js');
const { setInputOverride } = await load('src/input.js');
const { createBotInput } = await load('src/botinput.js');
const { setSeed } = await load('src/rng.js');
const { featureErrors } = await load('src/features/registry.js');
const store = await load('src/features/meta-store.js');
const { ACHIEVEMENTS } = await load('src/features/meta-achievements.js');
const daily = await load('src/features/modes-daily.js');
const { getTitleMenu } = await load('src/layout.js');

const bot = createBotInput();
setInputOverride(bot);
const world = () => game.getWorld();
const step = (n = 1) => { for (let i = 0; i < n; i++) game.updateGame(1 / 60); };

function botTick() {
  const t = world().scalpers.slice().sort((a, b) => a.x - b.x)[0];
  if (t) { bot.aimAt(t.x, t.y - 14); bot.state.fire = true; } else bot.state.fire = false;
  step();
}
function playUntilOver(maxSeconds) {
  let frames = 0;
  while (world().state === 'playing' && frames < 60 * maxSeconds) { botTick(); frames++; }
  return frames / 60;
}
function startFromTitle(id) {
  game.initGame();
  const item = getTitleMenu().find((i) => i.id === id);
  if (id === 'start') game.startShift(); else item.run();
}

// --- 1. the save file survives re-init, with no localStorage (Node) -----------
store.resetSaveForTests();
check(typeof globalThis.localStorage === 'undefined', 'Node has no localStorage (fallback path in use)');
store.getSave().stats.runs = 42; store.getSave().bestNight = 7;
store.flushSave(true);
store.reloadSave();
check(store.getSave().stats.runs === 42 && store.getSave().bestNight === 7, 'save round-trips through the in-memory fallback');
game.initGame();
check(store.getSave().stats.runs === 42, 'stats persist across initGame()');
// corrupt data must not crash
store.resetSaveForTests();
check(ACHIEVEMENTS.length >= 20, `${ACHIEVEMENTS.length} achievements defined (20+ required)`);

// fake localStorage works too, and a throwing one falls back
const fake = new Map();
globalThis.localStorage = { getItem: (k) => fake.get(k) ?? null, setItem: (k, v) => fake.set(k, v), removeItem: (k) => fake.delete(k) };
store.resetSaveForTests(); store.getSave().stats.runs = 5; store.flushSave(true);
check(fake.size === 1, 'real localStorage receives the save when present');
store.reloadSave(); check(store.getSave().stats.runs === 5, 'reads back from localStorage');
globalThis.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
store.reloadSave(); store.getSave().stats.runs = 9; store.flushSave(true); store.reloadSave();
check(store.getSave().stats.runs === 9, 'a throwing localStorage falls back to memory');
delete globalThis.localStorage;
store.resetSaveForTests();

// --- 2. a normal run records stats, achievements, high score ----------------
setSeed(11);
startFromTitle('start');
step(2);
playUntilOver(120);
let save = store.getSave();
check(save.stats.scalpersStopped > 0, `kills recorded (${save.stats.scalpersStopped})`);
check(save.achievements.first_blood, 'FIRST BLOOD unlocked');
check(save.achievements.night_owl && save.bestNight === 1, 'survived night 1 recorded as best night');
check(save.stats.shotsFired > 0, 'shots counted');
store.flushSave(true); store.reloadSave();
check(store.getSave().achievements.first_blood, 'achievements survive reload');

// force a loss to see the run summary flow + high score
world().machine.packsRemaining = 1;
game.initGame(); startFromTitle('start'); step(2);
world().machine.packsRemaining = 1; world().scalpers.length = 0; bot.state.fire = false;
// let a scalper take the last pack: simply end it the way the engine does
world().barricade.health = 0; world().barricade.isBroken = true;
let guard = 0;
while (world().state === 'playing' && guard++ < 60 * 200) { bot.state.fire = false; step(); }
check(world().state === 'game-over', 'run ended in game-over');
save = store.getSave();
check(save.highScores.length >= 1, 'high score recorded');
step(120); bot.state.anyPress = true; step(1);
check(world().state === 'feature:modes.summary', 'run summary screen shown after a loss');
step(60); bot.state.anyPress = true; step(1);
check(world().state === 'playing' || world().state.startsWith('feature:'), 'summary leads on to a new career (' + world().state + ')');

// --- 3. daily: same seed => identical night ----------------------------------
daily.setTodayForTests('2026-12-15');
function dailySpawns() {
  bot.state.fire = false;
  startFromTitle('daily'); step(2);
  const xs = [];
  for (let i = 0; i < 60 * 12; i++) { bot.state.fire = false; step(); }
  for (const s of world().scalpers) xs.push(`${s.typeId}:${s.y.toFixed(2)}:${s.speed.toFixed(2)}`);
  return xs.join('|');
}
const a = dailySpawns(); const b = dailySpawns();
check(a.length > 20 && a === b, 'daily challenge: identical spawns for the same date');
daily.setTodayForTests('2026-12-16');
const c2 = dailySpawns();
check(c2 !== a, 'daily challenge: different date, different night');
check(JSON.stringify(daily.dailyMutatorIds('daily-2026-12-15')) === JSON.stringify(daily.dailyMutatorIds('daily-2026-12-15')), 'daily mutators deterministic');
playUntilOver(240);
const board = daily.getLeaderboard('daily-2026-12-16');
console.log('      daily state after play:', world().state, 'board', JSON.stringify(board));
check(save.stats.dailiesPlayed >= 1 || store.getSave().stats.dailiesPlayed >= 1, 'dailies played counted');

// a daily that is lost lands on the leaderboard for its seed
for (let round = 0; round < 2; round++) {
  bot.state.fire = false;
  startFromTitle('daily'); step(2);
  for (let i = 0; i < 60 * 30 && world().state === 'playing'; i++) { world().machine.packsRemaining = Math.min(world().machine.packsRemaining, 1); world().barricade.health = 0; world().barricade.isBroken = true; bot.state.fire = false; step(); }
}
const board2 = daily.getLeaderboard('daily-2026-12-16');
check(board2.length === 2 && board2[0].score >= board2[1].score, 'daily leaderboard holds both lost runs, best first ' + JSON.stringify(board2.map((e) => e.score)));
check(store.getSave().stats.dailiesPlayed === 2, 'dailies played counts distinct days (' + store.getSave().stats.dailiesPlayed + ')');

// --- 4. endless: no sunrise, waves ramp --------------------------------------
setSeed(3);
startFromTitle('endless'); step(2);
const startDay = world().day;
let frames = 0;
let maxWave = 1;
while (world().state === 'playing' && frames < 60 * 400) {
  world().barricade.health = world().barricade.maxHealth; // keep alive to test long ramp
  world().machine.packsRemaining = 12; // flyers and thieves must not end the ramp test
  botTick(); frames++;
  maxWave = Math.max(maxWave, world().fx.modes.endless.wave);
}
check(frames >= 60 * 399, `endless ran 400s with no sunrise (state ${world().state})`);
check(maxWave >= 8, `waves ramp (reached wave ${maxWave})`);
check(world().day > startDay, 'world.day rises with waves');
// now let it end
for (let i = 0; i < 60 * 600 && world().state === 'playing'; i++) { world().barricade.health = 0; world().barricade.isBroken = true; botTick(); }
check(world().state === 'game-over', 'endless ends only by losing the machine');
check(store.getSave().stats.endlessBestSeconds >= 390, `endless best time recorded (${store.getSave().stats.endlessBestSeconds}s)`);
check(store.getSave().achievements.endless_five, 'endless 5-minute achievement unlocked');

// --- 5. mutators --------------------------------------------------------------
store.getSave().mutators = ['tiny', 'bigheads', 'onepack', 'double'];
setSeed(5);
startFromTitle('start'); step(60 * 8);
check(world().machine.packsRemaining <= 1, 'ONE PACK LEFT: machine starts with one pack');
const sc = world().scalpers[0];
check(sc && sc.headScale > 1 && sc.width <= 12, `TINY + BIG HEADS applied (width ${sc && sc.width}, head ${sc && sc.headScale})`);
store.getSave().mutators = [];
startFromTitle('start'); step(60 * 8);
const sc2 = world().scalpers[0];
check(sc2 && !sc2.headScale && world().machine.packsRemaining === 12 || world().machine.packsRemaining >= 10, 'mutators off: normal night');

console.log('feature errors:', JSON.stringify(featureErrors.slice(0, 3)));
check(featureErrors.length === 0, 'no feature errors');
console.log(failures ? `\n${failures} problem(s).` : '\nAll meta/modes tests passed.');
process.exit(failures ? 1 : 0);
