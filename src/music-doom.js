// =============================================================================
// music-doom.js — the title-screen song, "DOOM-STYLE".
//
// The sound being aimed at: modern industrial metal. Very low, detuned chugs that
// stutter and STOP (the silence is half the riff), a sub-bass you feel in your
// chest, clanking industrial hits and big impact booms, a slow build, a payoff.
// Every riff is original: it borrows the genre's sound, not anybody's tune.
//
// 16 bars at 132 bpm (about 29 seconds) so the loop is not obvious.
//   bars 0-1    INTRO     sub drone, a boom, distant clanks
//   bars 2-3    CREEP     the first stop-start chugs, a tom build
//   bars 4-7    RIFF      the full syncopated riff, kick locked to the chugs
//   bars 8-9    BREAKDOWN one chug, then silence, then another. Pure menace.
//   bars 10-11  RISER     chugs speed up, snare rolls, tom fills
//   bars 12-15  PAYOFF    boom + crash, full gallop, big brass melody
//
// TONE SAFETY (the user found early metal "itchy"): nothing here sits above
// about 1 kHz except snare/crash noise, and the hats are absent on purpose.
// =============================================================================

const STEPS = 16;
const REST = '.';

// A rhythm is a 16-character mask: x = hit, - = hold, . = rest.
// Notes fill the x's in order (and repeat if there are fewer notes than hits).
function riff(mask, notes) {
  let hit = 0;
  return mask.split('').map((character) => {
    if (character === '-') return '-';
    if (character !== 'x') return REST;
    return notes[hit++ % notes.length];
  }).join(' ');
}
// Same mask, but every hit is a drum letter.
const drums = (mask, letter) => riff(mask, [letter]);
const SILENT = Array(STEPS).fill(REST).join(' ');

// --- the riff shapes (stop-start, syncopated) --------------------------------
const RIFF_A = 'x..x..x...x.x...';
const RIFF_B = 'x.x..x..x..x.xx.';
const RIFF_C = 'x..x..x.x.......';   // ends in a gap: the stop
const STUTTER = 'x.x.x.x.xxxx....';
const GALLOP = 'x.xxx.xxx.xxx.xx';
const SINGLE = 'x...............';
const CREEP_A = 'x.......x.......';
const CREEP_B = 'x.....x.x.......';

const E2 = 'e2';
// One bar of chugs per bar of the song. f2 is the b2 "evil" note of E phrygian.
const chugBars = [
  SILENT, SILENT,
  riff(CREEP_A, [E2]), riff(CREEP_B, [E2, E2, 'f2']),
  riff(RIFF_A, [E2, E2, E2, 'f2', E2]), riff(RIFF_B, [E2, 'g2', E2, E2, 'f2', E2, E2]),
  riff(RIFF_A, [E2, E2, E2, 'f2', E2]), riff(RIFF_C, [E2, E2, 'b1', 'c2']),
  riff(SINGLE, [E2]), SILENT,
  riff(SINGLE, [E2]), riff(STUTTER, [E2]),
  riff(GALLOP, [E2, E2, E2, 'f2']), riff(GALLOP, [E2, E2, E2, 'g2']),
  riff(GALLOP, [E2, E2, E2, 'f2']), riff(RIFF_C, [E2, E2, 'b1', 'c2']),
];
// The sub-bass plays one octave under the chugs, on the same hits.
const subBars = chugBars.map((bar, index) => {
  if (index < 2) return ['e1', ...Array(15).fill('-')].join(' ');
  return bar.split(' ').map((token) => (token === REST || token === '-' ? token : token.replace(/(\d)$/, (d) => String(Math.max(1, Number(d) - 1))))).join(' ');
});
// Make the intro/payoff sustain: swap the first-bar hit for a held note.
subBars[12] = ['e1', ...Array(15).fill('-')].join(' ');
subBars[13] = ['e1', ...Array(7).fill('-'), 'g1', ...Array(7).fill('-')].join(' ');

const kickBars = [
  SILENT, SILENT,
  SILENT, drums('x...............', 'k'),
  drums(RIFF_A, 'k'), drums(RIFF_B, 'k'), drums(RIFF_A, 'k'), drums(RIFF_C, 'k'),
  drums(SINGLE, 'k'), SILENT,
  drums('x...x...x...x...', 'k'), drums('x.x.x.x.x.x.x.x.', 'k'),
  drums('x.xxx.xxx.xxx.xx', 'k'), drums('x.xxx.xxx.xxx.xx', 'k'),
  drums('x.xxx.xxx.xxx.xx', 'k'), drums(RIFF_C, 'k'),
];
// Half-time snare (beat 3 only) is the heavy, slow feel; rolls come in the riser.
const snareBars = [
  SILENT, SILENT, SILENT, SILENT,
  drums('........x.......', 's'), drums('........x.......', 's'), drums('........x.......', 's'), drums('........x...x.x.', 's'),
  SILENT, SILENT,
  drums('........x.......', 's'), drums('....x...x.x.xxxx', 's'),
  drums('........x.......', 's'), drums('........x.......', 's'), drums('........x.......', 's'), drums('........x...x.xx', 's'),
];
// Industrial layer: i = big boom, x = clank, t = tom.
const hitBars = [
  'i . . . . . . . . . . . . . . .', drums('....x.......x...', 'x'),
  drums('....x.......x...', 'x'), riff('........x.x.x.xx', ['x', 'x', 't', 't', 't']),
  'i . . . . . . . x . . . . . . .', drums('....x.......x...', 'x'), drums('....x.......x...', 'x'), drums('....x.......x.x.', 'x'),
  'i . . . . . . . . . . . . . . .', drums('........x.......', 'x'),
  'i . . . . . . . x . . . . . . .', riff('........x.x.xxxx', ['x', 'x', 't', 't', 't', 't']),
  'i . . . . . . . x . . . . . . .', drums('....x.......x...', 'x'),
  'i . . . . . . . x . . . . . . .', riff('........x.x.xxxx', ['x', 'x', 't', 't', 't', 't']),
];
const crashBars = [
  SILENT, SILENT, SILENT, SILENT,
  riff('x...............', ['c']), SILENT, SILENT, SILENT,
  SILENT, SILENT, SILENT, SILENT,
  riff('x...............', ['c']), SILENT, riff('x...............', ['c']), SILENT,
];
// Big dark brass melody for the payoff (E phrygian: the f natural gives the menace).
const hornBars = Array(12).fill(SILENT).concat([
  'e3 - - - - - - - g3 - - - f3 - - -',
  'e3 - - - - - - - b3 - - - a3 - g3 -',
  'g3 - - - b3 - - - e4 - - - d4 - - -',
  'e4 - - - - - - - - - - - - - - -',
]);
// Power chords (root + fifth) on the payoff, to fatten the guitar.
const powerBars = Array(12).fill(SILENT).concat([
  riff('x...............', ['e3']), riff('x.......x.......', ['e3', 'g3']),
  riff('x.......x.......', ['e3', 'f3']), riff('x...............', ['e3']),
]);

export const titleDoom = {
  id: 'title-doom', bpm: 132, bars: 16, loop: true,
  // Every kick dips the pitched layers by 30% for 0.12 s: punch and headroom.
  duck: 0.3,
  layers: [
    { name: 'sub', voice: 'sub', minIntensity: 0, pattern: subBars },
    { name: 'chug', voice: 'chug', heavy: true, detune: 14, minIntensity: 0, pattern: chugBars },
    { name: 'kick', voice: 'drums', minIntensity: 0, pattern: kickBars },
    { name: 'snare', voice: 'drums', minIntensity: 0, pattern: snareBars },
    { name: 'industrial', voice: 'drums', minIntensity: 0, pattern: hitBars },
    { name: 'crash', voice: 'drums', minIntensity: 0, pattern: crashBars },
    { name: 'power', voice: 'riff', fifth: true, minIntensity: 0, pattern: powerBars },
    { name: 'brass', voice: 'horn', minIntensity: 0, pattern: hornBars },
  ],
};
