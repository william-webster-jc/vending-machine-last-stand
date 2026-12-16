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

const chug = (note) => Array(16).fill(note).join(' ');
const dub = (a, b) => [a, a, a, a, a, a, a, a, b, b, b, b, b, b, b, b].join(' ');
const FOUR_ON_FLOOR = 'k . . . k . . . k . . . k . . .';
const DOUBLE_KICK = 'k k . k k k . k k k . k k k . k';
const BACKBEAT = '. . . . s . . . . . . . s . . .';
const EIGHTH_HATS = 'h . h . h . h . h . h . h . h .';
const SIXTEENTH_HATS = 'h h h h h h h h h h h h h h h h';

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
      'e5 b4 e5 b4 e5 b4 e5 b4 g5 d5 g5 d5 f#5 c#5 f#5 c#5',
      'e5 b4 e5 b4 e5 b4 e5 b4 b5 g5 e5 g5 b5 g5 e5 g5'] },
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

// ---------------------------------------------------------------------------
// THE NIGHT — non-stop. The guns and the music are the same rhythm. Heavy chug
// and a driving kick from the first second; the double-kick, power chords and
// screaming lead pile on as the clock runs down.
// ---------------------------------------------------------------------------
const night = {
  id: 'night', bpm: 146, bars: 8, loop: true,
  layers: [
    { name: 'bass', voice: 'bass', heavy: true, minIntensity: 0, pattern: [
      'e2 e2 e3 e2 e2 g3 e2 e2 f#3 e2 e2 b2 e2 e2 c3 f2', 'e2 e2 e3 e2 e2 g3 e2 e2 f#3 e2 e2 b2 e2 e2 d3 d#3',
      'c2 c2 c3 c2 c2 d#3 c2 c2 d3 c2 c2 g2 c2 c2 b2 a#2', 'b1 b1 b2 b1 b1 d3 b1 b1 c3 b1 b1 f#2 b1 b1 f2 e2'] },
    { name: 'kick', voice: 'drums', minIntensity: 0, pattern: [FOUR_ON_FLOOR] },
    { name: 'hat', voice: 'drums', minIntensity: 0, pattern: [EIGHTH_HATS] },
    { name: 'snare', voice: 'drums', minIntensity: 0.1, pattern: [BACKBEAT] },
    { name: 'guitar', voice: 'riff', fifth: true, minIntensity: 0.25, pattern: [
      'e3 . . . . . . . . . . . e3 . . .', 'e3 . . . . . e3 . . . . . g3 . . .',
      'c3 . . . . . . . . . . . d#3 . . .', 'b2 . . . . . . . c3 . . . b2 . . .'] },
    { name: 'doubleKick', voice: 'drums', minIntensity: 0.45, pattern: [DOUBLE_KICK] },
    { name: 'lead', voice: 'lead', minIntensity: 0.55, pattern: [
      'e5 - - - b4 - - - e5 - - - g5 - f#5 -', 'e5 - - - g5 - - - b5 - - - a5 - g5 -',
      'c5 - - - d#5 - - - g5 - - - f5 - d#5 -', 'b4 - - - d5 - - - f#5 - - - e5 - - -'] },
    { name: 'fastHat', voice: 'drums', minIntensity: 0.7, pattern: [SIXTEENTH_HATS] },
    { name: 'crash', voice: 'drums', minIntensity: 0.7, pattern: ['c . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .'] },
    { name: 'shred', voice: 'arp', minIntensity: 0.85, pattern: [
      'e5 b4 e5 b4 e5 b4 e5 b4 g5 d5 g5 d5 f#5 c#5 f#5 c#5'] },
    { name: 'siren', voice: 'lead', danger: true, minIntensity: 0, pattern: ['e5 - - - - - - - a#5 - - - - - - -'] },
  ],
};

// ---------------------------------------------------------------------------
// THE RESELLER — even harder. Fast, low, relentless. Everything on from bar one.
// ---------------------------------------------------------------------------
const boss = {
  id: 'boss', bpm: 168, bars: 8, loop: true,
  layers: [
    { name: 'bass', voice: 'bass', heavy: true, minIntensity: 0, pattern: [
      chug('d2'), chug('d2'), chug('d#2'), chug('d2'), chug('d2'), chug('f2'), chug('d#2'), chug('a1')] },
    { name: 'guitar', voice: 'riff', fifth: true, minIntensity: 0, pattern: [
      'd3 . . d3 . . d3 . d#3 . . d3 . . f3 .', 'd3 . . d3 . . d3 . g3 . . f3 . . d#3 .'] },
    { name: 'kick', voice: 'drums', minIntensity: 0, pattern: ['k k . k k k . k k k . k k k k k'] },
    { name: 'snare', voice: 'drums', minIntensity: 0, pattern: [BACKBEAT] },
    { name: 'hat', voice: 'drums', minIntensity: 0, pattern: [SIXTEENTH_HATS] },
    { name: 'crash', voice: 'drums', minIntensity: 0, pattern: ['c . . . . . . . . . . . . . . .', '. . . . . . . . c . . . . . . .'] },
    { name: 'lead', voice: 'lead', minIntensity: 0, pattern: [
      'd5 - - - a5 - - - a#5 - - - a5 - f5 -', 'd5 - - - f5 - - - g5 - - - f5 - d#5 -'] },
    { name: 'shred', voice: 'arp', minIntensity: 0, pattern: [
      'd5 a4 d5 a4 d5 a4 d5 a4 f5 c5 f5 c5 e5 b4 e5 b4'] },
  ],
};

export const METAL_TRACKS = {
  'title-a': titleA, 'title-b': titleB, 'title-c': titleC, 'title-d': titleD, night, boss,
};
export const TITLE_OPTION_IDS = ['title-a', 'title-b', 'title-c', 'title-d'];
export const TITLE_OPTION_NAMES = { 'title-a': 'A STOMP', 'title-b': 'B HELLMARCH', 'title-c': 'C BLAST', 'title-d': 'D BOX ART HERO' };
