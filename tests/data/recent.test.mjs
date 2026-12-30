// The live list of EMSC: only complete earthquakes on the map and of the last seven days. Runs without a browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { distanceToOutline } from '../../src/geo.js';
import { parseEmsc, parseSismar, recentUrl } from '../../src/recent-feed.js';

const NOW = Date.parse('2026-12-25T10:00:00Z');
const feature = (id, changes = {}) => ({
  id,
  properties: { lon: 43.7, lat: 38.9, depth: 7, mag: 3.1, time: '2026-12-24T10:00:00Z', evtype: 'ke', ...changes },
});
const ids = (...features) => parseEmsc({ features }, NOW).map((quake) => quake.id);

test('recent earthquakes: newest first', () => {
  assert.deepEqual(ids(feature('old', { time: '2026-12-20T00:00:00Z' }), feature('new')), ['new', 'old']);
});

test('recent earthquakes: what does not belong is left out', () => {
  assert.deepEqual(
    ids(
      feature('good'),
      feature('blast', { evtype: 'kx' }),
      feature('small', { mag: 1.9 }),
      feature('no magnitude', { mag: null }),
      feature('too old', { time: '2026-12-18T09:59:00Z' }),
      feature('no time', { time: undefined }),
      feature('outside', { lon: 20 }),
      { id: 'empty' },
    ),
    ['good'],
  );
});

test('recent earthquakes: an answer that is not a list is an error', () => {
  for (const answer of [null, {}, { features: 'x' }]) assert.throws(() => parseEmsc(answer, NOW));
  for (const answer of [null, {}, 'x']) assert.throws(() => parseSismar(answer, NOW));
});

const solution = (id, changes = {}) => ({
  id,
  t0: NOW / 1000 - 3600,
  lat: 38.9,
  lon: 43.7,
  depth: 7,
  mag: 2.4,
  magtype: 'ML',
  grade: 'B',
  status: 'kesin',
  ...changes,
});

test('SİSMAR: seconds become milliseconds, and what does not belong is left out', () => {
  const list = [
    solution('old', { t0: NOW / 1000 - 7200 }),
    solution('new'),
    solution('small', { mag: 1.9 }),
    solution('too old', { t0: NOW / 1000 - 8 * 86400 }),
    solution('no time', { t0: undefined }),
    solution('text', { mag: '3' }),
    solution('outside', { lon: 24 }),
    null,
  ];
  assert.deepEqual(
    parseSismar(list, NOW).map(({ id, time }) => [id, time]),
    [
      ['new', NOW - 3600e3],
      ['old', NOW - 7200e3],
    ],
  );
});

test('SİSMAR: weak and first solutions and magnitudes from the P wave alone are uncertain', () => {
  const uncertain = (changes) => parseSismar([solution('one', changes)], NOW)[0].uncertain;
  assert.equal(uncertain({}), false);
  assert.equal(uncertain({ grade: 'C', status: 'otomatik' }), false);
  assert.equal(uncertain({ grade: 'D' }), true);
  assert.equal(uncertain({ status: 'ilk' }), true);
  assert.equal(uncertain({ magtype: 'MLp' }), true);
});

test('recent earthquakes: the request covers seven days', () => {
  const query = new URL(recentUrl(NOW)).searchParams;
  assert.equal(query.get('start'), '2026-12-18T10:00:00');
  assert.equal(query.get('minmag'), '2');
});

test('distance to a border is measured to its lines, not only to its corners', () => {
  const place = { outline: [[30, 38, 32, 38, 32, 40, 30, 40]] };
  assert.ok(Math.abs(distanceToOutline(place, 31, 37.5) - 55.66) < 0.1);
});
