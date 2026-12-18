// career.mjs — one bot plays one whole career: title -> nights -> shop ->
// ... -> game over (or the night cap), through the REAL game code.
import { CONFIG } from '../../src/config.js';
import { initGame, updateGame, getWorld, getProfile } from '../../src/game.js';
import { setInputOverride } from '../../src/input.js';
import { createBotInput } from '../../src/botinput.js';
import { setSeed } from '../../src/rng.js';
import { settings } from '../../src/settings.js';
import { GAME_STATE } from '../../src/world.js';
import { featureErrors, setFeatureEnabled } from '../../src/features/registry.js';
import { requestMode } from '../../src/features/modes-run.js';
import { FEATURES } from '../../src/features/index.js';
import { addPerk } from '../../src/features/perk-state.js';
import { SKILLS } from './skills.mjs';
import { createBotRng } from './botrng.mjs';
import { createBrain } from './brain.mjs';
import { createFlow } from './flow.mjs';
import { createObserver, funScore } from './observer.mjs';

const DT = 1 / 60;
const SOFTLOCK_SECONDS = 20;   // "nothing has changed for this long"
const ABORT_SECONDS = 70;      // give up on a career that is truly stuck

// Experiment switches (all optional):
//   botOff       habits to switch off: 'loot' 'abilities' 'q' 'e' 'f' 'heads'
//   grantPerks   perk ids owned from the very first night (per-perk ablation)
//   grantWeapons weapon ids owned from the very first night
//   disable      feature ids switched off for this career (feature ablation)
//   noTraps / noHire / noCrew  shop items the bot refuses to buy
export function runCareer({ seed, difficultyId, skillId, maxNights, grantCash = 0, botOff = [], grantPerks = [], grantWeapons = [], disable = [], shopBan = [], mode = 'standard' }) {
  const skill = SKILLS[skillId];
  const rng = createBotRng(seed);

  settings.difficultyId = difficultyId;
  settings.devMode = false;
  settings.devInvincibleWall = false;
  setSeed(seed);

  const bot = createBotInput();
  setInputOverride(bot);
  const off = new Set(botOff);
  const brain = createBrain(bot, skill, rng, off);
  const flow = createFlow(bot, skill, rng, { grantCash, shopBan });
  for (const id of disable) setFeatureEnabled(id, false);
  const grantFeature = (grantPerks.length || grantWeapons.length)
    ? { id: 'simgrant', onProfileCreate: (profile) => { for (const id of grantPerks) addPerk(profile, id); profile.ownedWeapons.push(...grantWeapons); } }
    : null;
  if (grantFeature) FEATURES.push(grantFeature);
  const errorsBefore = featureErrors.length;

  initGame();
  if (mode === 'endless') requestMode('endless'); // picked up when START creates the career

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
  // Endless has no sunrise, so it is capped by total time instead (30 sim-minutes).
  const maxSimSeconds = mode === 'endless' ? 1800 : (maxNights + 2) * (CONFIG.night.durationSeconds + 60);
  let endlessWave = 0;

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
    if (mode === 'endless' && now.fx.modes && now.fx.modes.endless) endlessWave = now.fx.modes.endless.wave;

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
      ? 'playing:' + now.elapsedSeconds.toFixed(2) + (mode === 'endless' && now.fx.modes ? ':' + now.fx.modes.endless.seconds.toFixed(2) : '')  // endless pins the night clock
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

  if (grantFeature) FEATURES.splice(FEATURES.indexOf(grantFeature), 1);
  for (const id of disable) setFeatureEnabled(id, true);
  if (mode === 'endless') career.endlessWave = endlessWave;
  career.humanStats = brain.human ? brain.human.memory.stats : null;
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
