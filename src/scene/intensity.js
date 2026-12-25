// Shaking map of the selected earthquake: estimated intensity from USGS ShakeMap, spread over the terrain.
import * as THREE from 'three';
import INTENSITY_MAPS from '../content/intensity.json';
import { BOUNDS } from '../geo.js';
import { state } from '../state.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { loadFile } from '../data.js';
import { intensityUniforms } from './intensity-shader.js';

/** Area, source and observations of the map, or the reason why there is none. See scripts/data/build-intensity.mjs */
export const intensityInfo = (quake) => INTENSITY_MAPS[quake.id];

export const hasIntensity = () => state.mode === 'earthquake' && !intensityInfo(EARTHQUAKES[state.selected]).missing;

/** The map on the ground: { id, bounds, width, height, values } */
let current = null;

let requested = null;

let loading = false;

export const isIntensityLoading = () => loading;

/** Resolves when the map of the selected earthquake is on the ground or could not be loaded. */
export let intensityReady = Promise.resolve();

function readValues(image) {
  const canvas = new OffscreenCanvas(image.width, image.height),
    context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, image.width, image.height).data;
  return Uint8Array.from({ length: image.width * image.height }, (_, i) => pixels[i * 4]);
}

function putOnGround(id, image) {
  const [west, east, south, north] = intensityInfo({ id }).bounds,
    { width, height } = image,
    values = readValues(image),
    texture = new THREE.DataTexture(values, width, height, THREE.RedFormat);
  image.close();
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  intensityUniforms.uIntensity.value.dispose();
  intensityUniforms.uIntensity.value = texture;
  // From the coordinates of the map to those of the picture. The bounds are the centres of its outermost pixels.
  const scaleX = (20 / (east - west)) * (1 - 1 / width),
    scaleY = (7.3 / (north - south)) * (1 - 1 / height);
  intensityUniforms.uIntensityArea.value.set(
    0.5 / width - ((west - BOUNDS.west) / 20) * scaleX,
    0.5 / height - ((BOUNDS.north - north) / 7.3) * scaleY,
    scaleX,
    scaleY,
  );
  current = { id, bounds: [west, east, south, north], width, height, values };
}

export function loadIntensity(quake) {
  const { id } = quake;
  requested = id;
  if (current?.id === id) return;
  current = null;
  intensityUniforms.uIntensityLevel.value = 0;
  loading = !intensityInfo(quake).missing;
  if (!loading) return;
  intensityReady = loadFile(`intensity/${id}.png`, 'image/png', 0)
    .then((image) => (requested === id ? putOnGround(id, image) : image.close()))
    .catch(() => {}) // the earthquake can be told without it
    .finally(() => {
      if (requested === id) loading = false;
    });
}

/** Intensity at a point, null outside the map or while it loads. */
export function intensityAt(lon, lat) {
  if (!current || current.id !== EARTHQUAKES[state.selected].id) return null;
  const { bounds, width, height, values } = current,
    [west, east, south, north] = bounds,
    column = Math.round(((lon - west) / (east - west)) * (width - 1)),
    row = Math.round(((north - lat) / (north - south)) * (height - 1));
  if (column < 0 || row < 0 || column >= width || row >= height) return null;
  return values[row * width + column] / 10 || null;
}

const SETTLED = 30; // seconds after the rupture, from then on the rest of the map appears faster than the wave

export function updateIntensity(delta) {
  const visible = hasIntensity() && current && state.intensityOn && state.depthView < 0.3,
    level = intensityUniforms.uIntensityLevel;
  level.value += ((visible ? 1 : 0) - level.value) * Math.min(1, delta * 3);
  if (!hasIntensity() || !state.quake) return;
  const { time, end, ruptureEnd } = state.quake;
  // The colours follow the strong wave. The animation ends before the wave has left the map.
  intensityUniforms.uIntensityTime.value = time >= end ? 1e6 : time + Math.max(0, time - ruptureEnd - SETTLED) * 12;
}

/** The colours have reached the point where the ground is measured. */
export const stationShaken = () => intensityUniforms.uIntensityTime.value >= state.station.sArrival;
