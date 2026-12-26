// The open dataset in dataset/. Runs without a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildDataset } from '../../scripts/data/dataset/build.mjs';
import { AFAD_VALUES } from '../../src/content/afad.js';
import { TOTAL_DEATHS, TOTAL_DEATHS_RANGE, TURKISH_EARTHQUAKES } from '../../src/content/earthquakes.js';

const files = buildDataset();

function table(name) {
  const [header, ...rows] = files[`${name}.csv`]
    .trim()
    .split('\n')
    .map((line) =>
      [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(([, quoted, plain]) => quoted ?? plain),
    );
  for (const row of rows) assert.equal(row.length, header.length, `${name}: ${row}`);
  return rows.map((row) => Object.fromEntries(header.map((column, i) => [column, row[i]])));
}

const events = table('events'),
  values = table('event_values'),
  sources = new Map(table('sources').map((source) => [source.source_id, source]));

test('dataset: the files are up to date, otherwise run npm run data:dataset', () => {
  for (const [name, text] of Object.entries(files))
    assert.ok(readFileSync(`dataset/${name}`, 'utf8') === text, `dataset/${name} is out of date`);
});

test('dataset: every row belongs to an earthquake and a source', () => {
  const ids = new Set(events.map(({ event_id }) => event_id));
  assert.equal(ids.size, TURKISH_EARTHQUAKES.length);
  for (const name of ['event_values', 'deaths_by_area', 'shaking_maps', 'station_records'])
    for (const row of table(name)) assert.ok(ids.has(row.event_id), `${name}: ${row.event_id}`);
  for (const { properties } of JSON.parse(files['ruptures.geojson']).features) assert.ok(ids.has(properties.event_id));
  for (const row of [...events, ...values, ...table('deaths_by_area'), ...table('station_records')])
    for (const [column, value] of Object.entries(row))
      if (/source(_id)?$/.test(column))
        for (const source of value.split(';').filter(Boolean))
          assert.ok(source === 'open' || sources.has(source), `${row.event_id}: ${source}`);
});

test('dataset: the numbers are those of the site, unknown is not zero', () => {
  assert.equal(
    events.reduce((sum, { deaths }) => sum + +deaths, 0),
    TOTAL_DEATHS,
  );
  for (const { event_id, deaths, injured, magnitude } of events) {
    assert.ok(deaths !== '0' && injured !== '0', event_id);
    for (const [field, value] of Object.entries({ deaths, injured, magnitude }))
      assert.deepEqual(
        values
          .filter((row) => row.event_id === event_id && row.field === field && row.shown_on_site === 'yes')
          .map((row) => row.value),
        value ? [value] : [],
        `${event_id}: ${field}`,
      );
  }
});

test('the range of the total comes from the lowest and highest values of the sources', () => {
  const sums = [Math.min, Math.max].map((pick) =>
    events.reduce((sum, { event_id, deaths }) => {
      // The first earthquake of 6 February 2023 is counted with the second one.
      if (!deaths) return sum;
      const numbers = values
        .filter((row) => row.event_id === event_id && row.field === 'deaths')
        .filter((row) => row.shown_on_site === 'yes' || row.scope.startsWith('Türkiye'))
        .map((row) => +row.value);
      return sum + pick(...numbers);
    }, 0),
  );
  assert.deepEqual(
    sums.map((sum) => Math.round(sum / 1000) * 1000),
    TOTAL_DEATHS_RANGE,
  );
  assert.ok(sums[0] < TOTAL_DEATHS && TOTAL_DEATHS < sums[1]);
});

test('dataset: JSON and CSV say the same', () => {
  const asText = (value) => (value === null ? '' : value === true ? 'yes' : value === false ? 'no' : String(value));
  const same = (name, records, rows) => {
    assert.equal(records.length, rows.length, name);
    rows.forEach((row, i) => {
      for (const [column, text] of Object.entries(row))
        assert.equal(asText(records[i][column]), text, `${name} ${i}: ${column}`);
    });
  };
  for (const name of ['events', 'sources', 'catalogue_since_1990', 'places'])
    same(name, JSON.parse(files[`${name}.json`]), table(name));
  const nested = JSON.parse(files['events.json']);
  for (const [key, name] of [
    ['values', 'event_values'],
    ['deaths_by_area', 'deaths_by_area'],
    ['shaking_map', 'shaking_maps'],
    ['station_records', 'station_records'],
  ])
    same(
      name,
      nested.flatMap((event) => [event[key]].flat().map((row) => ({ event_id: event.event_id, ...row }))),
      table(name),
    );
});

test('dataset: values of Kandilli carry their terms', () => {
  for (const { event_id, source_id, terms } of values)
    assert.equal(/written permission/.test(terms), source_id.startsWith('kandilli'), event_id);
  for (const { event_id, commercial_use_needs_permission, ...event } of events)
    for (const field of ['time', 'magnitude', 'deaths'])
      assert.equal(
        commercial_use_needs_permission.split(';').includes(field),
        event[`${field}_source`].startsWith('kandilli'),
        `${event_id}: ${field}`,
      );
});

test('cards: AFAD is named wherever it has another number', () => {
  const sourceValues = JSON.parse(readFileSync('scripts/data/dataset/source-values.json', 'utf8')),
    expected = {};
  for (const quake of TURKISH_EARTHQUAKES.filter(({ pointOnly }) => pointOnly)) {
    const afad = sourceValues[quake.id]['afad-tbmm-table'] ?? sourceValues[quake.id]['afad-golyaka-2022'];
    if (!afad) continue;
    const event = events.find((row) => row.site_id === quake.id),
      line = {};
    if (afad.magnitude !== +event.magnitude) line.magnitude = [afad.magnitude, afad.type, event.magnitude_type];
    if (afad.deaths && afad.deaths !== quake.losses.deaths) line.deaths = afad.deaths;
    if (Object.keys(line).length) expected[quake.id] = line;
  }
  assert.deepEqual(AFAD_VALUES, expected);
});
