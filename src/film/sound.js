// Sound effects and narration.
import { t } from '../language.js';
import { createSound } from '../audio.js';
import { NARRATION_URL } from '../assets.js';
import { $, clamp } from '../utils.js';
import { state } from '../state.js';
import { FILM_LENGTH, NARRATION_CUES } from '../content/film.js';
import {
  connectStoryVoice,
  isStoryVoiceBusy,
  isStoryVoiceLoading,
  storyVoiceStatus,
  updateStoryVoice,
} from '../story-voice.js';
import { loadRecording } from '../recording.js';
import { filmFreeLook, filmTime } from './film.js';

export let soundOn = false;

const SOUND_IS_ON = t('Ses açık', 'Sound is on');

export const listenLabel = () => (soundOn ? t('Sesi kapat', 'Turn sound off') : t('Dinle', 'Listen'));

/** The animation of an earthquake waits for its narrator: before the first word and after the last one. */
export const isStoryAboutToSpeak = () => soundOn && isStoryVoiceLoading();

export const isStorySpeaking = () => soundOn && isStoryVoiceBusy();

const FULL_SHAKING = 1.5; // the shaking at which the sound is at its loudest

let sound = null;

let lastSoundUpdate = 0;

/** The thud belongs to the first strong wave, once for each shaking. */
let thudReady = true;

export function setSound(on) {
  soundOn = on;
  // An iPhone on silent mutes a page unless it says that it plays media. The visitor turned this sound on.
  if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'auto';
  $('toggle-sound').setAttribute('aria-checked', on);
  $('film-sound').setAttribute('aria-pressed', on);
  $('film-sound').lastElementChild.textContent = on ? SOUND_IS_ON : t('Sesi aç', 'Turn sound on');
  const listenButton = document.querySelector('[data-listen]');
  if (listenButton) listenButton.firstChild.textContent = listenLabel();
  if (on && !sound) {
    const Context = self.AudioContext || self.webkitAudioContext;
    if (!Context) return;
    const context = new Context(),
      gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(context.destination);
    sound = { context, gain, mixer: createSound(context, gain) };
    connectStoryVoice(context, gain);
  }
  if (!sound) return;
  const context = sound.context;
  if (on) {
    context.resume();
    // On a card its own voice comes first, the film loads when it starts.
    if (state.mode === 'film') loadNarration();
  }
  sound.gain.gain.setTargetAtTime(on ? 0.9 : 0, context.currentTime, 0.25);
  if (!on)
    setTimeout(() => {
      if (!soundOn) context.suspend();
    }, 1200);
}

/** For a click that starts something with a narrator. Browsers allow sound only then. */
export function turnSoundOn() {
  if (!soundOn && !state.soundDeclined) setSound(true);
}

// iPhones stop the sound after a call or while locked, the next click brings it back.
document.addEventListener('click', () => {
  if (soundOn && sound && sound.context.state !== 'running') sound.context.resume();
});

let narration = null;

let narrationPlaying = null;

/** Resolves when the voice of the film is there, or when it is clear that it will not come. */
export function loadNarration() {
  if (!sound) return Promise.resolve();
  if (!narration || narration.status === 'failed') narration = loadRecording(sound.context, NARRATION_URL);
  return narration.done;
}

const STATUS_TEXT = {
  loading: t('Ses yükleniyor', 'Loading the voice'),
  failed: t('Ses yüklenemedi', 'No voice available'),
};

/** Says on the sound buttons when a voice is still on its way or did not arrive. */
function updateSoundLabels() {
  const set = (element, text) => {
    if (element && element.textContent !== text) element.textContent = text;
  };
  if (state.mode === 'film') set($('film-sound').lastElementChild, STATUS_TEXT[narration?.status] ?? SOUND_IS_ON);
  if (state.mode === 'earthquake')
    set(document.querySelector('[data-listen]')?.firstChild, STATUS_TEXT[storyVoiceStatus()] ?? listenLabel());
}

function stopNarration() {
  if (!narrationPlaying) return;
  const { source, gain } = narrationPlaying,
    now = sound.context.currentTime;
  gain.gain.setTargetAtTime(0, now, 0.04);
  source.stop(now + 0.25);
  narrationPlaying = null;
}

function updateNarration() {
  if (!sound || !narration?.buffer) return 0;
  const index =
    soundOn && state.mode === 'film' && !(state.paused && filmTime < FILM_LENGTH) && !filmFreeLook
      ? NARRATION_CUES.findIndex(
          (cue) =>
            filmTime >= cue[0] &&
            filmTime < cue[0] + cue[2] + (cue === NARRATION_CUES[NARRATION_CUES.length - 1] ? 9 : 0),
        )
      : -1;
  if (index < 0) {
    stopNarration();
    return 0;
  }
  const cue = NARRATION_CUES[index],
    context = sound.context,
    elapsed =
      narrationPlaying && narrationPlaying.index === index ? context.currentTime - narrationPlaying.startedAt : 0;
  if (
    narrationPlaying &&
    narrationPlaying.index === index &&
    (filmTime >= FILM_LENGTH || Math.abs(elapsed - (filmTime - cue[0])) < 0.7)
  )
    return elapsed < cue[2] ? 1 : 0;
  if (filmTime >= FILM_LENGTH) return 0;
  stopNarration();
  const offset = filmTime - cue[0];
  if (cue[2] - offset < 0.3) return 0;
  const source = context.createBufferSource(),
    gain = context.createGain();
  source.buffer = narration.buffer;
  gain.gain.setValueAtTime(0, context.currentTime);
  gain.gain.linearRampToValueAtTime(1, context.currentTime + (offset > 0.2 ? 0.12 : 0.02));
  source.connect(gain).connect(sound.gain);
  source.start(0, cue[1] + offset, cue[2] - offset);
  narrationPlaying = { index, startedAt: context.currentTime - offset, source, gain };
  return 1;
}

document.addEventListener('visibilitychange', () => {
  if (sound && soundOn) document.hidden ? sound.context.suspend() : sound.context.resume();
});

/** Called for every frame: the ground motion at the point in view, see shaking.js, and what else is going on. */
export function updateSound({ tremor, shaking, peak, size, rupturing, quiet }) {
  const running = !state.paused && !state.scrubbing;
  if (running) {
    if (shaking / FULL_SHAKING > 0.04) {
      if (thudReady && !quiet && sound && soundOn) sound.mixer.hit(clamp(peak / FULL_SHAKING), size);
      thudReady = false;
    } else if (shaking / FULL_SHAKING <= 0.012) thudReady = true;
  }
  if (!sound || !soundOn) return;
  const now = performance.now();
  if (now - lastSoundUpdate < 45) return;
  lastSoundUpdate = now;
  updateSoundLabels();
  const narrating = updateNarration() || updateStoryVoice(state.mode === 'earthquake', state.storyStep);
  sound.mixer.update({
    tremor: running ? clamp(tremor / FULL_SHAKING) : 0,
    shaking: running ? clamp(shaking / FULL_SHAKING) : 0,
    size,
    rupturing: rupturing && !state.paused ? 1 : 0,
    quiet: quiet && !state.paused ? 1 : 0,
    speaking: narrating,
    volume: state.mode === 'film' && filmTime >= FILM_LENGTH ? 0.5 : 1,
  });
}

export const narrationInfo = () => ({
  cue: narrationPlaying?.index,
  duration: narration?.buffer?.duration,
  status: narration?.status,
  soundOn,
  context: sound?.context.state,
});
