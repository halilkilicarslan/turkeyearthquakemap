// The live list of EMSC: only complete earthquakes on the map and of the last seven days. Runs without a browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { distanceToOutline } from '../../src/geo.js';
import { parseRecent, recentUrl } from '../../src/recent-feed.js';

const NOW = Date.parse('2026-12-25T10:00:00Z');
const feature = (id, changes = {}) => ({
  id,
  properties: { lon: 43.7, lat: 38.9, depth: 7, mag: 3.1, time: '2026-12-24T10:00:00Z', evtype: 'ke', ...changes },
});
const ids = (...features) => parseRecent({ features }, NOW).map((quake) => quake.id);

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
  for (const answer of [null, {}, { features: 'x' }]) assert.throws(() => parseRecent(answer, NOW));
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
