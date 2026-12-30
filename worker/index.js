// The only server code of the site: it hands on the list of SİSMAR, which browsers on other sites may not read.
// Everything else is a static file and does not run this script, see "run_worker_first" in wrangler.jsonc.
import { SISMAR_PATH, SISMAR_URL } from './sismar.js';
import { SismarList, failed } from './sismar-list.js';

export { SismarList };

/** Each data centre keeps a copy until the next request to SİSMAR is allowed. Only SismarList asks SİSMAR. */
async function sismar(ctx) {
  const cache = caches.default,
    stored = await cache.match(SISMAR_URL);
  if (stored) return stored;
  try {
    // One name, so one object for the whole world. The hint puts it near Türkiye.
    const response = await ctx.exports.SismarList.getByName('list', { locationHint: 'eeur' }).fetch(SISMAR_URL);
    if (response.ok) ctx.waitUntil(cache.put(SISMAR_URL, response.clone()));
    return response;
  } catch (error) {
    // For example above the daily limit of the free plan.
    console.error('SismarList:', String(error));
    return failed();
  }
}

export default {
  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname !== `/${SISMAR_PATH}`) return env.ASSETS.fetch(request);
    if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
    return sismar(ctx);
  },
};
