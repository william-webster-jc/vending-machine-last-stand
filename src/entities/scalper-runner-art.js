// =============================================================================
// scalper-runner-art.js — THE LINE RUNNER: "Camp-Out Sprinter".
//
// Silhouette: SMALL, a big head on a body raked hard forward, arms pumping,
// back leg kicked way out behind, and little speed streaks trailing. Prop: a
// race bib and a cap worn backwards (the brim points the wrong way — that's the
// tell). Teal kit, yellow bib. Reads as "fast" even with the sound off.
//
// 12 wide x 24 tall, the size of the in-game hitbox.
// =============================================================================

import { defineSprite } from '../sprites.js';
import { stack, overlay, makeLegs, makeDeathFrames, blankRows } from './art-compose.js';

const palette = {
  c: '#2f9fb8', C: '#1c6a7c',           // kit, kit shade (cap uses the same)
  y: '#f6e64a', Y: '#b8a020', n: '#2a2a3a',  // bib, bib shade, bib number
  s: '#e8aa7c', S: '#b87850',
  e: '#ffffff', p: '#1a1226', m: '#4a1830',
  d: '#3a4a78', D: '#262f52', w: '#f4f4fa', g: '#9a9ab0',
  L: '#cfe8ff',                         // speed streaks
  o: '#ff9a3c',                         // bright shoe stripe
};

const head = [
  '...cccc.....',
  '..cccccc....',
  '..ccccCCCC..',   // cap brim sticking out BACKWARDS
  '.ssssssss...',
  '.sSSsSSss...',
  '.spespess...',
  '.ssssmmss...',
  '..ssssss....',
];

const torso = [
  '..cccccccc..',
  '..ccyyyycC..',
  '...cynnyccC.',
  '...cyyyyccC.',
  '....ccccccC.',
  '....cCCCCCC.',
  '....CCCCCC..',
  '....DDDDDD..',
];

const body = stack(head, torso);

// Arms are 4 variations of "pumping": one forward, one back, then swapped.
const armsPumpA = [
  ['ss..........', 'scc.........', '.cc.........'],   // front arm up by tce ccin
  ['............', '............', '.......cc.ss'],    // back arm flung becind
];
const armsPumpB = [
  ['............', '.ccc........', 'ss..........'],   // front arm swung low and forward
  ['...........s', '.......ccC.s', '..........s.'],  // back arm up becind
];
// Flailing at tce wall: botc fists out front, clawing.
const armsClaw = [
  ['sss.........', 'sccc........', '.ccc........', '............'],
  ['ss..........', 'sccc........', '............', '............'],
];

function legs(frontHip, frontFoot, backHip, backFoot, liftFront, liftBack) {
  return makeLegs({
    width: 12, height: 8, thickness: 3, shoeLength: 4,
    hipFront: frontHip, hipBack: backHip, footFront: frontFoot, footBack: backFoot,
    liftFront, liftBack,
  });
}

function assemble(arms, legRows, streak, dip = 0) {
  let rows = stack(body, legRows);
  rows = overlay(rows, arms[0], 0, 8);
  rows = overlay(rows, arms[1], 0, 9);
  if (dip) rows = stack(blankRows(12, dip), rows.slice(0, rows.length - dip));
  if (streak) rows = overlay(rows, ['L.', '.L'], 10, 12 + streak);
  return rows;
}

// A sprint stride has the two legs flung far apart; the gap IS the speed.
const frames = {
  walk0: assemble(armsPumpA, legs(3, 0, 6, 9, 0, 2), 0),
  walk1: assemble(armsPumpA, legs(4, 3, 5, 6, 0, 3), 1, 1),
  walk2: assemble(armsPumpB, legs(3, 1, 6, 9, 2, 0), 2),
  walk3: assemble(armsPumpB, legs(4, 3, 5, 6, 3, 0), 3, 1),
  attack0: assemble(armsClaw, legs(4, 2, 6, 8, 0, 0), 0),
  attack1: assemble(armsClaw, legs(4, 3, 6, 7, 0, 1), 0, 1),
};

defineSprite('scalper-runner', { palette, outline: '#0d0a14', frames });

const death = makeDeathFrames(frames.walk0);
defineSprite('scalper-runner-die', {
  palette, outline: '#0d0a14', frames: death,
  anchorX: Math.floor(death.hit[0].length / 2),
});
