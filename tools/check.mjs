// tools/check.mjs — "is the game still healthy?" in about two seconds.
//   node tools/check.mjs          (or: npm run check)
// 1. every source file loads   2. every sprite is well-formed
// 3. a bot plays one night in the real engine   4. no feature threw an error
import { readdirSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;
const fail = (msg) => { failures++; console.error('FAIL  ' + msg); };
const ok = (msg) => console.log('ok    ' + msg);

function listJs(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? listJs(p) : p.endsWith('.js') ? [p] : [];
  });
}

const files = listJs(join(root, 'src')).filter((f) => !f.endsWith('/main.js'));
for (const f of files) {
  try { await import(pathToFileURL(f).href); }
  catch (e) { fail(`${f.replace(root + '/', '')} does not load: ${e.message.split('\n')[0]}`); }
}
if (!failures) ok(`${files.length} source files load`);

const { validateAllSprites, listSprites } = await import(pathToFileURL(join(root, 'src/sprites.js')).href);
const problems = validateAllSprites();
problems.forEach((p) => fail('sprite: ' + p));
if (!problems.length) ok(`${listSprites().length} sprites well-formed`);

try {
  const { initGame, updateGame, getWorld } = await import(pathToFileURL(join(root, 'src/game.js')).href);
  const { setInputOverride } = await import(pathToFileURL(join(root, 'src/input.js')).href);
  const { createBotInput } = await import(pathToFileURL(join(root, 'src/botinput.js')).href);
  const { setSeed } = await import(pathToFileURL(join(root, 'src/rng.js')).href);
  const { featureErrors } = await import(pathToFileURL(join(root, 'src/features/registry.js')).href);
  setSeed(7);
  const bot = createBotInput();
  setInputOverride(bot);
  initGame();
  bot.pressConfirm(); updateGame(1 / 60);
  let frames = 0;
  while (getWorld().state === 'playing' && frames < 60 * 120) {
    const w = getWorld();
    const t = w.scalpers.slice().sort((a, b) => a.x - b.x)[0];
    if (t) { bot.aimAt(t.x, t.y - 14); bot.state.fire = true; } else bot.state.fire = false;
    updateGame(1 / 60); frames++;
  }
  const state = getWorld().state;
  if (state === 'playing') fail('smoke night never ended (softlock?)');
  else ok(`smoke night played to "${state}" in ${(frames / 60).toFixed(0)} sim-seconds`);
  if (featureErrors.length) fail('feature errors: ' + JSON.stringify(featureErrors.slice(0, 3)));
  else ok('no feature errors');
} catch (e) { fail('smoke sim crashed: ' + e.stack.split('\n').slice(0, 3).join(' | ')); }

console.log(failures ? `\n${failures} problem(s).` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
