// =============================================================================
// game.js — the engine: state, menus, and one frame of "everybody take a turn".
//
// This file knows NOTHING about canvases or browsers. It reads input (from a
// keyboard, or from a bot) and changes the world. Drawing is render.js's job,
// and the loop that calls both is main.js's job.
//
// Keeping it that way is what lets bot players run the real game — the same
// code a person plays — hundreds of times faster than real life, in Node.
// =============================================================================

import { CONFIG } from './config.js';
import { updateGuard } from './entities/guard.js';
import { updateBullets } from './entities/bullet.js';
import { updateGrenades } from './entities/grenade.js';
import { updateHires } from './entities/hire.js';
import { updateTech } from './entities/tech.js';
import { updateJuice } from './juice.js';
import { getOwnedWeapons, beginReload, switchWeapon } from './weapons.js';
import { updateScalpers, SCALPER_STATE } from './entities/scalper.js';
import { updateCorpses, addCorpse, corpseFromBoss } from './entities/corpses.js';
import { updateMachine } from './entities/machine.js';
import { createWorld, GAME_STATE, getFeatureScreenId, FEATURE_STATE_PREFIX } from './world.js';
import { updateNight } from './night.js';
import { createProfile, getShopRows, buyUpgrade } from './shop.js';
import {
  getShopRowBox,
  getDevRowBox,
  PAUSE_MENU,
  PAUSE_MENU_TOP_Y,
  PAUSE_MENU_ROW_HEIGHT,
  getTitleMenu,
  getTitleMenuLayout,
  getOptionsMenuItems,
  getOptionsMenuLayout,
} from './layout.js';
import { findMenuRowAt, moveSelection } from './menu.js';
import { settings, cycleDifficulty } from './settings.js';
import { getDevRows, applyDevAction, DEV_COMMAND } from './dev.js';
import {
  setVolume,
  playMenuMove,
  playMenuConfirm,
  playPurchase,
  playDenied,
  playNightStart,
} from './audio.js';
import {
  consumeAnyPress,
  clearPendingPress,
  consumeClick,
  consumeDigits,
  getMousePosition,
  consumeConfirm,
  consumeMenuActions,
  consumeReload,
  consumeDevPanel,
} from './input.js';
import { runHook, collectHook, getScreen, featureErrors } from './features/registry.js';

// -----------------------------------------------------------------------------
// THE GAME — two things, both rebuilt when a run ends.
//
//   profile  your career: day count, cash, upgrades, how battered the wall is.
//            It is the only thing that survives from one night to the next.
//   world    tonight: every scalper, bullet and timer. Thrown away and rebuilt
//            at the start of each night, which is the entire restart mechanism.
// -----------------------------------------------------------------------------
let profile = null;
let world = null;
let booted = false;

export function getWorld() {
  return world;
}

export function getProfile() {
  return profile;
}

// Start the game on the title screen. Safe to call again to fully reset, which
// is what the bot players do between runs.
export function initGame() {
  if (!booted) {
    booted = true;
    runHook('onBoot');
  }

  profile = createProfile();
  world = createWorld(profile);

  // The game opens on the title screen, not mid-shift.
  world.state = GAME_STATE.TITLE;
  clearPendingPress();
}

// -----------------------------------------------------------------------------
// ONE FRAME
// Each game state does a completely different job. Splitting them like this is
// what stops "is the game over?" checks leaking into every other file.
// -----------------------------------------------------------------------------
export function updateGame(deltaSeconds) {
  runHook('onFrame', world, deltaSeconds);

  if (world.state === GAME_STATE.PLAYING) {
    updatePlaying(deltaSeconds);
    return;
  }

  const screenId = getFeatureScreenId(world.state);
  if (screenId) {
    updateFeatureScreen(screenId, deltaSeconds);
    return;
  }

  switch (world.state) {
    case GAME_STATE.TITLE:
      updateTitle();
      return;
    case GAME_STATE.PAUSED:
      updatePaused();
      return;
    case GAME_STATE.DEV_PANEL:
      updateDevPanel();
      return;
    case GAME_STATE.INSTRUCTIONS:
      updateInstructions();
      return;
    case GAME_STATE.OPTIONS:
      updateOptions();
      return;
    case GAME_STATE.SHOP:
      updateShop();
      return;
    default:
      updateBetweenNights(deltaSeconds);
  }
}

function updatePlaying(deltaSeconds) {
  // F1 opens the developer panel, but only if you turned it on yourself.
  if (consumeDevPanel() && settings.devMode) {
    world.state = GAME_STATE.DEV_PANEL;
    world.menuIndex = 0;
    clearPendingPress();
    return;
  }

  // ESC pauses. Checked before anything else moves, so the frame you pause on
  // is the frame you come back to.
  if (consumeMenuActions().includes('back')) {
    pauseShift();
    return;
  }

  handleWeaponControls();

  updateNight(world, deltaSeconds);

  // Sunrise just came. The night is over: don't let the rest of this same frame
  // (a last pack bought, say) turn a survived night into a lost one.
  if (world.state !== GAME_STATE.PLAYING) {
    clearPendingPress();
    return;
  }

  // Enemies can be slowed or frozen by features; everything else runs at full
  // speed so you never feel sluggish yourself.
  const enemyTime = deltaSeconds * world.enemyTimeScale;

  updateGuard(world.guard, world, deltaSeconds);
  updateHires(world, deltaSeconds);
  updateTech(world, deltaSeconds);
  retireBossIfDown(world);
  updateScalpers(world, enemyTime);
  updateCorpses(world, deltaSeconds);
  updateBullets(world, deltaSeconds);
  updateGrenades(world, deltaSeconds);
  updateMachine(world, deltaSeconds);
  updateJuice(world, deltaSeconds);

  runHook('onUpdate', world, deltaSeconds);

  // The night can end inside updateNight or updateMachine. If it just did,
  // swallow whatever was being pressed at that moment, so the shot that lost
  // you the night doesn't immediately skip the screen you just earned.
  if (world.state !== GAME_STATE.PLAYING) {
    clearPendingPress();
  }
}

// A boss on zero health is done: clear him off the floor once, and remember it
// so the bounty gets paid and he doesn't walk back on tonight.
function retireBossIfDown(currentWorld) {
  if (!currentWorld.boss || currentWorld.boss.health > 0) return;

  addCorpse(currentWorld, corpseFromBoss(currentWorld.boss));
  currentWorld.boss = null;
  currentWorld.bossDefeated = true;
  runHook('onBossDefeated', currentWorld);
}

// Number keys pick a weapon, R reloads. Only weapons you own are in the list,
// so the numbers never leave a gap.
function handleWeaponControls() {
  if (consumeReload()) {
    beginReload(world.guard);
  }

  const owned = getOwnedWeapons(profile);
  for (const digit of consumeDigits()) {
    const weapon = owned[digit - 1];
    if (weapon) switchWeapon(world.guard, weapon.id);
  }
}

// -----------------------------------------------------------------------------
// MENUS
// -----------------------------------------------------------------------------

// Every menu works the same way: arrows move the highlight, the mouse points at
// a row, and Enter or a click picks it. This handles that shared part and hands
// back what the caller has to act on.
//
// onNudge fires once per LEFT or RIGHT press. It's a callback rather than a
// returned value on purpose: if two presses land between frames, storing one
// number would quietly throw the second away, and the setting would only move
// once. Calling back per press can't lose any.
function runMenu(rowCount, topY, onNudge, rowHeight) {
  const result = { chosen: -1, wentBack: false };

  for (const action of consumeMenuActions()) {
    if (action === 'menuUp') {
      world.menuIndex = moveSelection(world.menuIndex, -1, rowCount);
      playMenuMove();
    }
    if (action === 'menuDown') {
      world.menuIndex = moveSelection(world.menuIndex, 1, rowCount);
      playMenuMove();
    }
    if (action === 'back') result.wentBack = true;

    if (onNudge && (action === 'menuLeft' || action === 'menuRight')) {
      onNudge(action === 'menuRight' ? 1 : -1);
    }
  }

  // Pointing at a row selects it, so keyboard and mouse never disagree about
  // which row is live.
  const hovered = findMenuRowAt(getMousePosition(), rowCount, topY, rowHeight);
  if (hovered >= 0) world.menuIndex = hovered;

  const click = consumeClick();
  if (click) {
    const clicked = findMenuRowAt(click, rowCount, topY, rowHeight);
    if (clicked >= 0) result.chosen = clicked;
  }

  if (consumeConfirm()) result.chosen = world.menuIndex;

  if (result.chosen >= 0) playMenuConfirm();

  return result;
}

function goToMenu(state) {
  world.state = state;
  world.menuIndex = 0;
  clearPendingPress();
}

function pauseShift() {
  world.state = GAME_STATE.PAUSED;
  world.menuIndex = 0;
  clearPendingPress();
}

// Nothing in the world updates while paused, so the shift is exactly where you
// left it.
function updatePaused() {
  const { chosen, wentBack } = runMenu(PAUSE_MENU.length, PAUSE_MENU_TOP_Y, undefined, PAUSE_MENU_ROW_HEIGHT);

  if (wentBack) {
    resumeShift();
    return;
  }

  if (chosen === 0) {
    resumeShift();
  } else if (chosen === 1) {
    world.optionsCameFrom = GAME_STATE.PAUSED;
    goToMenu(GAME_STATE.OPTIONS);
  } else if (chosen === 2) {
    // The guide is a feature screen; when it closes we land back on pause.
    queueScreens(['guide.book'], GAME_STATE.PAUSED);
  } else if (chosen === 3) {
    // Walking out mid-shift earns nothing — no payslip, no cash, career over.
    returnToTitle();
  }
}

function resumeShift() {
  world.state = GAME_STATE.PLAYING;
  clearPendingPress();
}

export function returnToTitle() {
  profile = createProfile();
  world = createWorld(profile);
  world.state = GAME_STATE.TITLE;
  clearPendingPress();
}

function updateTitle() {
  const items = getTitleMenu();
  const { topY, rowHeight } = getTitleMenuLayout(items.length);
  const { chosen } = runMenu(items.length, topY, undefined, rowHeight);
  if (chosen < 0) return;

  const item = items[chosen];
  if (item.id === 'start') {
    startFreshCareer();
  } else if (item.id === 'guide') {
    queueScreens(['guide.book'], 'title');
  } else if (item.id === 'options') {
    world.optionsCameFrom = GAME_STATE.TITLE;
    goToMenu(GAME_STATE.OPTIONS);
  } else if (typeof item.run === 'function') {
    // Entries added by features (daily challenge, stats...) run themselves.
    item.run();
  }
}

function updateInstructions() {
  const { chosen, wentBack } = runMenu(1, -999);
  if (chosen >= 0 || wentBack || consumeAnyPress()) {
    goToMenu(GAME_STATE.TITLE);
  }
}

// -----------------------------------------------------------------------------
// OPTIONS
// -----------------------------------------------------------------------------

function updateOptions() {
  const items = getOptionsMenuItems();
  const { topY, rowHeight } = getOptionsMenuLayout(items.length);

  // Left/right changes the row you're sitting on, without leaving it.
  const { chosen, wentBack } = runMenu(
    items.length,
    topY,
    (direction) => changeOption(items[world.menuIndex], direction),
    rowHeight,
  );

  if (wentBack) {
    leaveOptions();
    return;
  }

  // Picking a row (Enter or a click) does the same thing as nudging it right.
  if (chosen < 0) return;

  if (items[chosen].id === 'back') {
    leaveOptions();
    return;
  }

  changeOption(items[chosen], 1);
}

// Back to whichever screen opened the options — the title, or the shift you
// paused. Without this, tweaking a setting mid-shift would dump you out of your
// run.
function leaveOptions() {
  if (world.optionsCameFrom === GAME_STATE.PAUSED) {
    world.state = GAME_STATE.PAUSED;
    world.menuIndex = 0;
    clearPendingPress();
    return;
  }

  goToMenu(GAME_STATE.TITLE);
}

function changeOption(item, direction) {
  if (!item) return;

  switch (item.id) {
    case 'difficulty':
      cycleDifficulty(direction);
      break;
    case 'volume':
      setVolume(settings.volume + direction * 0.1);
      playMenuConfirm();
      break;
    case 'healthbars':
      settings.showScalperHealth = !settings.showScalperHealth;
      break;
    case 'devmode':
      settings.devMode = !settings.devMode;
      // The dev panel's "invincible wall" must not outlive dev mode: with the
      // panel unreachable it could never be switched off again.
      if (!settings.devMode) settings.devInvincibleWall = false;
      break;
    default:
      // Rows added by features carry their own change handler.
      if (typeof item.onChange === 'function') item.onChange(direction);
  }
}

// -----------------------------------------------------------------------------
// DEVELOPER PANEL
// -----------------------------------------------------------------------------

function updateDevPanel() {
  const rows = getDevRows(world, profile);

  // F1 closes it again, same key that opened it.
  if (consumeDevPanel()) {
    closeDevPanel();
    return;
  }

  let command = DEV_COMMAND.NONE;

  for (const action of consumeMenuActions()) {
    if (action === 'menuUp') world.menuIndex = moveSelection(world.menuIndex, -1, rows.length);
    if (action === 'menuDown') world.menuIndex = moveSelection(world.menuIndex, 1, rows.length);
    if (action === 'back') { closeDevPanel(); return; }

    if (action === 'menuLeft' || action === 'menuRight') {
      const result = applyDevAction(world, profile, rows[world.menuIndex].id, action === 'menuRight' ? 1 : -1);
      if (result) command = result;
    }
  }

  const clicked = findDevRowAt(getMousePosition(), rows.length, consumeClick());
  if (clicked >= 0) world.menuIndex = clicked;

  // Enter, or a click, confirms the highlighted row. Direction 0 means "do the
  // thing" rather than "nudge it up or down".
  if (consumeConfirm() || clicked >= 0) {
    const result = applyDevAction(world, profile, rows[world.menuIndex].id, 0);
    if (result) command = result;
  }

  if (command === DEV_COMMAND.CLOSE) {
    closeDevPanel();
    return;
  }

  // Upgrades and crew are baked into the world when a night is built, so
  // changing them has to rebuild it. The panel stays open, and the night
  // restarts from the top.
  if (command === DEV_COMMAND.REBUILD_NIGHT) {
    const keepIndex = world.menuIndex;
    const keepSpawnIndex = world.devSpawnIndex;
    world = createWorld(profile);
    world.state = GAME_STATE.DEV_PANEL;
    world.menuIndex = keepIndex;
    world.devSpawnIndex = keepSpawnIndex;
  }
}

function closeDevPanel() {
  world.state = GAME_STATE.PLAYING;
  clearPendingPress();
}

function findDevRowAt(point, rowCount, click) {
  const target = click || point;

  for (let index = 0; index < rowCount; index++) {
    const box = getDevRowBox(index);

    const inside =
      target.x >= box.x - 2 &&
      target.x <= box.x + box.width + 2 &&
      target.y >= box.y - 1 &&
      target.y <= box.y + box.height;

    if (inside) return click ? index : -1;
  }

  return -1;
}

// -----------------------------------------------------------------------------
// BETWEEN NIGHTS
// -----------------------------------------------------------------------------

// Shared by both endings. The world is frozen — nothing moves, nothing spawns.
// All that ticks is the short delay before continuing is allowed.
function updateBetweenNights(deltaSeconds) {
  world.gameOverCountdown -= deltaSeconds;
  if (world.state === GAME_STATE.NIGHT_SURVIVED) sendScalpersHome(deltaSeconds);

  if (world.gameOverCountdown > 0) {
    clearPendingPress();
    return;
  }

  if (!consumeAnyPress()) return;

  if (world.state === GAME_STATE.NIGHT_SURVIVED) {
    collectPayAndOpenShop();
  } else {
    // Losing: features may want to show a run summary first.
    queueScreens(collectHook('postRunScreens', world, profile), 'new-career');
  }
}

// At sunrise the store opens and the leftover crowd wanders off to the right,
// instead of standing under the payslip like statues. Purely visual: the night's
// stats were already counted when the sun came up.
function sendScalpersHome(deltaSeconds) {
  const exitX = CONFIG.screen.width + CONFIG.scalper.spawnMargin;
  for (const scalper of world.scalpers) {
    scalper.state = SCALPER_STATE.HEADING_FOR_MACHINE; // art mirrors this state when walking right
    scalper.machineTarget = { x: exitX, y: scalper.y };
    scalper.x += 55 * deltaSeconds;
    scalper.walkCycle += 6 * deltaSeconds;
  }
  world.scalpers = world.scalpers.filter((scalper) => scalper.x < exitX);
}

// Sunrise: bank the wages, remember how battered the wall is, and open the
// shop. The day only ticks over once you clock on again.
function collectPayAndOpenShop() {
  profile.cash += world.payslip.total;

  // A crew you can't pay doesn't stay. Rather than letting you run a negative
  // balance, the most recent hire walks — which is exactly the pressure that
  // makes staffing up a real decision rather than a free upgrade.
  if (profile.cash < 0) {
    profile.cash = 0;
    if (profile.hiredGuards > 0) {
      profile.hiredGuards -= 1;
      world.someoneQuit = true;
    }
  }

  profile.totalScalpersStopped += world.finalStats.scalpersStopped;
  profile.nightsSurvived += 1;

  // Carry the damage. This is what gives 'repair' its bite.
  profile.barricadeHealth = world.barricade.health;
  profile.day += 1;

  runHook('onPayCollected', world, profile);

  world.hoveredShopRow = -1;
  queueScreens(collectHook('postNightScreens', world, profile), GAME_STATE.SHOP);
}

// Your very first shift, or a fresh start after losing.
export function startFreshCareer() {
  profile = createProfile();
  beginNight();
}

// Builds tonight's world and starts it — after any briefing screens features
// want to show first.
function beginNight() {
  world = createWorld(profile);
  playNightStart();
  queueScreens(collectHook('preNightScreens', world, profile), GAME_STATE.PLAYING);
}

// -----------------------------------------------------------------------------
// THE SHOP
// Nothing in the world moves here; it's all reading clicks and keys.
// -----------------------------------------------------------------------------

function updateShop() {
  const rows = getShopRows(profile);

  trackHoveredRow(rows);

  // Number keys.
  for (const digit of consumeDigits()) {
    const row = rows[digit - 1];
    if (row) reportPurchase(buyUpgrade(profile, row.id));
  }

  // Clicks on a row.
  const click = consumeClick();
  if (click) {
    const index = findRowAt(click, rows.length);
    if (index >= 0) reportPurchase(buyUpgrade(profile, rows[index].id));
  }

  if (consumeConfirm()) {
    clearPendingPress();
    beginNight();
  }
}

// A chime when money changes hands, a buzz when it can't.
function reportPurchase(succeeded) {
  if (succeeded) playPurchase();
  else playDenied();
}

function trackHoveredRow(rows) {
  world.hoveredShopRow = findRowAt(getMousePosition(), rows.length);
}

function findRowAt(point, rowCount) {
  for (let index = 0; index < rowCount; index++) {
    const box = getShopRowBox(index, rowCount);

    const inside =
      point.x >= box.x &&
      point.x <= box.x + box.width &&
      point.y >= box.y &&
      point.y <= box.y + box.height;

    if (inside) return index;
  }

  return -1;
}

// -----------------------------------------------------------------------------
// FEATURE SCREENS
//
// Features can own whole screens (a perk draft, a night briefing). A screen is
// { update(world, profile, dt), draw(ctx, world) } registered in a feature's
// `screens` object under an id like 'perks.draft'.
//
// Screens are shown one after another from a queue, then the game moves on to
// wherever it was heading (the shop, the night itself, a fresh career).
// -----------------------------------------------------------------------------

export function enterScreen(screenId, data = null) {
  world.state = FEATURE_STATE_PREFIX + screenId;
  world.screenData = data;
  world.menuIndex = 0;
  clearPendingPress();
}

// Show these screens in order, then go to `after`.
export function queueScreens(screenIds, after) {
  world.screenQueue = [...screenIds];
  world.afterScreens = after;
  advanceScreens();
}

// A screen calls this when it is finished.
export function leaveScreen() {
  advanceScreens();
}

function advanceScreens() {
  const next = world.screenQueue.shift();
  if (next) {
    enterScreen(next);
    return;
  }

  const after = world.afterScreens || GAME_STATE.SHOP;
  world.afterScreens = null;
  world.screenData = null;
  clearPendingPress();

  if (after === 'new-career') {
    startFreshCareer();
  } else if (after === 'title') {
    returnToTitle();
  } else {
    world.state = after;
  }
}

function updateFeatureScreen(screenId, deltaSeconds) {
  const screen = getScreen(screenId);

  // A screen that no longer exists (its feature was switched off) must not
  // trap the player on a blank page.
  if (!screen) {
    leaveScreen();
    return;
  }

  try {
    screen.update(world, profile, deltaSeconds);
  } catch (error) {
    featureErrors.push({ feature: screenId, hook: 'screen.update', message: String(error && error.message) });
    console.error(`[screen:${screenId}] update threw:`, error);
    leaveScreen();
  }
}

// -----------------------------------------------------------------------------
// FOR THE BOT PLAYERS
// -----------------------------------------------------------------------------

// Shortcut for "choose START SHIFT on the title screen".
export function startShift() {
  startFreshCareer();
}

// For the QA / screenshot pages: jump straight to night N of a fresh career.
export function startNightForTools(day, tweakProfile = null) {
  profile = createProfile();
  profile.day = day;
  if (tweakProfile) tweakProfile(profile);
  beginNight();
}
