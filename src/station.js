// Seismometer: arrival times, and an illustrative motion curve where there is no recording.
import { t } from './language.js';
import { $, clamp } from './utils.js';
import { P_WAVE_SPEED, S_WAVE_SPEED, distanceKm, latToZ, lonToX } from './geo.js';
import { state } from './state.js';
import { CITIES } from './content/cities.js';
import { groundY } from './scene/height.js';
import { stationMarker } from './scene/station-marker.js';
import { stationLabel } from './ui/labels.js';

/** record: what a real station measured here, see recorded-stations.js */
export function placeStation(lon, lat, name, record = null) {
  if (!name) {
    let shortest = 1e9,
      nearest;
    for (const [city, cityLon, cityLat] of CITIES) {
      const distance = distanceKm([cityLon, cityLat], [lon, lat]);
      if (distance < shortest) {
        shortest = distance;
        nearest = city;
      }
    }
    name = shortest < 6 ? nearest : t(`${nearest} yakını`, `near ${nearest}`);
  }
  const x = lonToX(lon),
    z = latToZ(lat);
  let sArrival = 1e9,
    pArrival = 1e9,
    closest = 1e9;
  for (const source of state.quake.sources) {
    const distance = Math.hypot(x - source[0], z - source[1]) * 100;
    sArrival = Math.min(sArrival, source[2] + distance / S_WAVE_SPEED);
    pArrival = Math.min(pArrival, source[2] + distance / P_WAVE_SPEED);
    closest = Math.min(closest, distance);
  }
  state.station = {
    lon,
    lat,
    name,
    record,
    sArrival,
    pArrival,
    distance: closest,
    strength: clamp(1.25 / (1 + closest / 55), 0.07, 1),
    phase: state.station?.phase || Math.random() * 99,
  };
  stationMarker.position.set(x, groundY(lon, lat) + 0.03, z);
  stationMarker.visible = true;
  $('seismogram').hidden = false;
  stationLabel.element.textContent = name;
  stationLabel.width = name.length * 8.6;
}

export const stationMotion = (t) => {
  const { sArrival, pArrival, strength, phase } = state.station,
    wobble = (a, b, c) =>
      Math.sin(t * a + phase) * 0.5 + Math.sin(t * b + phase * 2.1) * 0.32 + Math.sin(t * c + phase * 0.7) * 0.28;
  let value = 0;
  if (t > pArrival)
    value += wobble(5.1, 7.7, 3.9) * Math.min(1, (t - pArrival) / 1.5) * Math.exp(-(t - pArrival) / 22) * 0.26;
  if (t > sArrival)
    value +=
      wobble(1.9, 3.1, 2.4) *
      Math.min(1, (t - sArrival) / 2.5) *
      Math.exp(-Math.max(0, t - sArrival - state.quake.ruptureEnd * 0.35) / 17);
  return value * strength;
};
