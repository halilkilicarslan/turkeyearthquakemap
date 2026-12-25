// The earthquakes of the last days from EMSC, the Euro-Mediterranean Seismological Centre. It collects the reports of
// AFAD, Kandilli and others, allows other sites to read them and gives them under CC BY 4.0. No browser needed here.
import { BOUNDS } from './geo.js';

export const RECENT_DAYS = 7;

export const RECENT_MAGNITUDE = 2;

/** EMSC asks live maps not to show data that is older than ten minutes. */
export const REFRESH_MS = 5 * 60_000;

const DAY_MS = 864e5;

/** From the last 24 hours. */
export const isNew = ({ time }, now) => now - time < DAY_MS;

const TIMEOUT_MS = 15_000;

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

/** Newest first. Leaves out explosions, rows that are not complete and everything outside the map or the seven days. */
export function parseRecent(answer, now) {
  if (!Array.isArray(answer?.features)) throw new Error('Not a list of earthquakes');
  return answer.features
    .map(({ id, properties }) => ({
      id: String(id),
      lon: properties?.lon,
      lat: properties?.lat,
      depth: properties?.depth,
      magnitude: properties?.mag,
      time: Date.parse(properties?.time),
      type: properties?.evtype,
    }))
    .filter(
      ({ lon, lat, magnitude, time, type }) =>
        // "ke" is a known earthquake, "se" a suspected one.
        (type === 'ke' || type === 'se') &&
        inside(lon, BOUNDS.west, BOUNDS.east) &&
        inside(lat, BOUNDS.south, BOUNDS.north) &&
        inside(magnitude, RECENT_MAGNITUDE, 10) &&
        inside(time, now - RECENT_DAYS * DAY_MS, now + REFRESH_MS),
    )
    .sort((a, b) => b.time - a.time);
}

export async function fetchRecent() {
  const now = Date.now(),
    response = await fetch(recentUrl(now), { signal: AbortSignal.timeout(TIMEOUT_MS), credentials: 'omit' });
  // 204 is the answer of the service when nothing was found.
  if (response.status === 204) return [];
  if (!response.ok) throw new Error(`EMSC: ${response.status}`);
  return parseRecent(await response.json(), now);
}
