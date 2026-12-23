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
].map(([k, t, s]) => {
  const i = EARTHQUAKES.findIndex((d) => d.k === k),
    d = EARTHQUAKES[i];
  return { i, d, t, h: Math.max(...d.g.map((g) => g.son)) / s };
});

const lossScenes = [
  ['1939', 31.8, 43.2],
  ['1999a', 82, 94.8],
  ['2023b', 119.8, 134],
].map(([k, a, b]) => ({ i: EARTHQUAKES.findIndex((d) => d.k === k), a, b }));

export let filmTime = 0;

let filmQuake = -1;

let captionIndex = -2;

export let filmFreeLook = false;

let filmReturn = null;

const marmaraFault = [...Array(faults.length).keys()].reduce((a, i) => {
  const p = faults[i].p,
    s =
      p.some((q) => q[0] > 28 && q[0] < 28.2 && q[1] > 40.7 && q[1] < 40.9) &&
      /sağ/.test(faults[i].t || '') &&
      faults[i].v > 15 &&
      p[p.length - 1][0] > 29;
  return s ? i : a;
}, -1);

/* Tangents of a smooth curve that does not overshoot its keys */
const cameraTangents = CAMERA_KEYS.map((k, i) =>
  k.map((v, c) => {
    const a = CAMERA_KEYS[i - 1],
      b = CAMERA_KEYS[i + 1];
    if (!c || !a || !b || b[0] - k[0] < 0.1 || k[0] - a[0] < 0.1) return 0;
    const f = c === 3 ? Math.log : (x) => x,
      p = (f(v) - f(a[c])) / (k[0] - a[0]),
      q = (f(b[c]) - f(v)) / (b[0] - k[0]);
    return p * q <= 0 ? 0 : Math.sign(p) * Math.min(Math.abs(p + q) / 2, 2 * Math.abs(p), 2 * Math.abs(q));
  }),
);

function filmPose(t, P, H) {
  let i = 0;
  while (i < CAMERA_KEYS.length - 2 && t >= CAMERA_KEYS[i + 1][0]) i++;
  const a = CAMERA_KEYS[i],
    b = CAMERA_KEYS[i + 1],
    g = b[0] - a[0],
    x = clamp((t - a[0]) / g),
    x2 = x * x,
    x3 = x2 * x,
    o = [1, 2, 3, 4, 5].map((c) => {
      const f = c === 3 ? Math.log : (v) => v;
      return (
        (2 * x3 - 3 * x2 + 1) * f(a[c]) +
        (x3 - 2 * x2 + x) * g * cameraTangents[i][c] +
        (3 * x2 - 2 * x3) * f(b[c]) +
        (x3 - x2) * g * cameraTangents[i + 1][c]
      );
    });
  const d = Math.exp(o[2]),
    r = d * Math.max(1, 1.4 / camera.aspect);
  H.set(lonToX(o[0]), groundY(o[0], o[1]) * 0.6 * clamp((3 - d) / 1.6), latToZ(o[1]));
  P.set(Math.sin(o[4]) * Math.sin(o[3]), Math.cos(o[3]), Math.cos(o[4]) * Math.sin(o[3]))
    .multiplyScalar(r)
    .add(H);
  if (state.width < 700) H.z += r * 0.07;
  else if (d < 2) H.z += r * 0.03;
}

const filmPosition = new THREE.Vector3();

const filmTarget = new THREE.Vector3();

export function updateFilm(s) {
  if (!state.paused && !state.scrubbing) filmTime = Math.min(FILM_LENGTH, filmTime + s);
  let t = filmTime;
  if (reducedMotion) {
    let i = 0;
    while (i < CHAPTERS.length - 1 && filmTime >= CHAPTERS[i + 1]) i++;
    t = STILL_TIMES[i];
  }
  /* current earthquake */
  let n = -1;
  filmQuakes.forEach((q, i) => {
    if (t >= q.t) n = i;
  });
  if (t >= 95.9 && t < 104) n = -1;
  if (n !== filmQuake) {
    filmQuake = n;
    const d = state.paused;
    state.quake = null;
    uniforms.uT.value = -1;
    for (const q of EARTHQUAKES) {
      q.toz.visible = false;
      for (const g of q.g) g.uni.uSec.value = 0;
    }
    if (n >= 0) {
      const q = filmQuakes[n];
      startQuake(q.d.g, q.d.mw, q.h);
      state.quake.g0 = state.quake.g * (state.quake.son < 45 && n < 6 ? 0.42 : 1);
      q.d.toz.visible = true;
    }
    state.paused = d;
  }
  for (const q of EARTHQUAKES) {
    const f = filmQuakes.find((o) => o.d === q);
    for (const g of q.g)
      g.uni.uE.value = f
        ? t < f.t
          ? -1
          : (t - f.t) * f.h > g.son + 60
            ? 1e6
            : (t - f.t) * f.h
        : t > 95.9 && q.y < 2023
          ? 1e6
          : -1;
  }
  if (state.quake) {
    const q = filmQuakes[n],
      so = n < filmQuakes.length - 1 ? filmQuakes[n + 1].t : 1e9;
    state.quake.t = Math.min(state.quake.top, (t - q.t) * q.h);
    state.quake.g =
      state.quake.g0 * clamp((so - t) / 0.5) * clamp((n === 6 ? 82 : n === 0 ? 32 : n === 8 ? 120 : 1e9) - t);
    q.d.toz.material.uniforms.uE.value = state.quake.t;
  }
  /* losses */
  state.lossProgress = 0;
  for (const k of lossScenes) {
    const d = EARTHQUAKES[k.i],
      m = d.isik.material.uniforms,
      a = t >= k.a && t <= k.b + 0.8;
    d.isik.visible = a;
    if (a) {
      state.selected = k.i;
      state.lossProgress = clamp((t - k.a) / 4);
      m.uL.value = state.lossProgress;
      m.uK.value = clamp((k.b + 0.8 - t) / 0.8);
    }
  }
  faultUniforms.uF.value = t > 141 ? marmaraFault : -1;
  /* captions */
  let c = CAPTIONS.findIndex((q) => filmTime >= q[0] && filmTime < q[1]);
  if (filmTime >= FILM_LENGTH) c = CAPTIONS.length - 1;
  const y = $('fyaz');
  if (c !== captionIndex) {
    captionIndex = c;
    if (c >= 0) {
      $('fh').textContent = CAPTIONS[c][2] === '*' ? '' : CAPTIONS[c][2];
      $('fm').textContent = CAPTIONS[c][3];
      $('fn').textContent = CAPTIONS[c][4] || '';
      $('fyaz').setAttribute('aria-live', CAPTIONS[c][2] === '*' ? 'off' : 'polite');
    }
  }
  if (c >= 0) {
    const q = CAPTIONS[c];
    y.style.opacity = reducedMotion
      ? 1
      : Math.min(
          q[2] && CAPTIONS[c - 1]?.[1] === q[0] ? 1 : clamp((filmTime - q[0]) / 0.5),
          filmTime >= FILM_LENGTH ? 1 : q[2] && CAPTIONS[c + 1]?.[0] === q[1] ? 1 : clamp((q[1] - filmTime) / 0.4),
        );
    if (q[2] === '*')
      $('fh').textContent = formatNumber(
        Math.round(EARTHQUAKES[state.selected].k_.o * smoothstep(clamp(state.lossProgress))),
      );
  } else y.style.opacity = 0;
  const k = $('fkara'),
    ka =
      filmTime > 94 && filmTime < 102
        ? clamp((filmTime - 95) / 0.8) * clamp((99.9 - filmTime) / 1)
        : clamp(1 - filmTime / 1.4) * (filmTime < 1.4 ? 1 : 0);
  k.style.opacity = ka;
  if (filmTime > 90) {
    k.firstElementChild.textContent = '6 Şubat 2023';
    k.lastElementChild.textContent = '04.17';
  } else if (filmTime > 0) k.firstElementChild.textContent = k.lastElementChild.textContent = '';
  for (const e of k.children)
    e.style.opacity = filmTime > 90 ? clamp((filmTime - 95.9) / 0.6) * clamp((99.2 - filmTime) / 0.5) : 1;
  if (isPhone && filmTime > 95.9 && filmTime < 106) loadPatch(patchAt(36.95, 37.4)).catch(() => {});
  const i = $('f-sur');
  if (document.activeElement !== i || !state.paused) i.value = filmTime;
  i.style.setProperty('--f', (filmTime / FILM_LENGTH) * 100 + '%');
  /* camera */
  if (!filmFreeLook) {
    filmPose(t, filmPosition, filmTarget);
    if (filmReturn) {
      filmReturn.k = Math.min(1, filmReturn.k + s / 1.3);
      const e = 1 - easeInOut(filmReturn.k);
      filmPosition.addScaledVector(filmReturn.p, e);
      filmTarget.addScaledVector(filmReturn.h, e);
      if (filmReturn.k >= 1) filmReturn = null;
    }
    camera.position.copy(filmPosition);
    controls.target.copy(filmTarget);
    camera.lookAt(filmTarget);
  }
  if (filmTime >= FILM_LENGTH && !state.paused && $('son').hidden) showEndCard();
}

export function pauseFilm(d = !state.paused) {
  if (state.mode !== 'film') return;
  if (!d && filmTime >= FILM_LENGTH) filmTime = 0;
  if (!d && filmFreeLook) {
    filmPose(filmTime, filmPosition, filmTarget);
    filmReturn = {
      k: reducedMotion ? 1 : 0,
      p: camera.position.clone().sub(filmPosition),
      h: controls.target.clone().sub(filmTarget),
    };
    filmFreeLook = false;
    controls.enabled = false;
  }
  state.paused = d;
  const o = $('f-oyn'),
    y = d ? 'Sürdür' : 'Duraklat';
  o.title = y;
  o.setAttribute('aria-label', y);
  o.querySelector('path').setAttribute('d', d ? 'M8 5.2v13.6L19 12z' : 'M8 5.5v13M16 5.5v13');
}

export function seekFilm(t) {
  filmTime = clamp(t, 0, FILM_LENGTH);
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
  for (const d of EARTHQUAKES) for (const g of d.g) g.uni.uSec.value = 0;
}

let filmRun = 0;

export async function startFilm() {
  const no = ++filmRun;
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
  const k = $('fkara');
  k.style.opacity = 1;
  k.lastElementChild.style.opacity = 1;
  k.lastElementChild.textContent = 'Film hazırlanıyor';
  $('f-oyn').focus({ preventScroll: true });
  const yuk = (async () => {
    for (const c of isPhone
      ? [[29.95, 40.71]]
      : [
          [29.95, 40.71],
          [36.95, 37.4],
        ])
      await loadPatch(patchAt(...c));
  })().catch(() => {});
  await Promise.race([Promise.all([yuk, soundOn ? loadNarration() : 0]), new Promise((q) => setTimeout(q, 9000))]);
  if (state.mode !== 'film' || no !== filmRun) return;
  k.lastElementChild.textContent = '';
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
    const f = state.mode === 'film';
    $('son').hidden = true;
    if (f) crossfade(() => showOverview(false));
  };
  $('f-cik').onclick = () => crossfade(() => showOverview(false));
  $('f-oyn').onclick = () => pauseFilm();
  $('f-ses').onclick = $('b-ses').onclick = () => {
    setSound(!soundOn);
    state.soundDeclined = !soundOn;
  };
  $('f-sur').oninput = (e) => seekFilm(+e.target.value);
  const el = (e) => {
    if (state.mode !== 'film' || e.target !== $('sahne')) return;
    if (e.type === 'pointerdown') state.filmJustPaused = !state.paused;
    if (!state.paused) pauseFilm(true);
    if (!filmFreeLook) {
      filmFreeLook = true;
      filmReturn = null;
      controls.enabled = true;
    }
  };
  addEventListener('pointerdown', el, true);
  addEventListener('wheel', el, { capture: true, passive: true });
}
