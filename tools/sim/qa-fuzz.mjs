// qa-fuzz.mjs — LOGIC-QA fuzzer. Mashes random keys and clicks through every
// screen of the game, over many careers, and checks the game never:
//   * throws (in update OR draw)        * leaves a feature error behind
//   * ends up with NaN / Infinity / negative cash / a wall above its max health
//   * gets stuck: a gentle "please continue" bot must always get it moving again
//
//   node tools/sim/qa-fuzz.mjs                     200 careers (the full run)
//   node tools/sim/qa-fuzz.mjs --careers 30        quicker
//   node tools/sim/qa-fuzz.mjs --seed-base 5000    other seeds
// Exit code 1 if anything was found. Every finding prints its seed so you can replay it.
import { initGame, updateGame, getWorld, getProfile } from '../../src/game.js';
import { setInputOverride } from '../../src/input.js';
import { createBotInput } from '../../src/botinput.js';
import { setSeed } from '../../src/rng.js';
import { settings } from '../../src/settings.js';
import { GAME_STATE } from '../../src/world.js';
import { featureErrors } from '../../src/features/registry.js';
import { drawScene } from '../../src/render.js';
import { SKILLS } from './skills.mjs';
import { createBotRng } from './botrng.mjs';
import { createBrain } from './brain.mjs';
import { invariantProblems, installFakeCanvas, makeFakeContext, DT } from './qa-lib.mjs';

installFakeCanvas();

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? Number(args[i + 1]) : fallback; };
const CAREERS = flag('--careers', 200);
const SEED_BASE = flag('--seed-base', 9000);
const SIM_SECONDS = flag('--seconds', 420);   // per career
const FUZZ_STALL_SECONDS = 60;                // random mashing may idle this long
const RESCUE_SECONDS = 25;                    // the gentle bot must unstick it within this

const MENU = ['menuUp', 'menuDown', 'menuLeft', 'menuRight', 'back'];
const findings = [];
const note = (seed, kind, detail) => {
  const key = kind + ':' + String(detail).slice(0, 80);
  if (findings.some((f) => f.key === key)) return;
  findings.push({ key, seed, kind, detail: String(detail).slice(0, 300) });
};

function randomInput(bot, rng) {
  const roll = rng.next();
  if (roll < 0.30) bot.pressMenu(rng.pick(MENU));
  else if (roll < 0.45) bot.pressConfirm();
  else if (roll < 0.58) bot.pressDigit(1 + Math.floor(rng.next() * 9));
  else if (roll < 0.72) bot.clickAt(Math.floor(rng.next() * 384), Math.floor(rng.next() * 216));
  else if (roll < 0.80) bot.pressTactic(rng.pick(['q', 'e', 'f']));
  else if (roll < 0.86) bot.pressReload();
  else if (roll < 0.90) bot.pressDevPanel();
  else if (roll < 0.95) bot.aimAt(rng.next() * 384, rng.next() * 216);
  else bot.state.fire = !bot.state.fire;
  if (rng.chance(0.1)) bot.state.move = { x: Math.floor(rng.next() * 3) - 1, y: Math.floor(rng.next() * 3) - 1 };
}

// What a patient person tries on a screen that will not move: Enter, 1, click, back.
function gentleInput(bot, frame) {
  const k = Math.floor(frame / 8) % 6;
  if (k === 0) bot.pressConfirm();
  else if (k === 1) bot.pressDigit(1);
  else if (k === 2) bot.clickAt(192, 108);
  else if (k === 3) bot.pressMenu('menuRight');
  else if (k === 4) bot.pressConfirm();
  else bot.pressMenu('back');
}

function runOne(index) {
  const seed = SEED_BASE + index;
  const rng = createBotRng(seed);
  settings.difficultyId = rng.pick(['quiet', 'nightshift', 'blackfriday']);
  settings.devMode = rng.chance(0.25);
  settings.devInvincibleWall = false;
  setSeed(seed);
  const bot = createBotInput();
  setInputOverride(bot);
  const brain = createBrain(bot, SKILLS[rng.pick(['noob', 'average', 'pro'])], createBotRng(seed + 1));
  const errorsBefore = featureErrors.length;
  initGame();
  const ctx = makeFakeContext();

  let marker = '';
  let rescueMarker = '';
  let stalled = 0;
  let rescuing = 0;
  let mode = 'fuzz';
  let modeFrames = 0;
  const states = new Set();
  const frames = SIM_SECONDS * 60;

  for (let frame = 0; frame < frames; frame++) {
    const world = getWorld();
    const profile = getProfile();
    states.add(world.state);
    modeFrames++;
    if (modeFrames > 600) { modeFrames = 0; mode = rng.pick(['fuzz', 'fuzz', 'brain']); }
    // Rescue mode overrides everything: it is the "can a human always get out?" test.
    const useGentle = rescuing > 0;
    try {
      if (useGentle) { bot.state.fire = false; if (world.state === GAME_STATE.PLAYING) brain.playFrame(world, profile, DT); gentleInput(bot, frame); rescuing--; }
      else if (mode === 'brain' && world.state === GAME_STATE.PLAYING) brain.playFrame(world, profile, DT);
      else if (frame % 3 === 0) randomInput(bot, rng);
      updateGame(DT);
      if (frame % 25 === 0) drawScene(ctx, getWorld(), 60);
    } catch (error) {
      note(seed, 'THROW', `${world.state}: ${error && error.stack ? error.stack.split('\n').slice(0, 3).join(' | ') : error}`);
      break;
    }

    if (frame % 30 === 0) {
      for (const problem of invariantProblems(getWorld(), getProfile())) note(seed, 'INVARIANT', `${getWorld().state}: ${problem}`);
      const w = getWorld();
      const now = [w.state, w.day, Math.round(getProfile().cash), w.machine.packsRemaining, Math.floor(w.elapsedSeconds), w.menuIndex, w.screenData ? 1 : 0].join('|');
      if (now === marker) stalled += 0.5; else { stalled = 0; marker = now; if (rescuing > 0 && getWorld().state !== GAME_STATE.PAUSED) rescuing = 0; }
      if (rescuing > 0 && rescuing <= 30 && now === rescueMarker && w.state !== GAME_STATE.PLAYING) note(seed, 'SOFTLOCK', `${w.state} did not respond to Enter/1/click/Right/Esc for ${RESCUE_SECONDS}s`);
      if (stalled > FUZZ_STALL_SECONDS && rescuing === 0) { rescuing = RESCUE_SECONDS * 60; rescueMarker = now; stalled = 0; note(seed, 'STALL-RESCUE-STARTED', w.state); }
    }
  }
  // Anything in the rescue log whose rescue did not work shows up as a stall that persisted.
  for (const error of featureErrors.slice(errorsBefore)) note(seed, 'FEATURE-ERROR', `${error.feature}.${error.hook}: ${error.message}`);
  setInputOverride(null);
  return states;
}

const allStates = new Set();
const started = Date.now();
for (let i = 0; i < CAREERS; i++) for (const s of runOne(i)) allStates.add(s);
const stuck = findings.filter((f) => f.kind === 'STALL-RESCUE-STARTED');
const real = findings.filter((f) => f.kind !== 'STALL-RESCUE-STARTED');
console.log(`qa-fuzz: ${CAREERS} careers x ${SIM_SECONDS} sim-seconds in ${((Date.now() - started) / 1000).toFixed(0)}s`);
console.log(`screens visited (${allStates.size}): ${[...allStates].sort().join(', ')}`);
console.log(`stalls that needed the gentle bot: ${stuck.length} distinct (${stuck.map((f) => f.detail).join(', ') || 'none'})`);
for (const f of real) console.log(`FINDING ${f.kind} seed=${f.seed}: ${f.detail}`);
console.log(real.length ? `\n${real.length} finding(s).` : '\nNo findings.');
process.exit(real.length ? 1 : 0);
