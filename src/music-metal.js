// =============================================================================
// music-metal.js — the heavy songs: four title-screen options and the new
// all-out night and boss tracks.
//
// Same note format as music-tracks.js (16 steps per bar, 'e2' notes, '.' rest,
// '-' hold, k/s/h/o/c drums). New here:
//   voice 'riff'   a distorted-guitar-ish sawtooth
//   fifth: true    also plays the note a fifth higher: a "power chord"
//   drum 'c'       crash cymbal
//
// STYLE: DOOM-era metal — palm-muted sixteenth-note chugging on a low E, chromatic
// stabs, double-kick drums, power chords and screaming leads. Every riff below is
// original; it borrows the genre's sound, not anybody's tune.
// =============================================================================

import { titleDoom } from './music-doom.js';

const chug = (note) => Array(16).fill(note).join(' ');
const dub = (a, b) => [a, a, a, a, a, a, a, a, b, b, b, b, b, b, b, b].join(' ');
const FOUR_ON_FLOOR = 'k . . . k . . . k . . . k . . .';
const DOUBLE_KICK = 'k k . k k k . k k k . k k k . k';
const BACKBEAT = '. . . . s . . . . . . . s . . .';
const EIGHTH_HATS = 'h . h . h . h . h . h . h . h .';
// (Sixteenth-note hats sounded like static, so even the fast songs use eighths.)
const SIXTEENTH_HATS = EIGHTH_HATS;

// ---------------------------------------------------------------------------
// TITLE OPTION A — "STOMP": mid-tempo gallop in E minor, the classic opening riff
// feel. Chugging bass with chromatic bites, power chords on the hits.
// ---------------------------------------------------------------------------
const titleA = {
  id: 'title-a', bpm: 160, bars: 8, loop: true,
  layers: [
    { name: 'bass', voice: 'bass', heavy: true, minIntensity: 0, pattern: [
      'e2 e2 e3 e2 e2 g3 e2 e2 f#3 e2 e2 b2 e2 e2 c3 f2',
      'e2 e2 e3 e2 e2 g3 e2 e2 f#3 e2 e2 b2 e2 e2 d3 d#3',
      'e2 e2 e3 e2 e2 g3 e2 e2 f#3 e2 e2 b2 e2 e2 c3 f2',
      'c2 c2 c3 c2 c2 d#3 c2 c2 d3 c2 c2 g2 b1 b1 b2 b1'] },
    { name: 'guitar', voice: 'riff', fifth: true, minIntensity: 0, pattern: [
      'e3 . . . . . . . . . . . e3 . . .', '. . . . . . . . . . . . e3 . e3 .',
      'e3 . . . . . . . . . . . e3 . . .', 'c3 . . . . . . . b2 . . . . . . .'] },
    { name: 'kick', voice: 'drums', minIntensity: 0, pattern: [DOUBLE_KICK, DOUBLE_KICK, DOUBLE_KICK, FOUR_ON_FLOOR] },
    { name: 'snare', voice: 'drums', minIntensity: 0, pattern: [BACKBEAT] },
    { name: 'hat', voice: 'drums', minIntensity: 0, pattern: [EIGHTH_HATS] },
    { name: 'crash', voice: 'drums', minIntensity: 0, pattern: ['c . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .'] },
    { name: 'lead', voice: 'lead', minIntensity: 0, pattern: [
      '. . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .',
      'b4 - - - e5 - - - g5 - - - f#5 - e5 -', 'd5 - - - b4 - - - e5 - - - - - - -'] },
  ],
};

// ---------------------------------------------------------------------------
// TITLE OPTION B — "HELLMARCH": slow, huge and menacing. Half-time snare, fat
// power chords, a low rumble you feel in your chest.
// ---------------------------------------------------------------------------
const titleB = {
  id: 'title-b', bpm: 118, bars: 8, loop: true,
  layers: [
    { name: 'bass', voice: 'bass', heavy: true, minIntensity: 0, pattern: [
      dub('e2', 'e2'), dub('e2', 'g2'), dub('c2', 'c2'), dub('b1', 'b1')] },
    { name: 'guitar', voice: 'riff', fifth: true, minIntensity: 0, pattern: [
      'e3 - - - - - - - e3 - - - g3 - - -', 'e3 - - - - - - - f3 - - - e3 - - -',
      'c3 - - - - - - - c3 - - - d#3 - - -', 'b2 - - - - - - - c3 - - - b2 - - -'] },
    { name: 'kick', voice: 'drums', minIntensity: 0, pattern: [
      'k . . . . . k . . . k . . . . .', 'k . . . . . k . . . k . k . . .'] },
    { name: 'snare', voice: 'drums', minIntensity: 0, pattern: ['. . . . . . . . s . . . . . . .'] },
    { name: 'hat', voice: 'drums', minIntensity: 0, pattern: [EIGHTH_HATS] },
    { name: 'crash', voice: 'drums', minIntensity: 0, pattern: ['c . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .'] },
    { name: 'lead', voice: 'lead', minIntensity: 0, pattern: [
      '. . . . . . . . . . . . . . . .', 'e5 - - - - - - - d#5 - - - e5 - - -',
      '. . . . . . . . . . . . . . . .', 'g5 - - - f#5 - - - e5 - - - - - - -'] },
  ],
};

// ---------------------------------------------------------------------------
// TITLE OPTION C — "BLAST": full thrash. Fast double-kick, tremolo-picked lead,
// everything straight at your face.
// ---------------------------------------------------------------------------
const titleC = {
  id: 'title-c', bpm: 188, bars: 8, loop: true,
  layers: [
    { name: 'bass', voice: 'bass', heavy: true, minIntensity: 0, pattern: [
      chug('e2'), chug('e2'), chug('f2'), chug('e2'), chug('e2'), chug('g2'), chug('f2'), chug('b1')] },
    { name: 'guitar', voice: 'riff', fifth: true, minIntensity: 0, pattern: [
      'e3 . . e3 . . e3 . e3 . . e3 . . g3 .', 'e3 . . e3 . . e3 . e3 . . f3 . . e3 .'] },
    { name: 'kick', voice: 'drums', minIntensity: 0, pattern: [
      'k k k k k k k k k k k k k k k k'] },
    { name: 'snare', voice: 'drums', minIntensity: 0, pattern: [
      's . s . s . s . s . s . s . s .'] },
    { name: 'hat', voice: 'drums', minIntensity: 0, pattern: [SIXTEENTH_HATS] },
    { name: 'crash', voice: 'drums', minIntensity: 0, pattern: ['c . . . . . . . c . . . . . . .'] },
    { name: 'lead', voice: 'lead', minIntensity: 0, pattern: [
      'e5 - b4 - e5 - b4 - g5 - d5 - f#5 - c#5 -',
      'e5 - b4 - e5 - b4 - b5 - g5 - e5 - g5 -'] },
  ],
};

// ---------------------------------------------------------------------------
// TITLE OPTION D — "BOX ART HERO": heroic metal. A big galloping chord march
// under a soaring lead, like the cover of a movie you've never seen.
// ---------------------------------------------------------------------------
const titleD = {
  id: 'title-d', bpm: 150, bars: 8, loop: true,
  layers: [
    { name: 'bass', voice: 'bass', heavy: true, minIntensity: 0, pattern: [
      'e2 e2 . e2 e2 e2 . e2 e2 e2 . e2 e2 e2 . e2', 'c2 c2 . c2 c2 c2 . c2 c2 c2 . c2 c2 c2 . c2',
      'd2 d2 . d2 d2 d2 . d2 d2 d2 . d2 d2 d2 . d2', 'b1 b1 . b1 b1 b1 . b1 b1 b1 . b1 b1 b1 . b1'] },
    { name: 'guitar', voice: 'riff', fifth: true, minIntensity: 0, pattern: [
      'e3 - - - e3 - - - e3 - . e3 - e3 - .', 'c3 - - - c3 - - - c3 - . c3 - c3 - .',
      'd3 - - - d3 - - - d3 - . d3 - d3 - .', 'b2 - - - b2 - - - b2 - . b2 - b2 - .'] },
    { name: 'kick', voice: 'drums', minIntensity: 0, pattern: [
      'k . k . . . k . k . k . . . k .', 'k . k . . . k . k . k . k . k k'] },
    { name: 'snare', voice: 'drums', minIntensity: 0, pattern: [BACKBEAT] },
    { name: 'hat', voice: 'drums', minIntensity: 0, pattern: [EIGHTH_HATS] },
    { name: 'crash', voice: 'drums', minIntensity: 0, pattern: ['c . . . . . . . . . . . . . . .'] },
    { name: 'lead', voice: 'lead', minIntensity: 0, pattern: [
      'b4 - - - e5 - - - g5 - - - b5 - - -', 'g5 - - - e5 - - - c5 - - - e5 - - -',
      'a5 - - - f#5 - - - d5 - - - f#5 - - -', 'g5 - - - f#5 - - - e5 - - - - - - -'] },
  ],
};

// A line written as a 16-character mask: x = hit, - = hold, . = rest; the notes fill
// the x's in order. Saves squinting at 16 tokens per bar.
const line = (mask, notes) => {
  let hit = 0;
  return mask.split('').map((c) => (c === '-' ? '-' : c === 'x' ? notes[hit++ % notes.length] : '.')).join(' ');
};
// Bouncy octave-hopping bass: root, octave, root, octave... with a little fill at the end.
const bounce = (root, octave, fillA, fillB) =>
  [root, octave, root, octave, root, octave, root, octave, root, octave, root, octave, root, octave, fillA, fillB].join(' ');
const OFFBEAT_HATS = '. . h . . . h . . . h . . . h .';
const SIXTEENTH_ARP = (a, b, c) => [a, b, c, b, a, b, c, b, a, b, c, b, a, b, c, b].join(' ');

// ---------------------------------------------------------------------------
// THE NIGHT — "ARCADE MASSACRE": chiptune-meets-metal. A catchy chip-lead hook over
// a bouncing bass and four-on-the-floor kick, in A minor: Am Am F G | Am Am F E.
// It starts bright and bouncy, and every layer that joins (chip arp, gallop
// guitar, double-kick, harmony, a sunrise run) makes it more frantic. The
// engine also speeds it up to +22% by sunrise. The final E bar is the
// "one more push" chord that loops back to the top.
// TONE: chip voices are low-passed under 1.5 kHz, hats are soft off-beats only,
// no raw bright saw. Peaks are tamed by kick ducking + a compressor.
// ---------------------------------------------------------------------------
const night = {
  id: 'night', bpm: 156, bars: 8, loop: true, duck: 0.22,
  layers: [
    { name: 'bounceBass', voice: 'bounce', minIntensity: 0, pattern: [
      bounce('a2', 'a3', 'c3', 'e3'), bounce('a2', 'a3', 'c3', 'e3'),
      bounce('f2', 'f3', 'a2', 'c3'), bounce('g2', 'g3', 'b2', 'd3'),
      bounce('a2', 'a3', 'c3', 'e3'), bounce('a2', 'a3', 'c3', 'e3'),
      bounce('f2', 'f3', 'a2', 'c3'), bounce('e2', 'e3', 'g#2', 'b2')] },
    { name: 'sub', voice: 'sub', minIntensity: 0, pattern: [
      'a1 - - - - - - - - - - - - - - -', 'a1 - - - - - - - - - - - - - - -',
      'f1 - - - - - - - - - - - - - - -', 'g1 - - - - - - - - - - - - - - -',
      'a1 - - - - - - - - - - - - - - -', 'a1 - - - - - - - - - - - - - - -',
      'f1 - - - - - - - - - - - - - - -', 'e1 - - - - - - - - - - - - - - -'] },
    { name: 'kick', voice: 'drums', minIntensity: 0, pattern: [FOUR_ON_FLOOR] },
    { name: 'hat', voice: 'drums', minIntensity: 0.05, pattern: [OFFBEAT_HATS] },
    { name: 'snare', voice: 'drums', minIntensity: 0.1, pattern: [BACKBEAT] },
    // THE HOOK. Bars 1-4 ask, bars 5-8 answer and push up.
    { name: 'hook', voice: 'chip', minIntensity: 0.12, pattern: [
      'e5 . e5 . g5 - e5 - d5 . c5 . d5 - e5 -',
      'e5 . e5 . g5 - a5 - g5 - e5 - d5 - . .',
      'c5 . c5 . f5 - c5 - a4 . c5 . d5 - f5 -',
      'd5 . d5 . g5 - d5 - b4 . d5 . g5 - . .',
      'e5 . e5 . g5 - e5 - d5 . c5 . a4 - c5 -',
      'a5 - g5 - e5 - g5 - a5 - . . e5 - . .',
      'f5 - e5 - c5 - a4 - c5 - f5 - e5 - c5 -',
      'e5 . e5 . g#5 - e5 - b4 . g#4 . b4 - e5 -'] },
    { name: 'arpChip', voice: 'arp', minIntensity: 0.35, pattern: [
      SIXTEENTH_ARP('a3', 'c4', 'e4'), SIXTEENTH_ARP('a3', 'c4', 'e4'),
      SIXTEENTH_ARP('f3', 'a3', 'c4'), SIXTEENTH_ARP('g3', 'b3', 'd4'),
      SIXTEENTH_ARP('a3', 'c4', 'e4'), SIXTEENTH_ARP('a3', 'c4', 'e4'),
      SIXTEENTH_ARP('f3', 'a3', 'c4'), SIXTEENTH_ARP('e3', 'g#3', 'b3')] },
    { name: 'gallopGuitar', voice: 'chug', fifth: true, minIntensity: 0.5, pattern: [
      line('x.xxx.xxx.xxx.xx', ['a2']), line('x.xxx.xxx.xxx.xx', ['a2']),
      line('x.xxx.xxx.xxx.xx', ['f2']), line('x.xxx.xxx.xxx.xx', ['g2']),
      line('x.xxx.xxx.xxx.xx', ['a2']), line('x.xxx.xxx.xxx.xx', ['a2']),
      line('x.xxx.xxx.xxx.xx', ['f2']), line('x.xxx.xxx.xxx.xx', ['e2'])] },
    { name: 'doubleKick', voice: 'drums', minIntensity: 0.6, pattern: [DOUBLE_KICK] },
    { name: 'crash', voice: 'drums', minIntensity: 0.6, pattern: ['c . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .'] },
    // Harmony a third under the hook for the last third of the night.
    { name: 'harmony', voice: 'horn', minIntensity: 0.75, pattern: [
      'c4 - - - - - - - a3 - - - - - - -', 'c4 - - - - - - - e4 - - - - - - -',
      'a3 - - - - - - - f3 - - - - - - -', 'b3 - - - - - - - g3 - - - - - - -',
      'c4 - - - - - - - a3 - - - - - - -', 'e4 - - - - - - - c4 - - - - - - -',
      'a3 - - - - - - - c4 - - - - - - -', 'b3 - - - - - - - g#3 - - - - - - -'] },
    // The sunrise run: a fast climbing arpeggio, only in the final stretch.
    { name: 'sunriseRun', voice: 'chip', minIntensity: 0.9, pattern: [
      '. . . . . . . . . . . . a4 c5 e5 a5', '. . . . . . . . . . . . a4 c5 e5 a5',
      '. . . . . . . . . . . . f4 a4 c5 f5', '. . . . . . . . . . . . g4 b4 d5 g5',
      '. . . . . . . . . . . . a4 c5 e5 a5', '. . . . . . . . . . . . a4 c5 e5 a5',
      '. . . . . . . . . . . . f4 a4 c5 f5', '. . . . . . . . . . . . e4 g#4 b4 e5'] },
    { name: 'siren', voice: 'lead', danger: true, minIntensity: 0, pattern: ['e5 - - - - - - - a#5 - - - - - - -'] },
  ],
};

// ---------------------------------------------------------------------------
// THE RESELLER — the same arcade DNA gone nasty: D phrygian, faster, a hooky but
// menacing chip riff over a growling gallop, industrial clanks on the backbeat
// and a boom on the downbeat. Everything is on from bar one.
// ---------------------------------------------------------------------------
const boss = {
  id: 'boss', bpm: 172, bars: 8, loop: true, duck: 0.25,
  layers: [
    { name: 'bounceBass', voice: 'bounce', minIntensity: 0, pattern: [
      bounce('d2', 'd3', 'f2', 'a2'), bounce('d2', 'd3', 'f2', 'a2'),
      bounce('d#2', 'd#3', 'g2', 'a#2'), bounce('d2', 'd3', 'f2', 'a2'),
      bounce('d2', 'd3', 'f2', 'a2'), bounce('f2', 'f3', 'a2', 'c3'),
      bounce('d#2', 'd#3', 'g2', 'a#2'), bounce('a1', 'a2', 'c#3', 'e3')] },
    { name: 'sub', voice: 'sub', minIntensity: 0, pattern: [
      'd1 - - - - - - - - - - - - - - -', 'd1 - - - - - - - - - - - - - - -',
      'd#1 - - - - - - - - - - - - - - -', 'd1 - - - - - - - - - - - - - - -',
      'd1 - - - - - - - - - - - - - - -', 'f1 - - - - - - - - - - - - - - -',
      'd#1 - - - - - - - - - - - - - - -', 'a1 - - - - - - - - - - - - - - -'] },
    { name: 'gallopGuitar', voice: 'chug', fifth: true, detune: 12, minIntensity: 0, pattern: [
      line('x.xxx.xxx.xxx.xx', ['d2']), line('x.xxx.xxx.xxx.xx', ['d2']),
      line('x.xxx.xxx.xxx.xx', ['d#2']), line('x.xxx.xxx.xxx.xx', ['d2']),
      line('x.xxx.xxx.xxx.xx', ['d2']), line('x.xxx.xxx.xxx.xx', ['f2']),
      line('x.xxx.xxx.xxx.xx', ['d#2']), line('x..x..x.x..x.xxx', ['a1'])] },
    { name: 'kick', voice: 'drums', minIntensity: 0, pattern: ['k k . k k k . k k k . k k k k k'] },
    { name: 'snare', voice: 'drums', minIntensity: 0, pattern: [BACKBEAT] },
    { name: 'clank', voice: 'drums', minIntensity: 0, pattern: [
      'i . . . . . . . . . . . . . . .', '. . . . x . . . . . . . x . . .',
      '. . . . x . . . . . . . x . . .', '. . . . x . . . . . . . x . x .'] },
    { name: 'hat', voice: 'drums', minIntensity: 0, pattern: [OFFBEAT_HATS] },
    { name: 'crash', voice: 'drums', minIntensity: 0, pattern: ['c . . . . . . . . . . . . . . .', '. . . . . . . . c . . . . . . .'] },
    { name: 'hook', voice: 'chip', minIntensity: 0, pattern: [
      'd5 . d5 . f5 - e5 - d5 . a4 . d5 - . .',
      'd5 . d5 . f5 - g5 - a5 - g5 - f5 - e5 -',
      'd#5 . d#5 . g5 - f5 - d#5 . a#4 . d#5 - . .',
      'd5 . d5 . f5 - e5 - d5 - c#5 - d5 - . .',
      'd5 . d5 . f5 - e5 - d5 . a4 . d5 - f5 -',
      'f5 . f5 . a5 - g5 - f5 . c5 . f5 - . .',
      'd#5 - f5 - g5 - f5 - d#5 - d5 - a#4 - . .',
      'a4 . a4 . c#5 - e5 - a5 - g5 - e5 - c#5 -'] },
    { name: 'arpChip', voice: 'arp', minIntensity: 0, pattern: [
      SIXTEENTH_ARP('d3', 'f3', 'a3'), SIXTEENTH_ARP('d3', 'f3', 'a3'),
      SIXTEENTH_ARP('d#3', 'g3', 'a#3'), SIXTEENTH_ARP('d3', 'f3', 'a3'),
      SIXTEENTH_ARP('d3', 'f3', 'a3'), SIXTEENTH_ARP('f3', 'a3', 'c4'),
      SIXTEENTH_ARP('d#3', 'g3', 'a#3'), SIXTEENTH_ARP('a2', 'c#3', 'e3')] },
  ],
};

export const METAL_TRACKS = {
  'title-doom': titleDoom, 'title-a': titleA, 'title-b': titleB, 'title-c': titleC, 'title-d': titleD, night, boss,
};
export const TITLE_OPTION_IDS = ['title-doom', 'title-a', 'title-b', 'title-c', 'title-d'];
export const TITLE_OPTION_NAMES = { 'title-doom': 'DOOM-STYLE', 'title-a': 'A STOMP', 'title-b': 'B HELLMARCH', 'title-c': 'C BLAST', 'title-d': 'D BOX ART HERO' };
