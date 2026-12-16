// =============================================================================
// music-tracks.js — the songs, written as data.
//
// A song is a handful of LAYERS (bass, drums, melody...). Each layer is a list
// of bars, and each bar is 16 steps — sixteenth notes — separated by spaces:
//
//   note name   'a2', 'f#4', 'bb3'  (letter, optional #/b, octave number)
//   .           rest
//   -           keep holding the note before it
//   k s h o     drum hits: kick, snare, hat, open hat (drum layers only)
//
// `minIntensity` is the trick that makes the night music build: a layer only
// plays once the "how tense is it?" dial (0 to 1) has climbed past that number.
// `danger: true` layers play ONLY while the barricade is nearly gone.
//
// To change how a song feels, edit the strings below. No other file needs to
// know. Tempo is in beats per minute and speeds up a little as intensity rises.
// =============================================================================

// Helpers that save typing the same bar eight times.
const repeatPairs = (note) => Array(8).fill(`${note} .`).join(' ');
const sixteenths = (note) => Array(16).fill(note).join(' ');
const arpeggio = (a, b, c) => [a, b, c, b, a, b, c, b, a, b, c, b, a, b, c, b].join(' ');
const gallop = (note) => `${note} ${note} . ${note} ${note} ${note} . ${note} `.repeat(2).trim();

// ---------------------------------------------------------------------------
// THE NIGHT — A minor, creeping dread that turns into a chase.
// Chords: Am | Am | F | E (the E major at the end is the "something is coming" chord).
// ---------------------------------------------------------------------------
const night = {
  id: 'night',
  bpm: 116,
  bars: 4,
  loop: true,
  layers: [
    { name: 'bass', voice: 'bass', minIntensity: 0,
      pattern: [repeatPairs('a2'), repeatPairs('a2'), repeatPairs('f2'), repeatPairs('e2')] },
    { name: 'kick', voice: 'drums', minIntensity: 0.2,
      pattern: ['k . . . k . . . k . . . k . . .'] },
    { name: 'hat', voice: 'drums', minIntensity: 0.3,
      pattern: ['. . h . . . h . . . h . . . h .'] },
    { name: 'arp', voice: 'arp', minIntensity: 0.4,
      pattern: [arpeggio('a3', 'c4', 'e4'), arpeggio('a3', 'c4', 'e4'), arpeggio('f3', 'a3', 'c4'), arpeggio('e3', 'g#3', 'b3')] },
    { name: 'snare', voice: 'drums', minIntensity: 0.5,
      pattern: ['. . . . s . . . . . . . s . . .'] },
    { name: 'drive', voice: 'bass', minIntensity: 0.65, octaveUp: true,
      pattern: [gallop('a2'), gallop('a2'), gallop('f2'), gallop('e2')] },
    { name: 'lead', voice: 'lead', minIntensity: 0.7,
      pattern: [
        'e5 - - - c5 - . . a4 - - - c5 - d5 -',
        'e5 - - - g5 - e5 - d5 - - - c5 - . .',
        'f5 - - - e5 - c5 - a4 - - - c5 - . .',
        'e5 - - - g#5 - . . b4 - - - e5 - - .'] },
    { name: 'fastHat', voice: 'drums', minIntensity: 0.8,
      pattern: ['h h h h h h h h h h h h h h h h'] },
    // Barricade nearly gone: a sour tritone siren on top of everything.
    { name: 'siren', voice: 'lead', danger: true, minIntensity: 0,
      pattern: ['a5 - - - - - - - d#6 - - - - - - -'] },
  ],
};

// ---------------------------------------------------------------------------
// THE RESELLER — D phrygian, fast and heavy. Everything on from the first bar.
// ---------------------------------------------------------------------------
const boss = {
  id: 'boss',
  bpm: 148,
  bars: 4,
  loop: true,
  layers: [
    { name: 'bass', voice: 'bass', minIntensity: 0, heavy: true,
      pattern: [gallop('d2'), gallop('d2'), gallop('d#2'), gallop('a1')] },
    { name: 'kick', voice: 'drums', minIntensity: 0,
      pattern: ['k . . k . . k . k . . k . . k k', 'k . . k . . k . k . k . k . k k'] },
    { name: 'snare', voice: 'drums', minIntensity: 0,
      pattern: ['. . . . s . . . . . . . s . . s'] },
    { name: 'hat', voice: 'drums', minIntensity: 0,
      pattern: ['h . h h h . h h h . h h h . h h'] },
    { name: 'stabs', voice: 'lead', minIntensity: 0,
      pattern: [
        'd5 . . d5 d#5 . . . d5 . . . a4 . . .',
        'd5 . . d5 d#5 . . . g5 - - . f#5 - - .',
        'd#5 . . d#5 e5 . . . d#5 . . . a#4 . . .',
        'a4 . . a4 c#5 . . . e5 - - - d#5 - - .'] },
    { name: 'arp', voice: 'arp', minIntensity: 0,
      pattern: [arpeggio('d4', 'f4', 'a4'), arpeggio('d4', 'f4', 'a4'), arpeggio('d#4', 'g4', 'a#4'), arpeggio('a3', 'c#4', 'e4')] },
  ],
};

// ---------------------------------------------------------------------------
// TITLE — A minor, heroic and a bit cheesy, like the back of a video box.
// Chords: Am | F | C | G
// ---------------------------------------------------------------------------
const title = {
  id: 'title',
  bpm: 104,
  bars: 4,
  loop: true,
  layers: [
    { name: 'bass', voice: 'bass', minIntensity: 0,
      pattern: [repeatPairs('a2'), repeatPairs('f2'), repeatPairs('c3'), repeatPairs('g2')] },
    { name: 'kick', voice: 'drums', minIntensity: 0,
      pattern: ['k . . . . . . . k . . . . . . .', 'k . . . . . k . k . . . . . . .'] },
    { name: 'snare', voice: 'drums', minIntensity: 0,
      pattern: ['. . . . s . . . . . . . s . . .'] },
    { name: 'hat', voice: 'drums', minIntensity: 0,
      pattern: ['h . h . h . h . h . h . h . h h'] },
    { name: 'arp', voice: 'arp', minIntensity: 0,
      pattern: [arpeggio('a3', 'c4', 'e4'), arpeggio('f3', 'a3', 'c4'), arpeggio('c4', 'e4', 'g4'), arpeggio('g3', 'b3', 'd4')] },
    { name: 'lead', voice: 'lead', minIntensity: 0,
      pattern: [
        'a4 - - - c5 - - - e5 - - - d5 - c5 -',
        'c5 - - - a4 - - - f5 - - - e5 - c5 -',
        'e5 - - - g5 - - - c6 - - - b5 - g5 -',
        'd5 - - - g5 - - - b5 - - - a5 - - -'] },
  ],
};

// ---------------------------------------------------------------------------
// SUNRISE — C major fanfare. Plays once (loop: false), then the song is over.
// ---------------------------------------------------------------------------
const sunrise = {
  id: 'sunrise',
  bpm: 126,
  bars: 4,
  loop: false,
  layers: [
    { name: 'bass', voice: 'bass', minIntensity: 0,
      pattern: [repeatPairs('c3'), repeatPairs('f2'), repeatPairs('g2'), 'c3 - - - - - - - c3 - - - - - - -'] },
    { name: 'lead', voice: 'lead', minIntensity: 0,
      pattern: [
        'c5 . e5 . g5 . c6 - - - g5 . e5 . g5 .',
        'a5 . . . g5 . . . f5 . a5 . c6 - - -',
        'g5 . b5 . d6 - - - b5 . g5 . d5 . g5 .',
        'c6 - - - - - - - e6 - - - c6 - - -'] },
    { name: 'sparkle', voice: 'arp', minIntensity: 0,
      pattern: [arpeggio('c5', 'e5', 'g5'), arpeggio('f5', 'a5', 'c6'), arpeggio('g5', 'b5', 'd6'), 'c6 . e6 . g6 . e6 . c6 . . . . . . .'] },
    { name: 'drums', voice: 'drums', minIntensity: 0,
      pattern: ['k . h . s . h . k . h . s . h h', 'k . h . s . h . k . h . s . h h',
        'k . h . s . h . k . h . s . h h', 'k . . . s . . . o . . . . . . .'] },
  ],
};

// ---------------------------------------------------------------------------
// SHOP — C major, relaxed and jaunty. You made it through; spend the cash.
// Chords: C | Am | F | G
// ---------------------------------------------------------------------------
const shop = {
  id: 'shop',
  bpm: 94,
  bars: 4,
  loop: true,
  layers: [
    { name: 'bass', voice: 'bass', minIntensity: 0,
      pattern: ['c2 . . . e2 . . . g2 . . . e2 . . .', 'a1 . . . c2 . . . e2 . . . c2 . . .',
        'f2 . . . a2 . . . c3 . . . a2 . . .', 'g2 . . . b2 . . . d3 . . . b2 . . .'] },
    { name: 'hat', voice: 'drums', minIntensity: 0,
      pattern: ['. . h . . . h . . . h . . . h h'] },
    { name: 'kick', voice: 'drums', minIntensity: 0,
      pattern: ['k . . . . . . . k . . . . . . .'] },
    { name: 'pluck', voice: 'arp', minIntensity: 0,
      pattern: [
        'e5 . . g5 . . e5 . c5 . . . . . . .',
        'e5 . . a5 . . e5 . c5 . . . . . . .',
        'f5 . . a5 . . c6 . a5 . . . f5 . . .',
        'g5 . . b5 . . d6 . b5 . . . g5 . . .'] },
  ],
};

export const TRACKS = { night, boss, title, sunrise, shop };
