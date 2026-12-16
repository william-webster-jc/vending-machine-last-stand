// =============================================================================
// features/ui.js — on-screen helpers that sit on top of the game.
//
//   * floating damage numbers when you hit a scalper
//   * the first-night tutorial hints (see ui-tutorial.js)
//   * options rows to switch those on and off
// =============================================================================

import { CONFIG } from '../config.js';
import { settings } from '../settings.js';
import { drawText } from '../font.js';
import { shouldRunTutorial, updateTutorial, noteShotFired, drawTutorial } from './ui-tutorial.js';

const STORAGE_KEY = 'vmls.ui.v1';
const MAX_NUMBERS_ON_SCREEN = 40;

Object.assign(settings, { damageNumbers: true, tutorialHints: true, tutorialDone: false, ...settings });

function storage() {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}

function save() {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify({
      damageNumbers: settings.damageNumbers,
      tutorialHints: settings.tutorialHints,
      tutorialDone: settings.tutorialDone,
    }));
  } catch { /* not saving is fine */ }
}

function load() {
  const store = storage();
  if (!store) return;
  try {
    const saved = JSON.parse(store.getItem(STORAGE_KEY) || 'null');
    if (saved) Object.assign(settings, {
      damageNumbers: saved.damageNumbers !== false,
      tutorialHints: saved.tutorialHints !== false,
      tutorialDone: Boolean(saved.tutorialDone),
    });
  } catch { /* corrupt save: use defaults */ }
}

const onOff = (flag) => (flag ? 'ON' : 'OFF');

export default {
  id: 'ui',
  config: {},

  onBoot() { load(); },

  optionsItems() {
    return [
      {
        id: 'damagenumbers', label: 'DAMAGE NUMBERS',
        getValue: () => onOff(settings.damageNumbers),
        blurb: 'NUMBERS FLOAT UP WHEN YOU HIT. GOLD IS A HEADSHOT.',
        onChange: () => { settings.damageNumbers = !settings.damageNumbers; save(); },
      },
      {
        id: 'hints', label: 'TUTORIAL HINTS',
        getValue: () => onOff(settings.tutorialHints && !settings.tutorialDone),
        blurb: 'SHOWS CONTROLS DURING NIGHT 1. TURN ON TO REPLAY.',
        onChange: () => {
          const running = settings.tutorialHints && !settings.tutorialDone;
          settings.tutorialHints = !running;
          settings.tutorialDone = false;
          save();
        },
      },
    ];
  },

  onShotFired(world) { noteShotFired(world); },

  onScalperHit(world, scalper, hit) {
    if (!settings.damageNumbers) return;
    const numbers = world.fx.ui.numbers || (world.fx.ui.numbers = []);
    const c = CONFIG.colors;
    numbers.push({
      x: scalper.x + (Math.random() - 0.5) * 8,
      y: scalper.y - 26 * (scalper.sizeScale || 1),
      age: 0,
      text: String(Math.round(hit.damage)),
      color: hit.headshot ? '#ffd24a' : c.hudValue,
      bold: hit.headshot,
    });
    if (numbers.length > MAX_NUMBERS_ON_SCREEN) numbers.shift();
  },

  onUpdate(world, deltaSeconds) {
    const numbers = world.fx.ui.numbers;
    if (numbers) {
      for (const n of numbers) { n.age += deltaSeconds; n.y -= 22 * deltaSeconds; }
      world.fx.ui.numbers = numbers.filter((n) => n.age < 0.7);
    }

    if (shouldRunTutorial(world, settings)) {
      updateTutorial(world, settings, deltaSeconds, () => { settings.tutorialDone = true; save(); });
    }
  },

  onDrawWorld(ctx, world) {
    const numbers = world.fx.ui.numbers;
    if (!numbers) return;
    for (const n of numbers) {
      ctx.globalAlpha = Math.min(1, (0.7 - n.age) / 0.25);
      drawText(ctx, n.text, n.x, n.y, {
        color: n.color, outlineColor: CONFIG.colors.inkOutline, bold: n.bold, align: 'center',
      });
    }
    ctx.globalAlpha = 1;
  },

  onDrawHud(ctx, world) {
    if (world.state === 'playing' && shouldRunTutorial(world, settings)) drawTutorial(ctx, world);
  },
};
