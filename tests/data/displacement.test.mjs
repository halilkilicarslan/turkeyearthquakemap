// The measured ground movement of February 2023.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PNG } from 'pngjs';
import { DISPLACEMENT_PLACES } from '../../src/content/displacement-places.js';
import {
  AREA,
  CELLS_PER_DEGREE,
  SMALLEST,
  coverage,
  decodeCells,
  directionIndex,
  drawnMovementAt,
  movementAt,
  shownShare,
} from '../../src/displacement.js';

const { width, height, data } = PNG.sync.read(readFileSync('public/data/displacement-2023.png'));
const cells = decodeCells(data);

test('the file has one pixel per cell of the area', () => {
  assert.equal(width, Math.round((AREA.east - AREA.west) * CELLS_PER_DEGREE));
  assert.equal(height, Math.round((AREA.north - AREA.south) * CELLS_PER_DEGREE));
});

test('the values are plausible and agree with the published field', () => {
  let measured = 0,
    largest = 0;
  for (let i = 0; i < cells.length; i += 4)
    if (cells[i + 3]) {
      measured++;
      largest = Math.max(largest, Math.hypot(cells[i], cells[i + 1]));
      assert.ok(Math.abs(cells[i + 2]) < 3, 'vertical movement');
    }
  assert.ok(measured / (width * height) > 0.6);
  assert.ok(largest > 5 && largest < 6, `largest movement ${largest}`);
});

test('the two sides of both faults moved in opposite directions', () => {
  // South and north of the fault that broke at noon.
  assert.ok(movementAt(cells, 37.2, 38.1).east < -3);
  assert.ok(movementAt(cells, 37.2, 37.98).east > 0.5);
  // Southeast and northwest of the East Anatolian Fault near Pazarcık.
  assert.ok(movementAt(cells, 37.35, 37.48).east > 1);
  assert.ok(movementAt(cells, 37.2, 37.62).east < -0.5);
});

test('the mapped rupture runs where the two sides moved apart', () => {
  const lines = JSON.parse(readFileSync('public/data/fault-trace-2023.json', 'utf8'));
  // The longest line of each earthquake: Çardak fault and the middle of the East Anatolian Fault.
  const long = lines.toSorted((a, b) => b.length - a.length).slice(0, 2);
  for (const line of long)
    for (const share of [0.3, 0.5, 0.7]) {
      const [lon, lat] = line[Math.round(line.length * share)],
        north = drawnMovementAt(cells, lon, lat + 0.03),
        south = drawnMovementAt(cells, lon, lat - 0.03);
      assert.ok(south.east - north.east > 1.5, `${lon}, ${lat}: ${north.east} and ${south.east}`);
    }
});

test('gaps inside the measured area are drawn, but never count as measured', () => {
  const covered = coverage(cells);
  let gaps = 0;
  covered.forEach((value, i) => {
    assert.equal(value === 2, cells[i * 4 + 3] === 1);
    if (value === 1) gaps++;
  });
  assert.ok(gaps > 1000);
  // The corner of the area is outside.
  assert.equal(covered[0], 0);
});

// Sum of both earthquakes at stations with a complete record on both sides of them: Dong et al. 2024, high-rate GNSS,
// https://doi.org/10.5281/zenodo.11456454, positions from the Nevada Geodetic Laboratory.
test('GPS stations measured the same within 0.35 metres', () => {
  for (const [name, lon, lat, east, north] of [
    ['ANTE', 37.3736, 37.065, 0.25, 0.3],
    ['ELAZ', 39.2565, 38.6447, -0.04, -0.04],
    ['FEEK', 35.9123, 37.8151, -0.04, -0.04],
    ['MLY1', 38.3186, 38.342, -0.36, -0.59],
  ]) {
    const movement = movementAt(cells, lon, lat);
    assert.ok(Math.hypot(movement.east - east, movement.north - north) < 0.35, name);
  }
});

test('every place of the card has a measurement worth showing', () => {
  const distances = DISPLACEMENT_PLACES.map(([name, lon, lat]) => {
    const movement = movementAt(cells, lon, lat);
    assert.ok(movement?.distance > SMALLEST, name);
    return movement.distance;
  });
  assert.deepEqual(
    distances,
    distances.toSorted((a, b) => b - a),
  );
});

test('directions and the share that is shown', () => {
  assert.equal(directionIndex({ east: 1, north: 0 }), 0);
  assert.equal(directionIndex({ east: 0, north: 2 }), 2);
  assert.equal(directionIndex({ east: -3, north: 0.1 }), 4);
  assert.equal(directionIndex({ east: 1, north: -1 }), 7);
  assert.equal(shownShare(0.2), 0);
  assert.equal(shownShare(SMALLEST), 1);
  assert.equal(movementAt(cells, 30, 38), null);
});
