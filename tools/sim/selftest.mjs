// selftest.mjs — proves the harness itself works, by plugging in FAKE feature
// screens the way other agents will, and checking the bots get through them
// (and that a deliberately broken one is reported, not hidden).
//   node tools/sim/selftest.mjs
import { FEATURES } from '../../src/features/index.js';
import { consumeConfirm, consumeDigits, consumeClick } from '../../src/input.js';
import { leaveScreen } from '../../src/game.js';
import { runCareer } from './career.mjs';

let failures = 0;
const check = (name, condition, detail = '') => {
  console.log(`${condition ? 'ok  ' : 'FAIL'}  ${name} ${detail}`);
  if (!condition) failures++;
};
const play = () => runCareer({ seed: 5, difficultyId: 'nightshift', skillId: 'average', maxNights: 3 });

// 1. A bare game works.
const bare = play();
check('baseline career has no problems', !bare.softlocks.length && !bare.thrownErrors.length && bare.nights.length >= 1);

// 2. Screens that want different "continue" inputs, shown before each night.
const needs = { enter: false, digit: false, click: false };
const mock = {
  id: 'selftest',
  preNightScreens: () => ['selftest.enter', 'selftest.digit', 'selftest.click'],
  postNightScreens: () => ['selftest.digit'],
  screens: {
    'selftest.enter': { update() { if (consumeConfirm()) { needs.enter = true; leaveScreen(); } }, draw() {} },
    'selftest.digit': { update() { if (consumeDigits().includes(1)) { needs.digit = true; leaveScreen(); } }, draw() {} },
    'selftest.click': { update() { if (consumeClick()) { needs.click = true; leaveScreen(); } }, draw() {} },
  },
};
FEATURES.push(mock);
const withScreens = play();
check('bots clear Enter / digit / click screens', needs.enter && needs.digit && needs.click && withScreens.nights.length >= 2 && !withScreens.softlocks.length,
  `(nights played: ${withScreens.nights.length})`);

// 3. A feature that throws must show up in featureErrors.
mock.onFrame = () => { throw new Error('selftest: deliberate feature error'); };
const throwing = play();
check('feature errors are reported', throwing.featureErrors.length > 0);
delete mock.onFrame;

// 4. A screen that never lets go must be flagged as a softlock, then abandoned.
mock.screens['selftest.enter'].update = () => {};
const stuck = play();
check('a stuck screen is reported as a softlock', stuck.softlocks.length > 0 && stuck.endReason === 'softlock', `(${stuck.endReason})`);

console.log(failures ? `\n${failures} selftest failure(s).` : '\nHarness selftest passed.');
process.exit(failures ? 1 : 0);
