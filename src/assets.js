import { isEnglish } from './language.js';

// Where the site begins, also in a subfolder. This file is one folder below it, in src/ and in the build in assets/.
// A complete address: the address of the page changes with every view, so nothing may be relative to it.
const script = import.meta.url; // Vite would take new URL('../', import.meta.url) for a file
export const ROOT = new URL('../', script).href;

export const dataUrl = (path) => `${ROOT}data/${path}`;

// Optional: not part of the repository, see DATA_LICENSES.md. Everything works without it.
export const NARRATION_URL = `${ROOT}${isEnglish ? 'narration/en/film' : 'narration'}.mp3`;

/** Optional in the same way: the story of one earthquake. */
export const storyVoiceUrl = (id) => `${ROOT}narration/${isEnglish ? 'en/' : ''}${id}.mp3`;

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
