// =============================================================================
// features/index.js — the list of every feature in the game.
//
// To add a feature: create src/features/<name>.js exporting a default object
// (see registry.js and docs/STUDIO_BRIEF.md for the hooks), then add it here.
// Order matters only where two features react to the same event; earlier ones
// run first.
// =============================================================================

import loot from './loot.js';
import perks from './perks.js';
import events from './events.js';
import enemies from './enemies.js';
import tactics from './tactics.js';
import meta from './meta.js';
import modes from './modes.js';
import access from './access.js';
import music from './music.js';
import ui from './ui.js';
import guide from './guide.js';

export const FEATURES = [loot, perks, events, enemies, tactics, meta, modes, access, music, ui, guide];
