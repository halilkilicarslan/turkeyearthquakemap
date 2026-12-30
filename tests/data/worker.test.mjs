// The script of the live site: SİSMAR is asked at most once in 60 seconds, whatever happens. Cloudflare and SİSMAR are
// written here: several data centres, each with a cache of its own, and one object with its storage.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import worker, { SismarList } from '../../worker/index.js';
import { SISMAR_URL } from '../../worker/sismar.js';

const START = Date.parse('2026-12-30T10:00:00Z');
const LIST = [{ id: '1' }];
const realFetch = globalThis.fetch,
  realError = console.error;

/** Every request to SİSMAR: when, where, and with which headers. */
let asked, answer, storage, object;

const restart = () => (object = new SismarList({ storage: { kv: storage } }));

beforeEach(() => {
  mock.timers.enable({ apis: ['Date'], now: START });
  asked = [];
  answer = () => Response.json(LIST, { headers: { ETag: 'W/"one"' } });
  const values = new Map();
  storage = { get: (key) => values.get(key), put: (key, value) => void values.set(key, value) };
  restart();
  globalThis.fetch = async (url, options) => {
    asked.push({ time: Date.now(), url, headers: options.headers });
    // The others arrive while SİSMAR is still computing.
    await new Promise(setImmediate);
    return answer();
  };
  console.error = () => {};
});

afterEach(() => {
  mock.timers.reset();
  globalThis.fetch = realFetch;
  delete globalThis.caches;
  console.error = realError;
});

function dataCentre() {
  const copies = new Map(),
    cache = {
      match: async (key) => {
        const copy = copies.get(key);
        return copy && Date.now() < copy.end ? copy.response.clone() : undefined;
      },
      put: async (key, response) => {
        const seconds = +response.headers.get('Cache-Control').match(/max-age=(\d+)/)[1];
        copies.set(key, { response, end: Date.now() + seconds * 1000 });
      },
    };
  return async (path = '/api/sismar', options) => {
    // Read before the first await of the script, so calls to several data centres can run at the same time.
    globalThis.caches = { default: cache };
    const waiting = [],
      response = await worker.fetch(
        new Request(`https://example.org${path}`, options),
        { ASSETS: { fetch: async () => new Response('file') } },
        {
          waitUntil: (promise) => waiting.push(promise),
          exports: { SismarList: { getByName: () => ({ fetch: () => object.fetch() }) } },
        },
      );
    await Promise.all(waiting);
    return response;
  };
}

const wait = (seconds) => mock.timers.tick(seconds * 1000);

test('many visitors in many data centres at the same moment make one request to SİSMAR', async () => {
  const centres = Array.from({ length: 20 }, dataCentre),
    responses = await Promise.all(centres.flatMap((call) => [call(), call('/api/sismar?hours=720&minmag=0'), call()]));
  for (const response of responses) {
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), LIST);
  }
  assert.deepEqual(
    asked.map(({ url }) => url),
    [SISMAR_URL],
  );
});

test('a data centre that comes later gets the same list, and its copy ends with the others', async () => {
  await dataCentre()();
  wait(45);
  const response = await dataCentre()();
  assert.equal(response.headers.get('Cache-Control'), 'public, max-age=15');
  assert.equal(asked.length, 1);
});

test('after 60 seconds SİSMAR is asked again with the ETag, and 304 keeps the list', async () => {
  const call = dataCentre();
  await call();
  answer = () => new Response(null, { status: 304 });
  wait(59.9);
  await dataCentre()();
  assert.equal(asked.length, 1);
  wait(0.1);
  assert.deepEqual(await (await call()).json(), LIST);
  assert.deepEqual(asked[1].headers, { 'If-None-Match': 'W/"one"' });
  answer = () => Response.json([]);
  wait(60);
  assert.deepEqual(await (await call()).json(), []);
  assert.equal(asked.length, 3);
});

for (const [name, broken] of [
  ['an error', () => new Response('no', { status: 503 })],
  ['too many requests', () => new Response('no', { status: 429 })],
  ['a redirect', () => new Response(null, { status: 302, headers: { Location: 'https://other.example' } })],
  ['a page instead of a list', () => new Response('<html>', { headers: { 'Content-Type': 'text/html' } })],
  [
    'no connection',
    () => {
      throw new TypeError('failed');
    },
  ],
  [
    'an answer that breaks off',
    () =>
      new Response(new ReadableStream({ pull: (stream) => stream.error(new Error('broken')) }), {
        headers: { 'Content-Type': 'application/json' },
      }),
  ],
])
  test(`${name} from SİSMAR becomes 502, and the next request still waits 60 seconds`, async () => {
    const centres = Array.from({ length: 5 }, dataCentre);
    answer = broken;
    for (let second = 0; second < 60; second += 5) {
      for (const response of await Promise.all(centres.flatMap((call) => [call(), call()]))) {
        assert.equal(response.status, 502);
        assert.equal(response.headers.get('Cache-Control'), 'no-store');
      }
      wait(5);
    }
    assert.equal(asked.length, 1);
    answer = () => Response.json(LIST);
    assert.equal((await centres[0]()).status, 200);
    assert.equal(asked.length, 2);
  });

const slow = () => {
  let release;
  const held = new Promise((resolve) => (release = resolve));
  answer = async () => {
    await held;
    return Response.json([{ id: '2' }]);
  };
  return release;
};

test('while SİSMAR fails, the last list goes on with its time for ten minutes, not longer', async () => {
  await dataCentre()();
  answer = () => new Response('no', { status: 503 });
  for (let minute = 1; minute < 10; minute++) {
    wait(60);
    const response = await dataCentre()();
    assert.deepEqual(await response.json(), LIST);
    assert.equal(Date.parse(response.headers.get('Last-Modified')), START);
    assert.equal(asked.length, minute + 1);
  }
  wait(60);
  assert.equal((await dataCentre()()).status, 502);
});

test('a visitor waits three seconds for a slow SİSMAR, then gets the last list, and later ones the new list', async () => {
  await dataCentre()();
  wait(60);
  mock.timers.reset();
  mock.timers.enable({ apis: ['Date', 'setTimeout'], now: START + 60_000 });
  const release = slow(),
    visitors = [dataCentre()(), dataCentre()()];
  await new Promise(setImmediate);
  wait(3);
  for (const response of await Promise.all(visitors)) assert.deepEqual(await response.json(), LIST);
  assert.equal(asked.length, 2);
  release();
  await new Promise(setImmediate);
  await new Promise(setImmediate);
  assert.deepEqual(await (await dataCentre()()).json(), [{ id: '2' }]);
  assert.equal(asked.length, 2);
});

test('without a list everyone waits for the one slow answer', async () => {
  const release = slow(),
    visitors = [dataCentre()(), dataCentre()()];
  await new Promise(setImmediate);
  wait(45);
  release();
  for (const response of await Promise.all(visitors)) assert.deepEqual(await response.json(), [{ id: '2' }]);
  assert.equal(asked.length, 1);
});

test('the limit holds when Cloudflare stops the object, also in the middle of a request', async () => {
  await dataCentre()();
  restart();
  wait(30);
  assert.deepEqual(await (await dataCentre()()).json(), LIST);
  assert.equal(asked.length, 1);
  wait(30);
  answer = () => new Promise(() => {});
  dataCentre()();
  await new Promise(setImmediate);
  assert.equal(asked.length, 2);
  restart();
  assert.deepEqual(await (await dataCentre()()).json(), LIST);
  assert.equal(asked.length, 2);
});

test('ten minutes of visitors with every second answer failing: never less than 60 seconds apart', async () => {
  const centres = Array.from({ length: 8 }, dataCentre);
  answer = () => (asked.length % 2 ? Response.json(LIST) : new Response('no', { status: 500 }));
  for (let second = 0; second < 600; second++) {
    await Promise.all([centres[second % 8](), centres[(second * 3) % 8]()]);
    wait(1);
  }
  assert.equal(asked.length, 10);
  for (let i = 1; i < asked.length; i++) assert.ok(asked[i].time - asked[i - 1].time >= 60_000);
});

test('other sites get no permission to read the answer', async () => {
  const response = await dataCentre()('/api/sismar', { headers: { Origin: 'https://other.example' } });
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
});

test('only GET is answered, and every other address is a file', async () => {
  const call = dataCentre();
  assert.equal((await call('/api/sismar', { method: 'POST' })).status, 405);
  assert.equal(await (await call('/other')).text(), 'file');
  assert.deepEqual(asked, []);
});
