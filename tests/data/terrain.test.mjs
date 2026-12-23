// The terrain files fit together: complete, the same size and without gaps between neighbours.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { PNG } from 'pngjs';

// The same numbers as TILE_GRID in src/scene/height.js and in scripts/data/terrain/common.py.
const GRID = { west: 25.45, north: 42.25, width: 1.625, height: 1.3, columns: 12, rows: 5 };
const WITHOUT_LAND = ['0-4', '10-4'];

const readHeights = (path) => {
  const { width, height, data } = PNG.sync.read(readFileSync(path));
  return {
    width,
    height,
    at: (x, y) => {
      const i = (y * width + x) * 4;
      return (data[i] * 65536 + data[i + 1] * 256 + data[i + 2]) / 8 - 5000;
    },
  };
};

const ids = [];
for (let row = 0; row < GRID.rows; row++)
  for (let column = 0; column < GRID.columns; column++)
    if (!WITHOUT_LAND.includes(`${column}-${row}`)) ids.push(`${column}-${row}`);
const tiles = new Map(ids.map((id) => [id, readHeights(`public/data/tiles/${id}_height.png`)]));

const heightAt = (longitude, latitude) => {
  const x = (longitude - GRID.west) / GRID.width;
  const y = (GRID.north - latitude) / GRID.height;
  const tile = tiles.get(`${Math.floor(x)}-${Math.floor(y)}`);
  return tile.at(Math.round((x % 1) * (tile.width - 1)), Math.round((y % 1) * (tile.height - 1)));
};

test('tiles: no file is missing or left over', () => {
  const expected = ids.flatMap((id) => [`${id}_color.webp`, `${id}_height.png`]).sort();
  assert.deepEqual(readdirSync('public/data/tiles').sort(), expected);
});

test('tiles: size and range', () => {
  for (const [id, tile] of tiles) {
    assert.deepEqual([tile.width, tile.height], [326, 261], id);
    for (let y = 0; y < tile.height; y++)
      for (let x = 0; x < tile.width; x++) {
        const height = tile.at(x, y);
        assert.ok(height >= -1000 && height < 5200, `${id}: ${height} m`);
      }
  }
});

test('tiles: neighbours share their edge', () => {
  for (const [id, tile] of tiles) {
    const [column, row] = id.split('-').map(Number);
    const right = tiles.get(`${column + 1}-${row}`);
    const below = tiles.get(`${column}-${row + 1}`);
    if (right)
      for (let y = 0; y < tile.height; y++) assert.equal(tile.at(tile.width - 1, y), right.at(0, y), `${id}, east`);
    if (below)
      for (let x = 0; x < tile.width; x++) assert.equal(tile.at(x, tile.height - 1), below.at(x, 0), `${id}, south`);
  }
});

test('tiles: known places have their height', () => {
  for (const [name, longitude, latitude, metres, tolerance] of [
    ['Ağrı Dağı', 44.298, 39.702, 5137, 350],
    ['Erciyes', 35.447, 38.531, 3917, 350],
    ['Van Gölü', 42.9, 38.63, 1648, 12],
    ['Tuz Gölü', 33.42, 38.75, 905, 12],
    ['Konya', 32.48, 37.87, 1020, 25],
  ])
    assert.ok(
      Math.abs(heightAt(longitude, latitude) - metres) < tolerance,
      `${name}: ${heightAt(longitude, latitude)} m`,
    );
  assert.ok(heightAt(28.05, 40.82) < -300, 'the Marmara basin is deep');
});

test('mask: lakes are not land', () => {
  const { width, height, data } = PNG.sync.read(readFileSync('public/data/base/mask.png'));
  const green = (longitude, latitude) =>
    data[
      (Math.round(((42.6 - latitude) / 7.3) * (height - 1)) * width +
        Math.round(((longitude - 25.2) / 20) * (width - 1))) *
        4 +
        1
    ];
  for (const [longitude, latitude] of [
    [42.9, 38.63],
    [31.53, 37.75],
    [29.53, 40.44],
    [28.05, 40.72],
  ])
    assert.ok(green(longitude, latitude) < 60, `${longitude}, ${latitude} is water`);
  for (const [longitude, latitude] of [
    [32.48, 37.87],
    [39.49, 39.74],
  ])
    assert.ok(green(longitude, latitude) > 200, `${longitude}, ${latitude} is land`);
});

test('the first view stays small', () => {
  const bytes = ['color.webp', 'height.png', 'mask.png'].reduce(
    (sum, name) => sum + statSync(`public/data/base/${name}`).size,
    0,
  );
  assert.ok(bytes < 3e6, `${(bytes / 1e6).toFixed(1)} MB`);
});
