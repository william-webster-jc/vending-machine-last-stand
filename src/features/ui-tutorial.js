// =============================================================================
// ui-tutorial.js — the first-night hint overlay.
//
// A short chain of prompts (move, shoot, reload, switch gun) that waits for you
// to actually DO each thing before moving on, so it teaches by watching rather
// than by lecturing. It only runs on night 1 of a fresh install, and can be
// replayed from Options. Hints name your REAL keys, including any you remapped.
// =============================================================================

import { CONFIG } from '../config.js';
import { drawText, measureText } from '../font.js';
import { getOwnedWeapons, isReloading } from '../weapons.js';
import { getPrimaryKey, keyLabel } from '../keybindings.js';
import { isGamepadConnected } from '../input.js';

// If someone ignores a hint this long, move on rather than nag forever.
const GIVE_UP_AFTER_SECONDS = 14;
const MOVE_DISTANCE_TO_COUNT = 24;

function moveKeys() {
  return ['moveUp', 'moveLeft', 'moveDown', 'moveRight'].map((a) => keyLabel(getPrimaryKey(a))).join('');
}

// Each step: what to say, and how to know it is done.
function buildSteps(world) {
  const pad = isGamepadConnected();
  const owned = getOwnedWeapons(world.profile).length;
  return [
    {
      title: 'MOVE',
      lines: [pad ? 'LEFT STICK: WALK' : `${moveKeys()} TO WALK`],
      isDone: (s, w) => Math.hypot(w.guard.x - s.startX, w.guard.y - s.startY) > MOVE_DISTANCE_TO_COUNT,
    },
    {
      title: 'SHOOT',
      lines: pad ? ['RIGHT STICK AIMS', 'TRIGGER FIRES'] : ['MOUSE AIMS', 'CLICK TO FIRE'],
      isDone: (s) => s.shotsFired > 0,
    },
    {
      title: 'RELOAD',
      lines: [pad ? 'X TO RELOAD' : `${keyLabel(getPrimaryKey('reload'))} TO RELOAD`],
      isDone: (s, w) => isReloading(w.guard),
    },
    owned > 1
      ? {
        title: 'SWAP GUNS',
        lines: [pad ? 'BUMPERS SWAP GUNS' : '1-5 SWAP GUNS'],
        isDone: (s, w) => w.guard.weaponId !== s.startWeapon,
      }
      : {
        title: 'TIP',
        lines: ['BUY GUNS IN SHOP'],
        isDone: (s) => s.stepTime > 5,
      },
    {
      title: 'GOAL',
      lines: ['HOLD THE WALL', 'UNTIL SUNRISE'],
      isDone: (s) => s.stepTime > 5,
    },
  ];
}

export function shouldRunTutorial(world, prefs) {
  return prefs.tutorialHints && !prefs.tutorialDone && world.day === 1;
}

export function updateTutorial(world, prefs, deltaSeconds, finish) {
  const state = world.fx.ui;
  if (world.nightBannerTimer > 0) return; // let the NIGHT 1 banner finish first

  // Also rebuild when the last run finished: "replay tutorial" in Options flips it
  // back on mid-night, and indexing past the last step crashed every frame.
  if (!state.tutorial || state.tutorial.index >= state.tutorial.steps.length) {
    state.tutorial = {
      steps: buildSteps(world), index: 0, stepTime: 0, shotsFired: 0,
      startX: world.guard.x, startY: world.guard.y, startWeapon: world.guard.weaponId,
    };
  }
  const tut = state.tutorial;
  tut.stepTime += deltaSeconds;

  const step = tut.steps[tut.index];
  if (step.isDone(tut, world) || tut.stepTime > GIVE_UP_AFTER_SECONDS) {
    tut.index += 1;
    tut.stepTime = 0;
    tut.startX = world.guard.x;
    tut.startY = world.guard.y;
    tut.startWeapon = world.guard.weaponId;
    if (tut.index >= tut.steps.length) finish();
  }
}

export function noteShotFired(world) {
  if (world.fx.ui.tutorial) world.fx.ui.tutorial.shotsFired += 1;
}

// A small plate top-centre, clear of the HUD panels at either side.
export function drawTutorial(ctx, world) {
  const tut = world.fx.ui.tutorial;
  if (!tut || tut.index >= tut.steps.length) return;
  const c = CONFIG.colors;
  const step = tut.steps[tut.index];

  const widest = Math.max(...step.lines.map((line) => measureText(line, 1, true)));
  const width = Math.max(widest, measureText(step.title, 1, true)) + 16;
  const height = 20 + step.lines.length * 10;
  const x = Math.round((CONFIG.screen.width - width) / 2);
  const y = 6;
  const fade = Math.min(1, tut.stepTime / 0.25);

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = c.inkOutline;
  ctx.fillRect(x - 1, y - 1, width + 2, height + 2);
  ctx.fillStyle = c.hudPanel;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = c.titleMain;
  ctx.fillRect(x, y, width, 2);

  drawText(ctx, `${tut.index + 1}/${tut.steps.length}  ${step.title}`, x + width / 2, y + 6, {
    color: c.titleMain, bold: true, align: 'center',
  });
  step.lines.forEach((line, index) => {
    drawText(ctx, line, x + width / 2, y + 17 + index * 10, {
      color: c.hudValue, bold: true, align: 'center',
    });
  });
  ctx.restore();
}
