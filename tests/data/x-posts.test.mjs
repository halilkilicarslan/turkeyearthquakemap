// What the X account of the map posts: which earthquakes, how often and with which words. Nothing is sent.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  AGE_MS,
  ALWAYS_MAGNITUDE,
  MAGNITUDE,
  POSTS_PER_DAY,
  POST_LENGTH,
  chooseQuake,
  describe,
  describePlace,
  parseFeed,
  readPosted,
} from '../../scripts/x-posts/quakes.mjs';
import { BOUNDS } from '../../src/geo.js';
import { connect, readKeys, signIn } from '../../scripts/x-posts/x-api.mjs';

const NOW = Date.parse('2026-12-27T21:30:00Z');
const MINUTE = 60_000;
const CRETE = { lon: 26.65, lat: 35.4, region: 'CRETE, GREECE' };
const quake = (minutesAgo, magnitude = 4.8, place = CRETE) => ({
  ...place,
  magnitude,
  time: NOW - minutesAgo * MINUTE,
});
const postOf = (item, minutesLater = 15) => ({
  text: `${describe(item).text} https://t.co/abc`,
  created_at: new Date(item.time + minutesLater * MINUTE).toISOString(),
});

test('X posts: from the list of EMSC only complete earthquakes of 4.5 or more on the map', () => {
  const feature = (id, changes = {}) => ({
    id,
    properties: { lon: 43.7, lat: 38.9, depth: 7, mag: 4.5, time: '2026-12-27T21:00:00Z', evtype: 'ke', ...changes },
  });
  const features = [
    feature('good'),
    feature('small', { mag: 4.4 }),
    feature('blast', { evtype: 'kx' }),
    feature('no magnitude', { mag: null }),
    feature('no time', { time: undefined }),
    feature('outside', { lat: 34.3 }),
    { id: 'empty' },
  ];
  assert.deepEqual(
    parseFeed({ features }).map(({ id }) => id),
    ['good'],
  );
  assert.throws(() => parseFeed({ error: 'down' }));
  assert.equal(MAGNITUDE, 4.5);
});

test('X posts: a district is named as the place only if the epicentre is inside it', () => {
  const van = describePlace({ lon: 43.7274, lat: 38.924, region: 'EASTERN TURKEY' });
  assert.deepEqual([van.tr, van.en, van.nearest], ['Muradiye, Van', 'Muradiye, Van, Türkiye', null]);

  const crete = describePlace(CRETE);
  assert.match(crete.tr, /^Girit, Yunanistan \(Datça ilçesine 1\d\d km\)$/);
  assert.match(crete.en, /^Crete, Greece \(1\d\d km from Datça, Türkiye\)$/);
  assert.equal(crete.nearest.name, 'Datça');

  // A region without a translation, or one of Türkiye itself, leaves the distance.
  const coast = describePlace({ lon: 26.5, lat: 39.04, region: 'NEAR THE COAST OF WESTERN TURKEY' });
  assert.equal(coast.tr, 'Dikili, İzmir (26 km uzağında)');
  assert.equal(coast.en, '26 km from Dikili, İzmir, Türkiye');
});

test('X posts: both languages have the same numbers, the source, and no link', () => {
  const { text } = describe(quake(24));
  const [turkish, english] = text.split('\n\n');
  const numbers = (part) => part.replaceAll(',', '.').match(/\d+(?:\.\d+)?/g);
  assert.deepEqual(numbers(turkish), numbers(english.replace(' (UTC+3)', '')));
  assert.match(text, /28 Aralık 00:06 \(TSİ\)/);
  assert.match(text, /28 December 00:06 \(UTC\+3\)/);
  assert.match(text, /AFAD[^]*EMSC$/);
  // X charges a post with a link thirteen times as much, and reads "name.com" as one.
  assert.doesNotMatch(text, /https?:|\p{L}\.\p{L}/u);
});

test('X posts: the text fits wherever on the map the earthquake is', () => {
  // The date with the longest names, and the region with the longest one.
  const time = Date.parse('2026-09-28T21:06:00Z');
  for (let lon = BOUNDS.west; lon <= BOUNDS.east; lon += 0.8)
    for (let lat = BOUNDS.south; lat <= BOUNDS.north; lat += 0.8)
      for (const region of ['', 'EASTERN MEDITERRANEAN SEA']) {
        const { text } = describe({ lon, lat, region, magnitude: 4.8, time });
        assert.ok(text.length <= POST_LENGTH, `${text.length} characters:\n${text}`);
      }
});

test('X posts: an earthquake waits for its magnitude and is not posted when it is old', () => {
  const chosen = (minutes) => chooseQuake([quake(minutes)], [], NOW) !== null;
  assert.deepEqual([5, 9, 10, 90, 91].map(chosen), [false, false, true, true, false]);
  assert.ok(AGE_MS.youngest < AGE_MS.oldest);
});

test('X posts: the strongest first, and none twice, also when EMSC corrects it', () => {
  const small = quake(40, 4.6),
    strong = quake(20, 6.1);
  assert.equal(chooseQuake([small, strong], [], NOW), strong);
  assert.equal(chooseQuake([small, strong], [postOf(strong)], NOW), small);
  assert.equal(chooseQuake([small, strong], [postOf(strong), postOf(small)], NOW), null);
  const corrected = { ...strong, time: strong.time + 50_000, magnitude: 5.8, lon: 26.9 };
  assert.equal(chooseQuake([corrected], [postOf(strong)], NOW), null);
});

test('X posts: after the limit of a day only strong earthquakes', () => {
  const before = Array.from({ length: POSTS_PER_DAY }, (_, i) => postOf(quake(120 + i * 60)));
  const others = [{ text: 'A new view on the map', created_at: new Date(NOW).toISOString() }];
  assert.notEqual(chooseQuake([quake(20, 5)], [...before.slice(1), ...others], NOW), null);
  assert.equal(chooseQuake([quake(20, 5)], before, NOW), null);
  assert.notEqual(chooseQuake([quake(20, ALWAYS_MAGNITUDE)], before, NOW), null);
});

test('X posts: a post tells the time of its earthquake, also around New Year', () => {
  for (const time of ['2026-12-27T21:06:00Z', '2026-12-31T20:55:00Z', '2026-12-31T21:05:00Z', '2028-02-29T10:00:00Z']) {
    const item = { ...quake(0), time: Date.parse(time) };
    assert.equal(readPosted(postOf(item)), item.time);
  }
  assert.equal(readPosted({ text: 'Hello', created_at: '2026-12-27T21:06:00Z' }), null);
});

const KEYS = { clientId: 'id', clientSecret: 'secret', refreshToken: 'first' };

/** Notes what happens in which order. */
function signInWith({ check = () => {}, save = () => {}, status = 200 } = {}) {
  const steps = [];
  const secrets = {
    check: () => (steps.push('check'), check()),
    save: (value) => (steps.push(`save ${value}`), save(steps)),
  };
  const send = async (url, { headers, body }) => {
    steps.push(`${new URL(url).pathname} ${new URLSearchParams(body).get('refresh_token')}`);
    assert.equal(headers.authorization, `Basic ${Buffer.from('id:secret').toString('base64')}`);
    return Response.json({ access_token: 'access', refresh_token: 'second' }, { status });
  };
  return { steps, token: signIn(KEYS, secrets, send) };
}
const fail = () => {
  throw new Error('GitHub is down');
};

test('X posts: the next refresh token is stored before the access token is used', async () => {
  const { steps, token } = signInWith();
  assert.equal(await token, 'access');
  assert.deepEqual(steps, ['check', '/2/oauth2/token first', 'save second']);
  assert.throws(() => readKeys({ X_CLIENT_ID: 'id' }), /X_CLIENT_SECRET, X_REFRESH_TOKEN, X_SECRETS_TOKEN/);
});

test('X posts: a refresh token is not used up if its successor cannot be stored', async () => {
  const blocked = signInWith({ check: fail });
  await assert.rejects(blocked.token, /GitHub is down/);
  assert.deepEqual(blocked.steps, ['check']);

  const once = signInWith({ save: (steps) => steps.length < 4 && fail() });
  assert.equal(await once.token, 'access');
  const never = signInWith({ save: fail });
  await assert.rejects(never.token, /connect\.mjs/);
  await assert.rejects(signInWith({ status: 400 }).token, /400/);
});

test('X posts: a call that fails is not repeated and nothing after it is sent', async () => {
  const calls = [];
  const answer =
    (failAt) =>
    async (url, { method, body }) => {
      calls.push(`${method} ${new URL(url).pathname}`);
      if (calls.length === failAt) return new Response('no', { status: 503 });
      return Response.json({ data: { id: '7', sent: body } });
    };
  const content = { text: 'text', alt: 'alt', picture: Buffer.from('picture') };
  assert.equal(await connect('access', answer()).post(content), '7');
  assert.deepEqual(calls.splice(0), ['POST /2/media/upload', 'POST /2/media/metadata', 'POST /2/tweets']);
  await assert.rejects(connect('access', answer(1)).post(content), /503/);
  assert.equal(calls.length, 1);
});

test('X posts: if the earlier posts cannot be read, that is an error and not an empty list', async () => {
  const posts = (body, status) =>
    connect('access', async (url) =>
      url.endsWith('/users/me') ? Response.json({ data: { id: '1' } }) : Response.json(body, { status }),
    ).posts(NOW);
  assert.deepEqual(await posts({ meta: { result_count: 0 } }), []);
  await assert.rejects(posts({ title: 'CreditsDepleted' }, 402), /402/);
  await assert.rejects(posts({ errors: [{ title: 'Forbidden' }] }), /Forbidden/);
  await assert.rejects(posts({ data: [{ id: '1', text: 'no time' }] }), /without its time/);
});
