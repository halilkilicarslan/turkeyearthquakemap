// The satellite images: every date of the view has its file, the script that makes them knows the same dates and places.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { SATELLITE_PLACES, findSatelliteLink, satelliteFile, satelliteLink } from '../../src/content/satellite.js';

const FOLDER = 'public/data/satellite';
const script = readFileSync('scripts/data/satellite/build.py', 'utf8');
const used = new Set(
  SATELLITE_PLACES.flatMap((place) =>
    place.dates.flatMap(({ date, before }) => [date, before].map((day) => satelliteFile(place, day))),
  ),
);

test('every image is there, none is left over and all are light enough for a phone', () => {
  const files = readdirSync(FOLDER).map((name) => `satellite/${name}`);
  assert.deepEqual(files.sort(), [...used].sort());
  for (const file of files) assert.ok(statSync(`public/data/${file}`).size < 400_000, file);
});

test('the script cuts the same places and dates', () => {
  for (const place of SATELLITE_PLACES) {
    const [, bounds, scenes] = script.match(new RegExp(`'${place.id}': \\(\\s*\\(([^)]*)\\),\\s*\\[([^\\]]*)\\]`));
    assert.deepEqual(bounds.split(',').map(Number), place.bounds, place.id);
    const dates = [...scenes.matchAll(/_(20\d\d)(\d\d)(\d\d)[T_]/g)].map(([, ...date]) => date.join('-'));
    const wanted = new Set(place.dates.flatMap(({ date, before }) => [date, before]));
    assert.deepEqual(dates, [...wanted].sort(), place.id);
  }
});

test('before and after are on the two sides of 6 February 2023 and from the same season', () => {
  for (const { name, dates, bounds, view } of SATELLITE_PLACES) {
    for (const { date, before } of dates) {
      assert.ok(before < '2023-02-06' && date > '2023-02-06', `${name} ${date}`);
      const days = Math.abs(new Date(`2000${date.slice(4)}`) - new Date(`2000${before.slice(4)}`)) / 86_400_000;
      assert.ok(days <= 20, `${name} ${date}: ${days} days away from the season of ${before}`);
    }
    assert.ok(view[0] > bounds[0] && view[0] < bounds[1] && view[1] > bounds[2] && view[1] < bounds[3], name);
  }
});

test('links', () => {
  SATELLITE_PLACES.forEach((place, i) => assert.equal(findSatelliteLink('#' + satelliteLink(place)), i));
  assert.equal(findSatelliteLink('#antakya'), -1);
  assert.equal(findSatelliteLink(''), -1);
});
