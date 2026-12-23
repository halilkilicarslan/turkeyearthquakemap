// Mouse and touch on the map.
import * as THREE from 'three';
import { $, clamp, formatNumber } from '../utils.js';
import { BOUNDS, distanceKm, findPlace, latToZ, lonToX, xToLon, zToLat } from '../geo.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { showEarthquake } from '../modes/earthquake.js';
import { state } from '../state.js';
import { districts, faults, provinces } from '../data.js';
import { groundY } from '../scene/height.js';
import { camera, uniforms } from '../scene/scene.js';
import { faultPoints, faultUniforms } from '../scene/faults.js';
import {
  catalogFixedDepth,
  catalogMagnitudes,
  catalogPositions,
  catalogRows,
  catalogSize,
  catalogYears,
} from '../scene/catalog.js';
import { placeStation } from '../station.js';
import { triggerAt } from '../modes/trigger.js';
import { showPlace } from '../modes/place.js';
import { scratch } from './labels.js';
import { updateTimeline } from './timeline.js';
import { pauseFilm } from '../film/film.js';

$('sahne').addEventListener(
  'wheel',
  () => {
    state.flight = null;
    state.touched = true;
  },
  { passive: true },
);

// The losses of both earthquakes of 6 February 2023 are with the second one.
const quakePoints = EARTHQUAKES.filter((quake) => !quake.isFollowUp).map((quake) => ({
  quake,
  deaths: (quake.losses ?? EARTHQUAKES[EARTHQUAKES.indexOf(quake) + 1].losses).deaths,
  position: new THREE.Vector3(
    lonToX(quake.epicentre[0]),
    groundY(...quake.epicentre) + 0.02,
    latToZ(quake.epicentre[1]),
  ),
}));

/** The earthquake whose epicentre is at most a finger's width away from a point of the screen. */
function nearestQuake(x, y) {
  let nearest = null,
    shortest = 13;
  for (const point of quakePoints) {
    scratch.copy(point.position).project(camera);
    const distance = Math.hypot(((scratch.x + 1) / 2) * state.width - x, ((1 - scratch.y) / 2) * state.height - y);
    if (distance < shortest) {
      shortest = distance;
      nearest = point;
    }
  }
  return nearest;
}

let pressedAt = null;

$('sahne').addEventListener('pointerdown', (event) => {
  pressedAt = [event.clientX, event.clientY];
  $('ipucu').hidden = true;
  $('sonuc').innerHTML = '';
});

$('sahne').addEventListener('pointermove', (event) => {
  if (pressedAt && event.buttons && Math.hypot(event.clientX - pressedAt[0], event.clientY - pressedAt[1]) > 6) {
    state.flight = null;
    state.touched = true;
  }
});

$('sahne').addEventListener('pointerup', (event) => {
  if (state.mode === 'film') {
    if (
      !state.filmJustPaused &&
      pressedAt &&
      !event.button &&
      Math.hypot(event.clientX - pressedAt[0], event.clientY - pressedAt[1]) < 6
    )
      pauseFilm(false);
    state.filmJustPaused = false;
    return;
  }
  if (
    !pressedAt ||
    event.button ||
    state.mode === 'closeup' ||
    Math.hypot(event.clientX - pressedAt[0], event.clientY - pressedAt[1]) > 6
  )
    return;
  const box = $('sahne').getBoundingClientRect(),
    x = event.clientX - box.left,
    y = event.clientY - box.top;
  if (state.depthView > 0.4) {
    let nearest = -1,
      shortest = 18;
    for (let i = 0; i < catalogSize; i++) {
      if (catalogYears[i] > uniforms.uYear.value || (catalogFixedDepth[i] && $('olculu').checked)) continue;
      scratch.fromArray(catalogPositions, i * 3).project(camera);
      const distance =
        Math.hypot(((scratch.x + 1) / 2) * state.width - x, ((1 - scratch.y) / 2) * state.height - y) -
        (catalogMagnitudes[i] - 3) * 3;
      if (distance < shortest) {
        shortest = distance;
        nearest = i;
      }
    }
    if (nearest >= 0) {
      const row = catalogRows[nearest],
        hint = $('ipucu');
      hint.textContent = `M ${formatNumber(+row[3], 1)}, ${formatNumber(+row[2], 1)} km derinde${catalogFixedDepth[nearest] ? ' (varsayılan)' : ''}, ${row[4].split('-').reverse().join('.')}`;
      hint.hidden = false;
      hint.style.transform = `translate(${clamp(x + 12, 8, state.width - hint.offsetWidth - 8)}px,${Math.max(8, y - 48)}px)`;
    }
    return;
  }
  scratch
    .set((x / state.width) * 2 - 1, 1 - (y / state.height) * 2, 0.5)
    .unproject(camera)
    .sub(camera.position);
  let rayLength = (0.05 - camera.position.y) / scratch.y;
  if (rayLength < 0) return;
  const direction = scratch.clone();
  for (let i = 0; i < 4; i++) {
    const point = direction.clone().multiplyScalar(rayLength).add(camera.position);
    rayLength = (Math.max(0, groundY(xToLon(point.x), zToLat(point.z))) - camera.position.y) / direction.y;
  }
  const point = direction.multiplyScalar(rayLength).add(camera.position),
    lon = xToLon(point.x),
    lat = zToLat(point.z);
  if (state.mode === 'trigger') {
    if (lon > BOUNDS.west + 0.3 && lon < BOUNDS.east - 0.3 && lat > BOUNDS.south + 0.2 && lat < BOUNDS.north - 0.2)
      triggerAt(lon, lat);
    return;
  }
  if (state.mode === 'earthquake') {
    if (
      state.quake &&
      lon > BOUNDS.west + 0.3 &&
      lon < BOUNDS.east - 0.3 &&
      lat > BOUNDS.south + 0.2 &&
      lat < BOUNDS.north - 0.2
    ) {
      placeStation(lon, lat);
      updateTimeline();
    }
    return;
  }
  const closeQuake = state.mode === 'overview' && nearestQuake(x, y);
  if (closeQuake) {
    showEarthquake(closeQuake.quake.id);
    return;
  }
  const province = findPlace(provinces, lon, lat);
  if (!province) return;
  if (state.mode === 'place' && (state.place.province || state.place.name) === province.name) {
    const district = findPlace(
      districts.filter((candidate) => candidate.province === province.name),
      lon,
      lat,
    );
    if (district && district !== state.place) {
      showPlace(district);
      return;
    }
  }
  showPlace(province);
});

let hoverQueued = 0;

$('sahne').addEventListener('pointermove', (event) => {
  if (
    event.pointerType === 'touch' ||
    event.buttons ||
    state.mode === 'film' ||
    state.mode === 'closeup' ||
    state.depthView > 0.3 ||
    hoverQueued
  )
    return;
  hoverQueued = 1;
  requestAnimationFrame(() => {
    hoverQueued = 0;
    const box = $('sahne').getBoundingClientRect(),
      x = event.clientX - box.left,
      y = event.clientY - box.top;
    scratch
      .set((x / state.width) * 2 - 1, 1 - (y / state.height) * 2, 0.5)
      .unproject(camera)
      .sub(camera.position);
    const rayLength = (0.05 - camera.position.y) / scratch.y,
      hint = $('ipucu');
    let faultId = -1;
    if (rayLength > 0) {
      const point = scratch.multiplyScalar(rayLength).add(camera.position),
        lon = xToLon(point.x),
        lat = zToLat(point.z);
      let shortest = uniforms.uW.value * 100 * 2.4;
      for (const sample of faultPoints) {
        const distance = distanceKm(sample, [lon, lat]);
        if (distance < shortest) {
          shortest = distance;
          faultId = sample[2];
        }
      }
    }
    const { quake, deaths } = (state.mode === 'overview' && nearestQuake(x, y)) || {};
    $('sahne').style.cursor = quake ? 'pointer' : '';
    if (quake) faultId = -1;
    faultUniforms.uF.value = faultId;
    if (quake) {
      hint.textContent = `${quake.year} ${quake.name}, ${quake.magnitudeText} büyüklüğünde, ${formatNumber(deaths)} can kaybı`;
      hint.hidden = false;
      hint.style.transform = `translate(${clamp(x + 16, 8, state.width - hint.offsetWidth - 8)}px,${Math.max(8, y - 44)}px)`;
      return;
    }
    if (faultId < 0) {
      hint.hidden = true;
      return;
    }
    const fault = faults[faultId];
    hint.textContent = `${fault.type ? fault.type[0].toLocaleUpperCase('tr') + fault.type.slice(1) + (fault.type.includes('yanal') ? ' atımlı' : '') + ' fay' : 'Fay'}, ${formatNumber(Math.round(fault.length))} km${fault.slipRate ? `, yılda ${formatNumber(fault.slipRate, 1)} mm` : ''}`;
    hint.hidden = false;
    hint.style.transform = `translate(${clamp(x + 16, 8, state.width - hint.offsetWidth - 8)}px,${Math.max(8, y - 44)}px)`;
  });
});

$('sahne').addEventListener('pointerleave', () => {
  faultUniforms.uF.value = -1;
  if (state.depthView < 0.3) $('ipucu').hidden = true;
});
