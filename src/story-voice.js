// Reads the story of an earthquake aloud. Each step starts with the part of the animation it tells.
import { storyVoiceUrl } from './assets.js';
import { loadRecording } from './recording.js';
import { state } from './state.js';
import { EARTHQUAKES } from './content/earthquakes.js';

const KEPT_RECORDINGS = 3;
const LONGEST_WAIT = 12_000; // ms, afterwards the animation starts and the voice joins when it arrives

/** Earthquake id → recording, see loadRecording. */
const recordings = new Map();

let output = null; // { context, gain }
let playing = null; // { step, offset, startedAt, source, gain }, no source while paused
let waiting = []; // steps still to be read
let lastStep = -1;

const selected = () => EARTHQUAKES[state.selected];

export const connectStoryVoice = (context, gain) => (output = { context, gain });

export function loadStoryVoice(id) {
  if (!output || !EARTHQUAKES.find((quake) => quake.id === id).voice) return;
  if (recordings.has(id) && recordings.get(id).status !== 'failed') return;
  recordings.set(id, loadRecording(output.context, storyVoiceUrl(id)));
  for (const other of recordings.keys()) {
    if (recordings.size <= KEPT_RECORDINGS) break;
    if (other !== id && other !== selected().id) recordings.delete(other);
  }
}

export const storyVoiceStatus = () => recordings.get(selected().id)?.status;

/** The animation waits for the voice, but not forever. */
export const isStoryVoiceLoading = () => {
  const recording = recordings.get(selected().id);
  return recording?.status === 'loading' && performance.now() - recording.startedAt < LONGEST_WAIT;
};

export const isStoryVoiceBusy = () => !!playing || waiting.length > 0;

function silence() {
  if (!playing?.source) return;
  const { source, gain } = playing,
    now = output.context.currentTime;
  playing.offset = now - playing.startedAt;
  gain.gain.setTargetAtTime(0, now, 0.03);
  source.stop(now + 0.2);
  playing.source = null;
}

export function restartStoryVoice() {
  silence();
  playing = null;
  waiting = [];
  lastStep = -1;
}

function speak(recording, [start, duration]) {
  const { context, gain: destination } = output,
    source = context.createBufferSource(),
    gain = context.createGain();
  source.buffer = recording;
  gain.gain.setValueAtTime(0, context.currentTime);
  gain.gain.linearRampToValueAtTime(1, context.currentTime + (playing.offset ? 0.1 : 0.02));
  source.connect(gain).connect(destination);
  source.start(0, start + playing.offset, duration - playing.offset);
  Object.assign(playing, { source, gain, startedAt: context.currentTime - playing.offset });
}

/** Follows the animation, called several times a second. Returns 1 while the narrator speaks. */
export function updateStoryVoice(active, step) {
  if (!active) {
    restartStoryVoice();
    return 0;
  }
  if (state.scrubbing) {
    restartStoryVoice();
    lastStep = step;
    return 0;
  }
  for (; lastStep < step; lastStep++) waiting.push(lastStep + 1);
  const recording = recordings.get(selected().id);
  if (recording?.status === 'loading') {
    // A voice that comes late starts with the step on the screen.
    waiting = waiting.slice(-1);
    return 0;
  }
  if (!recording?.buffer) {
    waiting = [];
    return 0;
  }
  if (state.paused) {
    silence();
    return 0;
  }
  if (playing?.source && output.context.currentTime - playing.startedAt >= selected().voice[playing.step][1])
    playing = null;
  if (!playing && waiting.length) playing = { step: waiting.shift(), offset: 0 };
  if (!playing) return 0;
  if (!playing.source) speak(recording.buffer, selected().voice[playing.step]);
  return 1;
}

export const storyVoiceInfo = () => ({
  playing: playing?.source ? playing.step : null,
  waiting: [...waiting],
  loading: isStoryVoiceLoading(),
});
