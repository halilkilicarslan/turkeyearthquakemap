// Writes the ESHM20 hazard values into the files the map uses:
//   - provinces.json, districts.json: mean (hazard), highest (highestHazard) and rank
//   - base/mask.png: red channel, the hazard colour layer
import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const STEP = 0.1; // grid spacing of the source, degrees
const SAMPLE = 0.02; // spacing of the points averaged inside a boundary, degrees
const MAP = { west: 25.2, east: 45.2, south: 35.3, north: 42.6 }; // extent of base/mask.png
const COLOUR = { min: 0.03, max: 0.8 }; // g, logarithmic. The shader in src/scene/map.js expects this scale.

const points = readFileSync('data/eshm20_pga_475.csv', 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));

const west = Math.min(...points.map(([lon]) => lon));
const north = Math.max(...points.map(([, lat]) => lat));
const columns = Math.round((Math.max(...points.map(([lon]) => lon)) - west) / STEP) + 1;
const rows = Math.round((north - Math.min(...points.map(([, lat]) => lat))) / STEP) + 1;
const grid = new Float64Array(columns * rows).fill(NaN);
for (const [lon, lat, pga] of points)
  grid[Math.round((north - lat) / STEP) * columns + Math.round((lon - west) / STEP)] = pga;

// The model has no values far offshore. Spread the nearest ones outwards so that coasts interpolate cleanly.
while (grid.some(Number.isNaN)) {
  const previous = grid.slice();
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      if (!Number.isNaN(previous[row * columns + column])) continue;
      let sum = 0;
      let count = 0;
      for (let y = Math.max(0, row - 1); y <= Math.min(rows - 1, row + 1); y++)
        for (let x = Math.max(0, column - 1); x <= Math.min(columns - 1, column + 1); x++) {
          const value = previous[y * columns + x];
          if (Number.isNaN(value)) continue;
          sum += value;
          count++;
        }
      if (count) grid[row * columns + column] = sum / count;
    }
}

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const cell = (row, column) => grid[clamp(row, 0, rows - 1) * columns + clamp(column, 0, columns - 1)];

function bilinear(lon, lat) {
  const x = clamp((lon - west) / STEP, 0, columns - 1.001);
  const y = clamp((north - lat) / STEP, 0, rows - 1.001);
  const column = Math.floor(x);
  const row = Math.floor(y);
  const fx = x - column;
  const fy = y - row;
  return (
    (cell(row, column) * (1 - fx) + cell(row, column + 1) * fx) * (1 - fy) +
    (cell(row + 1, column) * (1 - fx) + cell(row + 1, column + 1) * fx) * fy
  );
}

const cubic = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
function bicubic(lon, lat) {
  const x = (lon - west) / STEP;
  const y = (north - lat) / STEP;
  const column = Math.floor(x);
  const row = Math.floor(y);
  const line = (r) => cubic(...[-1, 0, 1, 2].map((offset) => cell(r, column + offset)), x - column);
  return cubic(...[-1, 0, 1, 2].map((offset) => line(row + offset)), y - row);
}

function inside(ring, x, y) {
  let result = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2)
    if (
      ring[i + 1] > y !== ring[j + 1] > y &&
      x < ((ring[j] - ring[i]) * (y - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]
    )
      result = !result;
  return result;
}

function hazardInside({ outline: rings, centre }) {
  let sum = 0;
  let count = 0;
  let highest = 0;
  for (const ring of rings) {
    const lons = ring.filter((_, index) => index % 2 === 0);
    const lats = ring.filter((_, index) => index % 2 === 1);
    const first = (values) => Math.ceil(Math.min(...values) / SAMPLE);
    const last = (values) => Math.floor(Math.max(...values) / SAMPLE);
    for (let i = first(lons); i <= last(lons); i++)
      for (let j = first(lats); j <= last(lats); j++) {
        if (!inside(ring, i * SAMPLE, j * SAMPLE)) continue;
        const pga = bilinear(i * SAMPLE, j * SAMPLE);
        sum += pga;
        count++;
        highest = Math.max(highest, pga);
      }
  }
  // Districts smaller than the sampling grid use the value at their centre.
  if (count <= 3) return { mean: bilinear(...centre), highest: bilinear(...centre) };
  return { mean: sum / count, highest };
}

for (const name of ['provinces', 'districts']) {
  const file = `public/data/${name}.json`;
  const places = JSON.parse(readFileSync(file, 'utf8'));
  const hazard = new Map(places.map((place) => [place, hazardInside(place)]));
  for (const place of places) {
    place.hazard = Number(hazard.get(place).mean.toFixed(3));
    place.highestHazard = Number(hazard.get(place).highest.toFixed(2));
  }
  // Rank on the unrounded mean, so that equal looking values keep a stable order.
  [...places]
    .sort((a, b) => hazard.get(b).mean - hazard.get(a).mean)
    .forEach((place, index) => (place.rank = index + 1));
  writeFileSync(file, `[\n${places.map((place) => JSON.stringify(place)).join(',\n')}\n]\n`);
  console.log(`✓ ${file}: ${places.length} places`);
}

const maskFile = 'public/data/base/mask.png';
const mask = PNG.sync.read(readFileSync(maskFile));
for (let y = 0; y < mask.height; y++)
  for (let x = 0; x < mask.width; x++) {
    const lon = MAP.west + (x / (mask.width - 1)) * (MAP.east - MAP.west);
    const lat = MAP.north - (y / (mask.height - 1)) * (MAP.north - MAP.south);
    const level = Math.log(bicubic(lon, lat) / COLOUR.min) / Math.log(COLOUR.max / COLOUR.min);
    mask.data[(y * mask.width + x) * 4] = Math.round(clamp(level, 0, 1) * 255);
  }
writeFileSync(maskFile, PNG.sync.write(mask, { colorType: 2, inputColorType: 6, deflateLevel: 9 }));
console.log(`✓ ${maskFile}`);
