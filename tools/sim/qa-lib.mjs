// qa-lib.mjs — shared pieces for the LOGIC-QA bots (qa-fuzz, qa-adversarial, qa-probe).
// Starts careers through the real engine, in any mode, and checks the world for
// things that can never be right: NaN positions, negative cash, runaway arrays.
import { CONFIG } from '../../src/config.js';
import { initGame, updateGame, getWorld, getProfile, startFreshCareer } from '../../src/game.js';
import { setInputOverride } from '../../src/input.js';
import { createBotInput } from '../../src/botinput.js';
import { setSeed } from '../../src/rng.js';
import { settings } from '../../src/settings.js';
import { GAME_STATE } from '../../src/world.js';
import { featureErrors } from '../../src/features/registry.js';
import { requestMode } from '../../src/features/modes-run.js';
import { SKILLS } from './skills.mjs';
import { createBotRng } from './botrng.mjs';
import { createBrain } from './brain.mjs';

export const DT = 1 / 60;
export { CONFIG, GAME_STATE, getWorld, getProfile, updateGame, settings, featureErrors };

// Begin a career straight in a night (mode: standard | endless | daily).
export function startCareer({ seed = 1, mode = 'standard', difficultyId = 'nightshift', devMode = false, skillId = 'pro' } = {}) {
  settings.difficultyId = difficultyId;
  settings.devMode = devMode;
  settings.devInvincibleWall = false;
  setSeed(seed);
  const bot = createBotInput();
  setInputOverride(bot);
  initGame();
  if (mode !== 'standard') requestMode(mode);
  startFreshCareer();
  const brain = createBrain(bot, SKILLS[skillId], createBotRng(seed));
  return { bot, brain, seed };
}

export function stopCareer() { setInputOverride(null); }

// Walk the world looking for numbers that must be finite. Returns up to 5 paths.
export function findBadNumbers(root, limit = 5) {
  const bad = [];
  const seen = new WeakSet();
  (function walk(value, path, depth) {
    if (bad.length >= limit || depth > 7 || value === null) return;
    if (typeof value === 'number') {
      // The pistol's spare ammo is deliberately Infinity (it never runs dry).
      if (!Number.isFinite(value) && !(value === Infinity && /\.reserves\./.test(path))) bad.push(`${path}=${value}`);
      return;
    }
    if (typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) { value.slice(0, 400).forEach((v, i) => walk(v, `${path}[${i}]`, depth + 1)); return; }
    for (const key of Object.keys(value)) walk(value[key], `${path}.${key}`, depth + 1);
  })(root, 'world', 0);
  return bad;
}

// Sizes of the arrays that should stay small. Used to catch leaks.
export function arraySizes(world) {
  const sizes = {};
  for (const key of ['scalpers', 'bullets', 'corpses', 'grenades', 'explosions']) sizes[key] = (world[key] || []).length;
  const j = world.juice || {};
  for (const key of Object.keys(j)) if (Array.isArray(j[key])) sizes['juice.' + key] = j[key].length;
  for (const [id, fx] of Object.entries(world.fx || {})) {
    for (const key of Object.keys(fx || {})) if (Array.isArray(fx[key])) sizes[`fx.${id}.${key}`] = fx[key].length;
  }
  return sizes;
}

export function invariantProblems(world, profile) {
  const problems = [];
  if (!world || !profile) return problems;
  const bad = findBadNumbers(world);
  if (bad.length) problems.push('non-finite: ' + bad.join(', '));
  if (!(profile.cash >= 0)) problems.push('cash=' + profile.cash);
  const wall = world.barricade;
  if (wall && (wall.health < 0 || wall.health > wall.maxHealth + 1e-6)) problems.push(`wall health ${wall.health}/${wall.maxHealth}`);
  if (wall && wall.isBroken && wall.health > 0) problems.push(`wall flagged broken at health ${wall.health}`);
  const m = world.machine;
  if (m && (m.packsRemaining < 0 || m.packsRemaining > CONFIG.machine.packCount)) problems.push('packs=' + m.packsRemaining);
  if (!(world.enemyTimeScale >= 0 && world.enemyTimeScale <= 1)) problems.push('enemyTimeScale=' + world.enemyTimeScale);
  return problems;
}

// One frame of "play well": shoot like the pro bot. Skips non-night states.
export function playFrame(run, dt = DT) {
  const world = getWorld();
  if (world.state === GAME_STATE.PLAYING) run.brain.playFrame(world, getProfile(), dt);
  updateGame(dt);
}

// --- drawing without a browser ------------------------------------------------
// A stand-in canvas that accepts any call. Lets the QA bots run every draw
// function (HUD, shop, feature screens) in Node, so a draw that throws in some
// odd state is caught here instead of by a player.
export function makeFakeContext() {
  const gradient = { addColorStop() {}, data: new Uint8ClampedArray(4096) };
  const context = new Proxy(function fake() { return context; }, {
    get(target, key) {
      if (key === Symbol.toPrimitive) return () => 0;
      if (key === 'measureText') return () => ({ width: 5 });
      if (['createLinearGradient', 'createRadialGradient', 'createPattern', 'getImageData'].includes(key)) return () => gradient;
      return context;
    },
    set: () => true,
    apply: () => context,
  });
  return context;
}

export function installFakeCanvas() {
  if (globalThis.OffscreenCanvas) return;
  globalThis.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h; } getContext() { return makeFakeContext(); } };
}
