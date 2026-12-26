// The film: one camera, five minutes, cut to the narration. Everything depends on filmTime only, so it can be scrubbed.
import { t } from '../language.js';
import * as THREE from 'three';
import {
  $,
  onPlainClick,
  clamp,
  easeInOut,
  escapeHtml,
  formatNumber,
  isPhone,
  reducedMotion,
  smoothstep,
} from '../utils.js';
import { latToZ, lonToX } from '../geo.js';
import { state } from '../state.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { faults } from '../data.js';
import { groundY, patchAt } from '../scene/height.js';
import { camera, controls, uniforms } from '../scene/scene.js';
import { loadPatch } from '../scene/patches.js';
import { faultUniforms } from '../scene/faults.js';
import { hidePlates, updatePlates } from '../scene/plates.js';
import { showOverview } from '../modes/overview.js';
import { crossfade } from '../ui/panel.js';
import { resetView } from '../modes/reset.js';
import { startQuake } from '../waves.js';
import {
  CAMERA_KEYS,
  CAPTIONS,
  CHAPTERS,
  CREDITS,
  FILM_EPICENTRES,
  FILM_LENGTH,
  FILM_LOSSES,
  FILM_MARKS,
  FILM_QUAKES,
  FILM_RECAP,
  STILL_TIMES,
} from '../content/film.js';
import { loadNarration, soundOn, turnSoundOn } from './sound.js';
import { hideAffected, prepareAffected, updateAffected } from '../scene/affected.js';
import { updateDistances } from './distance.js';

export const FILM_LINK = 'belgesel';
export const FILM_TITLE = t('Deprem Kuşağı: Türkiye', 'Earthquake Belt: Türkiye');

const indexOf = (id) => EARTHQUAKES.findIndex((quake) => quake.id === id);

export const filmQuakes = FILM_QUAKES.map(([id, start, duration, quietAt, strength = 1]) => {
  const quake = EARTHQUAKES[indexOf(id)];
  return {
    quake,
    time: start,
    speed: Math.max(...quake.ruptures.map((rupture) => rupture.end)) / duration,
    quietAt: quietAt || 1e9,
    strength,
  };
});

const lossScenes = FILM_LOSSES.flatMap(([ids, starts, end, duration]) =>
  ids.map((id, i) => ({ index: indexOf(id), start: starts[i], end, duration })),
);

const epicentreKeys = FILM_EPICENTRES.map(([time, id]) => [time, id ? indexOf(id) : -1]);

/** Provinces whose losses are on the map right now. */
export let filmLosses = [];

export let filmTime = 0;

/** Epicentres without a rupture show up to this earthquake. */
export let filmEpicentres = -1;

/** Fades out before the last chapters. */
export let filmEpicentreOpacity = 1;

const recapStarts = new Map(FILM_RECAP.quakes.map(([id, second]) => [indexOf(id), second]));

let filmQuake = -1;

let captionIndex = -2;

export let filmFreeLook = false;

let filmReturn = null;

const marmaraFault = [...Array(faults.length).keys()].reduce((found, i) => {
  const line = faults[i].path,
    isMarmara =
      line.some((point) => point[0] > 28 && point[0] < 28.2 && point[1] > 40.7 && point[1] < 40.9) &&
      /sağ/.test(faults[i].type || '') &&
      faults[i].slipRate > 15 &&
      line[line.length - 1][0] > 29;
  return isMarmara ? i : found;
}, -1);

/* Tangents of a smooth curve that does not overshoot its keys */
const cameraTangents = CAMERA_KEYS.map((key, index) =>
  key.map((value, column) => {
    const before = CAMERA_KEYS[index - 1],
      after = CAMERA_KEYS[index + 1];
    if (!column || !before || !after || after[0] - key[0] < 0.1 || key[0] - before[0] < 0.1) return 0;
    const scaled = column === 3 ? Math.log : (x) => x,
      slopeIn = (scaled(value) - scaled(before[column])) / (key[0] - before[0]),
      slopeOut = (scaled(after[column]) - scaled(value)) / (after[0] - key[0]);
    return slopeIn * slopeOut <= 0
      ? 0
      : Math.sign(slopeIn) * Math.min(Math.abs(slopeIn + slopeOut) / 2, 2 * Math.abs(slopeIn), 2 * Math.abs(slopeOut));
  }),
);

function filmPose(time, position, target) {
  let index = 0;
  while (index < CAMERA_KEYS.length - 2 && time >= CAMERA_KEYS[index + 1][0]) index++;
  const from = CAMERA_KEYS[index],
    to = CAMERA_KEYS[index + 1],
    span = to[0] - from[0],
    x = clamp((time - from[0]) / span),
    x2 = x * x,
    x3 = x2 * x,
    pose = [1, 2, 3, 4, 5].map((column) => {
      const scaled = column === 3 ? Math.log : (v) => v;
      return (
        (2 * x3 - 3 * x2 + 1) * scaled(from[column]) +
        (x3 - 2 * x2 + x) * span * cameraTangents[index][column] +
        (3 * x2 - 2 * x3) * scaled(to[column]) +
        (x3 - x2) * span * cameraTangents[index + 1][column]
      );
    });
  const distance = Math.exp(pose[2]),
    radius = distance * Math.max(1, 1.4 / camera.aspect);
  target.set(lonToX(pose[0]), groundY(pose[0], pose[1]) * 0.6 * clamp((3 - distance) / 1.6), latToZ(pose[1]));
  position
    .set(Math.sin(pose[4]) * Math.sin(pose[3]), Math.cos(pose[3]), Math.cos(pose[4]) * Math.sin(pose[3]))
    .multiplyScalar(radius)
    .add(target);
  if (state.width < 700) target.z += radius * 0.07;
  else if (distance < 2) target.z += radius * 0.03;
}

const filmPosition = new THREE.Vector3();

const filmTarget = new THREE.Vector3();

export function updateFilm(delta) {
  if (!state.paused && !state.scrubbing) filmTime = Math.min(FILM_LENGTH, filmTime + delta);
  let time = filmTime;
  if (reducedMotion) {
    let chapter = 0;
    while (chapter < CHAPTERS.length - 1 && filmTime >= CHAPTERS[chapter + 1]) chapter++;
    time = STILL_TIMES[chapter];
  }
  /* current earthquake */
  let current = -1;
  filmQuakes.forEach((entry, i) => {
    if (time >= entry.time) current = i;
  });
  // Black screen before 6 February 2023.
  if (time >= FILM_MARKS.blackout && current >= 0 && filmQuakes[current].time < FILM_MARKS.blackout) current = -1;
  if (current !== filmQuake) {
    filmQuake = current;
    const wasPaused = state.paused;
    state.quake = null;
    uniforms.uT.value = -1;
    for (const quake of EARTHQUAKES) {
      quake.dust.visible = false;
      for (const rupture of quake.ruptures) rupture.uniforms.uSelected.value = 0;
    }
    if (current >= 0) {
      const entry = filmQuakes[current];
      startQuake(entry.quake.ruptures, entry.quake.magnitude, entry.speed);
      state.quake.baseStrength = state.quake.strength * entry.strength;
      entry.quake.dust.visible = true;
    }
    state.paused = wasPaused;
  }
  // uSelected 1 is bright, 0 normal, -1.5 invisible.
  const faded = -1.5 * clamp((time - FILM_RECAP.start) / 1.2);
  filmEpicentreOpacity = 1 + faded / 1.5;
  EARTHQUAKES.forEach((quake, i) => {
    const entry = filmQuakes.find((candidate) => candidate.quake === quake),
      relit = time >= recapStarts.get(i);
    for (const rupture of quake.ruptures) {
      const start = relit ? recapStarts.get(i) : entry?.time,
        speed = relit ? Math.max(...quake.ruptures.map(({ end }) => end)) / FILM_RECAP.duration : entry?.speed,
        elapsed = (time - start) * speed;
      rupture.uniforms.uE.value = !entry || time < start ? -1 : elapsed > rupture.end + 60 ? 1e6 : elapsed;
      rupture.uniforms.uSelected.value = relit ? 1 : faded || (quake === filmQuakes[current]?.quake ? 1 : 0);
    }
  });
  if (state.quake) {
    const entry = filmQuakes[current],
      nextStart = current < filmQuakes.length - 1 ? filmQuakes[current + 1].time : 1e9;
    state.quake.time = Math.min(state.quake.end, (time - entry.time) * entry.speed);
    state.quake.strength = state.quake.baseStrength * clamp((nextStart - time) / 0.5) * clamp(entry.quietAt - time);
    entry.quake.dust.material.uniforms.uE.value = state.quake.time;
  }
  /* losses */
  state.lossProgress = 0;
  filmLosses = [];
  for (const { index, start, end, duration } of lossScenes) {
    const quake = EARTHQUAKES[index],
      lightUniforms = quake.lights.material.uniforms,
      visible = time >= start && time <= end + 0.8;
    quake.lights.visible = visible;
    if (visible) {
      const progress = clamp((time - start) / duration);
      state.selected = index;
      state.lossProgress = progress;
      filmLosses.push(...quake.clusters.map((cluster) => ({ cluster, progress })));
      lightUniforms.uL.value = progress;
      lightUniforms.uK.value = clamp((end + 0.8 - time) / 0.8);
    }
  }
  {
    const next = epicentreKeys.findIndex(([start]) => time < start),
      [from, to] = next < 0 ? [epicentreKeys.at(-1), epicentreKeys.at(-1)] : epicentreKeys.slice(next - 1, next + 1);
    filmEpicentres = !next
      ? -1
      : to === from
        ? to[1]
        : from[1] + ((to[1] - from[1]) * (time - from[0])) / (to[0] - from[0]);
  }
  faultUniforms.uF.value = time > FILM_MARKS.marmara ? marmaraFault : -1;
  updatePlates(time);
  updateAffected(time);
  updateDistances(time);
  /* captions */
  const index = CAPTIONS.findIndex((caption) => filmTime >= caption[0] && filmTime < caption[1]);
  const captionBox = $('film-caption');
  if (index !== captionIndex) {
    captionIndex = index;
    if (index >= 0) {
      $('caption-headline').textContent = CAPTIONS[index][2] === '*' ? '' : CAPTIONS[index][2];
      $('caption-text').textContent = CAPTIONS[index][3];
      $('caption-note').textContent = CAPTIONS[index][4] || '';
      $('film-caption').setAttribute('aria-live', CAPTIONS[index][2] === '*' ? 'off' : 'polite');
    }
  }
  if (index >= 0) {
    const caption = CAPTIONS[index];
    captionBox.style.opacity = reducedMotion
      ? 1
      : Math.min(
          caption[2] && CAPTIONS[index - 1]?.[1] === caption[0] ? 1 : clamp((filmTime - caption[0]) / 0.5),
          caption[2] && CAPTIONS[index + 1]?.[0] === caption[1] ? 1 : clamp((caption[1] - filmTime) / 0.4),
        );
    if (caption[2] === '*')
      $('caption-headline').textContent = formatNumber(
        Math.round(EARTHQUAKES[state.selected].losses.deaths * smoothstep(clamp(state.lossProgress))),
      );
  } else captionBox.style.opacity = 0;
  $('film-credits').style.opacity = clamp((filmTime - FILM_MARKS.credits) / 0.9);
  const blackout = $('film-blackout'),
    sinceCut = filmTime - FILM_MARKS.blackout,
    blackoutOpacity =
      sinceCut > -1 && sinceCut < 5
        ? clamp((sinceCut + 0.9) / 0.8) * clamp(4 - sinceCut)
        : clamp(1 - filmTime / 1.4) * (filmTime < 1.4 ? 1 : 0);
  blackout.style.opacity = blackoutOpacity;
  if (sinceCut > -5) {
    blackout.firstElementChild.textContent = t('6 Şubat 2023', '6 February 2023');
    blackout.lastElementChild.textContent = t('04.17', '4:17 a.m.');
  } else if (filmTime > 0) blackout.firstElementChild.textContent = blackout.lastElementChild.textContent = '';
  for (const line of blackout.children)
    line.style.opacity = sinceCut > -5 ? clamp(sinceCut / 0.6) * clamp((3.3 - sinceCut) / 0.5) : 1;
  if (isPhone && sinceCut > 0 && sinceCut < 10) loadPatch(patchAt(36.95, 37.4)).catch(() => {});
  const slider = $('film-slider');
  if (document.activeElement !== slider || !state.paused) slider.value = filmTime;
  slider.style.setProperty('--played', (filmTime / FILM_LENGTH) * 100 + '%');
  /* camera */
  if (!filmFreeLook) {
    filmPose(time, filmPosition, filmTarget);
    if (filmReturn) {
      filmReturn.progress = Math.min(1, filmReturn.progress + delta / 1.3);
      const remaining = 1 - easeInOut(filmReturn.progress);
      filmPosition.addScaledVector(filmReturn.position, remaining);
      filmTarget.addScaledVector(filmReturn.target, remaining);
      if (filmReturn.progress >= 1) filmReturn = null;
    }
    camera.position.copy(filmPosition);
    controls.target.copy(filmTarget);
    camera.lookAt(filmTarget);
  }
  if (filmTime >= FILM_LENGTH && !state.paused && $('end-card').hidden) showEndCard();
}

/** Set while the title waits for the visitor to start the film. */
let startPressed = null;

function pressStart() {
  if (!startPressed) return;
  const start = startPressed;
  startPressed = null;
  $('film-start').hidden = true;
  $('film-play').focus({ preventScroll: true });
  turnSoundOn();
  seekFilm(0); // The visitor may have turned the map in the meantime.
  pauseFilm(false);
  state.paused = true;
  start();
}

export function pauseFilm(pause = !state.paused) {
  if (state.mode !== 'film') return;
  if (startPressed) return pressStart();
  if (!pause && filmTime >= FILM_LENGTH) filmTime = 0;
  if (!pause && filmFreeLook) {
    filmPose(filmTime, filmPosition, filmTarget);
    filmReturn = {
      progress: reducedMotion ? 1 : 0,
      position: camera.position.clone().sub(filmPosition),
      target: controls.target.clone().sub(filmTarget),
    };
    filmFreeLook = false;
    controls.enabled = false;
  }
  state.paused = pause;
  const button = $('film-play'),
    label = pause ? t('Sürdür', 'Continue') : t('Duraklat', 'Pause');
  button.title = label;
  button.setAttribute('aria-label', label);
  button.querySelector('path').setAttribute('d', pause ? 'M8 5.2v13.6L19 12z' : 'M8 5.5v13M16 5.5v13');
}

export function seekFilm(time) {
  filmTime = clamp(time, 0, FILM_LENGTH);
  filmFreeLook = false;
  filmReturn = null;
  controls.enabled = false;
  captionIndex = -2;
}

export function closeFilm() {
  startPressed = null;
  document.body.classList.remove('film');
  $('film').hidden = $('end-card').hidden = true;
  faultUniforms.uF.value = -1;
  hidePlates();
  hideAffected();
  filmFreeLook = false;
  filmReturn = null;
  filmQuake = -1;
  for (const quake of EARTHQUAKES) for (const rupture of quake.ruptures) rupture.uniforms.uSelected.value = 0;
}

let filmRun = 0;

/** With waits it stays at its title until the visitor starts it. */
export async function startFilm(waits = false) {
  const run = ++filmRun;
  resetView();
  state.mode = 'film';
  state.playing = false;
  state.hazardLevel = 0;
  document.body.classList.add('film');
  $('film').hidden = false;
  $('film-caption').style.opacity = 0;
  state.flight = null;
  filmTime = 0;
  captionIndex = -2;
  filmQuake = -1;
  state.lossProgress = 0;
  controls.enabled = false;
  startPressed = null;
  pauseFilm(waits);
  state.paused = true;
  $('film-start').hidden = !waits;
  updateFilm(0);
  prepareAffected();
  $('film-blackout').style.opacity = 1;
  const titleShown = showTitle();
  $(waits ? 'film-start' : 'film-play').focus({ preventScroll: true });
  const terrain = isPhone
    ? [[29.95, 40.71]]
    : [
        [29.95, 40.71],
        [36.95, 37.4],
      ];
  let ready = 0;
  const steps = terrain.length + 1,
    done = () => {
      if (run === filmRun) drawTitle(++ready / steps);
    };
  const terrainReady = (async () => {
    for (const point of terrain) {
      await loadPatch(patchAt(...point));
      done();
    }
  })().catch(() => {});
  if (waits) await new Promise((resolve) => (startPressed = resolve));
  if (state.mode !== 'film' || run !== filmRun) return;
  const voiceReady = Promise.resolve(soundOn && loadNarration()).then(done);
  await Promise.all([
    titleShown,
    Promise.race([
      Promise.all([terrainReady, voiceReady]),
      // The voice comes in later when it takes longer than this.
      new Promise((resolve) => setTimeout(resolve, 12_000)),
    ]),
  ]);
  if (state.mode !== 'film' || run !== filmRun) return;
  $('film-title').classList.add('gone');
  state.paused = false;
}

const TITLE_TIME = 2800;

/** The title of the film. The line of the seismograph below it grows while the film loads. */
function showTitle() {
  const title = $('film-title');
  title.classList.remove('gone');
  drawTitle(0);
  // The browser has to see the empty line first, otherwise it does not animate from it.
  title.getBoundingClientRect();
  drawTitle(0.12);
  return new Promise((resolve) => setTimeout(resolve, TITLE_TIME));
}

const drawTitle = (share) => $('film-title').style.setProperty('--loaded', share);

function showEndCard() {
  $('end-card').hidden = false;
  $('film').hidden = true;
  $('end-card-title').focus({ preventScroll: true });
}

export function bindFilmControls() {
  $('film-credits').lastElementChild.innerHTML = CREDITS.map(
    ([what, who]) => `<dt>${escapeHtml(what)}</dt><dd>${escapeHtml(who)}</dd>`,
  ).join('');
  $('film-slider').max = FILM_LENGTH;
  const start = () => {
    turnSoundOn();
    crossfade(() => startFilm());
  };
  $('watch-film').onclick = $('end-card-replay').onclick = start;
  onPlainClick($('open-film'), start);
  $('film-start').onclick = pressStart;
  $('open-end-card').onclick = () => {
    $('end-card').hidden = false;
    $('end-card-title').focus({ preventScroll: true });
  };
  $('end-card-map').onclick = () => {
    const wasFilm = state.mode === 'film';
    $('end-card').hidden = true;
    if (wasFilm) crossfade(() => showOverview(false));
  };
  $('film-exit').onclick = () => crossfade(() => showOverview(false));
  $('film-play').onclick = () => pauseFilm();
  $('film-slider').oninput = (event) => seekFilm(+event.target.value);
  const takeCamera = (event) => {
    if (state.mode !== 'film' || event.target !== $('scene')) return;
    if (event.type === 'pointerdown') state.filmJustPaused = !state.paused;
    if (!state.paused) pauseFilm(true);
    if (!filmFreeLook) {
      filmFreeLook = true;
      filmReturn = null;
      controls.enabled = true;
    }
  };
  addEventListener('pointerdown', takeCamera, true);
  addEventListener('wheel', takeCamera, { capture: true, passive: true });
}
