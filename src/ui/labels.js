// Map labels and their collision handling.
import { t } from '../language.js';
import * as THREE from 'three';
import { $, clamp, formatNumber, reducedMotion, smoothstep } from '../utils.js';
import { DEPTH_SCALE, distanceKm, latToZ, lonToX, xToLon, zToLat } from '../geo.js';
import { state } from '../state.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { CITIES } from '../content/cities.js';
import { WATERS } from '../content/waters.js';
import { districts } from '../data.js';
import { detailAt, groundY } from '../scene/height.js';
import { covers } from '../scene/ground.js';
import { camera, controls, uniforms } from '../scene/scene.js';
import { patchListeners } from '../scene/patches.js';
import { DEPTH_MARKS } from '../scene/depth-frame.js';
import { stationMarker } from '../scene/station-marker.js';
import { OVERVIEW_END } from '../modes/overview.js';
import { FILM_MARKS, OPENING_NAMES } from '../content/film.js';
import { plates } from '../scene/plates.js';
import { filmLosses, filmTime } from '../film/film.js';
import { selectedRecent } from '../modes/recent.js';
import { mapLabels } from '../film/distance.js';

const labelLayer = $('labels');

const createLabel = (text, className, position) => {
  const element = document.createElement('span');
  if (className) element.className = className;
  element.textContent = text;
  labelLayer.append(element);
  return { element, position, text };
};

const cityLabels = CITIES.map(([name, lon, lat]) => {
  const label = createLabel(name, '', new THREE.Vector3(lonToX(lon), groundY(lon, lat) + 0.02, latToZ(lat))),
    badge = document.createElement('b');
  label.element.append(badge);
  label.badge = badge;
  return label;
});

const seaLabels = [
  [t('Karadeniz', 'Black Sea'), 34.4, 42.32],
  [t('Akdeniz', 'Mediterranean Sea'), 31.4, 35.95],
  [t('Ege Denizi', 'Aegean Sea'), 25.75, 38.5],
].map(([name, lon, lat]) => createLabel(name, 'quiet', new THREE.Vector3(lonToX(lon), 0, latToZ(lat))));

const waterLabels = WATERS.map(([name, lon, lat, farthest]) => ({
  ...createLabel(name, 'water', new THREE.Vector3(lonToX(lon), groundY(lon, lat) + 0.002, latToZ(lat))),
  farthest,
}));

const depthLabels = DEPTH_MARKS.map((depth) =>
  createLabel(depth + ' km', 'quiet', new THREE.Vector3(lonToX(26), -depth * DEPTH_SCALE, latToZ(35.8))),
);

const lossLabels = Array.from({ length: 8 }, () => createLabel('', 'loss', new THREE.Vector3()));

const gapLabels = [
  [t("Marmara, 1766'dan beri sessiz", 'Marmara, quiet since 1766'), 28.2, 40.9],
  [t("Yedisu, 1784'ten beri sessiz", 'Yedisu, quiet since 1784'), 40.3, 39.55],
].map(([name, lon, lat]) => createLabel(name, 'highlight', new THREE.Vector3(lonToX(lon), 0.05, latToZ(lat))));

const faultLabels = [
  [t('Kuzey Anadolu Fayı', 'North Anatolian Fault'), 34.6, 41.12],
  [t('Doğu Anadolu Fayı', 'East Anatolian Fault'), 39.2, 38.62],
  [t('Kuzey Anadolu Fayı', 'North Anatolian Fault'), 38.6, 40.08],
].map(([name, lon, lat]) =>
  createLabel(name, 'fault', new THREE.Vector3(lonToX(lon), groundY(lon, lat) + 0.03, latToZ(lat))),
);

/* Large names in the opening of the film: seas, continents, plates */
const openingLabels = [
  ...OPENING_NAMES.map(([name, lon, lat, start, end, style]) => ({
    ...createLabel(name, 'large ' + style, new THREE.Vector3(lonToX(lon), 0.05, latToZ(lat))),
    opacity: () => clamp((filmTime - start) / 0.7) * clamp((end - filmTime) / 0.5),
  })),
  ...plates.map((plate) => ({
    ...createLabel(plate.name, 'large plate', plate.position),
    opacity: () => plate.opacity,
  })),
];

/* Year and length of the ruptures in the film */
const lengthLabels = mapLabels.map((entry) => ({ ...createLabel('', 'length', entry.position), entry }));

export const stationLabel = createLabel('', 'highlight', stationMarker.position);

stationLabel.width = 0;

const recentLabel = createLabel('', 'highlight', new THREE.Vector3());

const districtLabels = Array.from({ length: 40 }, () => createLabel('', '', new THREE.Vector3()));

let labelledPlace = null;

let labelledArea = null;

patchListeners.push((changed) => {
  for (const label of [...cityLabels, ...waterLabels, ...faultLabels, ...districtLabels])
    if (label.position) {
      const lon = xToLon(label.position.x),
        lat = zToLat(label.position.z);
      if (changed.some((piece) => covers(piece, lon, lat))) label.position.y = groundY(lon, lat) + 0.004;
    }
  labelledArea = null;
});

export const scratch = new THREE.Vector3();

export function updateLabels() {
  const taken = [...state.blockedAreas];
  const card = $('card');
  if (!card.hidden) {
    const box = card.getBoundingClientRect();
    taken.push([box.left, box.top, box.right, box.bottom]);
  }
  if (state.mode === 'film' && +$('film-distance').style.opacity) {
    const box = $('film-distance').getBoundingClientRect();
    taken.push([box.left - 8, box.top, box.right, box.bottom]);
  }
  const placeLabel = (label, visible, width, centred = 1, offsetY = 0, keepInside = false) => {
    if (visible) {
      scratch.copy(label.position).project(camera);
      const screenX = ((scratch.x + 1) / 2) * state.width,
        y = ((1 - scratch.y) / 2) * state.height + offsetY,
        wanted = centred ? screenX - width / 2 : screenX + 7,
        x = keepInside ? clamp(wanted, 8, state.width - width - 8) : wanted;
      visible = scratch.z < 1 && x > 4 && x + width < state.width - 4 && y > 10 && y < state.height - 12;
      if (visible)
        for (const box of taken)
          if (x < box[2] && x + width > box[0] && y - 9 < box[3] && y + 9 > box[1]) {
            visible = false;
            break;
          }
      if (visible) {
        taken.push([x - 3, y - 10, x + width + 3, y + 10]);
        label.element.style.transform = `translate(${x.toFixed(1)}px,${(y - 10).toFixed(1)}px)`;
      }
    }
    const display = visible ? '' : 'none';
    if (label.element.style.display !== display) label.element.style.display = display;
  };
  const isOpening = state.mode === 'film' && filmTime < FILM_MARKS.opening;
  for (const label of openingLabels) {
    const opacity = isOpening ? label.opacity() : 0;
    placeLabel(label, opacity > 0, label.text.length * (state.width < 700 ? 9.5 : 15), 1, 0, true);
    if (opacity > 0) label.element.style.opacity = opacity.toFixed(2);
  }
  for (const label of lengthLabels) {
    const { text, opacity, offset } = label.entry,
      visible = state.mode === 'film' && opacity > 0;
    if (visible && label.element.textContent !== text) label.element.textContent = text;
    placeLabel(label, visible, text.length * 8.2, 1, offset);
    if (visible) label.element.style.opacity = opacity.toFixed(2);
  }
  const losses =
    state.mode === 'film'
      ? filmLosses.filter(({ progress }) => progress > 0.15)
      : state.mode === 'earthquake' && state.lossProgress > 0.15
        ? EARTHQUAKES[state.selected].clusters.map((cluster) => ({ cluster, progress: state.lossProgress }))
        : [];
  lossLabels.forEach((label, i) => {
    const { cluster, progress } = losses[i] ?? {};
    if (cluster) {
      const text = cluster.name + ' ' + formatNumber(Math.round(cluster.deaths * smoothstep(clamp(progress))));
      if (label.element.textContent !== text) label.element.textContent = text;
      label.position.copy(cluster.position);
      label.position.y = cluster.y + cluster.height * 0.96 * uniforms.uBy.value;
    }
    placeLabel(label, !!cluster, cluster ? cluster.name.length * 8.4 + 56 : 0, 1, -12);
  });
  placeLabel(
    stationLabel,
    !!state.station && !CITIES.some((city) => city[0] === state.station.name),
    stationLabel.width,
    1,
    -24,
  );
  const recent = state.mode === 'recent' && state.depthView < 0.3 ? selectedRecent : null;
  if (recent) {
    const text = `M ${formatNumber(recent.magnitude, 1)}`;
    if (recentLabel.element.textContent !== text) recentLabel.element.textContent = text;
    recentLabel.position.copy(recent.position);
  }
  placeLabel(recentLabel, !!recent, 44, 1, -46);
  gapLabels.forEach((label) =>
    placeLabel(
      label,
      ((state.mode === 'overview' && state.overviewTime >= OVERVIEW_END) ||
        (state.mode === 'film' && filmTime > FILM_MARKS.marmara && label === gapLabels[0])) &&
        state.depthView < 0.3,
      label.text.length * 7.6,
    ),
  );
  faultLabels.forEach((label, i) =>
    placeLabel(
      label,
      state.depthView < 0.3 &&
        ((state.mode === 'overview' && state.overviewTime >= OVERVIEW_END && i < 2) ||
          (state.mode === 'film' &&
            filmTime > FILM_MARKS.faultNames[0] &&
            filmTime < FILM_MARKS.faultNames[1] &&
            i < 2) ||
          (state.mode === 'earthquake' &&
            !(state.lossProgress > 0.15) &&
            (i === 1
              ? /^(2020a|2023)/.test(EARTHQUAKES[state.selected].id)
              : EARTHQUAKES[state.selected].year < 2000))),
      label.text.length * 7.4,
      1,
      i === 2 ? -22 : -20,
    ),
  );
  depthLabels.forEach((label) => placeLabel(label, state.depthView > 0.6, 50, 0));
  if (labelledPlace !== state.place) {
    labelledPlace = state.place;
    const shown = state.place
      ? districts.filter((district) => district.province === (state.place.province || state.place.name))
      : [];
    districtLabels.forEach((label, i) => {
      const district = shown[i];
      label.shown = !!district;
      if (district) {
        label.element.textContent = district.name;
        label.width = district.name.length * 7.4;
        label.position.set(lonToX(district.centre[0]), groundY(...district.centre) + 0.015, latToZ(district.centre[1]));
      }
    });
  }
  if (state.mode !== 'place' || !state.place) {
    const nearGround =
        camera.position.distanceTo(controls.target) < 1.5 &&
        state.depthView < 0.3 &&
        districts.length &&
        detailAt(xToLon(controls.target.x), zToLat(controls.target.z)),
      area = nearGround ? Math.round(controls.target.x * 6) + ',' + Math.round(controls.target.z * 6) : null;
    if (area !== labelledArea) {
      labelledArea = area;
      labelledPlace = null;
      const shown = nearGround
        ? districts
            .map((district) => [
              distanceKm(district.centre, [xToLon(controls.target.x), zToLat(controls.target.z)]),
              district,
            ])
            .filter(
              (entry) =>
                entry[0] < 75 &&
                !CITIES.some((city) => city[0] === entry[1].name || city[0] + ' Merkez' === entry[1].name),
            )
            .sort((a, b) => a[0] - b[0])
            .slice(0, state.width < 700 ? 7 : camera.position.distanceTo(controls.target) < 0.7 ? 20 : 14)
        : [];
      districtLabels.forEach((label, i) => {
        const district = shown[i]?.[1];
        label.shown = !!district;
        if (district) {
          const name = district.name.replace(/ Merkez$/, '').replace('Elâzığ', 'Elazığ');
          label.element.textContent = name;
          label.width = name.length * 7.4;
          label.position.set(
            lonToX(district.centre[0]),
            groundY(...district.centre) + 0.004,
            latToZ(district.centre[1]),
          );
        }
      });
    }
  } else labelledArea = null;
  districtLabels.forEach((label) =>
    placeLabel(label, ((state.mode === 'place' && state.place) || labelledArea) && label.shown, label.width || 0),
  );
  const distance = camera.position.distanceTo(controls.target),
    maxCities = state.width < 700 ? (distance > 14 ? 6 : 10) : distance > 11 ? 10 : distance > 6.5 ? 16 : 26;
  cityLabels.forEach((label, i) => {
    const arrival =
        state.quake &&
        !(state.mode === 'film' && state.lossProgress > 0) &&
        state.quake.time >= state.quake.cityArrivals[i] &&
        state.quake.time < state.quake.end &&
        state.quake.cityArrivals[i] < state.quake.ruptureEnd + 34
          ? state.quake.cityArrivals[i]
          : 0,
      badgeText = arrival ? Math.max(1, Math.round(arrival)) + t(' sn', ' s') : '';
    if (label.badge.textContent !== badgeText) {
      label.badge.textContent = badgeText;
      if (badgeText && !reducedMotion) {
        label.element.classList.add('shaken');
        setTimeout(() => label.element.classList.remove('shaken'), 1000);
      }
    }
    placeLabel(
      label,
      (state.mode !== 'place' || !state.place) &&
        !isOpening &&
        i < maxCities &&
        !losses.some(({ cluster }) => cluster.name === label.text),
      label.text.length * 7.5 + (badgeText ? 42 : 0),
    );
  });
  seaLabels.forEach((label) =>
    placeLabel(label, distance > 9 && state.depthView < 0.4 && !isOpening, label.text.length * 7),
  );
  waterLabels.forEach((label) =>
    placeLabel(
      label,
      distance < label.farthest && state.mode !== 'film' && state.depthView < 0.3,
      label.text.length * 7,
    ),
  );
}
