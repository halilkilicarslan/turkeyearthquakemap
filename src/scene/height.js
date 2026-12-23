// Ground height of the whole map.
import { clamp } from '../utils.js';
import { BOUNDS, HEIGHT_SCALE } from '../geo.js';
import { heightImage } from '../data.js';

const gridWidth = heightImage.width;

const gridHeight = heightImage.height;

const gridCanvas = new OffscreenCanvas(gridWidth, gridHeight);

const gridContext = gridCanvas.getContext('2d', { willReadFrequently: true });

gridContext.drawImage(heightImage, 0, 0);

const gridPixels = gridContext.getImageData(0, 0, gridWidth, gridHeight).data;

const heights = new Float32Array(gridWidth * gridHeight);

for (let i = 0; i < heights.length; i++) heights[i] = gridPixels[i * 4] * 256 + gridPixels[i * 4 + 1] - 5000;

export const baseHeight = (b, e) => {
  const u = clamp(((b - BOUNDS.w) / 20) * (gridWidth - 1), 0, gridWidth - 1.01),
    v = clamp(((BOUNDS.n - e) / 7.3) * (gridHeight - 1), 0, gridHeight - 1.01),
    i = u | 0,
    j = v | 0,
    f = u - i,
    g = v - j,
    q = j * gridWidth + i;
  return (
    (heights[q] * (1 - f) + heights[q + 1] * f) * (1 - g) +
    (heights[q + gridWidth] * (1 - f) + heights[q + gridWidth + 1] * f) * g
  );
};

/* 30 m terrain patches: loaded on demand and fitted into the map */
export const PATCHES = [
  ['marmara', 'kb', 28, 29, 40.4, 41.6, '1011'],
  ['bosphorus', 'kb', 29, 30, 41, 41.6, '0101'],
  ['izmit', 'kb', 29, 31.7, 40.4, 41, '0110'],
  ['maras', 'maras', 36, 38, 37, 38, '1101'],
  ['hatay', 'maras', 35.7, 37, 36, 37, '1110'],
  ['erzincan', 'erzincan', 38.9, 40.6, 39.605, 40.1, '1111'],
  ['elazig', 'elazig', 38.1, 39.9, 38, 38.9, '1111'],
  ['van', 'van', 43, 44, 38.2, 39.3, '1111'],
  ['izmir', 'izmir', 26.2, 27.9, 37.5, 38.7, '1111'],
].map(([k, g, a, b, c, d, i]) => ({
  k,
  g,
  b: [a, b, c, d],
  i: [...i].map(Number),
  n: [Math.round((b - a) * 400), Math.round((d - c) * 400)],
}));

export const patchAt = (b, e) => PATCHES.find((q) => b >= q.b[0] && b <= q.b[1] && e >= q.b[2] && e <= q.b[3]);

export const patchHeight = (q, b, e) => {
  const [w, h] = q.n,
    u = clamp(((b - q.b[0]) / (q.b[1] - q.b[0])) * w, 0, w - 0.01),
    v = clamp(((q.b[3] - e) / (q.b[3] - q.b[2])) * h, 0, h - 0.01),
    i = u | 0,
    j = v | 0,
    f = u - i,
    g = v - j,
    o = j * (w + 1) + i,
    H = q.H;
  return (H[o] * (1 - f) + H[o + 1] * f) * (1 - g) + (H[o + w + 1] * (1 - f) + H[o + w + 2] * f) * g;
};

export const groundY = (b, e) => {
  const q = patchAt(b, e);
  return q?.H ? Math.max(patchHeight(q, b, e), -100) * HEIGHT_SCALE : Math.max(baseHeight(b, e), -300) * HEIGHT_SCALE;
};
