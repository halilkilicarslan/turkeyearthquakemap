// Film: how many kilometres of the fault have broken.
import * as THREE from 'three';
import { $, clamp, formatNumber } from '../utils.js';
import { latToZ, lonToX } from '../geo.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { FILM_CHAIN, FILM_DISTANCES, FILM_QUAKES } from '../content/film.js';
import { groundY } from '../scene/height.js';
import { brokenShare } from '../waves.js';

const kilometres = (value) => `${formatNumber(Math.round(value))} km`;

/** The same speed as the rupture on the map: film.js plays it in `duration` seconds. */
function lengthOverTime(id) {
  const [, start, duration] = FILM_QUAKES.find((entry) => entry[0] === id),
    { ruptures, ruptureKm } = EARTHQUAKES.find((quake) => quake.id === id),
    share = brokenShare(ruptures),
    end = Math.max(...ruptures.map((rupture) => rupture.end));
  return { start, length: (time) => (ruptureKm ?? 0) * share(((time - start) / duration) * end) };
}

const counters = FILM_DISTANCES.map(([id, end, text]) => ({ ...lengthOverTime(id), end, text }));

/** Lengths that stay on the map while the chain moves west. */
export const chainLabels = FILM_CHAIN.ids.map(([id, offset]) => {
  const { points } = EARTHQUAKES.find((quake) => quake.id === id).ruptures[0],
    [lon, lat] = points[points.length >> 1];
  return {
    ...lengthOverTime(id),
    offset,
    year: EARTHQUAKES.find((quake) => quake.id === id).year,
    position: new THREE.Vector3(lonToX(lon), groundY(lon, lat) + 0.02, latToZ(lat)),
    text: '',
    opacity: 0,
  };
});

export function updateDistances(time) {
  const box = $('fkm'),
    counter = counters.find(({ start, end }) => time >= start && time < end);
  if (counter) {
    const length = counter.length(time),
      number = length ? kilometres(length) : '';
    if (box.firstElementChild.textContent !== number) box.firstElementChild.textContent = number;
    if (box.lastElementChild.textContent !== counter.text) box.lastElementChild.textContent = counter.text;
  }
  box.style.opacity = counter ? Math.min(clamp((time - counter.start) / 0.4), clamp((counter.end - time) / 0.5)) : 0;
  for (const label of chainLabels) {
    label.opacity =
      clamp((time - Math.max(label.start, FILM_CHAIN.start)) / 0.3) * clamp((FILM_CHAIN.end - time) / 0.6);
    if (label.opacity) label.text = `${label.year}  ${kilometres(label.length(time))}`;
  }
}
