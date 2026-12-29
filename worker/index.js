// The only server code of the site: it hands on the list of SİSMAR, which browsers on other sites may not read.
// Everything else is a static file and does not run this script, see "run_worker_first" in wrangler.jsonc.
import { SISMAR_PATH, SISMAR_URL } from './sismar.js';

/** SİSMAR asks for one request every 30 to 60 seconds. Each data centre of Cloudflare keeps its own copy. */
const KEEP_SECONDS = 60;

const TIMEOUT_MS = 10_000;

const failed = () => new Response(null, { status: 502, headers: { 'Cache-Control': 'no-store' } });

async function sismar(ctx) {
  const cache = caches.default,
    stored = await cache.match(SISMAR_URL);
  if (stored) return stored;
  let answer;
  try {
    answer = await fetch(SISMAR_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (error) {
    console.error('SİSMAR:', String(error));
    return failed();
  }
  if (!answer.ok || !answer.headers.get('Content-Type')?.includes('application/json')) {
    console.error('SİSMAR:', answer.status);
    await answer.body?.cancel();
    return failed();
  }
  // Only the list itself is handed on, none of the headers. The page checks every entry.
  const response = new Response(answer.body, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${KEEP_SECONDS}`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
  ctx.waitUntil(cache.put(SISMAR_URL, response.clone()));
  return response;
}

export default {
  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname !== `/${SISMAR_PATH}`) return env.ASSETS.fetch(request);
    if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
    return sismar(ctx);
  },
};
