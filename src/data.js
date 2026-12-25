// Loads the data files. Modules that import this one wait until the first view is ready.
import { t } from './language.js';
import { preload, dataUrl } from './assets.js';
import { $, formatNumber } from './utils.js';

const FIRST_LOAD_BYTES = 3.2e6;

let loadedBytes = 0;

export async function loadFile(path, type, countBytes = 1) {
  const response = await (preload[path] || fetch(dataUrl(path)));
  if (!response.ok) throw new Error(path);
  const reader = response.body.getReader(),
    chunks = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    if (countBytes && $('loading')) {
      loadedBytes += value.length;
      $('loading').textContent =
        `${t('Harita yükleniyor', 'Loading the map')}, ${formatNumber(loadedBytes / 1e6, 1)} / ${formatNumber(FIRST_LOAD_BYTES / 1e6, 1)} MB`;
    }
  }
  const blob = new Blob(chunks, { type: type });
  return type[0] === 'i'
    ? createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
    : blob.text();
}

export const [heightImage, colorImage, maskImage, rupturesJson, faultsJson, earthquakesCsv, provincesJson] =
  await Promise.all([
    loadFile('base/height.png', 'image/png'),
    loadFile('base/color.webp', 'image/webp'),
    loadFile('base/mask.png', 'image/png'),
    loadFile('ruptures.json', 'text/plain'),
    loadFile('faults.json', 'text/plain'),
    loadFile('earthquakes.csv', 'text/plain'),
    loadFile('provinces.json', 'text/plain'),
  ]);

export const ruptures = Object.fromEntries(JSON.parse(rupturesJson).map((rupture) => [rupture.id, rupture.paths]));

export const faults = JSON.parse(faultsJson);

export const provinces = JSON.parse(provincesJson);

export let districts = [];

export const districtsReady = loadFile('districts.json', 'text/plain', 0)
  .then((text) => {
    districts = JSON.parse(text);
  })
  .catch(() => {});
