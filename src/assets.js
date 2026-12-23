// Data file locations. BASE_URL keeps the paths working when the site is served from a subfolder.
const BASE = import.meta.env.BASE_URL;

export const dataUrl = (path) => `${BASE}data/${path}`;

// Optional: not part of the repository, see DATA_LICENSES.md. The film plays without narration when it is missing.
export const NARRATION_URL = `${BASE}narration.mp3`;

// Everything the first view needs, requested once and in parallel.
const FIRST_VIEW = [
  'base/height.png',
  'base/color.webp',
  'base/mask.png',
  'ruptures.json',
  'faults.json',
  'earthquakes.csv',
  'provinces.json',
];
export const preload = Object.fromEntries(FIRST_VIEW.map((path) => [path, fetch(dataUrl(path))]));
