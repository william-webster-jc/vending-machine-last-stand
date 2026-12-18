// qa-regress.mjs — one line per logic bug the LOGIC-QA pass found and fixed.
// If a line says FAIL, that bug is back. Fast (a few seconds).
//   node tools/sim/qa-regress.mjs        (also run by: npm run qa)
import {
  startCareer, playFrame, getWorld, getProfile, updateGame, stopCareer, settings, GAME_STATE, CONFIG, featureErrors,
} from './qa-lib.mjs';
import { spawnScalper, SCALPER_STATE } from '../../src/entities/scalper.js';
import { damageBarricade } from '../../src/entities/barricade.js';
import { slowScalper } from '../../src/features/tactics-effects.js';
import { lootState } from '../../src/features/loot-state.js';
import { setTodayForTests } from '../../src/features/modes-daily.js';
import { getSave } from '../../src/features/meta-store.js';
import { updateTutorial } from '../../src/features/ui-tutorial.js';
import { getScreen } from '../../src/features/registry.js';
import { beginKeyCapture, isCapturingKey } from '../../src/input.js';

let failures = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name} ${detail}`); if (!ok) failures++; };
const quietNight = () => { CONFIG.night.assaultSizeOnNightOne = 0; };

// 1. LQA-01: a daily challenge is "the same game for everyone" however you play.
function dailyTrace(seed, skillId) {
  const run = startCareer({ seed, mode: 'daily', skillId });
  const seen = new Set();
  const log = [];
  const schedule = JSON.stringify(getWorld().fx.events.schedule.map((e) => [e.type, +e.at.toFixed(4)]));
  for (let i = 0; i < 40 * 60 && getWorld().state === GAME_STATE.PLAYING; i++) {
    playFrame(run);
    for (const s of getWorld().scalpers) if (!seen.has(s)) { seen.add(s); log.push(`${s.typeId}:${s.y.toFixed(1)}:${s.speed.toFixed(1)}`); }
  }
  stopCareer();
  return schedule + '#' + log.slice(0, 30).join('|');
}
setTodayForTests('2026-12-17');
check('LQA-01 daily: same event schedule + same crowd for a pro and a noob', dailyTrace(1, 'pro') === dailyTrace(2, 'noob'));
setTodayForTests(null);

// 2. LQA-02: stunned / tacked scalpers must not heal the wall above what they chewed (fog, slow-mo, ALARM scale the damage).
function wallChange(scale) {
  startCareer({ seed: 3 });
  const world = getWorld();
  const kept = CONFIG.night.assaultSizeOnNightOne; quietNight();
  world.nightBannerTimer = 0;
  world.barricade.health = world.barricade.maxHealth * 0.5;
  const s = spawnScalper(world, 1, 'shopper');
  s.x = CONFIG.barricade.x + CONFIG.barricade.width + 12; s.y = 150; s.health = s.maxHealth = 99999;
  s.state = SCALPER_STATE.ATTACKING_BARRICADE;
  const before = world.barricade.health;
  for (let i = 0; i < 120; i++) { world.enemyTimeScale = scale; slowScalper(s, 5); updateGame(1 / 60); }
  CONFIG.night.assaultSizeOnNightOne = kept;
  stopCareer();
  return world.barricade.health - before;
}
check('LQA-02 tacks + slow clock never heal the wall', wallChange(0.5) < 0 && wallChange(0) <= 0.001, `(scale .5: ${wallChange(0.5).toFixed(2)}, frozen: ${wallChange(0).toFixed(2)})`);

// 3. LQA-03: the wall shield also stops the blow that would have broken the wall.
{
  startCareer({ seed: 3 });
  const world = getWorld();
  world.barricade.health = 3;
  lootState(world).effects.shield = 6;
  damageBarricade(world, 30);
  check('LQA-03 shield stops a killing blow', world.barricade.health === 3 && !world.barricade.isBroken);
  lootState(world).effects.shield = 0;
  damageBarricade(world, 30);
  check('LQA-03b no shield: the same blow breaks the wall', world.barricade.isBroken && world.barricade.health === 0);
  stopCareer();
}

// 4. LQA-04: a repair kit grabbed after the wall fell must not leave "health but broken".
{
  startCareer({ seed: 3 });
  const world = getWorld(); world.nightBannerTimer = 0;
  world.barricade.health = 0; world.barricade.isBroken = true;
  const s = lootState(world);
  s.pickups.push({ kind: 'repair', data: {}, fromX: 0, fromY: 0, x: world.guard.x, y: world.guard.y, landX: world.guard.x, landY: world.guard.y, z: 0, flight: 1, age: 0, life: 7 });
  updateGame(1 / 60);
  check('LQA-04 repair kit does not half-heal a broken wall', !(world.barricade.isBroken && world.barricade.health > 0), `(health ${world.barricade.health}, broken ${world.barricade.isBroken})`);
  stopCareer();
}

// 5. LQA-05: Options -> replay tutorial after it finished must not throw every frame.
{
  startCareer({ seed: 3 });
  const world = getWorld(); world.nightBannerTimer = 0;
  const before = featureErrors.length;
  world.fx.ui.tutorial = { steps: [{ title: 'X', lines: ['X'], isDone: () => true }], index: 1, stepTime: 0, shotsFired: 0, startX: 0, startY: 0, startWeapon: 'pistol' };
  try { updateTutorial(world, settings, 1 / 60, () => {}); check('LQA-05 tutorial restarts cleanly after finishing', true); }
  catch (error) { check('LQA-05 tutorial restarts cleanly after finishing', false, error.message); }
  stopCareer();
}

// 6. LQA-06: dev mode flipped on and off again still marks the career as cheated (no achievements / scores).
{
  startCareer({ seed: 3 });
  settings.devMode = true; updateGame(1 / 60); settings.devMode = false;
  const world = getWorld(); world.nightBannerTimer = 0;
  const kills = getSave().stats.scalpersStopped;
  const s = spawnScalper(world, 1, 'shopper'); s.health = 0;
  updateGame(1 / 60);
  check('LQA-06 cheated career earns no stats after dev mode is switched off', getSave().stats.scalpersStopped === kills);
  stopCareer();
}

// 7. LQA-07: CONTROLS screen: a click cancels "PRESS A KEY..." (mouse / controller players were trapped).
{
  startCareer({ seed: 3 });
  const world = getWorld();
  const { enterScreen } = await import('../../src/game.js');
  enterScreen('access.controls');
  const bot = (await import('../../src/input.js')).getInputOverride();
  bot.pressConfirm(); updateGame(1 / 60);          // row 0: start listening
  bot.clickAt(10, 10); updateGame(1 / 60);          // click anywhere
  bot.pressMenu('back'); updateGame(1 / 60);        // Esc now works again
  check('LQA-07 controls screen leaves after a cancelled rebind', world.state === GAME_STATE.OPTIONS, `(state ${world.state})`);
  stopCareer();
}

// 8. LQA-08: history must not matter. Same seed, same night, whatever was played before in this process.
function fingerprint(seed) {
  const run = startCareer({ seed, skillId: 'average' });
  let h = 0;
  for (let i = 0; i < 25 * 60; i++) {
    playFrame(run);
    const w = getWorld();
    h = (h * 31 + w.scalpers.length * 7 + Math.round(w.scalpersStopped * 13 + w.barricade.health)) | 0;
  }
  stopCareer();
  return h;
}
{
  const first = fingerprint(77);
  startCareer({ seed: 5, mode: 'endless' }); for (let i = 0; i < 900; i++) playFrame({ bot: null, brain: { playFrame() {} } }); stopCareer();
  const afterOther = fingerprint(77);
  check('LQA-08 a career is unaffected by careers played before it', first === afterOther);
  // ...including a long career that bought perks, tech, traps and magazines and then died.
  const { runCareer } = await import('./career.mjs');
  runCareer({ seed: 12, difficultyId: 'nightshift', skillId: 'pro', maxNights: 6, grantCash: 1200 });
  check('LQA-08b a career is unaffected by a rich career that ended in game over', first === fingerprint(77));
}

// 9. LQA-09: sunrise wins when the last pack is bought on the very same frame.
{
  startCareer({ seed: 3 });
  const world = getWorld(); world.nightBannerTimer = 0; quietNight();
  const buyer = spawnScalper(world, 1, 'shopper');
  buyer.state = SCALPER_STATE.AT_MACHINE; buyer.x = CONFIG.machine.x + 30; buyer.y = CONFIG.machine.footY + 12; buyer.health = buyer.maxHealth = 99999;
  world.machine.packsRemaining = 1; world.machine.purchaseProgress = 0.9999;
  world.elapsedSeconds = CONFIG.night.durationSeconds - 0.0001;
  updateGame(1 / 60);
  check('LQA-09 sunrise beats a last-frame pack purchase', world.state === GAME_STATE.NIGHT_SURVIVED, `(state ${world.state})`);
  stopCareer();
}

// 10. LQA-10: turning dev mode off also turns the dev panel's invincible wall off.
{
  startCareer({ seed: 3 });
  const world = getWorld();
  const bot = (await import('../../src/input.js')).getInputOverride();
  settings.devMode = true; settings.devInvincibleWall = true;
  world.state = GAME_STATE.OPTIONS; world.optionsCameFrom = GAME_STATE.TITLE;
  bot.aimAt(0, 0);                       // keep the mouse off the rows
  world.menuIndex = 3;                   // row 3 is DEVELOPER MODE (see getOptionsMenuItems)
  bot.pressConfirm(); updateGame(1 / 60);
  check('LQA-10 dev mode OFF clears invincible wall', settings.devMode === false && settings.devInvincibleWall === false, `(devMode ${settings.devMode}, invincible ${settings.devInvincibleWall})`);
  settings.devInvincibleWall = false; settings.devMode = false;
  stopCareer();
}

// 11. Ability keys Q/E/F cannot be given to move/reload (one key, two jobs).
{
  const kb = await import('../../src/keybindings.js');
  const refused = ['KeyQ', 'KeyE', 'KeyF'].every((code) => kb.setKeyBinding('moveLeft', code) === false && kb.setKeyBinding('reload', code) === false);
  check('QA-11 Q/E/F refused as move/reload keys', refused && kb.getPrimaryKey('moveLeft') === 'KeyA', '');
  kb.resetKeyBindings();
}

console.log(failures ? `\n${failures} regression(s).` : '\nAll LQA regression checks passed.');
process.exit(failures ? 1 : 0);
