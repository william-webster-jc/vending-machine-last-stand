// =============================================================================
// features/music.js — decides WHICH music plays, and fires the event sounds.
//
// The actual synthesis lives in music-engine.js; the songs are data in
// music-tracks.js. This file is the "director": every frame it looks at the
// game (title? night? boss? how much time is left? how damaged is the wall?)
// and tells the engine what mood to be in.
//
// Browsers stay silent until the first key or click; input.js wakes the audio
// then, and the music starts on the very next frame.
// =============================================================================

import { GAME_STATE } from '../world.js';
import { CONFIG } from '../config.js';
import { settings } from '../settings.js';
import { setMusicVolume } from '../audio.js';
import { updateMusic } from '../music-engine.js';
import { TITLE_OPTION_IDS, TITLE_OPTION_NAMES } from '../music-metal.js';
import { playBossRoar, playBossDefeated, playLowWallAlarm, playPackLost } from '../sfx.js';

// The scene the music last chose, kept so screens that have no music of their
// own (a perk draft, the dev panel) simply carry on with whatever was playing.
let lastTrackId = null;
let wasInDanger = false;
let wasBossTheme = false;
let secondsSinceAlarm = 0;

function chooseMood(world) {
  const cfg = CONFIG.features.music;
  const progress = Math.min(1, world.elapsedSeconds / CONFIG.night.durationSeconds);
  const wallFraction = world.barricade ? world.barricade.health / Math.max(1, world.barricade.maxHealth) : 1;
  const danger = !world.barricade.isBroken && wallFraction <= cfg.dangerWallFraction;
  const bossHere = Boolean(world.boss) && !world.bossDefeated;

  // Tension climbs with the clock; a damaged wall adds a jolt on top.
  let intensity = cfg.startIntensity + (1 - cfg.startIntensity) * Math.pow(progress, 1.3);
  if (danger) intensity = Math.min(1, intensity + cfg.dangerIntensityBoost);

  switch (world.state) {
    case GAME_STATE.TITLE:
    case GAME_STATE.INSTRUCTIONS:
      return { trackId: getTitleTrackId(), intensity: 0, danger: false, ducked: false };
    case GAME_STATE.OPTIONS:
      if (world.optionsCameFrom === GAME_STATE.PAUSED) {
        return { trackId: bossHere ? 'boss' : 'night', intensity, danger, ducked: true };
      }
      return { trackId: getTitleTrackId(), intensity: 0, danger: false, ducked: false };
    case GAME_STATE.PLAYING:
      return { trackId: bossHere ? 'boss' : 'night', intensity: bossHere ? 0.7 : intensity, danger, ducked: false };
    case GAME_STATE.PAUSED:
      return { trackId: bossHere ? 'boss' : 'night', intensity, danger, ducked: true };
    case GAME_STATE.NIGHT_SURVIVED:
      return { trackId: 'sunrise', intensity: 0, danger: false, ducked: false };
    case GAME_STATE.SHOP:
      return { trackId: 'shop', intensity: 0, danger: false, ducked: false };
    case GAME_STATE.GAME_OVER:
      return { trackId: null, intensity: 0, danger: false, ducked: false };
    default:
      return null; // feature screens and the dev panel: keep what's playing
  }
}

// Which of the four title songs is playing. Stored in the feature's config so it
// can be changed from the options screen; the winner becomes the default here.
function getTitleTrackId() {
  const wanted = CONFIG.features.music.titleTrack;
  return TITLE_OPTION_IDS.includes(wanted) ? wanted : 'title-doom';
}

function stepSettingByTenth(current, direction) {
  return Math.min(1, Math.max(0, Math.round((current + direction * 0.1) * 10) / 10));
}

export default {
  id: 'music',
  config: {
    enabled: true,
    // Wall health fraction at or below which the siren layer + alarm kick in.
    dangerWallFraction: 0.3,
    // How tense a fresh night starts (0 = just a bass line, 1 = everything).
    startIntensity: 0.3,
    // Which title song plays: 'title-doom' (default) or 'title-a' .. 'title-d'.
    titleTrack: 'title-doom',
    // Extra tension added while the wall is nearly gone.
    dangerIntensityBoost: 0.35,
    // Seconds between low-wall alarm pips.
    alarmRepeatSeconds: 5,
  },

  onBoot() {
    lastTrackId = null;
    wasInDanger = false;
    wasBossTheme = false;
  },

  onFrame(world, deltaSeconds) {
    const mood = chooseMood(world);
    if (mood) {
      lastTrackId = mood.trackId;
      updateMusic(deltaSeconds, mood);
    } else {
      updateMusic(deltaSeconds, { trackId: lastTrackId, intensity: 0.3, danger: false, ducked: true });
    }

    // Event sounds that are about *state*, not a single hook moment.
    const playing = world.state === GAME_STATE.PLAYING;
    const inDanger = playing && mood && mood.danger;
    secondsSinceAlarm += deltaSeconds;
    if (inDanger && (!wasInDanger || secondsSinceAlarm >= CONFIG.features.music.alarmRepeatSeconds)) {
      playLowWallAlarm();
      secondsSinceAlarm = 0;
    }
    wasInDanger = Boolean(inDanger);

    const bossTheme = playing && mood && mood.trackId === 'boss';
    if (bossTheme && !wasBossTheme) playBossRoar();
    wasBossTheme = Boolean(bossTheme);
  },

  onBossDefeated() { playBossDefeated(); },
  onPackLost() { playPackLost(); },

  optionsItems() {
    return [{
      id: 'titleTheme',
      label: 'TITLE THEME',
      blurb: 'PICK THE TITLE SCREEN SONG. DOOM-STYLE, A STOMP, B HELLMARCH, C BLAST, D BOX ART HERO.',
      getValue: () => TITLE_OPTION_NAMES[getTitleTrackId()],
      onChange: (direction) => {
        const index = TITLE_OPTION_IDS.indexOf(getTitleTrackId());
        const next = (index + direction + TITLE_OPTION_IDS.length) % TITLE_OPTION_IDS.length;
        CONFIG.features.music.titleTrack = TITLE_OPTION_IDS[next];
      },
    }, {
      id: 'musicVolume',
      label: 'MUSIC VOLUME',
      blurb: 'MUSIC LEVEL. THE MAIN VOLUME STILL APPLIES TO EVERYTHING.',
      getValue: () => '|'.repeat(Math.round(settings.musicVolume * 10)) + '.'.repeat(10 - Math.round(settings.musicVolume * 10)),
      onChange: (direction) => setMusicVolume(stepSettingByTenth(settings.musicVolume, direction)),
    }];
  },
};
