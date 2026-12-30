// The earthquakes of the last days from two sources. No browser needed here.
// EMSC, the Euro-Mediterranean Seismological Centre, collects the reports of AFAD, Kandilli and others, allows other
// sites to read them and gives them under CC BY 4.0. SİSMAR is an independent project that computes earthquakes from
// the records of seismic stations by itself. Its list comes through worker/index.js.
import { BOUNDS } from './geo.js';
import { SISMAR_PATH } from '../worker/sismar.js';

export const RECENT_DAYS = 7;

export const RECENT_MAGNITUDE = 2;

/** EMSC asks live maps not to show data that is older than ten minutes. */
export const REFRESH_MS = 5 * 60_000;

const DAY_MS = 864e5;

/** From the last 24 hours. */
export const isNew = ({ time }, now) => now - time < DAY_MS;

export function recentUrl(now) {
  const query = new URLSearchParams({
    format: 'json',
    start: new Date(now - RECENT_DAYS * DAY_MS).toISOString().slice(0, 19),
    minmag: RECENT_MAGNITUDE,
    minlat: BOUNDS.south,
    maxlat: BOUNDS.north,
    minlon: BOUNDS.west,
    maxlon: BOUNDS.east,
    limit: 5000,
  });
  return `https://www.seismicportal.eu/fdsnws/event/1/query?${query}`;
}

const inside = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;

/** Newest first. Leaves out rows that are not complete and everything outside the map or the seven days. */
const onMap = (quakes, now) =>
  quakes
    .filter(
      ({ lon, lat, magnitude, time }) =>
        inside(lon, BOUNDS.west, BOUNDS.east) &&
        inside(lat, BOUNDS.south, BOUNDS.north) &&
        inside(magnitude, RECENT_MAGNITUDE, 10) &&
        inside(time, now - RECENT_DAYS * DAY_MS, now + REFRESH_MS),
    )
    .sort((a, b) => b.time - a.time);

export function parseEmsc(answer, now) {
  if (!Array.isArray(answer?.features)) throw new Error('Not a list of earthquakes');
  const quakes = answer.features
    // "ke" is a known earthquake, "se" a suspected one. The others are explosions and the like.
    .filter(({ properties }) => ['ke', 'se'].includes(properties?.evtype))
    .map(({ id, properties }) => ({
      id: String(id),
      lon: properties.lon,
      lat: properties.lat,
      depth: properties.depth,
      magnitude: properties.mag,
      time: Date.parse(properties.time),
    }));
  return onMap(quakes, now);
}

/**
 * An earthquake is uncertain if SİSMAR grades its solution D, the weakest of four, if it is the first solution
 * ("ilk"), or if the magnitude comes from the P wave alone (MLp).
 */
export function parseSismar(answer, now) {
  if (!Array.isArray(answer)) throw new Error('Not a list of earthquakes');
  const quakes = answer.filter(Boolean).map(({ id, lon, lat, depth, mag, magtype, grade, status, t0 }) => ({
    id: String(id),
    lon,
    lat,
    depth,
    magnitude: mag,
    time: t0 * 1000,
    uncertain: grade === 'D' || status === 'ilk' || magtype === 'MLp',
  }));
  return onMap(quakes, now);
}

/** The first one is shown until the visitor chooses. Root: where the site begins. */
export const SOURCES = {
  emsc: { name: 'EMSC', url: recentUrl, parse: parseEmsc, timeout: 15_000 },
  // Longer than worker/sismar-list.js waits for SİSMAR.
  sismar: { name: 'SİSMAR', url: (now, root) => root + SISMAR_PATH, parse: parseSismar, timeout: 55_000 },
};

/** updated: when the source gave the list. The server of this site can hand on one that is some minutes old. */
export async function fetchRecent({ name, url, parse, timeout }, root) {
  const now = Date.now(),
    response = await fetch(url(now, root), { signal: AbortSignal.timeout(timeout), credentials: 'omit' });
  // 204 is the answer of EMSC when nothing was found.
  if (response.status === 204) return { quakes: [], updated: now };
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  const quakes = parse(await response.json(), now),
    modified = name === SOURCES.sismar.name ? Date.parse(response.headers.get('Last-Modified')) : NaN;
  return { quakes, updated: modified < now ? modified : Date.now() };
}
