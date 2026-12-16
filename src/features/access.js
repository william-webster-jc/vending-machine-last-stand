// =============================================================================
// features/access.js — playing the game your way.
//
//   * game controller support (sticks move and aim, triggers fire)
//   * key remapping (the CONTROLS screen)
//   * screen shake slider, colourblind-safe palette, reduced-flashing mode
//
// Choices are saved in the browser's localStorage so they survive a refresh,
// and live on the shared `settings` object so other files can read them.
// =============================================================================

import { CONFIG } from '../config.js';
import { settings } from '../settings.js';
import { getOwnedWeapons } from '../weapons.js';
import { GAME_STATE } from '../world.js';
import { pollGamepad, queueDigit, isGamepadConnected } from '../input.js';
import { exportKeyBindings, importKeyBindings } from '../keybindings.js';
import { enterScreen } from '../game.js';
import { getShoulderPosition } from '../entities/guard.js';
import { createControlsScreen } from './access-controls.js';

const STORAGE_KEY = 'vmls.accessibility.v1';
const SHAKE_STEPS = [0, 0.25, 0.5, 0.75, 1];

// Defaults are put on the shared settings object so juice.js, hud.js and the
// UI feature can read them without importing this file.
Object.assign(settings, {
  shakeScale: 1,
  colorblindPalette: false,
  reducedFlashing: false,
  ...settings,
});

// -----------------------------------------------------------------------------
// COLOURBLIND-SAFE PALETTE
// Red/green is the pair most often confused, and the HUD leans on it for
// "fine / careful / critical". These swaps use blue / yellow / magenta from the
// Okabe-Ito set, which differ in lightness as well as hue. Originals are
// remembered so switching back is exact.
// -----------------------------------------------------------------------------
const SAFE_COLORS = {
  hudWallGood: '#56b4e9', hudWallWarn: '#f0e442', hudWallCritical: '#e0559f',
  healthBarGood: '#56b4e9', healthBarWarning: '#f0e442', healthBarCritical: '#e0559f',
  ammoLow: '#f0e442', ammoEmpty: '#e0559f',
  reserveAmmoLow: '#f0e442', reserveAmmoOut: '#e0559f',
  weakPointOpen: '#e0559f', cashShort: '#e0559f',
};
const originalColors = {};

export function applyPalette(useSafe) {
  for (const [key, safe] of Object.entries(SAFE_COLORS)) {
    if (!(key in originalColors)) originalColors[key] = CONFIG.colors[key];
    CONFIG.colors[key] = useSafe ? safe : originalColors[key];
  }
}

// -----------------------------------------------------------------------------
// SAVING
// -----------------------------------------------------------------------------
function storage() {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}

function save() {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify({
      shakeScale: settings.shakeScale,
      colorblindPalette: settings.colorblindPalette,
      reducedFlashing: settings.reducedFlashing,
      keys: exportKeyBindings(),
    }));
  } catch { /* private browsing or full disk: the setting still works this session */ }
}

function load() {
  const store = storage();
  if (!store) return;
  try {
    const saved = JSON.parse(store.getItem(STORAGE_KEY) || 'null');
    if (!saved) return;
    if (SHAKE_STEPS.includes(saved.shakeScale)) settings.shakeScale = saved.shakeScale;
    settings.colorblindPalette = Boolean(saved.colorblindPalette);
    settings.reducedFlashing = Boolean(saved.reducedFlashing);
    importKeyBindings(saved.keys);
    applyPalette(settings.colorblindPalette);
  } catch { /* corrupt save: ignore it and use defaults */ }
}

function stepShake(direction) {
  const current = Math.max(0, SHAKE_STEPS.indexOf(settings.shakeScale));
  const next = Math.max(0, Math.min(SHAKE_STEPS.length - 1, current + direction));
  settings.shakeScale = SHAKE_STEPS[next];
  save();
}

const onOff = (flag) => (flag ? 'ON' : 'OFF');

const controlsScreen = createControlsScreen({ onChanged: save });

export default {
  id: 'access',
  config: {},

  onBoot() { load(); },

  optionsItems() {
    return [
      {
        id: 'shake', label: 'SCREEN SHAKE',
        getValue: () => `${Math.round(settings.shakeScale * 100)}%`,
        blurb: 'HOW MUCH THE SCREEN RATTLES. 0% IS STILL.',
        onChange: stepShake,
      },
      {
        id: 'colorblind', label: 'COLORBLIND COLORS',
        getValue: () => onOff(settings.colorblindPalette),
        blurb: 'BLUE / YELLOW / PINK INSTEAD OF GREEN / YELLOW / RED.',
        onChange: () => { settings.colorblindPalette = !settings.colorblindPalette; applyPalette(settings.colorblindPalette); save(); },
      },
      {
        id: 'flashing', label: 'REDUCED FLASHING',
        getValue: () => onOff(settings.reducedFlashing),
        blurb: 'NO WHITE HIT FLASHES OR MUZZLE FLASH. LESS SHAKE.',
        onChange: () => { settings.reducedFlashing = !settings.reducedFlashing; save(); },
      },
      {
        id: 'controls', label: 'CONTROLS',
        getValue: () => (isGamepadConnected() ? 'PAD OK' : 'KEYS'),
        blurb: 'REMAP KEYS. CONTROLLER WORKS TOO.',
        onChange: () => enterScreen('access.controls'),
      },
    ];
  },

  screens: { 'access.controls': controlsScreen },

  // Runs every frame, in every game state, so menus work with a controller too.
  onFrame(world, deltaSeconds) {
    const playing = world.state === GAME_STATE.PLAYING;
    const anchor = playing ? getShoulderPosition(world.guard) : null;
    const events = pollGamepad(deltaSeconds, anchor);

    if (playing && events.weaponStep !== 0) cycleWeapon(world, events.weaponStep);
  },

  // Hit flashes are pure decoration (nothing in the rules reads them), so
  // reduced-flashing mode simply clears them before they are drawn.
  onUpdate(world) {
    if (!settings.reducedFlashing) return;
    world.guard.muzzleFlash = 0;
    for (const scalper of world.scalpers) scalper.hitFlash = 0;
    if (world.boss) world.boss.hitFlash = 0;
  },
};

// Bumpers step through the weapons you own, wrapping around. Done by "pressing"
// the matching number key so it goes through the exact same switching code.
function cycleWeapon(world, step) {
  const owned = getOwnedWeapons(world.profile);
  if (owned.length < 2) return;
  const current = Math.max(0, owned.findIndex((w) => w.id === world.guard.weaponId));
  const next = ((current + step) % owned.length + owned.length) % owned.length;
  queueDigit(next + 1);
}
