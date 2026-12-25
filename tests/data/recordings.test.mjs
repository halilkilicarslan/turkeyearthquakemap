// The recordings of seismic stations in public/data/recordings.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { motionRange, readRecords, recordSound, SPEED_UP } from '../../src/seismic-records.js';
import { insideMap } from './helpers.mjs';

const FOLDER = 'public/data/recordings';
const files = readdirSync(FOLDER);

test('recordings: one file for each earthquake that the map knows', () => {
  const [, list] = readFileSync('src/recorded-stations.js', 'utf8').match(/RECORDED_QUAKES = \[([^\]]+)\]/);
  assert.deepEqual(
    list.split(', ').map((id) => `${id.replaceAll("'", '')}.json`),
    files,
  );
});

for (const file of files)
  test(`recordings ${file}: complete stations`, () => {
    const records = readRecords(JSON.parse(readFileSync(`${FOLDER}/${file}`, 'utf8')));
    assert.equal(new Set(records.map(({ code }) => code)).size, records.length);
    for (const { code, name, network, lon, lat, start, end, peak, motion } of records) {
      assert.ok(name && ['TK', 'GE'].includes(network), code);
      assert.ok(insideMap(lon, lat), `${code}: place`);
      assert.ok(start > -0.1 && start < 30 && end - start > 60, `${code}: ${start} to ${end} s`);
      assert.ok(peak > 0.01 && peak < 1.2, `${code}: ${peak} g`);
      const strongest = motion.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
      assert.ok(Math.abs(strongest - 1) < 0.001, `${code}: scale`);
      // No wave is faster than about 8 km/s and every station is more than 20 km away.
      const beginning = motionRange({ start, end, rate: 50, motion }, 0, 2) ?? [0];
      assert.ok(Math.max(...beginning.map(Math.abs)) < 0.05, `${code}: moves before the wave arrives`);
    }
  });

const record = { start: 1, end: 3, rate: 2, motion: Float32Array.of(0, 0.5, -1, 0.25) };

test('recordings: the line covers every value and leaves out what was not recorded', () => {
  assert.equal(motionRange(record, 0, 1), null);
  assert.equal(motionRange(record, 3, 4), null);
  assert.deepEqual(motionRange(record, 1, 3), [-1, 0.5]);
  assert.deepEqual(motionRange(record, 2.1, 2.2), [-1, -1]);
});

test('recordings: the sound is as long as the chart and silent where nothing was recorded', () => {
  const sound = recordSound(record, 4, 8000);
  assert.equal(sound.length, (4 / SPEED_UP) * 8000);
  assert.ok(sound.every((value) => Math.abs(value) <= 1));
  assert.equal(sound[Math.floor((0.5 / SPEED_UP) * 8000)], 0);
  assert.notEqual(sound[Math.floor((2 / SPEED_UP) * 8000)], 0);
});
