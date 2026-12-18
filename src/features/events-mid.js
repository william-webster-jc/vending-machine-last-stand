// =============================================================================
// events-mid.js — things that happen DURING a night, and the radio ticker.
//
// When a night is built we roll a small schedule ("at 30% a manager walks
// through, at 60% a rush from both sides"). Each frame we check the clock and
// start whatever is due. An event that is running is kept in `state.active`
// until it has finished its job.
// =============================================================================

import { CONFIG } from '../config.js';
import { random, randomRange, pick } from '../rng.js';
import { spawnScalper, SCALPER_STATE } from '../entities/scalper.js';
import { addShake } from '../juice.js';
import { isBossNight, getNightProgress } from '../night.js';
import { getBossLaneY } from '../entities/boss-entrance.js';
import {
  EVENT_ANNOUNCEMENTS,
  EVENT_FOLLOWUPS,
  RADIO_CHATTER,
  MODIFIER_OPENERS,
} from './events-data.js';

// -----------------------------------------------------------------------------
// RADIO TICKER
// -----------------------------------------------------------------------------

export function createTicker() {
  return { current: '', typed: 0, holdLeft: 0, urgent: false, queue: [] };
}

// Queue a line. Urgent lines (real events) jump the queue and cut off chatter.
export function say(state, text, urgent = false) {
  const entry = { text, urgent };
  if (urgent) {
    state.ticker.queue.unshift(entry);
    if (!state.ticker.urgent) state.ticker.holdLeft = Math.min(state.ticker.holdLeft, 0.3);
  } else if (state.ticker.queue.length < 3) {
    state.ticker.queue.push(entry);
  }
}

function updateTicker(state, deltaSeconds, cfg) {
  const ticker = state.ticker;

  if (ticker.holdLeft > 0) {
    ticker.holdLeft -= deltaSeconds;
    ticker.typed = Math.min(ticker.current.length, ticker.typed + cfg.typeCharsPerSecond * deltaSeconds);
    return;
  }

  const next = ticker.queue.shift();
  if (!next) {
    ticker.current = '';
    return;
  }
  ticker.current = next.text;
  ticker.urgent = next.urgent;
  ticker.typed = 0;
  ticker.holdLeft = next.text.length / cfg.typeCharsPerSecond + cfg.holdSeconds;
}

function updateChatter(state, world, deltaSeconds, cfg) {
  state.nextChatterIn -= deltaSeconds;
  if (state.nextChatterIn > 0) return;
  state.nextChatterIn = randomRange(cfg.chatterMinSeconds, cfg.chatterMaxSeconds);
  say(state, pick(RADIO_CHATTER));
}

// -----------------------------------------------------------------------------
// SCHEDULE
// -----------------------------------------------------------------------------

function pickEventTypes(day, bossNight, count) {
  const pool = ['manager', 'ammo', 'flicker'];
  // The boss night already has a flood of extra trouble; skip the flank rush.
  if (day >= 2) pool.push('wetFloor');
  if (day >= 2 && !bossNight) pool.push('rush');

  const chosen = [];
  while (chosen.length < count && pool.length) {
    chosen.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  }
  return chosen;
}

// Called when a night is built. Uses the seeded random(), so the same seed
// gives the same night.
export function createSchedule(day, cfg) {
  const bossNight = isBossNight(day);
  const count = day === 1 ? 1 : 2 + (random() < cfg.thirdEventChance ? 1 : 0);
  const types = pickEventTypes(day, bossNight, count);

  // Spread across the night so two never land on top of each other.
  const slotWidth = (cfg.lastEventAt - cfg.firstEventAt) / types.length;
  return types.map((type, index) => ({
    type,
    at: cfg.firstEventAt + slotWidth * index + random() * slotWidth * 0.8,
    started: false,
  }));
}

export function announceModifier(state, modifierId) {
  if (modifierId && MODIFIER_OPENERS[modifierId]) say(state, MODIFIER_OPENERS[modifierId]);
}

// -----------------------------------------------------------------------------
// STARTING EVENTS
// -----------------------------------------------------------------------------

function startEvent(world, state, type, cfg) {
  const { width } = CONFIG.screen;
  say(state, EVENT_ANNOUNCEMENTS[type], true);

  switch (type) {
    case 'manager':
      state.active.push({
        type, x: width + 12, y: getBossLaneY(), vx: -cfg.managerWalkSpeed,
        walking: true, paying: false, pausedFor: 0, paid: false, bonus: cfg.managerBonusBase + cfg.managerBonusPerDay * world.day,
        // He walks the back lane (behind the shelves, like the boss) and stops on
        // YOUR side of the wall, so he never crosses the crowd or the planks.
        stopAtX: Math.max(CONFIG.machine.x + CONFIG.machine.width + 24,
          Math.min(world.guard.x, CONFIG.barricade.x - 24)),
      });
      break;
    case 'flicker':
      state.active.push({ type, timeLeft: cfg.flickerSeconds, total: cfg.flickerSeconds });
      break;
    case 'rush':
      state.active.push({ type, warningLeft: cfg.rushWarningSeconds });
      break;
    case 'ammo': {
      const left = CONFIG.machine.x + CONFIG.machine.width + 14;
      const right = CONFIG.barricade.x - 10;
      state.active.push({
        type, x: randomRange(left, right), y: randomRange(CONFIG.world.walkTopY + 14, CONFIG.world.walkBottomY),
        timeLeft: cfg.crateLifetimeSeconds,
      });
      break;
    }
    case 'wetFloor':
      state.active.push({ type, timeLeft: cfg.wetFloorSeconds });
      break;
    default:
      break;
  }
}

// -----------------------------------------------------------------------------
// RUNNING EVENTS
// -----------------------------------------------------------------------------

function rushSpawn(world, cfg) {
  const speed = 1 + (world.day - 1) * CONFIG.night.speedGrowthPerNight;
  const fromRight = cfg.rushBaseEachSide + Math.min(3, Math.floor(world.day / 3));
  const fromLeft = Math.max(2, Math.ceil(fromRight / 2));

  for (let i = 0; i < fromRight; i++) {
    const scalper = spawnScalper(world, speed);
    scalper.x += i * 14;
  }
  for (let i = 0; i < fromLeft; i++) {
    const scalper = spawnScalper(world, speed);
    // The flank comes in at the left edge, behind your wall, and goes straight
    // for the machine. That is the whole threat of this event.
    scalper.x = -CONFIG.scalper.spawnMargin - i * 14;
    scalper.y = CONFIG.world.walkBottomY - random() * 22;
    scalper.state = SCALPER_STATE.HEADING_FOR_MACHINE;
  }
  addShake(world, 3);
}

function takeCrate(world, crate, state) {
  const guard = world.guard;
  let gave = false;
  for (const weapon of CONFIG.weapons) {
    const current = guard.reserves[weapon.id];
    if (!Number.isFinite(current) || !Number.isFinite(weapon.reserveAmmo)) continue;
    guard.reserves[weapon.id] = current + Math.ceil(weapon.reserveAmmo * 0.5);
    gave = true;
  }
  if (gave) say(state, EVENT_FOLLOWUPS.ammoTaken, true);
}

// Returns true while the event is still running.
function updateOneEvent(world, state, event, deltaSeconds, cfg) {
  switch (event.type) {
    case 'manager': {
      if (event.pausedFor > 0) {
        event.pausedFor -= deltaSeconds;
        if (event.pausedFor <= 0) {
          event.paying = false;
          event.walking = true;
          event.vx = cfg.managerWalkSpeed;
          say(state, EVENT_FOLLOWUPS.managerLeaves);
        }
        return true;
      }
      event.x += event.vx * deltaSeconds;
      if (!event.paid && event.vx < 0 && event.x <= event.stopAtX) {
        event.paid = true;
        event.walking = false;
        event.paying = true;
        event.pausedFor = cfg.managerPauseSeconds;
        state.bonusCash += event.bonus;
        say(state, EVENT_FOLLOWUPS.managerPays, true);
      }
      return event.x < CONFIG.screen.width + 24;
    }
    case 'flicker':
      event.timeLeft -= deltaSeconds;
      if (event.timeLeft <= 0) say(state, EVENT_FOLLOWUPS.flickerOver);
      return event.timeLeft > 0;
    case 'rush':
      event.warningLeft -= deltaSeconds;
      if (event.warningLeft > 0) return true;
      rushSpawn(world, cfg);
      return false;
    case 'ammo': {
      event.timeLeft -= deltaSeconds;
      const near = Math.hypot(world.guard.x - event.x, world.guard.y - event.y) < cfg.crateReach;
      if (near) {
        takeCrate(world, event, state);
        return false;
      }
      if (event.timeLeft <= 0) say(state, EVENT_FOLLOWUPS.ammoMissed);
      return event.timeLeft > 0;
    }
    case 'wetFloor':
      event.timeLeft -= deltaSeconds;
      // Only ever slow things further; another feature may be slowing them too.
      world.enemyTimeScale = Math.min(world.enemyTimeScale, cfg.wetFloorSpeed);
      if (event.timeLeft <= 0) {
        // Undo only what we did: put it back if nobody else changed it.
        if (world.enemyTimeScale === cfg.wetFloorSpeed) world.enemyTimeScale = 1;
        say(state, EVENT_FOLLOWUPS.wetFloorOver);
      }
      return event.timeLeft > 0;
    default:
      return false;
  }
}

export function updateNightEvents(world, state, deltaSeconds, cfg) {
  const progress = getNightProgress(world);

  for (const entry of state.schedule) {
    if (!entry.started && progress >= entry.at) {
      entry.started = true;
      startEvent(world, state, entry.type, cfg);
    }
  }

  state.active = state.active.filter((event) => updateOneEvent(world, state, event, deltaSeconds, cfg));

  // A permanent slow-down from fog: re-applied every frame, same rule as above.
  if (state.modifier === 'fog') {
    world.enemyTimeScale = Math.min(world.enemyTimeScale, cfg.fog.enemySpeed);
  }

  updateChatter(state, world, deltaSeconds, cfg);
  updateTicker(state, deltaSeconds, cfg);
}
