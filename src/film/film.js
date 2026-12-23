// The film: one camera, 162 seconds, cut to the narration. Everything depends on filmTime only, so it can be scrubbed.
import * as THREE from 'three';
import { $, clamp, easeInOut, formatNumber, isPhone, reducedMotion, smoothstep } from '../utils.js';
import { latToZ, lonToX } from '../geo.js';
import { state } from '../state.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { faults } from '../data.js';
import { groundY, patchAt } from '../scene/height.js';
import { camera, controls, uniforms } from '../scene/scene.js';
import { loadPatch } from '../scene/patches.js';
import { faultUniforms } from '../scene/faults.js';
import { showOverview } from '../modes/overview.js';
import { crossfade } from '../ui/panel.js';
import { resetView } from '../modes/reset.js';
import { startQuake } from '../waves.js';
import { CAMERA_KEYS, CAPTIONS, CHAPTERS, FILM_LENGTH, STILL_TIMES } from '../content/film.js';
import { loadNarration, setSound, soundOn } from './sound.js';

export const filmQuakes = [
  ['1939', 25.6, 5],
  ['1942', 52.2, 1.5],
  ['1943', 54, 1.3],
  ['1944', 55.4, 1.1],
  ['1957', 56.6, 0.8],
  ['1967', 57.5, 1],
  ['1999a', 74.7, 4.2],
  ['2023a', 104, 6.5],
  ['2023b', 114.6, 2.8],
].map(([id, start, duration]) => {
  const index = EARTHQUAKES.findIndex((quake) => quake.id === id),
    quake = EARTHQUAKES[index];
  return { index, quake, time: start, speed: Math.max(...quake.ruptures.map((rupture) => rupture.end)) / duration };
});

const lossScenes = [
  ['1939', 31.8, 43.2],
  ['1999a', 82, 94.8],
  ['2023b', 119.8, 134],
].map(([id, start, end]) => ({ index: EARTHQUAKES.findIndex((quake) => quake.id === id), start, end }));

export let filmTime = 0;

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
  if (time >= 95.9 && time < 104) current = -1;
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
      state.quake.baseStrength = state.quake.strength * (state.quake.ruptureEnd < 45 && current < 6 ? 0.42 : 1);
      entry.quake.dust.visible = true;
    }
    state.paused = wasPaused;
  }
  for (const quake of EARTHQUAKES) {
    const entry = filmQuakes.find((candidate) => candidate.quake === quake);
    for (const rupture of quake.ruptures)
      rupture.uniforms.uE.value = entry
        ? time < entry.time
          ? -1
          : (time - entry.time) * entry.speed > rupture.end + 60
            ? 1e6
            : (time - entry.time) * entry.speed
        : time > 95.9 && quake.year < 2023
          ? 1e6
          : -1;
  }
  if (state.quake) {
    const entry = filmQuakes[current],
      nextStart = current < filmQuakes.length - 1 ? filmQuakes[current + 1].time : 1e9;
    state.quake.time = Math.min(state.quake.end, (time - entry.time) * entry.speed);
    state.quake.strength =
      state.quake.baseStrength *
      clamp((nextStart - time) / 0.5) *
      clamp((current === 6 ? 82 : current === 0 ? 32 : current === 8 ? 120 : 1e9) - time);
    entry.quake.dust.material.uniforms.uE.value = state.quake.time;
  }
  /* losses */
  state.lossProgress = 0;
  for (const lossScene of lossScenes) {
    const quake = EARTHQUAKES[lossScene.index],
      lightUniforms = quake.lights.material.uniforms,
      visible = time >= lossScene.start && time <= lossScene.end + 0.8;
    quake.lights.visible = visible;
    if (visible) {
      state.selected = lossScene.index;
      state.lossProgress = clamp((time - lossScene.start) / 4);
      lightUniforms.uL.value = state.lossProgress;
      lightUniforms.uK.value = clamp((lossScene.end + 0.8 - time) / 0.8);
    }
  }
  faultUniforms.uF.value = time > 141 ? marmaraFault : -1;
  /* captions */
  let index = CAPTIONS.findIndex((caption) => filmTime >= caption[0] && filmTime < caption[1]);
  if (filmTime >= FILM_LENGTH) index = CAPTIONS.length - 1;
  const captionBox = $('fyaz');
  if (index !== captionIndex) {
    captionIndex = index;
    if (index >= 0) {
      $('fh').textContent = CAPTIONS[index][2] === '*' ? '' : CAPTIONS[index][2];
      $('fm').textContent = CAPTIONS[index][3];
      $('fn').textContent = CAPTIONS[index][4] || '';
      $('fyaz').setAttribute('aria-live', CAPTIONS[index][2] === '*' ? 'off' : 'polite');
    }
  }
  if (index >= 0) {
    const caption = CAPTIONS[index];
    captionBox.style.opacity = reducedMotion
      ? 1
      : Math.min(
          caption[2] && CAPTIONS[index - 1]?.[1] === caption[0] ? 1 : clamp((filmTime - caption[0]) / 0.5),
          filmTime >= FILM_LENGTH
            ? 1
            : caption[2] && CAPTIONS[index + 1]?.[0] === caption[1]
              ? 1
              : clamp((caption[1] - filmTime) / 0.4),
        );
    if (caption[2] === '*')
      $('fh').textContent = formatNumber(
        Math.round(EARTHQUAKES[state.selected].losses.deaths * smoothstep(clamp(state.lossProgress))),
      );
  } else captionBox.style.opacity = 0;
  const blackout = $('fkara'),
    blackoutOpacity =
      filmTime > 94 && filmTime < 102
        ? clamp((filmTime - 95) / 0.8) * clamp((99.9 - filmTime) / 1)
        : clamp(1 - filmTime / 1.4) * (filmTime < 1.4 ? 1 : 0);
  blackout.style.opacity = blackoutOpacity;
  if (filmTime > 90) {
    blackout.firstElementChild.textContent = '6 Şubat 2023';
    blackout.lastElementChild.textContent = '04.17';
  } else if (filmTime > 0) blackout.firstElementChild.textContent = blackout.lastElementChild.textContent = '';
  for (const line of blackout.children)
    line.style.opacity = filmTime > 90 ? clamp((filmTime - 95.9) / 0.6) * clamp((99.2 - filmTime) / 0.5) : 1;
  if (isPhone && filmTime > 95.9 && filmTime < 106) loadPatch(patchAt(36.95, 37.4)).catch(() => {});
  const slider = $('f-sur');
  if (document.activeElement !== slider || !state.paused) slider.value = filmTime;
  slider.style.setProperty('--f', (filmTime / FILM_LENGTH) * 100 + '%');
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
  if (filmTime >= FILM_LENGTH && !state.paused && $('son').hidden) showEndCard();
}

export function pauseFilm(pause = !state.paused) {
  if (state.mode !== 'film') return;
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
  const button = $('f-oyn'),
    label = pause ? 'Sürdür' : 'Duraklat';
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
  document.body.classList.remove('film');
  $('film').hidden = $('son').hidden = true;
  faultUniforms.uF.value = -1;
  filmFreeLook = false;
  filmReturn = null;
  filmQuake = -1;
  for (const quake of EARTHQUAKES) for (const rupture of quake.ruptures) rupture.uniforms.uSelected.value = 0;
}

let filmRun = 0;

export async function startFilm() {
  const run = ++filmRun;
  resetView();
  state.mode = 'film';
  state.playing = false;
  state.hazardLevel = 0;
  document.body.classList.add('film');
  $('film').hidden = false;
  $('fyaz').style.opacity = 0;
  state.flight = null;
  filmTime = 0;
  captionIndex = -2;
  filmQuake = -1;
  state.lossProgress = 0;
  controls.enabled = false;
  pauseFilm(false);
  state.paused = true;
  updateFilm(0);
  const blackout = $('fkara');
  blackout.style.opacity = 1;
  blackout.lastElementChild.style.opacity = 1;
  blackout.lastElementChild.textContent = 'Film hazırlanıyor';
  $('f-oyn').focus({ preventScroll: true });
  const terrainReady = (async () => {
    for (const point of isPhone
      ? [[29.95, 40.71]]
      : [
          [29.95, 40.71],
          [36.95, 37.4],
        ])
      await loadPatch(patchAt(...point));
  })().catch(() => {});
  await Promise.race([
    Promise.all([terrainReady, soundOn ? loadNarration() : 0]),
    new Promise((resolve) => setTimeout(resolve, 9000)),
  ]);
  if (state.mode !== 'film' || run !== filmRun) return;
  blackout.lastElementChild.textContent = '';
  state.paused = false;
}

function showEndCard() {
  $('son').hidden = false;
  $('film').hidden = true;
  $('sonb').focus({ preventScroll: true });
}

export function bindFilmControls() {
  $('izle').onclick =
    $('b-film').onclick =
    $('son-yen').onclick =
      () => {
        if (!state.soundDeclined && !soundOn) setSound(true);
        crossfade(startFilm);
      };
  $('b-hazir').onclick = () => {
    $('son').hidden = false;
    $('sonb').focus({ preventScroll: true });
  };
  $('son-ev').onclick = () => {
    const wasFilm = state.mode === 'film';
    $('son').hidden = true;
    if (wasFilm) crossfade(() => showOverview(false));
  };
  $('f-cik').onclick = () => crossfade(() => showOverview(false));
  $('f-oyn').onclick = () => pauseFilm();
  $('f-ses').onclick = $('b-ses').onclick = () => {
    setSound(!soundOn);
    state.soundDeclined = !soundOn;
  };
  $('f-sur').oninput = (event) => seekFilm(+event.target.value);
  const takeCamera = (event) => {
    if (state.mode !== 'film' || event.target !== $('sahne')) return;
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
