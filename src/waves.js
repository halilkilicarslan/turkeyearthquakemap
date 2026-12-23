// Starts the rupture and wave animation of an earthquake.
import { RUPTURE_SPEED, S_WAVE_SPEED, latToZ, lonToX } from './geo.js';
import { state } from './state.js';
import { CITIES } from './content/cities.js';
import { uniforms } from './scene/scene.js';
import { waveSources } from './scene/ruptures.js';
import { placeStation } from './station.js';

export function startQuake(parts, magnitude, playbackSpeed) {
  const sources = waveSources(parts);
  uniforms.uN.value = sources.length;
  sources.forEach((source, i) => uniforms.uS.value[i].set(...source));
  state.quake = {
    time: -1e-3,
    ruptures: parts,
    sources,
    strength: 0.8 + (magnitude - 5) * 0.52,
    ruptureEnd: Math.max(...parts.map((rupture) => rupture.end)),
  };
  state.quake.end = state.quake.ruptureEnd + 62;
  state.quake.playbackSpeed = playbackSpeed || state.quake.end / 8;
  state.quake.cityArrivals = CITIES.map(([, lon, lat]) =>
    Math.min(
      ...sources.map(
        (source) => source[2] + (Math.hypot(lonToX(lon) - source[0], latToZ(lat) - source[1]) * 100) / S_WAVE_SPEED,
      ),
    ),
  );
  const times = parts
      .flatMap((rupture) => rupture.along.map((distance) => rupture.delay + Math.abs(distance) / RUPTURE_SPEED))
      .sort((a, b) => a - b),
    length = parts.reduce((sum, rupture) => sum + Math.max(...rupture.along) - Math.min(...rupture.along), 0);
  state.quake.length = length;
  state.quake.brokenKm = (time) => {
    let low = 0,
      high = times.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      times[middle] <= time ? (low = middle + 1) : (high = middle);
    }
    return (low / times.length) * length;
  };
  for (const rupture of parts) {
    rupture.uniforms.uE.value = -1;
    rupture.uniforms.uSelected.value = 1;
  }
  state.paused = false;
  if (state.station) placeStation(state.station.lon, state.station.lat, state.station.name);
}
