// =============================================================================
// guard-sprites.js — the pixel art for the guard and every kind of hired crew.
//
// Every body is built from three stacked pieces — HEAD, TORSO, LEGS — each a
// grid of characters (see sprites.js). Stacking means a new crew member only
// needs a new head and a new set of colours; the walk cycle is shared.
//
// Colour keys (the same on every body, only the colours change):
//   u uniform   U uniform shadow   v vest   V vest shadow   t pouches
//   h helmet    H helmet shine     g visor / goggles / band
//   s skin      S skin shadow      b boot   B boot shine    k badge / cross
//
// The ARM is not here. It is drawn fresh every frame pointing at the mouse
// (see guard-art.js), so these bodies are deliberately armless on the near side.
// =============================================================================

import { CONFIG } from '../config.js';
import { defineSprite } from '../sprites.js';

export const BODY_WIDTH = 18;
export const BODY_HEIGHT = 36;
const INK = '#07080c';

// -----------------------------------------------------------------------------
// HEADS — 11 rows each. This is the main thing that tells crew apart.
// -----------------------------------------------------------------------------

const HEADS = {
  // The player: olive marine helmet with a glowing green visor slot.
  marine: [
    '.....hhhhhhh......',
    '....hhHHHhhhhh....',
    '...hhHHhhhhhhhh...',
    '...hhhhhhhhhhhhh..',
    '...hhhhhhhhhhhhhh.',
    '...hhhgggggggggh..',
    '...hhhhggggggghh..',
    '....hssssssssss...',
    '.....sssssssSS....',
    '......hSSSSSS.....',
    '.....UUUUUUUUU....',
  ],
  // Riot cop: full clear face shield, no skin showing at all.
  riot: [
    '.....hhhhhhh......',
    '....hHHHHhhhhh....',
    '...hHHHhhhhhhhh...',
    '...hhhhhhhhhhhhh..',
    '...hhggggggggghh..',
    '...hhggggggggghh..',
    '...hhgggggggggghh.',
    '...hhhggggggggghh.',
    '....hhhhhhhhhhh...',
    '.....hhhhhhhhh....',
    '.....UUUUUUUUU....',
  ],
  // Medic: soft cap with a teal band, bare face.
  medic: [
    '.....hhhhhhh......',
    '....hhhhhhhhhh....',
    '...hhhhhhhhhhhh...',
    '...hggggggggggh...',
    '...hhhhhhhhhhhhhhh',
    '....sssssssssss...',
    '....sssSsssSsss...',
    '....ssssssssss....',
    '.....sssssssSS....',
    '......SSSSSS......',
    '.....UUUUUUUUU....',
  ],
  // Heavy: a big round helmet and a thin amber slit. Reads as "wide".
  heavy: [
    '....hhhhhhhhhh....',
    '...hhHHHhhhhhhh...',
    '..hhHHhhhhhhhhhh..',
    '..hhhhhhhhhhhhhh..',
    '..hhhhhhhhhhhhhhh.',
    '..hhhggggggggghhh.',
    '..hhhhhhhhhhhhhh..',
    '...hhsssssssshh...',
    '...hhhSSSSSShh....',
    '....hhhhhhhhh.....',
    '.....UUUUUUUUU....',
  ],
  // Sniper: floppy boonie hat, goggles, scarf. The hat brim is the giveaway.
  sniper: [
    '.....hhhhhhh......',
    '....hhhHhhhhhh....',
    '..hhhhhhhhhhhhhh..',
    '.hhhhhhhhhhhhhhhh.',
    '....sssssssssss...',
    '....sgggggggggs...',
    '....ssssssssss....',
    '....ssSssssssS....',
    '.....UUUUUUUUU....',
    '.....UUUUUUUUU....',
    '.....UUUUUUUUU....',
  ],
};

// -----------------------------------------------------------------------------
// TORSO — 13 rows: shoulder plates, plate carrier with pouches, belt.
// -----------------------------------------------------------------------------

const TORSO = [
  '...VVVuuuuuuVVV...',
  '..VVVVvvvvvvVVVV..',
  '..VVVVvvvvvvVVVV..',
  '...uuvvvvvvvvuu...',
  '...uuvkvvvvvvuu...',
  '...uuvvvvvvvvuu...',
  '...uuVVVVVVVVuu...',
  '...uuvtvtvtvtuu...',
  '...uuvtvtvtvtuu...',
  '...uuvvvvvvvvuu...',
  '...UUUUUUUUUUUU...',
  '...UUUUUkkUUUUU...',
  '...uuuuuuuuuuuu...',
];

// The heavy is a size up: push the torso out one pixel each side.
function widen(rows) {
  return rows.map((row) => {
    const chars = row.split('');
    if (chars[2] === '.') chars[2] = chars[3];
    if (chars[15] === '.') chars[15] = chars[14];
    return chars.join('');
  });
}

// -----------------------------------------------------------------------------
// LEGS — built from a leg shape so one description makes every walk frame.
// 12 rows: thigh and shin, then a three-row boot with the toe pointing right.
// -----------------------------------------------------------------------------

const LEG_ROWS = 12;
const LEG_SHAPE = [
  'uuuuu', 'uuuuu', 'uuuuu', 'uuuuu', 'uuuuu', 'uuuuu', 'uuuuu', 'uuuuu', 'uuuuu',
  'bbbbb', 'Bbbbbb', 'bbbbbb',
];

// Paint one leg into the rows. shift slides the FOOT sideways (the hip stays
// put); lift raises the foot by dropping thigh rows, which is what makes the
// stepping leg look like it is off the ground.
function paintLeg(rows, baseX, shift, lift, darker) {
  const shape = LEG_SHAPE.slice(0, 3).concat(LEG_SHAPE.slice(3 + lift));
  shape.forEach((legRow, row) => {
    const x = baseX + Math.round((shift * Math.max(0, row - 2)) / 9);
    const text = darker ? legRow.replace(/u/g, 'U') : legRow;
    const chars = rows[row].split('');
    for (let i = 0; i < text.length; i++) chars[x + i] = text[i];
    rows[row] = chars.join('');
  });
}

function buildLegs({ front = 0, back = 0, frontLift = 0, backLift = 0 }) {
  const rows = Array.from({ length: LEG_ROWS }, () => '.'.repeat(BODY_WIDTH));
  paintLeg(rows, 4, back, backLift, true);
  paintLeg(rows, 8, front, frontLift, false);
  return rows;
}

const WALK_LEGS = {
  idle: buildLegs({}),
  walk1: buildLegs({ front: 3, back: -3 }),
  walk2: buildLegs({ front: 0, back: -1, backLift: 3 }),
  walk3: buildLegs({ front: -3, back: 3 }),
  walk4: buildLegs({ front: -1, frontLift: 3, back: 0 }),
};

// -----------------------------------------------------------------------------
// FRAMES
// -----------------------------------------------------------------------------

const BLANK_ROW = '.'.repeat(BODY_WIDTH);

// Lean back one pixel: the whole upper body, not the feet.
function leanBack(rows) {
  return rows.map((row) => (row[0] === '.' ? row.slice(1) + '.' : row));
}

function buildFrames(head, torso) {
  const upper = [...head, ...torso];
  const frames = {};

  for (const [name, legs] of Object.entries(WALK_LEGS)) {
    frames[name] = [...upper, ...legs];
  }

  // Firing: shoulders rock back with the kick.
  frames.shoot = [...leanBack(upper), ...WALK_LEGS.idle];

  // Reloading: crouch a pixel to work the gun, so it reads as "busy".
  frames.reload = [BLANK_ROW, ...upper, ...WALK_LEGS.idle.slice(1)];

  return frames;
}

// -----------------------------------------------------------------------------
// WHO EVERYONE IS
// -----------------------------------------------------------------------------

function guardColours() {
  const c = CONFIG.colors;
  return {
    u: c.guardUniform, U: c.guardUniformDark, v: c.guardVest, V: c.guardVestDark, t: '#3d434d',
    h: '#3f5a24', H: '#6d8f3a', g: c.guardVisor,
    s: c.guardSkin, S: '#c48e68', b: c.guardBoot, B: '#2c3038', k: c.guardBadge,
  };
}

function crewColours(kind) {
  const c = CONFIG.colors;
  switch (kind) {
    case 'riot':
      return {
        u: c.hireUniform, U: c.hireUniformDark, v: '#26303b', V: '#161c24', t: '#46525f',
        h: c.hireCap, H: '#3a5262', g: '#7fd0f0',
        s: '#dba37c', S: '#b07f5c', b: '#12151b', B: '#262c35', k: '#e8c040',
      };
    case 'medic':
      return {
        u: '#7f9a96', U: '#566e6b', v: '#d6dadc', V: '#8e989d', t: '#aab3b8',
        h: '#e3e6e7', H: '#ffffff', g: '#2fb59b',
        s: '#e8b48c', S: '#c28b66', b: '#2a2f33', B: '#454c52', k: '#2fb59b',
      };
    case 'heavy':
      return {
        u: '#8c6c3c', U: '#5e4626', v: '#4b3b25', V: '#2a2014', t: '#6b5535',
        h: '#5e6350', H: '#8b9174', g: '#ffb347',
        s: '#c68a62', S: '#9a6844', b: '#1d1710', B: '#38301f', k: '#c9a23a',
      };
    case 'sniper':
    default:
      return {
        u: '#5a4a36', U: '#3a2f22', v: '#2f2b22', V: '#1a1812', t: '#4a4332',
        h: '#6f6b49', H: '#928d63', g: '#9fe8ff',
        s: '#d9a077', S: '#ad7a56', b: '#16130e', B: '#2b261b', k: '#8a7a50',
      };
  }
}

export const CREW_KINDS = ['riot', 'medic', 'heavy', 'sniper'];

// Which gun each kind carries. It's for looks only — they all shoot the same
// rounds — but a medic with a railgun would just be confusing.
export const CREW_WEAPON = { riot: 'shotgun', medic: 'pistol', heavy: 'uzi', sniper: 'railgun' };

export function guardSpriteId() {
  return 'guard-marine';
}

export function crewSpriteId(kind) {
  return `crew-${CREW_KINDS.includes(kind) ? kind : 'riot'}`;
}

function define(id, head, torso, palette) {
  defineSprite(id, {
    palette,
    outline: INK,
    anchorX: 9,
    anchorY: BODY_HEIGHT,
    frames: buildFrames(head, torso),
  });
}

export function defineGuardSprites() {
  define(guardSpriteId(), HEADS.marine, TORSO, guardColours());
  for (const kind of CREW_KINDS) {
    const torso = kind === 'heavy' ? widen(TORSO) : TORSO;
    define(crewSpriteId(kind), HEADS[kind], torso, crewColours(kind));
  }
}

defineGuardSprites();
