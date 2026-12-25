// Shape and plausibility of the files in public/data. Runs without a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { insideMap } from './helpers.mjs';

const read = (name) => readFileSync(`public/data/${name}`, 'utf8');
const provinces = JSON.parse(read('provinces.json'));
const districts = JSON.parse(read('districts.json'));
const FAULT_TYPES = ['sağ yanal', 'sol yanal', 'normal', 'ters'];

for (const [label, places, count] of [
  ['provinces', provinces, 81],
  ['districts', districts, 973],
])
  test(`${label}: ${count} complete records`, () => {
    assert.equal(places.length, count);
    for (const place of places) {
      assert.ok(place.name);
      assert.ok(insideMap(...place.centre), `${place.name}: centre`);
      assert.ok(place.hazard > 0.02 && place.hazard < 0.8, `${place.name}: hazard ${place.hazard}`);
      assert.ok(place.highestHazard + 0.006 >= place.hazard, `${place.name}: highest hazard is below the mean`);
      assert.equal(place.quakesByPeriod.length, 8, `${place.name}: periods`);
      for (const ring of place.outline) {
        assert.ok(ring.length >= 8 && ring.length % 2 === 0, `${place.name}: ring`);
        for (let i = 0; i < ring.length; i += 2)
          assert.ok(insideMap(ring[i], ring[i + 1]), `${place.name}: outline leaves the map`);
      }
    }
    const ranks = places.map((place) => place.rank).sort((a, b) => a - b);
    assert.deepEqual(
      ranks,
      ranks.map((_, index) => index + 1),
    );
  });

test('every district belongs to a province', () => {
  const names = new Set(provinces.map((province) => province.name));
  for (const district of districts) assert.ok(names.has(district.province), `${district.name}: ${district.province}`);
});

test('faults have a line and a known type', () => {
  for (const fault of JSON.parse(read('faults.json'))) {
    assert.ok(fault.path.length > 1);
    if (fault.type) assert.ok(FAULT_TYPES.includes(fault.type), fault.type);
    if (fault.slipRate) assert.ok(fault.slipRate > 0 && fault.slipRate < 40, `${fault.slipRate} mm per year`);
  }
});

test('earthquake catalogue: numbers and dates are readable', () => {
  const [header, ...rows] = read('earthquakes.csv').trim().split('\n');
  assert.equal(header, 'boylam,enlem,derinlik,m,tarih');
  assert.ok(rows.length > 14_000);
  for (const row of rows) {
    const [longitude, latitude, depth, magnitude, date] = row.split(',');
    assert.ok(+longitude > 20 && +longitude < 50 && +latitude > 30 && +latitude < 45, row);
    assert.ok(+depth >= -5 && +depth < 250 && +magnitude >= 2 && +magnitude < 8, row);
    assert.ok(date >= '1990-01-01' && !Number.isNaN(Date.parse(date)), row);
  }
  // The slider and the chart end at the last row.
  const dates = rows.map((row) => row.split(',')[4]);
  assert.deepEqual(dates, dates.toSorted());
});

test('the texts give the size and the last day of the catalogue', () => {
  const rows = read('earthquakes.csv').trim().split('\n').slice(1);
  const lastDay = new Date(rows.at(-1).split(',')[4]);
  for (const [file, locale] of [
    ['index.html', 'tr-TR'],
    ['en/index.html', 'en-GB'],
  ]) {
    const text = readFileSync(file, 'utf8').replace(/\s+/g, ' ');
    const day = lastDay.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    assert.equal(text.split(rows.length.toLocaleString(locale)).length - 1, 2, `${file}: number of earthquakes`);
    assert.ok(text.includes(day), `${file}: ${day}`);
  }
  assert.ok(
    readFileSync('README.md', 'utf8').includes(`${rows.length.toLocaleString('en-GB')} earthquakes since 1990`),
  );
});

test('earthquakes near a place add up', () => {
  for (const place of [...provinces, ...districts]) {
    const sum = place.quakesByPeriod.reduce((total, count) => total + count, 0);
    assert.equal(sum, place.quakeCount, place.name);
    assert.equal(!!place.strongestQuake, sum > 0, place.name);
  }
});
