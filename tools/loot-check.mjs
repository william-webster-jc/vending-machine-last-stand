// tools/loot-check.mjs — does loot really drop, get collected, expire and pay?
//   node tools/loot-check.mjs
import { pathToFileURL } from 'node:url';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => import(pathToFileURL(resolve(root, p)).href);
const { initGame, updateGame, getWorld, getProfile } = await load('src/game.js');
const { setInputOverride } = await load('src/input.js');
const { createBotInput } = await load('src/botinput.js');
const { setSeed } = await load('src/rng.js');
const { featureErrors } = await load('src/features/registry.js');
const { spawnPickup } = await load('src/features/loot-drops.js');

let failures = 0;
const check = (cond, msg) => { console.log((cond ? 'ok    ' : 'FAIL  ') + msg); if (!cond) failures++; };

setSeed(11);
const bot = createBotInput();
setInputOverride(bot);
initGame();
bot.pressConfirm(); updateGame(1 / 60);

let w = getWorld();
const { lootState } = await load('src/features/loot-state.js');
const loot = () => lootState(getWorld());
const seenTiers = new Set();
let maxPickups = 0;

// Shoot the nearest scalper; walk toward the nearest pickup.
for (let frame = 0; frame < 60 * 120 && getWorld().state === 'playing'; frame++) {
  w = getWorld();
  const target = w.scalpers.slice().sort((a, b) => a.x - b.x)[0];
  if (target) { bot.aimAt(target.x, target.y - 14); bot.state.fire = true; } else bot.state.fire = false;
  const spot = loot().pickups.slice().sort((a, b) => Math.hypot(a.x - w.guard.x, a.y - w.guard.y) - Math.hypot(b.x - w.guard.x, b.y - w.guard.y))[0];
  if (spot) {
    bot.state.move = { x: Math.sign(spot.x - w.guard.x), y: Math.sign(spot.y - w.guard.y) };
  } else bot.state.move = { x: 0, y: 0 };
  updateGame(1 / 60);
  seenTiers.add(loot().combo.tier);
  maxPickups = Math.max(maxPickups, loot().pickups.length);
}

w = getWorld();
const s = loot();
console.log('stats', JSON.stringify(s.stats), 'cards', JSON.stringify(s.cards), 'cash', s.cashBanked, 'combo best', s.combo.best);
check(w.state === 'night-survived', `night ended survived (state=${w.state})`);
check(s.stats.dropped > 0, `drops spawned (${s.stats.dropped})`);
check(s.stats.collected > 0, `drops collected by walking (${s.stats.collected})`);
check(maxPickups <= 24, `floor never clogs (max ${maxPickups})`);
check(s.combo.best >= 3, `combo reached x${s.combo.best}`);
check(s.cashBanked + s.comboBanked + s.cards.common + s.cards.rare + s.cards.holo > 0, 'something was banked');
const lines = w.payslip.lines.map(([n]) => n);
check(lines.some((n) => n.startsWith('LOOT CASH') || n.startsWith('COMBO') || n.startsWith('CARD')), `payslip has loot lines: ${lines.join(' | ')}`);
const lootTotal = w.payslip.lines.filter(([n]) => /LOOT|COMBO|CARD|SET/.test(n)).reduce((a, [, v]) => a + v, 0);
check(lootTotal > 0, `loot paid $${lootTotal}`);

// ---- Isolated effect tests on a fresh night --------------------------------
const cash0 = getProfile().cash;
const press = (until) => { for (let i = 0; i < 600 && !until(); i++) { bot.pressConfirm(); updateGame(1 / 60); } };
press(() => getWorld().state === 'shop');
check(getProfile().cash > cash0, `payslip total reached the wallet (${cash0} -> ${getProfile().cash})`);
press(() => getWorld().state === 'playing');
w = getWorld();
check(w.state === 'playing', 'second night running');
bot.state.fire = false; bot.state.move = { x: 0, y: 0 };

// Power-ups: shield blocks wall damage, rapid fire shortens cooldown, slow-mo slows enemies.
const L = loot();
spawnPickup(w, w.guard.x, w.guard.y, 'powerup', { power: 'shield' });
spawnPickup(w, w.guard.x, w.guard.y, 'powerup', { power: 'slowmo' });
spawnPickup(w, w.guard.x, w.guard.y, 'ammo');
for (let i = 0; i < 60; i++) updateGame(1 / 60);
check(L.effects.shield > 0 && L.effects.slowmo > 0, 'power-ups picked up and active');
check(w.enemyTimeScale < 1, `slow-mo slows enemies (${w.enemyTimeScale})`);
const hpBefore = w.barricade.health;
w.barricade.health -= 10;               // simulate a hit, as damageBarricade would
updateGame(1 / 60);
check(w.barricade.health >= hpBefore - 0.001, 'shield undoes wall damage');
// Night modifiers (BLACKOUT, FOG) also slow the crowd, depending on the seed; switch tonight's off so this tests slow-mo alone.
w.fx.events.modifier = null;
L.effects.slowmo = 0.01;
for (let i = 0; i < 5; i++) updateGame(1 / 60);
check(w.enemyTimeScale === 1, 'slow-mo hands the clock back');

// Repair kit
w.barricade.health = w.barricade.maxHealth * 0.4; L.effects.shield = 0; updateGame(1 / 60);
spawnPickup(w, w.guard.x, w.guard.y, 'repair');
for (let i = 0; i < 60; i++) updateGame(1 / 60);
check(w.barricade.health > w.barricade.maxHealth * 0.4 + 1, 'repair kit heals the wall');

// Expiry
const before = L.stats.expired;
spawnPickup(w, 360, 150, 'cash');
for (let i = 0; i < 60 * 8; i++) updateGame(1 / 60);
check(L.stats.expired > before, 'untouched pickup vanishes after its lifetime');

check(featureErrors.length === 0, 'no feature errors ' + JSON.stringify(featureErrors.slice(0, 2)));
console.log(failures ? `\n${failures} problem(s).` : '\nLoot checks passed.');
process.exit(failures ? 1 : 0);
