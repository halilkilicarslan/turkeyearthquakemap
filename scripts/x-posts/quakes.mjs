// Which earthquakes the X account of the map posts, and with which words. No network here, so that the tests can run it.
import { readFileSync } from 'node:fs';
import { BOUNDS, distanceToOutline, findPlace } from '../../src/geo.js';

export const MAGNITUDE = 4.5;

const MINUTE_MS = 60_000;

/** The first magnitude often changes, so a post waits. After the longest age an earthquake is no news any more. */
export const AGE_MS = { youngest: 10 * MINUTE_MS, oldest: 90 * MINUTE_MS };

/** After a large earthquake the aftershocks would fill the account. Only strong ones are posted beyond the limit. */
export const POSTS_PER_DAY = 6;
export const ALWAYS_MAGNITUDE = 5.5;

/** X counts every character of these texts as one. */
export const POST_LENGTH = 280;

const districts = JSON.parse(readFileSync(new URL('../../public/data/districts.json', import.meta.url), 'utf8'));

export function feedUrl(now, since = AGE_MS.oldest) {
  const query = new URLSearchParams({
    format: 'json',
    start: new Date(now - since).toISOString().slice(0, 19),
    minmag: MAGNITUDE,
    minlat: BOUNDS.south,
    maxlat: BOUNDS.north,
    minlon: BOUNDS.west,
    maxlon: BOUNDS.east,
    limit: 1000,
  });
  return `https://www.seismicportal.eu/fdsnws/event/1/query?${query}`;
}

const inside = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;

/** The complete earthquakes of an answer of EMSC that are strong enough and on the map. */
export function parseFeed(answer) {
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
      region: String(properties?.flynn_region ?? '').trim(),
    }))
    .filter(
      ({ lon, lat, magnitude, time, type }) =>
        // "ke" is a known earthquake, "se" a suspected one.
        (type === 'ke' || type === 'se') &&
        inside(lon, BOUNDS.west, BOUNDS.east) &&
        inside(lat, BOUNDS.south, BOUNDS.north) &&
        inside(magnitude, MAGNITUDE, 10) &&
        Number.isFinite(time),
    );
}

// Region names of EMSC. Every one that is outside Türkiye, the first match counts.
const REGIONS = [
  [/^CRETE/, 'Girit, Yunanistan', 'Crete, Greece'],
  [/^DODECANESE ISLANDS/, 'On İki Ada, Yunanistan', 'Dodecanese, Greece'],
  [/^AEGEAN SEA/, 'Ege Denizi', 'Aegean Sea'],
  [/^EASTERN MEDITERRANEAN/, 'Doğu Akdeniz', 'Eastern Mediterranean'],
  [/^BLACK SEA/, 'Karadeniz', 'Black Sea'],
  [/^CYPRUS/, 'Kıbrıs çevresi', 'Cyprus region'],
  [/^TURKEY-IRAN BORDER/, 'İran sınırı', 'Iranian border'],
  [/^TURKEY-IRAQ BORDER/, 'Irak sınırı', 'Iraqi border'],
  [/^TURKEY-SYRIA BORDER/, 'Suriye sınırı', 'Syrian border'],
  [/^(NORTHWESTERN )?IRAN$/, 'İran', 'Iran'],
  [/^IRAQ$/, 'Irak', 'Iraq'],
  [/^(NEAR THE COAST OF )?SYRIA$/, 'Suriye', 'Syria'],
  [/^ARMENIA$/, 'Ermenistan', 'Armenia'],
  [/^GEORGIA/, 'Gürcistan', 'Georgia'],
  [/^BULGARIA$/, 'Bulgaristan', 'Bulgaria'],
  [/AZERBAIJAN$/, 'Azerbaycan', 'Azerbaijan'],
];

/**
 * Where it was, in both languages. The district only if the epicentre is inside it. Otherwise the distance to the nearest
 * one, with the name of the region: an earthquake near Crete is not one of Datça.
 */
export function describePlace({ lon, lat, region }) {
  const centre = ({ name }) => / Merkez$/.test(name),
    tr = (place) => (centre(place) ? `${place.province} (merkez)` : `${place.name}, ${place.province}`),
    en = (place) => (centre(place) ? `${place.province} (centre)` : `${place.name}, ${place.province}`);
  const district = findPlace(districts, lon, lat);
  if (district) return { tr: tr(district), en: `${en(district)}, Türkiye`, nearest: null };

  let nearest = null,
    shortest = Infinity;
  for (const place of districts) {
    const distance = distanceToOutline(place, lon, lat);
    if (distance < shortest) [nearest, shortest] = [place, distance];
  }
  const km = Math.max(1, Math.round(shortest)),
    [, turkish, english] = REGIONS.find(([pattern]) => pattern.test(region)) ?? [];
  // The region comes first, so the province is left out to keep the post short.
  const name = nearest.name.replace(/ Merkez$/, '');
  const middle = (axis) => {
    const values = nearest.outline.flat().filter((_, i) => i % 2 === axis);
    return (Math.min(...values) + Math.max(...values)) / 2;
  };
  return {
    tr: turkish
      ? `${turkish} (${nearest.name.replace(/ Merkez$/, ' merkez')} ilçesine ${km} km)`
      : `${tr(nearest)} (${km} km uzağında)`,
    en: english ? `${english} (${km} km from ${name}, Türkiye)` : `${km} km from ${en(nearest)}, Türkiye`,
    nearest: { name, lon: middle(0), lat: middle(1) },
  };
}

const format = (locale, options) => new Intl.DateTimeFormat(locale, { timeZone: 'Europe/Istanbul', ...options });
const clock = format('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const day = {
  tr: format('tr-TR', { day: 'numeric', month: 'long' }),
  en: format('en-GB', { day: 'numeric', month: 'long' }),
};

/** Everything that the post and its picture say. */
export function describe(quake) {
  const place = describePlace(quake),
    magnitude = quake.magnitude.toFixed(1),
    time = clock.format(quake.time);
  const words = {
    ...place,
    magnitudeTr: magnitude.replace('.', ','),
    magnitudeEn: magnitude,
    dayTr: day.tr.format(quake.time),
    dayEn: day.en.format(quake.time),
    time,
  };
  return {
    ...words,
    // No link: X charges thirteen times as much for a post with one. readPosted() below reads the line with the time.
    text: [
      `Deprem: ${words.magnitudeTr} büyüklüğünde`,
      place.tr,
      `${words.dayTr} ${time} (TSİ)`,
      '',
      `Magnitude ${magnitude} earthquake`,
      place.en,
      `${words.dayEn} ${time} (UTC+3)`,
      '',
      'İlk veriler, değişebilir. Resmî bilgi: AFAD',
      'First data, may change. Source: EMSC',
    ].join('\n'),
    alt:
      `Türkiye'nin 3B haritasında depremin yeri: ${place.tr}. Büyüklük ${words.magnitudeTr}. ` +
      `The place of the earthquake on a 3D map of Türkiye: ${place.en}. Magnitude ${magnitude}.`,
  };
}

/** The time of the earthquake that a post of this account is about, null for every other post. */
export function readPosted({ text, created_at }) {
  const [, date, time] = /^(\d{1,2} [A-Z][a-z]+) (\d\d:\d\d) \(UTC\+3\)$/m.exec(text ?? '') ?? [];
  if (!date) return null;
  const created = Date.parse(created_at),
    year = new Date(created).getUTCFullYear();
  // Around New Year the post can be from another year than the earthquake.
  return [year - 1, year, year + 1]
    .map((candidate) => Date.parse(`${date} ${candidate} ${time} GMT+0300`))
    .reduce((a, b) => (Math.abs(a - created) <= Math.abs(b - created) ? a : b));
}

/**
 * The earthquake to post now, or null. The posts of the last 24 hours are the only memory: they show what was posted and
 * how much. A second earthquake within two minutes counts as posted, because EMSC still moves the time of the first one.
 */
export function chooseQuake(quakes, posts, now) {
  const posted = posts.map(readPosted).filter((time) => time !== null),
    full = posted.length >= POSTS_PER_DAY;
  return (
    quakes
      .filter(
        ({ magnitude, time }) =>
          now - time >= AGE_MS.youngest &&
          now - time <= AGE_MS.oldest &&
          (!full || magnitude >= ALWAYS_MAGNITUDE) &&
          !posted.some((other) => Math.abs(other - Math.floor(time / MINUTE_MS) * MINUTE_MS) <= 2 * MINUTE_MS),
      )
      .sort((a, b) => b.magnitude - a.magnitude || a.time - b.time)[0] ?? null
  );
}
