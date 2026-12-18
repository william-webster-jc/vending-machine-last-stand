// tools/boss-check.mjs — seeded headless test of THE RESELLER's fight.
//   node tools/boss-check.mjs
// Asserts: he enters from the back door; never overlaps a live scalper while he
// moves; a bot that shoots his weak point kills him; his loot can be collected.
import { setSeed } from '../src/rng.js';
import { initGame, updateGame, getWorld, getProfile } from '../src/game.js';
import { setInputOverride } from '../src/input.js';
import { createBotInput } from '../src/botinput.js';
import { featureErrors } from '../src/features/registry.js';
import { lootState } from '../src/features/loot-state.js';
import { CONFIG } from '../src/config.js';

let failures = 0;
const check = (cond, msg) => { console.log((cond ? 'ok    ' : 'FAIL  ') + msg); if (!cond) failures++; };

setSeed(21);
const bot = createBotInput();
setInputOverride(bot);
initGame();
bot.pressConfirm(); updateGame(1 / 60);
const world0 = getWorld();
world0.day = 3; getProfile().day = 3;

let sawIncomingBeforeBoss = false, bossFirst = null, overlaps = 0, closestDepthGap = Infinity;
let defeatedAt = -1, bossLootSeen = false, collectedBefore = 0, collectedAfter = 0, sawWindow = false;
let bossBarShownDuringEntrance = false;

for (let frame = 0; frame < 60 * 120; frame++) {
  const w = getWorld();
  if (w.state !== 'playing') break;
  if (w.bossEntrance && !w.boss && !w.bossEntrance.burst) sawIncomingBeforeBoss = true;
  const b = w.boss;
  if (b && b.health > 0) {
    if (!bossFirst) bossFirst = { x: b.x, y: b.y, state: b.state };
    for (const s of w.scalpers) {
      if (s.health <= 0) continue;
      // Ground footprints: he must stand strictly behind the scalper's feet.
      const dx = Math.abs(s.x - b.x), dy = s.y - b.y;
      closestDepthGap = Math.min(closestDepthGap, dy);
      if (dy < 3 && dx < (s.width + b.width) / 2) overlaps++;
    }
  }
  // Bot: shoot the weak point when it is open, otherwise the nearest scalper
  // and walk to any loot.
  if (b && b.health > 0 && (b.state === 'winding-up' || b.state === 'staggered')) {
    sawWindow = true;
    bot.aimAt(b.x, b.y - b.height * 0.5); bot.state.fire = true;
    // Standing in the back lane gives the clearest line over the crowd's heads.
    bot.state.move = { x: 0, y: Math.sign(CONFIG.world.walkTopY - w.guard.y) };
  } else {
    const t = w.scalpers.filter((s) => s.health > 0).sort((p, q) => p.x - q.x)[0];
    if (t) { bot.aimAt(t.x, t.y - 14); bot.state.fire = true; } else bot.state.fire = false;
  }
  const spots = lootState(w).pickups.slice().sort((p, q) => Math.hypot(p.x - w.guard.x, p.y - w.guard.y) - Math.hypot(q.x - w.guard.x, q.y - w.guard.y));
  const spot = spots[0];
  if (!(b && b.health > 0 && (b.state === 'winding-up' || b.state === 'staggered')))
  bot.state.move = spot && w.bossDefeated ? { x: Math.sign(spot.x - w.guard.x), y: Math.sign(spot.y - w.guard.y) } : { x: 0, y: 0 };
  // Test scaffolding, as in enemy-bot --god: keep the machine and wall alive so
  // the whole fight can be observed.
  w.machine.packsRemaining = Math.max(w.machine.packsRemaining, 6);
  w.barricade.health = Math.max(w.barricade.health, 30);
  w.guard.health = w.guard.maxHealth;
  updateGame(1 / 60);
  if (getWorld().bossDefeated && defeatedAt < 0) { defeatedAt = frame; collectedBefore = lootState(getWorld()).stats.collected; }
}

const w = getWorld();
collectedAfter = lootState(w).stats.collected;
check(sawIncomingBeforeBoss, 'door warning plays before the boss exists');
check(bossFirst && bossFirst.state === 'arriving', 'boss appears arriving');
check(bossFirst && Math.abs(bossFirst.x - CONFIG.boss.doorX) < 1 && bossFirst.x < CONFIG.screen.width, `boss starts at the back door on-screen (x=${bossFirst && bossFirst.x})`);
check(bossFirst && bossFirst.y < CONFIG.world.walkTopY, `boss lane is behind the crowd's back row (y=${bossFirst && bossFirst.y} < ${CONFIG.world.walkTopY})`);
check(overlaps === 0, `boss never overlapped a live scalper (min depth gap ${closestDepthGap.toFixed(1)}px)`);
check(sawWindow, 'weak-point window opened');
console.log('boss health at end:', w.boss ? Math.round(w.boss.health) : 'gone');
check(defeatedAt >= 0, `bot killed the boss (frame ${defeatedAt})`);
check(collectedAfter > collectedBefore, `boss loot was collectable (${collectedBefore} -> ${collectedAfter})`);
check(featureErrors.length === 0, 'no feature errors');
console.log(failures ? `\n${failures} FAILED` : '\nBoss checks passed.');
process.exit(failures ? 1 : 0);
