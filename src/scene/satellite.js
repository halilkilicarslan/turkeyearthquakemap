// Two satellite images on the ground, one on each side of a line on the screen. The shader of the ground draws them,
// see map.js, so they follow the relief in every resolution.
import { BOUNDS } from '../geo.js';
import { loadFile } from '../data.js';
import { satelliteFile } from '../content/satellite.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { createTexture, renderer, uniforms } from './scene.js';

const KEPT = 4;

/** file → texture, the one used last at the end */
const textures = new Map();

async function loadTexture(file) {
  const texture = textures.get(file) ?? createTexture(await loadFile(file, 'image/webp', 0));
  textures.delete(file);
  textures.set(file, texture);
  return texture;
}

const showRuptures = (visible) => {
  for (const { ruptures } of EARTHQUAKES) for (const { group } of ruptures) group.visible = visible;
};

/** Resolves with a function that puts both images on the map. Rejects when one cannot be downloaded. */
export async function loadSatellite(place, { date, before }) {
  const [older, newer] = await Promise.all([before, date].map((day) => loadTexture(satelliteFile(place, day)))),
    [west, east, south, north] = place.bounds;
  return () => {
    uniforms.uSatelliteBefore.value = older;
    uniforms.uSatelliteAfter.value = newer;
    uniforms.uSatelliteBox.value.set(
      (west - BOUNDS.west) / 20,
      (BOUNDS.north - north) / 7.3,
      20 / (east - west),
      7.3 / (north - south),
    );
    uniforms.uSatellite.value = 1;
    for (const [file, texture] of textures) {
      if (textures.size <= KEPT) break;
      if (texture === older || texture === newer) continue;
      textures.delete(file);
      texture.image.close?.();
      texture.dispose();
    }
  };
}

/** The lines of the map are up to a few kilometres off. This close they would mark the wrong streets. */
export const hideLines = () => showRuptures(false);

export function hideSatellite() {
  uniforms.uSatellite.value = 0;
  showRuptures(true);
}

/** share: position of the line, from 0 at the left edge of the screen to 1 */
export function setSplit(share) {
  uniforms.uSplit.value = share * renderer.domElement.width;
}
