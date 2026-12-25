// Downloads the shaking maps of USGS ShakeMap for the earthquakes of the site and writes them for the map:
//   - public/data/intensity/<id>.png: Modified Mercalli intensity times ten, one grey value per grid point, 0 is unknown
//   - src/content/intensity.json: area, source and observations of each map, or why an earthquake has none
// Needs no key: npm run data:intensity
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { TURKISH_EARTHQUAKES as EARTHQUAKES } from '../../src/content/earthquakes.js';
import { distanceKm } from '../../src/geo.js';

const API = 'https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson';
const MAP = { west: 25.2, east: 45.2, south: 35.3, north: 42.6 };
const STEP = 1 / 60; // finest grid spacing that is kept, degrees
const FOLDER = 'public/data/intensity';
const INDEX = 'src/content/intensity.json';

// A map is left out where it would mislead.
const LONG_RUPTURE = 7; // from this magnitude on the ground breaks along a line, a map computed from one point is wrong
const FARTHEST_CENTRE = 25; // km between the epicentre of the site and that of USGS
const LARGEST_DIFFERENCE = 0.4; // between the magnitudes, without observations that would correct the map

// Found by date, place and magnitude. Fixed here, so that a new event of USGS cannot take the place of another.
const EVENTS = JSON.parse(readFileSync(new URL('./intensity-events.json', import.meta.url), 'utf8'));

async function download(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${response.status} ${url}`);
      return await response.json();
    } catch (error) {
      if (attempt === 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
    }
  }
}

/** Why the map of USGS is not shown, or nothing. */
function objection(quake, { magnitude, epicentre, fromPoint, observations }) {
  const distance = Math.round(distanceKm(quake.epicentre, epicentre));
  if (fromPoint && Math.max(quake.magnitude, magnitude) >= LONG_RUPTURE) return { missing: 'point' };
  if (fromPoint && distance > FARTHEST_CENTRE) return { missing: 'centre', distance };
  if (!observations && Math.abs(quake.magnitude - magnitude) > LARGEST_DIFFERENCE)
    return { missing: 'magnitude', magnitude };
}

/** Cuts the grid to the map of the site and thins it out. Rows of the picture run from north to south. */
function toPicture({ domain, ranges }) {
  const { x, y } = domain.axes,
    { values } = ranges.MMI,
    step = (x.stop - x.start) / (x.num - 1),
    every = Math.max(1, Math.round(STEP / step)),
    west = Math.max(0, Math.ceil((MAP.west - x.start) / step)),
    east = Math.min(x.num - 1, Math.floor((MAP.east - x.start) / step)),
    south = Math.max(0, Math.ceil((MAP.south - y.start) / step)),
    north = Math.min(y.num - 1, Math.floor((MAP.north - y.start) / step)),
    width = Math.floor((east - west) / every) + 1,
    height = Math.floor((north - south) / every) + 1,
    picture = new PNG({ width, height, colorType: 0, inputColorType: 0, inputHasAlpha: false });
  picture.data = Buffer.alloc(width * height);
  for (let row = 0; row < height; row++)
    for (let column = 0; column < width; column++) {
      const value = values[(north - row * every) * x.num + west + column * every];
      picture.data[row * width + column] = value === null ? 0 : Math.round(value * 10);
    }
  const round = (degrees) => +degrees.toFixed(4),
    left = x.start + west * step,
    top = y.start + north * step;
  return {
    png: PNG.sync.write(picture, { colorType: 0, inputColorType: 0, inputHasAlpha: false, deflateLevel: 9 }),
    // Positions of the outermost grid points: west, east, south, north
    bounds: [left, left + (width - 1) * every * step, top - (height - 1) * every * step, top].map(round),
  };
}

async function build(quake) {
  const event = EVENTS[quake.id];
  if (!event) return { missing: 'none' };
  const { properties } = await download(`${API}&eventid=${event}`),
    { contents } = properties.products.shakemap[0], // the preferred one comes first
    file = (name) => download(contents[`download/${name}`].url),
    [{ input }, rupture] = await Promise.all([file('info.json'), file('rupture.json')]),
    info = input.event_information,
    stations = +info.seismic_stations,
    reports = +info.intensity_observations,
    fromPoint = rupture.features[0].geometry.type === 'Point',
    source = { magnitude: +info.magnitude, epicentre: [+info.longitude, +info.latitude], fromPoint },
    reason = objection(quake, { ...source, observations: stations + reports });
  if (reason) return { event, ...reason };
  const { png, bounds } = toPicture(await file('coverage_mmi_high_res.covjson'));
  writeFileSync(`${FOLDER}/${quake.id}.png`, png);
  return { event, bounds, stations, reports };
}

const quakes = EARTHQUAKES.map((quake) => ({
    ...quake,
    magnitude: +(quake.isFollowUp ? '7.6' : quake.magnitudeText.replace(',', '.')),
  })),
  waiting = [...quakes],
  results = {};
mkdirSync(FOLDER, { recursive: true });
for (const file of readdirSync(FOLDER)) rmSync(`${FOLDER}/${file}`);
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let quake; (quake = waiting.shift());) results[quake.id] = await build(quake);
  }),
);
writeFileSync(
  INDEX,
  `{\n${quakes.map(({ id }) => `  ${JSON.stringify(id)}: ${JSON.stringify(results[id])}`).join(',\n')}\n}\n`,
);

const count = {};
for (const { missing = 'shown' } of Object.values(results)) count[missing] = (count[missing] ?? 0) + 1;
console.log(count);
