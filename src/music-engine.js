// =============================================================================
// music-engine.js — plays the songs in music-tracks.js.
//
// A song player has one awkward job: sound must be booked slightly IN ADVANCE
// (the audio clock is far more precise than game frames), but the music must
// also react right now when the situation changes. The usual answer, used
// here, is "look-ahead scheduling": every frame, book any notes that fall in
// the next fraction of a second, and no further. If the track changes we only
// have a few hundred milliseconds of already-booked notes to fade out.
//
// In Node (no sound card) none of this runs — see isAudioRunning().
// =============================================================================

import { getAudioContext, getMusicOutput, getNoiseBuffer, isAudioRunning } from './audio.js';
import { TRACKS as BASE_TRACKS } from './music-tracks.js';
import { METAL_TRACKS } from './music-metal.js';

// The heavy tracks replace the old night and boss songs and add the title options.
const TRACKS = { ...BASE_TRACKS, ...METAL_TRACKS };

const LOOKAHEAD_SECONDS = 0.3;
const STEPS_PER_BAR = 16;
const FADE_SECONDS = 0.25;
// How much faster a song gets at full tension. 0.22 = 22% faster.
const MAX_TEMPO_BOOST = 0.22;
const DUCKED_LEVEL = 0.3;

let current = null; // { track, bus, step, nextTime, finished }
let smoothIntensity = 0;

const SEMITONES = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export function noteToFrequency(name) {
  const match = /^([a-g])(#|b)?(\d)$/.exec(name);
  if (!match) return null;
  const midi = 12 * (Number(match[3]) + 1) + SEMITONES[match[1]] + (match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0);
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// -----------------------------------------------------------------------------
// VOICES — what each kind of layer sounds like. Each takes the booked time.
// -----------------------------------------------------------------------------
const VOICES = {
  // `cutoff` is a low-pass filter: sound above that pitch (in Hz) is cut away.
  // Raw sawtooth and square waves are packed with piercing high overtones, and
  // that buzz is what made the music feel itchy. Cutting it keeps the weight and
  // drops the sting. Lower cutoff = rounder and calmer.
  bass: { shape: 'triangle', volume: 0.30, release: 0.9, cutoff: 700 },
  lead: { shape: 'square', volume: 0.08, release: 1.0, cutoff: 1500 },
  arp: { shape: 'square', volume: 0.045, release: 0.8, cutoff: 1400 },
  // A distorted-guitar-ish sawtooth. Short release so fast chugging stays tight.
  riff: { shape: 'sawtooth', volume: 0.07, release: 0.7, cutoff: 1100 },
  // A pure sine sub-bass: you feel it more than hear it, and it has no bite at all.
  sub: { shape: 'sine', volume: 0.26, release: 0.95, cutoff: 220 },
  // Palm-muted low guitar chug. Short, heavy, and filtered hard below the "itchy" zone.
  chug: { shape: 'sawtooth', volume: 0.10, release: 0.5, cutoff: 800 },
  // Bouncy arcade bass: a saw cut down to the low mids so it bounces without buzzing.
  bounce: { shape: 'sawtooth', volume: 0.12, release: 0.55, cutoff: 600 },
  // Chiptune lead: a short, plucky square, kept under 1.5 kHz so it is cheerful, not piercing.
  chip: { shape: 'square', volume: 0.065, release: 0.65, cutoff: 1400 },
  // Dark synth-brass for the big payoff melody.
  horn: { shape: 'sawtooth', volume: 0.06, release: 1.0, cutoff: 900 },
};

// A master "brightness" knob. 1 = as written above, 0.5 = much rounder and darker,
// 1.5 = brighter. Multiplies every instrument's cutoff. Exists so the tone can be
// tuned by ear on the audition page, then baked in as the new default.
let brightness = 1;
export function setMusicBrightness(value) { brightness = Math.min(2, Math.max(0.3, value)); }
export function getMusicBrightness() { return brightness; }

function playPitched(bus, voice, frequency, start, seconds, volumeScale = 1, shapeOverride = null, detuneCents = 0) {
  const context = getAudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = shapeOverride || voice.shape;
  oscillator.frequency.setValueAtTime(frequency, start);
  // Detuning is how two copies of one note become a thick, "wide" industrial chug.
  if (detuneCents && oscillator.detune) oscillator.detune.setValueAtTime(detuneCents, start);
  const peak = voice.volume * volumeScale;
  // Quick attack then fade: a note that starts instantly clicks.
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peak, start + 0.008);
  gain.gain.setValueAtTime(peak, start + seconds * 0.6);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds * voice.release);
  // oscillator -> low-pass filter -> volume -> speakers
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime((voice.cutoff || 20000) * brightness, start);
  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(bus);
  oscillator.start(start);
  oscillator.stop(start + seconds * voice.release + 0.03);
}

// A falling sine "thump": the body of toms and the deep impact booms.
function playThump(bus, start, fromHz, toHz, volume, seconds) {
  const context = getAudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(fromHz, start);
  oscillator.frequency.exponentialRampToValueAtTime(toHz, start + seconds * 0.8);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain);
  gain.connect(bus);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.03);
}

// Drums are static through a filter (hats, snare) or a falling pitch (kick).
function playDrum(bus, kind, start) {
  const context = getAudioContext();
  if (kind === 'k') {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(150, start);
    oscillator.frequency.exponentialRampToValueAtTime(40, start + 0.12);
    gain.gain.setValueAtTime(0.5, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    oscillator.connect(gain);
    gain.connect(bus);
    oscillator.start(start);
    oscillator.stop(start + 0.2);
    return;
  }
  // t = low tom, i = big impact boom, x = industrial hit (dull metal clank + thump).
  // All low-passed: weight, not sizzle.
  if (kind === 't') { playThump(bus, start, 150, 70, 0.3, 0.22); return; }
  if (kind === 'i') { playThump(bus, start, 85, 28, 0.42, 0.75); }
  if (kind === 'x') { playThump(bus, start, 95, 45, 0.3, 0.2); }
  const noiseBuffer = getNoiseBuffer();
  if (!noiseBuffer) return;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  const settingsByKind = {
    s: { type: 'bandpass', frequency: 1600, volume: 0.24, seconds: 0.11 },
    c: { type: 'bandpass', frequency: 4200, volume: 0.07, seconds: 0.5 },
    h: { type: 'bandpass', frequency: 5200, volume: 0.05, seconds: 0.03 },
    o: { type: 'bandpass', frequency: 4600, volume: 0.06, seconds: 0.14 },
    x: { type: 'lowpass', frequency: 1500, volume: 0.2, seconds: 0.2 },
    i: { type: 'lowpass', frequency: 700, volume: 0.22, seconds: 0.8 },
  };
  const drum = settingsByKind[kind];
  if (!drum) return;
  source.buffer = noiseBuffer;
  filter.type = drum.type;
  filter.frequency.setValueAtTime(drum.frequency, start);
  gain.gain.setValueAtTime(drum.volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + drum.seconds);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(bus);
  source.start(start, Math.random() * 0.5);
  source.stop(start + drum.seconds + 0.02);
}

// How many steps a note lasts: itself plus any '-' holds right after it.
function holdLength(tokens, index) {
  let length = 1;
  while (tokens[index + length] === '-') length++;
  return length;
}

function scheduleStep(bus, drumBus, track, stepIndex, stepSeconds, intensity, danger) {
  const bar = Math.floor(stepIndex / STEPS_PER_BAR);
  const stepInBar = stepIndex % STEPS_PER_BAR;
  const start = current.nextTime;

  for (const layer of track.layers) {
    if (layer.danger && !danger) continue;
    if (layer.minIntensity > intensity) continue;
    const barText = layer.pattern[bar % layer.pattern.length];
    const tokens = barText.split(' ');
    const token = tokens[stepInBar];
    if (!token || token === '.' || token === '-') continue;

    if (layer.voice === 'drums') {
      // Sidechain-style ducking: every kick briefly dips the pitched layers so the
      // kick punches through instead of everything piling up (also saves headroom).
      if (token === 'k' && track.duck) {
        current.duck.gain.setValueAtTime(1 - track.duck, start);
        current.duck.gain.linearRampToValueAtTime(1, start + 0.12);
      }
      playDrum(drumBus, token, start);
      continue;
    }
    const frequency = noteToFrequency(token);
    if (!frequency) continue;
    const voice = VOICES[layer.voice];
    const seconds = holdLength(tokens, stepInBar) * stepSeconds * (layer.voice === 'arp' ? 0.9 : 0.95);
    const octaveMultiplier = layer.octaveUp ? 2 : 1;
    const scale = layer.octaveUp ? 0.5 : 1;
    const shape = layer.heavy ? 'sawtooth' : null;
    if (layer.detune) {
      // Two slightly out-of-tune copies; each is quieter so the pair isn't louder.
      playPitched(bus, voice, frequency * octaveMultiplier, start, seconds, scale * 0.65, shape, -layer.detune);
      playPitched(bus, voice, frequency * octaveMultiplier, start, seconds, scale * 0.65, shape, layer.detune);
    } else {
      playPitched(bus, voice, frequency * octaveMultiplier, start, seconds, scale, shape);
    }
    // A power chord is the note plus the note a fifth above it.
    if (layer.fifth) playPitched(bus, voice, frequency * octaveMultiplier * 1.5, start, seconds, scale * 0.8, null);
  }
}

// -----------------------------------------------------------------------------
// CHANGING SONG
// -----------------------------------------------------------------------------
function fadeOutAndRemove(old) {
  const context = getAudioContext();
  old.bus.gain.setTargetAtTime(0, context.currentTime, FADE_SECONDS / 3);
  // Disconnect after the fade so a silent bus doesn't hang around forever.
  setTimeout(() => { try { old.bus.disconnect(); } catch (error) { /* already gone */ } }, (FADE_SECONDS + 0.8) * 1000);
}

function startTrack(trackId) {
  const context = getAudioContext();
  const track = TRACKS[trackId];
  if (!track) return;
  const bus = context.createGain();
  bus.gain.setValueAtTime(0.0001, context.currentTime);
  bus.gain.setTargetAtTime(1, context.currentTime, FADE_SECONDS / 3);
  bus.connect(getMusicOutput());
  // Signal path: pitched layers -> duck -> compressor -> bus; drums skip the duck.
  // The compressor is a safety net: it squashes peaks so many layers can't clip.
  const duck = context.createGain();
  let mix = bus;
  if (context.createDynamicsCompressor) {
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -16; compressor.knee.value = 14; compressor.ratio.value = 4;
    compressor.attack.value = 0.004; compressor.release.value = 0.18;
    compressor.connect(bus);
    mix = compressor;
  }
  duck.connect(mix);
  current = { id: trackId, track, bus, duck, mix, step: 0, nextTime: context.currentTime + 0.06, finished: false };
}

export function getCurrentTrackId() {
  return current ? current.id : null;
}

// -----------------------------------------------------------------------------
// THE ONCE-PER-FRAME CALL
//   mood = { trackId (or null for silence), intensity 0..1, danger, ducked }
// -----------------------------------------------------------------------------
export function updateMusic(deltaSeconds, mood) {
  if (!isAudioRunning()) return;
  const context = getAudioContext();

  // Ease the tension dial so layers fade in rather than snapping.
  smoothIntensity += (mood.intensity - smoothIntensity) * Math.min(1, deltaSeconds * 1.5);

  const wanted = mood.trackId;
  if ((current ? current.id : null) !== wanted) {
    if (current) fadeOutAndRemove(current);
    current = null;
    if (wanted) {
      // A new song starts from its own tension, not the previous one's.
      smoothIntensity = mood.intensity;
      startTrack(wanted);
    }
  }
  if (!current) return;

  const level = mood.ducked ? DUCKED_LEVEL : 1;
  current.bus.gain.setTargetAtTime(level, context.currentTime, 0.08);
  if (current.finished) return;

  const { track } = current;
  const totalSteps = track.bars * STEPS_PER_BAR;
  const bpm = track.bpm * (1 + MAX_TEMPO_BOOST * smoothIntensity);
  const stepSeconds = 60 / bpm / 4;

  // If the tab was hidden or the game hitched, don't rush to catch up.
  if (current.nextTime < context.currentTime - 0.1) current.nextTime = context.currentTime + 0.05;

  while (current.nextTime < context.currentTime + LOOKAHEAD_SECONDS) {
    if (current.step >= totalSteps) {
      if (!track.loop) { current.finished = true; return; }
      current.step = 0;
    }
    scheduleStep(current.duck, current.mix, track, current.step, stepSeconds, smoothIntensity, mood.danger);
    current.step++;
    current.nextTime += stepSeconds;
  }
}

export function stopMusic() {
  if (current && getAudioContext()) fadeOutAndRemove(current);
  current = null;
}
