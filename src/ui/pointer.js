// Mouse and touch on the map.
import { englishFaultType, formatDate, t } from '../language.js';
import * as THREE from 'three';
import { $, clamp, formatNumber } from '../utils.js';
import { BOUNDS, distanceKm, findPlace, latToZ, lonToX, xToLon, zToLat } from '../geo.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { selectEarthquake } from '../modes/earthquake.js';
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
import { showRecord, stopRecord } from '../recorded-stations.js';
import { placeStation } from '../station.js';
import { showPlace } from '../modes/place.js';
import { chooseMovementAt } from '../modes/displacement.js';
import { recentQuakes, recentText, selectRecent } from '../modes/recent.js';
import { scratch } from './labels.js';
import { updateTimeline } from './timeline.js';
import { pauseFilm } from '../film/film.js';

$('scene').addEventListener(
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

/** The point whose position is at most a finger's width away from a point of the screen. */
function nearestOnScreen(points, x, y) {
  let nearest = null,
    shortest = 13;
  for (const point of points) {
    scratch.copy(point.position).project(camera);
    const distance = Math.hypot(((scratch.x + 1) / 2) * state.width - x, ((1 - scratch.y) / 2) * state.height - y);
    if (distance < shortest) {
      shortest = distance;
      nearest = point;
    }
  }
  return nearest;
}

const nearestQuake = (x, y) => nearestOnScreen(quakePoints, x, y);

let pressedAt = null;

$('scene').addEventListener('pointerdown', (event) => {
  pressedAt = [event.clientX, event.clientY];
  $('hint').hidden = true;
  $('search-results').innerHTML = '';
});

$('scene').addEventListener('pointermove', (event) => {
  if (pressedAt && event.buttons && Math.hypot(event.clientX - pressedAt[0], event.clientY - pressedAt[1]) > 6) {
    state.flight = null;
    state.touched = true;
  }
});

$('scene').addEventListener('pointerup', (event) => {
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
  if (!pressedAt || event.button || Math.hypot(event.clientX - pressedAt[0], event.clientY - pressedAt[1]) > 6) return;
  const box = $('scene').getBoundingClientRect(),
    x = event.clientX - box.left,
    y = event.clientY - box.top;
  if (state.depthView > 0.4) {
    let nearest = -1,
      shortest = 18;
    for (let i = 0; i < catalogSize; i++) {
      if (catalogYears[i] > uniforms.uYear.value || (catalogFixedDepth[i] && $('measured-only').checked)) continue;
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
        hint = $('hint');
      hint.textContent = `M ${formatNumber(+row[3], 1)}, ${formatNumber(+row[2], 1)} ${t('km derinde', 'km deep')}${catalogFixedDepth[nearest] ? t(' (varsayılan)', ' (default value)') : ''}, ${formatDate(row[4])}`;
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
  if (state.mode === 'earthquake') {
    const record = state.quake && nearestOnScreen(state.records, x, y);
    if (record) {
      stopRecord();
      showRecord(record);
      updateTimeline();
    } else if (
      state.quake &&
      lon > BOUNDS.west + 0.3 &&
      lon < BOUNDS.east - 0.3 &&
      lat > BOUNDS.south + 0.2 &&
      lat < BOUNDS.north - 0.2
    ) {
      stopRecord();
      placeStation(lon, lat);
      updateTimeline();
    }
    return;
  }
  if (state.mode === 'displacement') {
    chooseMovementAt(point.x, point.z);
    return;
  }
  if (state.mode === 'recent') {
    const recent = nearestOnScreen(recentQuakes, x, y);
    if (recent) selectRecent(recent, false);
    return;
  }
  // A tap would leave the images. The faults and places are not drawn here.
  if (state.mode === 'satellite') return;
  const closeQuake = state.mode === 'overview' && nearestQuake(x, y);
  if (closeQuake) {
    selectEarthquake(closeQuake.quake.id);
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

const capitalize = (text) => text[0].toLocaleUpperCase(t('tr', 'en')) + text.slice(1);

function faultText({ type, length, slipRate }) {
  const name = !type
      ? t('Fay', 'Fault')
      : capitalize(t(`${type}${type.includes('yanal') ? ' atımlı' : ''} fay`, `${englishFaultType(type)} fault`)),
    rate = slipRate && formatNumber(slipRate, 1);
  return `${name}, ${formatNumber(Math.round(length))} km${rate ? t(`, yılda ${rate} mm`, `, ${rate} mm a year`) : ''}`;
}

let hoverQueued = 0;

$('scene').addEventListener('pointermove', (event) => {
  if (
    event.pointerType === 'touch' ||
    event.buttons ||
    state.mode === 'film' ||
    state.mode === 'satellite' ||
    state.depthView > 0.3 ||
    hoverQueued
  )
    return;
  hoverQueued = 1;
  requestAnimationFrame(() => {
    hoverQueued = 0;
    const box = $('scene').getBoundingClientRect(),
      x = event.clientX - box.left,
      y = event.clientY - box.top;
    scratch
      .set((x / state.width) * 2 - 1, 1 - (y / state.height) * 2, 0.5)
      .unproject(camera)
      .sub(camera.position);
    const rayLength = (0.05 - camera.position.y) / scratch.y,
      hint = $('hint');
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
    const recent = state.mode === 'recent' && nearestOnScreen(recentQuakes, x, y);
    $('scene').style.cursor = quake || recent ? 'pointer' : '';
    if (quake || recent) faultId = -1;
    faultUniforms.uF.value = faultId;
    if (quake || recent) {
      hint.textContent = recent
        ? recentText(recent)
        : `${quake.year} ${quake.name}, ${t(`${quake.magnitudeText} büyüklüğünde`, `magnitude ${quake.magnitudeText}`)}, ${formatNumber(deaths)} ${t('can kaybı', deaths === 1 ? 'death' : 'deaths')}`;
      hint.hidden = false;
      hint.style.transform = `translate(${clamp(x + 16, 8, state.width - hint.offsetWidth - 8)}px,${Math.max(8, y - 44)}px)`;
      return;
    }
    if (faultId < 0) {
      hint.hidden = true;
      return;
    }
    const fault = faults[faultId];
    hint.textContent = faultText(fault);
    hint.hidden = false;
    hint.style.transform = `translate(${clamp(x + 16, 8, state.width - hint.offsetWidth - 8)}px,${Math.max(8, y - 44)}px)`;
  });
});

$('scene').addEventListener('pointerleave', () => {
  faultUniforms.uF.value = -1;
  if (state.depthView < 0.3) $('hint').hidden = true;
});
