// tools/enemy-bot.mjs — plays nights 1-8 headlessly with a seeded bot and reports
// what the extra scalper types did. Fails on feature errors, NaN positions, or
// a night that never ends.
//   node tools/enemy-bot.mjs [--stress] [--god]
//   --stress force-spawns every special type;  --god keeps the machine stocked so nights run full length
import { setSeed } from '../src/rng.js';
import { initGame, updateGame, getWorld, getProfile } from '../src/game.js';
import { setInputOverride } from '../src/input.js';
import { createBotInput } from '../src/botinput.js';
import { featureErrors } from '../src/features/registry.js';
import { spawnScalper } from '../src/entities/scalper.js';
import { CONFIG } from '../src/config.js';

const stress = process.argv.includes('--stress');
const god = process.argv.includes('--god');
const SPECIALS = ['kid', 'cutter', 'drone', 'thief', 'ram', 'medic'];
let failures = 0;

for (let night = 1; night <= 8; night++) {
  setSeed(100 + night);
  const bot = createBotInput();
  setInputOverride(bot);
  initGame();
  bot.pressConfirm(); updateGame(1 / 60);
  const world = getWorld();
  world.day = night; getProfile().day = night;

  const seen = new Map();
  const spawned = {};
  let frames = 0, bad = '';
  while (getWorld().state === 'playing' && frames < 60 * 120) {
    const w = getWorld();
    if (stress && frames % 360 === 60) spawnScalper(w, 1, SPECIALS[(frames / 360) % SPECIALS.length | 0]);
    for (const s of w.scalpers) {
      if (!seen.has(s)) { seen.set(s, 1); spawned[s.typeId] = (spawned[s.typeId] || 0) + 1; }
      if (!Number.isFinite(s.x) || !Number.isFinite(s.y)) bad = `NaN position on ${s.typeId}`;
    }
    // Thieves carrying a pack first, then whoever is closest to the machine.
    const live = w.scalpers.filter((s) => s.health > 0);
    const target = live.find((s) => s.fx.enemies && s.fx.enemies.carrying)
      || live.slice().sort((a, b) => a.x - b.x)[0];
    if (target) { bot.aimAt(target.x, target.y - target.height / 2 - (target.lift || 0)); bot.state.fire = true; }
    else bot.state.fire = false;
    // The bot is a weak player, so in --god mode the machine is topped up when
    // nearly empty. That lets every night run its full 75s and exercise every
    // behaviour; it is test scaffolding, not part of the game.
    if (god && w.machine.packsRemaining <= 2) w.machine.packsRemaining = 8;
    if (god) w.barricade.health = Math.max(w.barricade.health, 1);
    updateGame(1 / 60); frames++;
  }
  const w = getWorld();
  const fx = w.fx.enemies;
  const ended = w.state !== 'playing';
  const line = `night ${night}: ${w.state.padEnd(14)} ${(frames / 60).toFixed(0).padStart(3)}s packs=${w.machine.packsRemaining} ` +
    `types=${JSON.stringify(spawned)} stolen=${fx.packsStolen} recovered=${fx.packsRecovered} escaped=${fx.packsEscaped} ` +
    `blinks=${fx.blinks} ramHits=${fx.ramHits} revives=${fx.revivals}`;
  console.log(line);
  if (!ended) { failures++; console.error('  FAIL night never ended'); }
  if (bad) { failures++; console.error('  FAIL ' + bad); }
}
if (featureErrors.length) { failures++; console.error('FAIL feature errors', JSON.stringify(featureErrors.slice(0, 3))); }
console.log(failures ? `${failures} problem(s)` : 'enemy bot: all nights fine, no feature errors');
process.exit(failures ? 1 : 0);
