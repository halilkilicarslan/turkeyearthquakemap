// Sound effects and narration.
import { createSound } from '../audio.js';
import { NARRATION_URL } from '../assets.js';
import { $, clamp } from '../utils.js';
import { state } from '../state.js';
import { FILM_LENGTH, NARRATION_CUES } from '../content/film.js';
import { filmFreeLook, filmTime } from './film.js';

export let soundOn = false;

let sound = null;

let lastSoundUpdate = 0;

let lastShaking = 0;

export function setSound(a) {
  soundOn = a;
  $('b-ses').setAttribute('aria-checked', a);
  $('f-ses').setAttribute('aria-pressed', a);
  $('f-ses').lastElementChild.textContent = a ? 'Ses açık' : 'Sesi aç';
  if (a && !sound) {
    const K = self.AudioContext || self.webkitAudioContext;
    if (!K) return;
    const c = new K(),
      g = c.createGain();
    g.gain.value = 0;
    g.connect(c.destination);
    sound = { c, g, m: createSound(c, g) };
  }
  if (!sound) return;
  const c = sound.c;
  if (a) {
    c.resume();
    loadNarration();
  }
  sound.g.gain.setTargetAtTime(a ? 0.9 : 0, c.currentTime, 0.25);
  if (!a)
    setTimeout(() => {
      if (!soundOn) c.suspend();
    }, 1200);
}

let narrationBuffer = null;

let narrationPlaying = null;

let narrationRequest = null;

export const loadNarration = () =>
  narrationRequest ||
  (narrationRequest = fetch(NARRATION_URL)
    .then((q) => q.arrayBuffer())
    .then((q) => sound.c.decodeAudioData(q))
    .then((b) => {
      narrationBuffer = b;
    })
    .catch(() => {
      narrationRequest = null;
    }));

function stopNarration() {
  if (!narrationPlaying) return;
  const { n, g } = narrationPlaying,
    t = sound.c.currentTime;
  g.gain.setTargetAtTime(0, t, 0.04);
  n.stop(t + 0.25);
  narrationPlaying = null;
}

function updateNarration() {
  if (!sound || !narrationBuffer) return 0;
  const i =
    soundOn && state.mode === 'film' && !(state.paused && filmTime < FILM_LENGTH) && !filmFreeLook
      ? NARRATION_CUES.findIndex(
          (a) => filmTime >= a[0] && filmTime < a[0] + a[2] + (a === NARRATION_CUES[NARRATION_CUES.length - 1] ? 9 : 0),
        )
      : -1;
  if (i < 0) {
    stopNarration();
    return 0;
  }
  const a = NARRATION_CUES[i],
    c = sound.c,
    k = narrationPlaying && narrationPlaying.i === i ? c.currentTime - narrationPlaying.t : 0;
  if (
    narrationPlaying &&
    narrationPlaying.i === i &&
    (filmTime >= FILM_LENGTH || Math.abs(k - (filmTime - a[0])) < 0.7)
  )
    return k < a[2] ? 1 : 0;
  if (filmTime >= FILM_LENGTH) return 0;
  stopNarration();
  const o = filmTime - a[0];
  if (a[2] - o < 0.3) return 0;
  const n = c.createBufferSource(),
    g = c.createGain();
  n.buffer = narrationBuffer;
  g.gain.setValueAtTime(0, c.currentTime);
  g.gain.linearRampToValueAtTime(1, c.currentTime + (o > 0.2 ? 0.12 : 0.02));
  n.connect(g).connect(sound.g);
  n.start(0, a[1] + o, a[2] - o);
  narrationPlaying = { i, t: c.currentTime - o, n, g };
  return 1;
}

document.addEventListener('visibilitychange', () => {
  if (sound && soundOn) document.hidden ? sound.c.suspend() : sound.c.resume();
});

export function updateSound(g, y, sus) {
  if (!sound || !soundOn) {
    lastShaking = g;
    return;
  }
  g = state.paused || state.scrubbing ? 0 : clamp(g);
  if (g > 0.04 && lastShaking <= 0.012 && !sus) sound.m.vur(clamp(0.45 + g));
  lastShaking = g;
  const n = performance.now();
  if (n - lastSoundUpdate < 45) return;
  lastSoundUpdate = n;
  const k = updateNarration();
  sound.m.durum({
    sars: g * (1 - 0.45 * k),
    yir: y && !state.paused ? 1 - 0.6 * k : 0,
    sus: sus && !state.paused ? 1 : 0,
    ac: (state.mode === 'film' && filmTime >= FILM_LENGTH ? 0.5 : 1) * (1 - 0.55 * k),
  });
}

export const narrationInfo = () => ({
  cue: narrationPlaying?.i,
  duration: narrationBuffer?.duration,
  soundOn,
  context: sound?.c.state,
});
