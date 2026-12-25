// Refreshes the earthquake catalogue and everything that depends on it:
//   - public/data/earthquakes.csv: USGS ComCat (public domain), downloaded again from 1990 to now
//   - provinces.json, districts.json: quakeCount, quakesByPeriod and strongestQuake
//   - README.md, index.html, en/index.html: number of earthquakes, last day and share of default depths
// The whole catalogue is downloaded every time, because USGS also corrects old earthquakes.
// API reference: https://earthquake.usgs.gov/fdsnws/event/1/
//
// The first version of the file was not built by this script. How it was filtered was worked out from the file
// itself. "Confirmed" means that the setting gives the old rows back.
import { readFileSync, writeFileSync } from 'node:fs';
import { format, resolveConfig } from 'prettier';
import { PLACE_FILES, inside, readPlaces, writePlaces } from '../lib/places.mjs';

const API = 'https://earthquake.usgs.gov/fdsnws/event/1/query';
const API_LIMIT = 20_000; // the service refuses larger answers
const CATALOG = 'public/data/earthquakes.csv';
const HEADER = 'boylam,enlem,derinlik,m,tarih';
const FIRST_YEAR = 1990;
const PERIOD_YEARS = 5;
const PERIODS = 8; // the place card draws eight columns, the last one ends with 2029

// Confirmed: magnitude 3 and more, all event types, limits included, compared before rounding.
const MIN_MAGNITUDE = 3;
const AREA = { west: 25.3, east: 45.1, south: 35.4, north: 42.5 };

// Places count magnitude 4 and more, inside the border or up to 30 km away from it.
const MIN_COUNTED_MAGNITUDE = 4;
const MARGIN_KM = 30;
const KM_PER_DEGREE = 111.32; // of latitude. A degree of longitude is shorter, by the cosine of the latitude.
const MARGIN = { lat: MARGIN_KM / KM_PER_DEGREE, lon: 0.38 }; // degrees, enough for 30 km up to 44.7 degrees north

const DEFAULT_DEPTHS = [0, 5, 10, 33]; // km, the same list as in src/scene/catalog.js

async function download(from, to) {
  const query = new URLSearchParams({
    format: 'csv',
    orderby: 'time-asc',
    starttime: `${from}-01-01`,
    endtime: `${to}-01-01`,
    // A little more than needed, the exact limits are applied below.
    minmagnitude: MIN_MAGNITUDE - 0.1,
    minlongitude: AREA.west - 0.1,
    maxlongitude: AREA.east + 0.1,
    minlatitude: AREA.south - 0.1,
    maxlatitude: AREA.north + 0.1,
  });
  const response = await fetch(`${API}?${query}`);
  if (!response.ok) throw new Error(`USGS answered ${response.status} for ${from} to ${to}`);
  const [header, ...lines] = (await response.text()).trim().split('\n');
  if (!header.startsWith('time,latitude,longitude,depth,mag,')) throw new Error(`Unexpected columns: ${header}`);
  if (lines.length >= API_LIMIT) throw new Error(`Too many earthquakes for one request: ${from} to ${to}`);
  return lines.map((line) => {
    const [time, ...numbers] = line.split(',', 5);
    if (numbers.some((number) => number === '' || Number.isNaN(+number))) throw new Error(`Incomplete row: ${line}`);
    const [latitude, longitude, depth, magnitude] = numbers.map(Number);
    return { date: time.slice(0, 10), latitude, longitude, depth, magnitude };
  });
}

// Confirmed: halves are rounded to the even neighbour, as numpy does. Whole numbers keep one decimal: 36.0
function round(value, digits) {
  const scaled = value * 10 ** digits;
  const floor = Math.floor(scaled);
  const up = scaled - floor === 0.5 ? floor % 2 !== 0 : scaled - floor > 0.5;
  const text = String((floor + (up ? 1 : 0)) / 10 ** digits);
  return text.includes('.') ? text : `${text}.0`;
}

// Distances in km around the earthquake. The area is small enough to treat it as flat.
function nearRing(ring, lon, lat) {
  const kmPerLon = KM_PER_DEGREE * Math.cos((lat * Math.PI) / 180);
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const startX = (ring[j] - lon) * kmPerLon;
    const startY = (ring[j + 1] - lat) * KM_PER_DEGREE;
    const edgeX = (ring[i] - ring[j]) * kmPerLon;
    const edgeY = (ring[i + 1] - ring[j + 1]) * KM_PER_DEGREE;
    const length = edgeX * edgeX + edgeY * edgeY;
    const along = length ? Math.min(1, Math.max(0, -(startX * edgeX + startY * edgeY) / length)) : 0;
    if (Math.hypot(startX + along * edgeX, startY + along * edgeY) <= MARGIN_KM) return true;
  }
  return false;
}

function quakesOf({ outline }, quakes) {
  const lons = outline.flatMap((ring) => ring.filter((_, index) => index % 2 === 0));
  const lats = outline.flatMap((ring) => ring.filter((_, index) => index % 2 === 1));
  const [west, east] = [Math.min(...lons) - MARGIN.lon, Math.max(...lons) + MARGIN.lon];
  const [south, north] = [Math.min(...lats) - MARGIN.lat, Math.max(...lats) + MARGIN.lat];
  return quakes.filter(
    ({ lon, lat }) =>
      lon >= west &&
      lon <= east &&
      lat >= south &&
      lat <= north &&
      outline.some((ring) => inside(ring, lon, lat) || nearRing(ring, lon, lat)),
  );
}

// "54" -> "54'ünün". The ending follows the last word of the number.
function turkishGenitive(number) {
  const ones = ['', 'inin', 'sinin', 'ünün', 'ünün', 'inin', 'sının', 'sinin', 'inin', 'unun'];
  const tens = ['', 'unun', 'sinin', 'unun', 'ının', 'sinin', 'ının', 'inin', 'inin', 'ının'];
  return `${number}'${ones[number % 10] || tens[Math.floor(number / 10)]}`;
}

async function updateText(file, replacements) {
  let text = readFileSync(file, 'utf8');
  for (const [pattern, replacement] of replacements) {
    if (text.match(new RegExp(pattern, 'g'))?.length !== 1)
      throw new Error(`${file}: expected ${pattern} exactly once. If the sentence changed, change this script too.`);
    text = text.replace(pattern, replacement);
  }
  // The new numbers can move the line breaks.
  return [file, await format(text, { ...(await resolveConfig(file)), filepath: file })];
}

// 1. The catalogue
const thisYear = new Date().getUTCFullYear();
const quakes = [];
for (let from = FIRST_YEAR; from <= thisYear; from += 5)
  quakes.push(...(await download(from, Math.min(from + 5, thisYear + 1))));

const rows = quakes
  .filter(
    ({ latitude, longitude, magnitude }) =>
      magnitude >= MIN_MAGNITUDE &&
      longitude >= AREA.west &&
      longitude <= AREA.east &&
      latitude >= AREA.south &&
      latitude <= AREA.north,
  )
  .map(({ date, latitude, longitude, depth, magnitude }) =>
    [round(longitude, 3), round(latitude, 3), round(depth, 1), round(magnitude, 1), date].join(','),
  );

// Corrections by USGS remove a few earthquakes, but never many.
const oldCount = readFileSync(CATALOG, 'utf8').trim().split('\n').length - 1;
if (rows.length < oldCount * 0.99)
  throw new Error(`Only ${rows.length} earthquakes, the file has ${oldCount}. Nothing was written.`);

// 2. Provinces and districts, counted from the rounded rows that the map shows
const catalog = rows.map((row) => {
  const [lon, lat, depth, magnitude, date] = row.split(',');
  return { lon: +lon, lat: +lat, depth: +depth, magnitude: +magnitude, date };
});
const counted = catalog.filter(({ magnitude }) => magnitude >= MIN_COUNTED_MAGNITUDE);
const placeFiles = PLACE_FILES.map((file) => {
  const places = readPlaces(file);
  for (const place of places) {
    const nearby = quakesOf(place, counted);
    place.quakeCount = nearby.length;
    place.quakesByPeriod = new Array(PERIODS).fill(0);
    for (const { date } of nearby) {
      const period = Math.floor((+date.slice(0, 4) - FIRST_YEAR) / PERIOD_YEARS);
      if (period >= PERIODS) throw new Error(`${date}: the place card has no column for this year`);
      place.quakesByPeriod[period]++;
    }
    delete place.strongestQuake;
    if (!nearby.length) continue;
    // If several have the same magnitude, the latest one.
    const { magnitude, date } = nearby.reduce((best, quake) => (quake.magnitude >= best.magnitude ? quake : best));
    place.strongestQuake = [magnitude, date];
  }
  return [file, places];
});

// 3. Texts
const lastDay = catalog.at(-1).date;
const day = (locale) =>
  new Date(lastDay).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const count = (locale) => rows.length.toLocaleString(locale);
const defaults = Math.round(
  (catalog.filter(({ depth }) => DEFAULT_DEPTHS.includes(depth)).length / catalog.length) * 100,
);
const texts = await Promise.all([
  updateText('README.md', [[/\d[\d,]* earthquakes since 1990/, `${count('en-GB')} earthquakes since 1990`]]),
  updateText('index.html', [
    [/\d[\d.]* deprem yerin altında/, `${count('tr-TR')} deprem yerin altında`],
    [
      /1990\s+ile\s+\d+\s+\S+\s+\d{4}\s+arası,\s+büyüklüğü\s+3\s+ve\s+üzeri\s+\d[\d.]*\s+deprem\.\s+Yüzde\s+\d+'\S+/,
      `1990 ile ${day('tr-TR')} arası, büyüklüğü 3 ve üzeri ${count('tr-TR')} deprem. Yüzde ${turkishGenitive(defaults)}`,
    ],
  ]),
  updateText('en/index.html', [
    [/\d[\d,]* earthquakes below the ground/, `${count('en-GB')} earthquakes below the ground`],
    [
      /\d[\d,]*\s+earthquakes\s+of\s+magnitude\s+3\s+and\s+more/,
      `${count('en-GB')} earthquakes of magnitude 3 and more`,
    ],
    [
      /between\s+1990\s+and\s+\d+\s+\S+\s+\d{4}\.\s+For\s+\d+\s+percent/,
      `between 1990 and ${day('en-GB')}. For ${defaults} percent`,
    ],
  ]),
]);

// Everything worked, now write.
writeFileSync(CATALOG, `${HEADER}\n${rows.join('\n')}\n`);
for (const [file, places] of placeFiles) writePlaces(file, places);
for (const [file, text] of texts) writeFileSync(file, text);
console.log(`✓ ${rows.length} earthquakes until ${lastDay}, before ${oldCount}`);
console.log('Next: npm run test:update writes the new numbers into the text snapshots');
