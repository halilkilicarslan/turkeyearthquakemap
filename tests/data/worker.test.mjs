// The script of the live site: one fixed request to SİSMAR, kept for a minute. The cache and SİSMAR are written here.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import worker from '../../worker/index.js';
import { SISMAR_URL } from '../../worker/sismar.js';

const realFetch = globalThis.fetch;
let stored, asked, answer;

beforeEach(() => {
  stored = new Map();
  asked = [];
  answer = () => Response.json([{ id: '1' }]);
  globalThis.fetch = async (url) => {
    asked.push(url);
    return answer();
  };
  globalThis.caches = {
    default: {
      match: async (key) => stored.get(key)?.clone(),
      put: async (key, response) => void stored.set(key, response),
    },
  };
  console.error = () => {};
});

const { error } = console;
afterEach(() => {
  globalThis.fetch = realFetch;
  delete globalThis.caches;
  console.error = error;
});

async function call(path, options) {
  const waiting = [],
    response = await worker.fetch(
      new Request(`https://example.org${path}`, options),
      { ASSETS: { fetch: async () => new Response('file') } },
      { waitUntil: (promise) => waiting.push(promise) },
    );
  await Promise.all(waiting);
  return response;
}

test('SİSMAR is asked once, always with the same address, and the second answer comes from the cache', async () => {
  const first = await call('/api/sismar?hours=720&minmag=0');
  assert.equal(first.status, 200);
  assert.equal(first.headers.get('Cache-Control'), 'public, max-age=60');
  assert.deepEqual(await first.json(), [{ id: '1' }]);
  assert.deepEqual(await (await call('/api/sismar')).json(), [{ id: '1' }]);
  assert.deepEqual(asked, [SISMAR_URL]);
});

test('other sites get no permission to read the answer', async () => {
  const response = await call('/api/sismar', { headers: { Origin: 'https://other.example' } });
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
});

for (const [name, broken] of [
  ['an error', () => new Response('no', { status: 503 })],
  ['a page instead of a list', () => new Response('<html>', { headers: { 'Content-Type': 'text/html' } })],
  [
    'no connection',
    () => {
      throw new TypeError('failed');
    },
  ],
])
  test(`${name} from SİSMAR becomes 502 and is not kept`, async () => {
    answer = broken;
    const response = await call('/api/sismar');
    assert.equal(response.status, 502);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.equal(stored.size, 0);
  });

test('only GET is answered, and every other address is a file', async () => {
  assert.equal((await call('/api/sismar', { method: 'POST' })).status, 405);
  assert.equal(await (await call('/other')).text(), 'file');
  assert.deepEqual(asked, []);
});
