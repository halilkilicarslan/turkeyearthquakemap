import { isEnglish } from './language.js';

// Data file locations. BASE_URL keeps the paths working when the site is served from a subfolder.
// The English page is one folder further down.
const BASE = isEnglish ? '../' : import.meta.env.BASE_URL;

export const dataUrl = (path) => `${BASE}data/${path}`;

// Optional: not part of the repository, see DATA_LICENSES.md. Everything works without it.
export const NARRATION_URL = `${BASE}${isEnglish ? 'narration/en/film' : 'narration'}.mp3`;

/** Optional in the same way: the story of one earthquake. */
export const storyVoiceUrl = (id) => `${BASE}narration/${isEnglish ? 'en/' : ''}${id}.mp3`;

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
