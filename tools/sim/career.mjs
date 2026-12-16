// career.mjs — one bot plays one whole career: title -> nights -> shop ->
// ... -> game over (or the night cap), through the REAL game code.
import { CONFIG } from '../../src/config.js';
import { initGame, updateGame, getWorld, getProfile } from '../../src/game.js';
import { setInputOverride } from '../../src/input.js';
import { createBotInput } from '../../src/botinput.js';
import { setSeed } from '../../src/rng.js';
import { settings } from '../../src/settings.js';
import { GAME_STATE } from '../../src/world.js';
import { featureErrors } from '../../src/features/registry.js';
import { SKILLS } from './skills.mjs';
import { createBotRng } from './botrng.mjs';
import { createBrain } from './brain.mjs';
import { createFlow } from './flow.mjs';
import { createObserver, funScore } from './observer.mjs';

const DT = 1 / 60;
const SOFTLOCK_SECONDS = 20;   // "nothing has changed for this long"
const ABORT_SECONDS = 70;      // give up on a career that is truly stuck

export function runCareer({ seed, difficultyId, skillId, maxNights, grantCash = 0 }) {
  const skill = SKILLS[skillId];
  const rng = createBotRng(seed);

  settings.difficultyId = difficultyId;
  settings.devMode = false;
  settings.devInvincibleWall = false;
  setSeed(seed);

  const bot = createBotInput();
  setInputOverride(bot);
  const brain = createBrain(bot, skill, rng);
  const flow = createFlow(bot, skill, rng, { grantCash });
  const errorsBefore = featureErrors.length;

  initGame();

  const career = {
    seed, difficultyId, skillId,
    nights: [],
    endReason: null,
    softlocks: [],
    thrownErrors: [],
    simSeconds: 0,
  };

  let observer = null;
  let observedWorld = null;
  let lastSignature = '';
  let stuckSeconds = 0;
  let softlockLogged = false;
  const maxSimSeconds = (maxNights + 2) * (CONFIG.night.durationSeconds + 60);

  while (!career.endReason) {
    const world = getWorld();
    const profile = getProfile();

    try {
      const handledByFlow = flow.step(world, profile, stuckSeconds);
      if (!handledByFlow) brain.playFrame(world, profile, DT);
      else brain.idle();
      updateGame(DT);
    } catch (error) {
      career.thrownErrors.push({ message: String(error && error.message), stack: String(error && error.stack).split('\n').slice(0, 4).join(' | '), state: world.state, day: world.day });
      career.endReason = 'crash';
      break;
    }
    career.simSeconds += DT;

    const now = getWorld();

    // A fresh night just began: start a new scorecard.
    if (now.state === GAME_STATE.PLAYING && now !== observedWorld) {
      observedWorld = now;
      observer = createObserver(now, getProfile());
    }
    if (observer && now === observedWorld && (now.state === GAME_STATE.PLAYING)) {
      observer.sample(DT);
    }

    // A night just ended: close the scorecard.
    if (observer && now === observedWorld
      && (now.state === GAME_STATE.NIGHT_SURVIVED || now.state === GAME_STATE.GAME_OVER)) {
      const survived = now.state === GAME_STATE.NIGHT_SURVIVED;
      const record = observer.finish(survived, getProfile());
      record.result.fun = funScore(record.result);
      career.nights.push({ day: record.day, startCash: record.startCash, shots: record.shots, secondsHeld: record.secondsHeld, ...record.result, seconds: record.seconds });
      observer = null;
      if (!survived) career.endReason = 'died';
      else if (career.nights.filter((n) => n.survived).length >= maxNights) career.endReason = 'cap';
    }

    // Softlock watch: is anything changing at all?
    const signature = now.state === GAME_STATE.PLAYING
      ? 'playing:' + now.elapsedSeconds.toFixed(2)
      : now.state + ':' + (now.screenData ? 'data' : '');
    if (signature === lastSignature) stuckSeconds += DT;
    else { stuckSeconds = 0; softlockLogged = false; lastSignature = signature; }
    if (stuckSeconds >= SOFTLOCK_SECONDS && !softlockLogged) {
      softlockLogged = true;
      career.softlocks.push({ state: now.state, day: now.day, atSimSecond: Math.round(career.simSeconds) });
    }
    if (stuckSeconds >= ABORT_SECONDS) career.endReason = 'softlock';
    if (career.simSeconds > maxSimSeconds && !career.endReason) career.endReason = 'time-cap';
  }

  career.featureErrors = featureErrors.slice(errorsBefore);
  const profile = getProfile();
  career.finalCash = profile ? profile.cash : 0;
  career.cashSpent = flow.memory.cashSpent;
  career.cashGranted = flow.memory.cashGranted;
  career.purchases = flow.memory.purchases;
  career.statesSeen = flow.memory.screensSeen;
  career.nightsCleared = career.nights.filter((n) => n.survived).length;
  setInputOverride(null);
  return career;
}
