// The one place that asks SİSMAR. Cloudflare runs a single object of this class for the whole world, so all visitors in
// all data centres share its limit. A plain class: Cloudflare needs no base class for fetch(), and tests can load it.
import { SISMAR_URL } from './sismar.js';

/** SİSMAR asks for one request every 30 to 60 seconds. */
export const INTERVAL_MS = 60_000;

/** SİSMAR sometimes needs 45 seconds. Shorter than the interval, so two requests can never overlap. */
const TIMEOUT_MS = 50_000;

/** A visitor waits this long for the new list, then gets the last one, if it is not too old. */
const PATIENCE_MS = 3000;

/** The page does not show older lists either, see dropOldList() in src/modes/recent.js. */
const MAX_AGE_MS = 10 * 60_000;

/** No copy of an error stays in a browser or data centre. The object below keeps the limit then as well. */
export const failed = () => new Response(null, { status: 502, headers: { 'Cache-Control': 'no-store' } });

export class SismarList {
  #kv;

  /** The request that is under way. Everyone who comes meanwhile waits for the same one. */
  #request = null;

  // Stored, because Cloudflare can stop the object at any time. asked: when the last request began. answered: the same
  // time once it went well. list: the last list and its ETag.
  constructor(ctx) {
    this.#kv = ctx.storage.kv;
  }

  async fetch() {
    if (!this.#request && Date.now() - (this.#kv.get('asked') ?? 0) >= INTERVAL_MS)
      this.#request = this.#ask().finally(() => (this.#request = null));
    if (this.#request)
      await (this.#hasList()
        ? Promise.race([this.#request, new Promise((resolve) => setTimeout(resolve, PATIENCE_MS))])
        : this.#request);
    if (!this.#hasList()) return failed();
    const secondsLeft = Math.max(1, Math.ceil((this.#kv.get('asked') + INTERVAL_MS - Date.now()) / 1000));
    return new Response(this.#kv.get('list').body, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        // Every copy ends when the next request to SİSMAR is allowed.
        'Cache-Control': `public, max-age=${secondsLeft}`,
        // The page shows this time.
        'Last-Modified': new Date(this.#kv.get('answered')).toUTCString(),
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  #hasList = () => Date.now() - (this.#kv.get('answered') ?? 0) < MAX_AGE_MS;

  /** Never throws. The time is stored before the request, so a failed or interrupted one counts as well. */
  async #ask() {
    const asked = Date.now(),
      known = this.#kv.get('list');
    this.#kv.put('asked', asked);
    try {
      const answer = await fetch(SISMAR_URL, {
        headers: known?.etag ? { 'If-None-Match': known.etag } : {},
        // Following a redirect would be a second request.
        redirect: 'manual',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (answer.status !== 304 || !known) {
        if (answer.status !== 200 || !answer.headers.get('Content-Type')?.includes('application/json')) {
          await answer.body?.cancel();
          throw new Error(`status ${answer.status}`);
        }
        this.#kv.put('list', { etag: answer.headers.get('ETag'), body: await answer.text() });
      }
      this.#kv.put('answered', asked);
    } catch (error) {
      console.error('SİSMAR:', String(error));
    }
  }
}
