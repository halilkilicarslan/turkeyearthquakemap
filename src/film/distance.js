// Film: how many kilometres of the fault have broken.
import * as THREE from 'three';
import { $, clamp, formatNumber, smoothstep } from '../utils.js';
import { latToZ, lonToX } from '../geo.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { FILM_CHAIN, FILM_DISTANCES, FILM_QUAKES, FILM_RECAP } from '../content/film.js';
import { groundY } from '../scene/height.js';
import { brokenShare } from '../waves.js';

const kilometres = (value) => `${formatNumber(Math.round(value))} km`;

const quakeOf = (id) => EARTHQUAKES.find((quake) => quake.id === id);

/** Length of a rupture that starts at a second of the film and is played in `duration` seconds. */
function lengthOverTime(id, start, duration) {
  const { ruptures, ruptureKm } = quakeOf(id),
    share = brokenShare(ruptures),
    end = Math.max(...ruptures.map((rupture) => rupture.end));
  return { start, length: (time) => (ruptureKm ?? 0) * share(((time - start) / duration) * end) };
}

const inFilm = (id) => lengthOverTime(id, ...FILM_QUAKES.find((entry) => entry[0] === id).slice(1, 3));

const recapStart = FILM_RECAP.quakes[0][1],
  recapLength = FILM_RECAP.quakes.at(-1)[1] + FILM_RECAP.duration - recapStart;

const counters = [
  ...FILM_DISTANCES.map(([id, end, text, reality = '']) => ({ ...inFilm(id), end, text, reality })),
  {
    start: recapStart,
    end: FILM_RECAP.end - 2.4,
    // The ruptures overlap, their lengths must not be added up. The total is rounded and counts in steps of ten.
    length: (time) =>
      Math.round((FILM_RECAP.kilometres * smoothstep(clamp((time - recapStart) / recapLength))) / 10) * 10,
    text: FILM_RECAP.text,
    reality: '',
  },
];

function createMapLabel(id, offset, timing, from, until, textAt) {
  const { points } = quakeOf(id).ruptures[0],
    [lon, lat] = points[points.length >> 1];
  return {
    ...timing,
    offset,
    from: Math.max(timing.start, from),
    until,
    textAt,
    position: new THREE.Vector3(lonToX(lon), groundY(lon, lat) + 0.02, latToZ(lat)),
    text: '',
    opacity: 0,
  };
}

/** Next to the rupture: year and length while the chain moves west, only the name before the last chapter. */
export const mapLabels = [
  ...FILM_CHAIN.ids.map(([id, offset]) =>
    createMapLabel(
      id,
      offset,
      inFilm(id),
      FILM_CHAIN.start,
      FILM_CHAIN.end,
      (length) => `${quakeOf(id).year}  ${kilometres(length)}`,
    ),
  ),
  ...FILM_RECAP.quakes.map(([id, start, offset, name = String(quakeOf(id).year)]) =>
    createMapLabel(id, offset, lengthOverTime(id, start, FILM_RECAP.duration), start, FILM_RECAP.end, () => name),
  ),
];

export function updateDistances(time) {
  const box = $('film-distance'),
    counter = counters.find(({ start, end }) => time >= start && time < end);
  if (counter) {
    const length = counter.length(time);
    [length ? kilometres(length) : '', counter.text, counter.reality].forEach((text, i) => {
      if (box.children[i].textContent !== text) box.children[i].textContent = text;
    });
  }
  box.style.opacity = counter ? Math.min(clamp((time - counter.start) / 0.4), clamp((counter.end - time) / 0.5)) : 0;
  for (const label of mapLabels) {
    label.opacity = clamp((time - label.from) / 0.3) * clamp((label.until - time) / 0.6);
    if (label.opacity) label.text = label.textAt(label.length(time));
  }
}
