// Loads the data files. Modules that import this one wait until the first view is ready.
import { preload, dataUrl } from './assets.js';
import { $, formatNumber } from './utils.js';

const FIRST_LOAD_BYTES = 3.1e6;

let loadedBytes = 0;

export async function loadFile(u, tip, say = 1) {
  const r = await (preload[u] || fetch(dataUrl(u)));
  if (!r.ok) throw new Error(u);
  const o = r.body.getReader(),
    p = [];
  for (;;) {
    const { done, value } = await o.read();
    if (done) break;
    p.push(value);
    if (say && $('yuk')) {
      loadedBytes += value.length;
      $('yuk').textContent =
        `Harita yükleniyor, ${formatNumber(loadedBytes / 1e6, 1)} / ${formatNumber(FIRST_LOAD_BYTES / 1e6, 1)} MB`;
    }
  }
  const b = new Blob(p, { type: tip });
  return tip[0] === 'i' ? createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) : b.text();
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

export const ruptures = Object.fromEntries(JSON.parse(rupturesJson).map((o) => [o.k, o.p]));

export const faults = JSON.parse(faultsJson);

export const provinces = JSON.parse(provincesJson);

export let districts = [];

export const districtsReady = loadFile('districts.json', 'text/plain', 0)
  .then((t) => {
    districts = JSON.parse(t);
  })
  .catch(() => {});
