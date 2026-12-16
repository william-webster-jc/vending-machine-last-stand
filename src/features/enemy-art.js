// =============================================================================
// features/enemy-art.js — pictures for the six extra scalper types.
//
// Each one is a grid of characters (see src/sprites.js). Every sprite faces
// LEFT, because that is the way scalpers are heading. Rows are padded on the
// right for you, so a ragged row will not break anything.
//
// The same rule as the original scalpers: SILHOUETTE first. You should know
// what is coming from its outline before you can see a single colour.
//   drone    a flat hovering box with rotors      -> flies over the wall
//   cutter   tall, long coat flaring behind       -> blinks forward
//   ram      low and wide, wedge-fronted cart     -> charges the wall
//   medic    hunched with a glowing cooler pack   -> brings the fallen back
//   thief    black hood, sack on the back         -> grabs a pack and runs
//   kid      tiny, huge backpack                  -> comes in a swarm
// =============================================================================

import { defineSprite, drawSprite, hasSprite, getSpriteSize } from '../sprites.js';
import { drawFootShadow, drawHealthBar } from '../pixel.js';
import { settings } from '../settings.js';

const OUTLINE = '#0d0a14';

// Pads every row to the widest one so the sprite validator stays happy.
function art(rows) {
  const width = Math.max(...rows.map((row) => row.length));
  return rows.map((row) => row.padEnd(width, '.'));
}

// Repeats the listed rows once each, making a figure taller without redrawing
// it. The sketches below are drawn short; this brings them up to the height of
// the original scalpers (about 36px) while keeping the ASCII readable.
function tall(rows, repeatRows) {
  return art(rows.flatMap((row, index) => (repeatRows.includes(index) ? [row, row] : [row])));
}

const SKIN = { s: '#e0a878', S: '#b87c58' };

// -----------------------------------------------------------------------------
// DRONE BUYER — a delivery drone with a grabber claw. Two rotor frames flicker
// so it reads as hovering without any code.
// r/R rotor, m/M body, l lens glass, g status light, y claw
// -----------------------------------------------------------------------------
const DRONE_BODY = [
  '...RR..............RR...',
  '...RRMMMMMMMMMMMMMMRR...',
  '....MmmmmmmmmmmmmmmmM...',
  '...MmllmmmmmmmmmmmmmmM..',
  '...MllllmmmmmmgmmmmmmM..',
  '...MmllmmmmmmmmmmmmmmM..',
  '....MmmmmmmmmmmmmmmmM...',
  '.....MMMMMMMMMMMMMMM....',
  '.......y.........y......',
  '.......y.........y......',
  '......yy........yy......',
];
defineSprite('enemy-drone', {
  palette: { r: '#c8d4e8', R: '#8a96ac', m: '#6a7488', M: '#363e50', l: '#9ae8ff', g: '#6cf0a0', y: '#e0b030' },
  outline: OUTLINE,
  frames: {
    a: art(['rrrrrrr..........rrrrrrr', ...DRONE_BODY]),
    b: art(['..rrrr............rrrr..', ...DRONE_BODY]),
  },
});

// -----------------------------------------------------------------------------
// LINE CUTTER — purple long coat, shades, VIP lanyard, phone to the ear.
// The coat tails flare out behind (right) like he is already moving.
// -----------------------------------------------------------------------------
const CUTTER_TOP = [
  '.....kkkkkk.......',
  '....kkkkkkkk......',
  '....kssssskk......',
  '...ZZZZssssk......',
  '....ssssssk.......',
  '.....ssSss........',
  '....ccccccc.......',
  '...cccCccyccc.....',
  '..pscccCcyccc.....',
  '..psccCccyccccc...',
  '...pcccCcyccccccc.',
  '....ccCccccccccc..',
  '....ccCcccccccc...',
  '....ccCccccccc....',
];
const CUTTER_STRETCH = [3, 4, 8, 10, 12, 14, 15, 16, 17, 18];
defineSprite('enemy-cutter', {
  palette: { k: '#2a1a30', Z: '#0a0a12', c: '#7a44b0', C: '#4a2670', y: '#f0c030', p: '#d8e8f0', ...SKIN, d: '#2c2c44', b: '#14101c' },
  outline: OUTLINE,
  frames: {
    a: tall([...CUTTER_TOP,
      '....dd...dd.......', '....dd...dd.......', '...dd.....dd......',
      '...dd.....dd......', '...dd......dd.....', '..bbb......bbb....'], CUTTER_STRETCH),
    b: tall([...CUTTER_TOP,
      '.....dd.dd........', '.....dd.dd........', '.....dd.dd........',
      '.....dd.dd........', '.....dd.dd........', '....bbb.bbb.......'], CUTTER_STRETCH),
  },
});

// -----------------------------------------------------------------------------
// CART RAM — a bulk-buy cart with a steel wedge on the front, boxes heaped on
// top, a helmeted shopper crouched behind. Low and wide on purpose.
// -----------------------------------------------------------------------------
const RAM_BODY = [
  '..........................',
  '.......oooo....hhhh.......',
  '......ooOOoo..hhhhhh......',
  '......ooOOoo..hssshh......',
  '.....ooooooooohsssh.......',
  'a....oOoOoOoOoohhh........',
  'aa..mmmmmmmmmmmmmmmmm.....',
  'aaa.mMMMMMMMMMMMMMMmm.....',
  'aaaammmmmmmmmmmmmmmmmmm...',
  '.aaammMMMMMMMMMMMMMMmmm...',
  '..aammmmmmmmmmmmmmmmmmm...',
  '...ammmmmmmmmmmmmmmmmmm...',
  '....mmmmmmmmmmmmmmmmm.....',
  '.....MMMMMMMMMMMMMMM......',
];
const RAM_STRETCH = [6, 7, 8, 9, 10, 11, 12];
defineSprite('enemy-ram', {
  palette: { a: '#d8dce4', m: '#8c96a6', M: '#566070', o: '#d88030', O: '#a05818', h: '#4a7a4a', ...SKIN, w: '#202028' },
  outline: OUTLINE,
  frames: {
    a: tall([...RAM_BODY, '......ww.........ww.......', '......ww.........ww.......'], RAM_STRETCH),
    b: tall([...RAM_BODY, '.....www........www.......', '......w..........w........'], RAM_STRETCH),
  },
});

// -----------------------------------------------------------------------------
// HYPE MEDIC — teal scrubs, face mask, and a glowing cooler on the back with a
// plus on it. The glow is the tell: it pulses when a revive is on the way.
// -----------------------------------------------------------------------------
const MEDIC_TOP = [
  '....wwwwww........',
  '...wwwwwwww.......',
  '...wssssssw.......',
  '...wsMMMMsw.......',
  '....mmmmmm........',
  '....tttttt........',
  '...ttttttttggggg..',
  '..ptttttttgGgGggg.',
  '..pttttttttggGgg..',
  '...ttttttttgGgGg..',
  '...tttTTttttggggg.',
  '....tttttttt......',
];
const MEDIC_STRETCH = [2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
defineSprite('enemy-medic', {
  palette: { w: '#e8f0f0', M: '#9ac8d0', m: '#d8f0f0', t: '#3ac0b0', T: '#208078', g: '#7af8e8', G: '#f0ffff', p: '#d8a070', ...SKIN, d: '#2c4048', b: '#14101c' },
  outline: OUTLINE,
  frames: {
    a: tall([...MEDIC_TOP, '....dd..dd........', '....dd..dd........', '...dd....dd.......', '...dd....dd.......', '..bbb....bbb......'], MEDIC_STRETCH),
    b: tall([...MEDIC_TOP, '.....dddd.........', '.....dddd.........', '.....dddd.........', '.....dd.dd........', '....bbb.bbb.......'], MEDIC_STRETCH),
  },
});

// -----------------------------------------------------------------------------
// PACK THIEF — all-black hoodie, ski mask, a lumpy sack over the shoulder.
// Hunched mid-sprint. The `carry` frames hold the stolen pack in the front hand.
// -----------------------------------------------------------------------------
const THIEF_TOP = [
  '....kkkkkk........',
  '...kkkkkkkk.......',
  '...kkeekkkk.......',
  '...kkkkkkkk.......',
  '....kkkkkk........',
  '...kkkkkkkkssss...',
  '..kkkkkkkkksSSss..',
  '..kkkkkkkkkkSSss..',
  '..kkKkkkkkkkkkkk..',
  '...kkKkkkkkkkkk...',
];
const THIEF_PACK = [
  'yyyy..............',
  'yPPy..............',
  'yPPy..............',
];
const THIEF_STRETCH = [4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15];
function thiefFrame(legs, carrying) {
  const top = THIEF_TOP.slice();
  const rows = carrying ? [...THIEF_PACK, ...top] : ['...', '...', '...', ...top];
  return tall([...rows, ...legs], THIEF_STRETCH);
}
const THIEF_LEGS_A = ['..kk....kk........', '.kk......kk.......', '.kk.......kk......', 'bbk........kbb....'];
const THIEF_LEGS_B = ['...kk..kk.........', '...kk..kk.........', '...kk..kk.........', '..bbk..kbb........'];
defineSprite('enemy-thief', {
  palette: { k: '#26242e', K: '#3c3a48', e: '#f8f8f0', s: '#e0a878', S: '#b87c58', b: '#0c0a10', y: '#f0d23a', P: '#8a5fc8' },
  outline: OUTLINE,
  frames: {
    a: thiefFrame(THIEF_LEGS_A, false),
    b: thiefFrame(THIEF_LEGS_B, false),
    carryA: thiefFrame(THIEF_LEGS_A, true),
    carryB: thiefFrame(THIEF_LEGS_B, true),
  },
});

// -----------------------------------------------------------------------------
// KID — a tiny scalper under an enormous backpack. They arrive in a clump.
// -----------------------------------------------------------------------------
const KID_TOP = [
  '..hhhh....',
  '.hssssh...',
  '.hseses...',
  '..ssss....',
  '.cccccbbbb',
  'pcccccbBBb',
  '.cccccbBBb',
  '.cccccbbbb',
];
const KID_STRETCH = [1, 2, 4, 5, 6, 7, 8, 9];
defineSprite('enemy-kid', {
  palette: { h: '#5a3a24', s: '#e8b080', e: '#1c1c28', c: '#e8a030', b: '#3a8ac8', B: '#8ad0f0', p: '#e8b080', d: '#3a4a7a', f: '#201820' },
  outline: OUTLINE,
  frames: {
    a: tall([...KID_TOP, '.dd..dd...', '.dd..dd...', 'ff...ff...'], KID_STRETCH),
    b: tall([...KID_TOP, '..dddd....', '..dd.dd...', '.ff..ff...'], KID_STRETCH),
  },
});

// Body sizes for the hit boxes, taken from the pictures so they cannot drift.
// Slightly narrower than the art: the bullets should not hit a coat tail.
function bodySize(spriteId, narrowing) {
  const size = getSpriteSize(spriteId);
  return { width: Math.round(size.width * narrowing), height: size.height };
}
export const ENEMY_SIZES = {
  kid: bodySize('enemy-kid', 0.9),
  cutter: bodySize('enemy-cutter', 0.7),
  drone: bodySize('enemy-drone', 0.8),
  thief: bodySize('enemy-thief', 0.8),
  ram: bodySize('enemy-ram', 0.85),
  medic: bodySize('enemy-medic', 0.7),
};

// -----------------------------------------------------------------------------
// DRAWING
// -----------------------------------------------------------------------------

// Which sprite and frame to show for a scalper of one of our types, or null if
// it is not ours (the core art draws those).
function chooseFrame(scalper, seconds) {
  const step = Math.floor(scalper.walkCycle) % 2 === 0 ? 'a' : 'b';
  const mine = scalper.fx.enemies || {};
  switch (scalper.typeId) {
    case 'drone': return ['enemy-drone', Math.floor(seconds * 14) % 2 === 0 ? 'a' : 'b'];
    case 'cutter': return ['enemy-cutter', step];
    case 'ram': return ['enemy-ram', step];
    case 'medic': return ['enemy-medic', step];
    case 'thief': return ['enemy-thief', mine.carrying ? (step === 'a' ? 'carryA' : 'carryB') : step];
    case 'kid': return ['enemy-kid', step];
    default: return null;
  }
}

// Returns true when it drew the scalper (the render hook uses that answer).
export function drawEnemyScalper(ctx, scalper) {
  const seconds = (scalper.fx.enemies && scalper.fx.enemies.clock) || 0;
  const choice = chooseFrame(scalper, seconds);
  if (!choice || !hasSprite(choice[0])) return undefined;

  const [spriteId, frame] = choice;
  const mine = scalper.fx.enemies || {};

  drawFootShadow(ctx, scalper.x, scalper.y, Math.max(8, Math.round(scalper.width * 0.8)));

  // A ram winding up shakes in place — the telegraph that it is about to charge.
  const shakeX = mine.winding ? (Math.floor(seconds * 40) % 2 === 0 ? -1 : 1) : 0;

  drawSprite(ctx, spriteId, frame, scalper.x + shakeX, scalper.y - (scalper.lift || 0), {
    flash: scalper.hitFlash > 0,
  });

  if (settings.showScalperHealth) {
    const barWidth = 16;
    const barX = Math.round(scalper.x - barWidth / 2);
    const barY = Math.round(scalper.y - scalper.height - (scalper.lift || 0)) - 5;
    drawHealthBar(ctx, barX, barY, barWidth, 2, scalper.health / scalper.maxHealth);
  }
  return true;
}
