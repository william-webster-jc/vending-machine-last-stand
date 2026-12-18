// tools/audio-smoke.mjs — runs the music + SFX code against a FAKE audio
// device (Node has no sound card) to prove it schedules sensibly and never
// throws. It cannot tell you whether it SOUNDS good; only a human ear can.
//   node tools/audio-smoke.mjs
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => import(pathToFileURL(resolve(root, p)).href);
let failures = 0;
const check = (cond, msg) => { if (!cond) { failures++; console.error('FAIL  ' + msg); } else console.log('ok    ' + msg); };

// ---- fake Web Audio ----
const log = { oscillators: [], noises: 0 };
const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
const node = (extra = {}) => ({ connect() {}, disconnect() {}, start() {}, stop() {}, ...extra });
class FakeContext {
  constructor() { this.currentTime = 1; this.sampleRate = 8000; this.state = 'running'; this.destination = node(); }
  createGain() { return node({ gain: param() }); }
  createOscillator() { const o = node({ frequency: param(), detune: param(), type: 'square' }); o.start = (t) => log.oscillators.push({ t, type: o.type }); return o; }
  createBufferSource() { const s = node({ playbackRate: { value: 1 }, buffer: null }); s.start = () => { log.noises++; }; return s; }
  createDynamicsCompressor() { return node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }); }
  createBiquadFilter() { return node({ frequency: param(), type: 'lowpass' }); }
  createBuffer(c, len) { return { getChannelData: () => new Float32Array(len) }; }
  resume() {}
}

// Node-safe before any window exists:
const audio = await load('src/audio.js');
audio.wakeAudio();
check(audio.getAudioContext() === null, 'no window: wakeAudio is a silent no-op');
const sfx = await load('src/sfx.js');
sfx.listSfxNames().forEach((n) => sfx.playSfx(n, 3));
check(true, 'SFX are silent no-ops without audio');
const engine = await load('src/music-engine.js');
engine.updateMusic(0.016, { trackId: 'night', intensity: 1, danger: false, ducked: false });
check(engine.getCurrentTrackId() === null, 'music engine idle without audio');

// ---- song data sanity ----
const { TRACKS: BASE_TRACKS } = await load('src/music-tracks.js');
const { METAL_TRACKS } = await load('src/music-metal.js');
const TRACKS = { ...BASE_TRACKS, ...METAL_TRACKS };
let badSteps = 0;
for (const track of Object.values(TRACKS)) {
  for (const layer of track.layers) {
    layer.pattern.forEach((bar, i) => {
      const tokens = bar.split(' ');
      if (tokens.length !== 16) { badSteps++; console.error(`  ${track.id}/${layer.name} bar ${i}: ${tokens.length} steps`); }
      for (const t of tokens) {
        const valid = t === '.' || t === '-' || (layer.voice === 'drums' ? /^[kshocxit]$/.test(t) : engine.noteToFrequency(t) !== null);
        if (!valid) { badSteps++; console.error(`  ${track.id}/${layer.name} bad token "${t}"`); }
      }
    });
  }
}
check(badSteps === 0, 'every bar has 16 valid steps');
check(Boolean(TRACKS['title-doom']) && TRACKS['title-doom'].bars === 16 && TRACKS['title-doom'].layers.every((l) => l.pattern.length === 16), 'title-doom is 16 bars on every layer');

// ---- run the engine on the fake device ----
globalThis.window = { AudioContext: FakeContext };
audio.wakeAudio();
const ctx = audio.getAudioContext();
check(ctx instanceof FakeContext, 'wakeAudio builds a context when a window exists');
function run(seconds, mood) {
  log.oscillators.length = 0; log.noises = 0;
  for (let t = 0; t < seconds; t += 1 / 60) { ctx.currentTime += 1 / 60; engine.updateMusic(1 / 60, mood); }
  return { notes: log.oscillators.length, noises: log.noises };
}
const calm = run(8, { trackId: 'night', intensity: 0.05, danger: false, ducked: false });
const tense = run(8, { trackId: 'night', intensity: 1, danger: false, ducked: false });
const danger = run(8, { trackId: 'night', intensity: 1, danger: true, ducked: false });
check(calm.notes > 0, `calm night schedules notes (${calm.notes})`);
check(tense.notes + tense.noises > calm.notes + calm.noises, `tense night is busier (${tense.notes + tense.noises} vs ${calm.notes + calm.noises})`);
check(danger.notes > tense.notes, 'danger adds the siren layer');
for (const id of Object.keys(TRACKS)) {
  const r = run(10, { trackId: id, intensity: 0.5, danger: false, ducked: false });
  check(r.notes + r.noises > 0 && engine.getCurrentTrackId() === id, `track "${id}" plays`);
}
run(20, { trackId: 'sunrise', intensity: 0, danger: false, ducked: false });
const later = run(5, { trackId: 'sunrise', intensity: 0, danger: false, ducked: false });
check(later.notes === 0 && later.noises === 0, 'sunrise jingle plays once and then stops');
engine.updateMusic(0.016, { trackId: null, intensity: 0, danger: false, ducked: false });
check(engine.getCurrentTrackId() === null, 'null track silences music');
sfx.listSfxNames().forEach((n) => sfx.playSfx(n, 3));
check(true, 'all SFX run on the fake device');
audio.setMusicVolume(0.34);
check((await load('src/settings.js')).settings.musicVolume === 0.3, 'music volume steps in tenths');

process.exit(failures ? 1 : 0);
