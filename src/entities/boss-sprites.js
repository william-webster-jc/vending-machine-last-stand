// =============================================================================
// boss-sprites.js — every pose THE RESELLER can strike, as ASCII sprites.
//
//   walk0..3     striding in, case swinging
//   attack0/1    chewing the barricade: fist raised, then slammed down
//   windup0/1    REARED BACK, coat flung wide, WEAK POINT OPEN (two glow beats)
//   charge       head down, hurtling at the wall
//   slam         the charge landing, fists in the planks
//   stagger0/1   knocked to his knees, dizzy, weak point still open
//   boss-die     hit / stagger / topple / flat
//
// Shut and open weak points are different SHAPES as well as colours — a dull
// steel slot versus a blazing hole with a halo — so it reads across the room
// even if you can't tell red from gold.
// =============================================================================

import { defineSprite } from '../sprites.js';
import { Grid } from './art-grid.js';
import { leanBack, leanForward, clipWidth, makeDeathFrames } from './art-compose.js';
import {
  BOSS_W, BOSS_H, ANCHOR_X, drawBackpackTower, drawLegs, drawCoat, drawPauldron,
  drawCore, drawHead, drawArm, drawCase,
} from './boss-parts.js';

const palette = {
  c: '#4a3470', C: '#2c1e46', l: '#6e52a0',                 // coat, shade, lit edge
  A: '#8e96ac', a: '#525a70', P: '#c4ccdc',                 // steel plate, shade, shine
  s: '#e0a478', S: '#b07850', k: '#15101e', i: '#ffffff',   // skin, shade, hair/shades, glint
  m: '#5a1830', e: '#f4f0e8',
  G: '#f4c844', Q: '#a87818',                               // gold, dark gold
  X: '#8a5a32', x: '#b47a44', K: '#1c1824',                 // leather, light leather, gloves
  T: '#2e2548', t: '#1e1832', z: '#14141c', Z: '#4a4a5c',   // trousers, shoes
  u: '#5a2838', D: '#2a1018',                               // dull shut slot, dead light
  o: '#ff3d5e', y: '#ffd479', w: '#ffffff', f: '#fff4a0',   // weak point: red, glow, hot, foil
  r: '#e8505a', R: '#9c2a38', b: '#4aa0ee', B: '#2a64a8',
  n: '#5fd65f', N: '#2f8a3a', v: '#a86ae8', V: '#6a3aa8',
};

const BACK_SHOULDER = [49, 32];
const FRONT_SHOULDER = [11, 32];

// One full pose. Options:
//   legs      [frontFoot, backFoot, liftFront, liftBack]
//   bob       1 to sink the upper body a pixel on passing steps
//   core      'shut' | 'open0' | 'open1'
//   head      'up' | 'down'
//   front     [elbow, hand] of the arm reaching for the wall
//   back      [elbow, hand] of the trailing arm (null = holds the case)
//   caseAt    [x, y] of the briefcase, or null to leave it out
function buildPose(o) {
  const grid = new Grid(BOSS_W, BOSS_H);
  const yOff = o.bob || 0;
  const legTop = 64 + yOff;

  drawBackpackTower(grid, yOff);
  if (o.back) drawArm(grid, BACK_SHOULDER, o.back[0], o.back[1]);
  drawLegs(grid, ...o.legs, legTop);
  drawCoat(grid, yOff);
  drawCore(grid, o.core, yOff);
  drawPauldron(grid, 50, yOff);
  drawHead(grid, o.head || 'up', yOff);
  if (o.caseAt) {
    if (!o.back) drawArm(grid, BACK_SHOULDER, [52, 42 + yOff], [o.caseAt[0] + 7, o.caseAt[1]]);
    drawCase(grid, o.caseAt[0], o.caseAt[1] + yOff, Boolean(o.caseOpen));
  }
  drawArm(grid, FRONT_SHOULDER, o.front[0], o.front[1]);
  drawPauldron(grid, 10, yOff);
  return grid.rows();
}

const SHUT = 'shut';
const carry = { front: [[6, 42], [5, 52]], caseAt: [45, 56] };
const carryBack = { front: [[8, 40], [10, 48]], caseAt: [45, 55] };

const frames = {
  walk0: buildPose({ legs: [14, 36, 0, 1], core: SHUT, ...carry }),
  walk1: buildPose({ legs: [22, 30, 0, 3], core: SHUT, bob: 1, ...carryBack }),
  walk2: buildPose({ legs: [16, 36, 1, 0], core: SHUT, ...carry }),
  walk3: buildPose({ legs: [22, 30, 3, 0], core: SHUT, bob: 1, ...carryBack }),

  // Chewing the wall: fist cocked over his head, then hammered down.
  attack0: buildPose({ legs: [18, 34, 0, 0], core: SHUT, front: [[8, 20], [6, 10]], caseAt: [45, 58] }),
  attack1: buildPose({ legs: [18, 34, 0, 0], core: SHUT, bob: 1, front: [[6, 46], [3, 60]], caseAt: [45, 58] }),
};

// THE TELEGRAPH. Coat flung wide, arms up, case dropped, chest blazing open.
// Leaning the whole figure back is the silhouette cue that works before you
// even see the glow.
function windupBase(core) {
  return buildPose({
    legs: [14, 38, 0, 0], core, head: 'up',
    front: [[3, 26], [2, 12]], back: [[58, 24], [58, 10]],
  });
}
const windup0 = windupBase('open0');
const windup1 = windupBase('open1');
frames.windup0 = clipWidth(leanBack(windup0, 5), BOSS_W);
frames.windup1 = clipWidth(leanBack(windup1, 5), BOSS_W);

// Charge: head down, both fists forward, whole body shoved toward the wall.
const chargeBase = buildPose({
  legs: [8, 42, 0, 2], core: SHUT, front: [[10, 40], [12, 48]], back: [[40, 40], [20, 52]],
});
frames.charge = leanForward(chargeBase, 7);

// Slam: the charge lands. Fists down in the planks, case flung up behind.
frames.slam = buildPose({
  legs: [16, 34, 0, 0], core: SHUT, bob: 2, front: [[6, 52], [2, 66]], back: [[40, 54], [14, 68]],
});

// Staggered: on his knees, dizzy, chest still gaping open for a free hit.
function buildStagger(core, sway) {
  const grid = new Grid(BOSS_W, BOSS_H);
  const yOff = 16;
  drawBackpackTower(grid, yOff);
  // Knees: both legs folded flat on the floor.
  grid.rect(14, 78, 30, 7, 'T');
  grid.rect(10, 83, 16, 5, 'z');
  grid.rect(34, 83, 16, 5, 'z');
  drawCoat(grid, yOff - 8);
  grid.rect(8, 70, 46, 14, 'C');
  drawCore(grid, core, yOff - 8);
  drawPauldron(grid, 50, yOff - 6);
  drawHead(grid, 'down', yOff - 8 + sway);
  drawCase(grid, 46, 71, false);
  drawArm(grid, [14, 42], [8, 56], [6, 78 + sway]);
  drawPauldron(grid, 10, yOff - 6);
  return grid.rows();
}
frames.stagger0 = buildStagger('open0', 0);
frames.stagger1 = buildStagger('open1', 1);

defineSprite('boss-reseller', {
  palette, outline: '#0a0612', frames,
  anchorX: ANCHOR_X, anchorY: BOSS_H,
});

// Death: he falls like a tree, chest glowing, from the arms-wide pose.
const death = makeDeathFrames(windup0);
defineSprite('boss-reseller-die', {
  palette, outline: '#0a0612', frames: death,
  anchorX: Math.floor(death.hit[0].length / 2),
});
