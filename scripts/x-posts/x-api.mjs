// The few calls of the X API that the posts need, signed with OAuth 1.0a: https://docs.x.com/x-api
import { createHmac, randomBytes } from 'node:crypto';

const API = 'https://api.x.com/2';
const TIMEOUT_MS = 30_000;

const encode = (text) =>
  encodeURIComponent(text).replace(/[!'()*]/g, (letter) => `%${letter.charCodeAt(0).toString(16).toUpperCase()}`);

/** The Authorization header. A JSON body is not part of the signature, the query is. */
export function authorization(method, url, keys, { nonce, timestamp } = {}) {
  const { origin, pathname, searchParams } = new URL(url);
  const oauth = {
    oauth_consumer_key: keys.apiKey,
    oauth_nonce: nonce ?? randomBytes(16).toString('hex'),
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: String(timestamp ?? Math.floor(Date.now() / 1000)),
    oauth_token: keys.accessToken,
    oauth_version: '1.0',
  };
  const parameters = [...searchParams, ...Object.entries(oauth)]
    .map(([key, value]) => `${encode(key)}=${encode(value)}`)
    .sort()
    .join('&');
  const signature = createHmac('sha1', `${encode(keys.apiSecret)}&${encode(keys.accessSecret)}`)
    .update([method, encode(origin + pathname), encode(parameters)].join('&'))
    .digest('base64');
  return `OAuth ${Object.entries({ ...oauth, oauth_signature: signature })
    .map(([key, value]) => `${key}="${encode(value)}"`)
    .join(', ')}`;
}

const NAMES = {
  apiKey: 'X_API_KEY',
  apiSecret: 'X_API_SECRET',
  accessToken: 'X_ACCESS_TOKEN',
  accessSecret: 'X_ACCESS_SECRET',
};

export function readKeys(environment) {
  const missing = Object.values(NAMES).filter((name) => !environment[name]);
  if (missing.length) throw new Error(`Missing secrets: ${missing.join(', ')}`);
  return Object.fromEntries(Object.entries(NAMES).map(([key, name]) => [key, environment[name].trim()]));
}

export function connect(keys, send = fetch) {
  /** Never tried twice: a post whose answer got lost may be online. The next run sees it among the posts. */
  async function call(method, path, body) {
    const url = `${API}${path}`;
    const response = await send(url, {
      method,
      headers: {
        authorization: authorization(method, url, keys),
        ...(body && { 'content-type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const text = await response.text();
    if (!response.ok) throw new Error(`X: ${method} ${path.split('?')[0]} answered ${response.status}: ${text}`);
    return JSON.parse(text);
  }

  return {
    /** The posts of this account since a time. An access token starts with the number of its account. */
    async posts(since) {
      const query = new URLSearchParams({
        max_results: 100,
        start_time: `${new Date(since).toISOString().slice(0, 19)}Z`,
        exclude: 'replies,retweets',
        'post.fields': 'created_at',
      });
      const { data = [], errors } = await call('GET', `/users/${keys.accessToken.split('-')[0]}/tweets?${query}`);
      if (errors?.length) throw new Error(`X: ${JSON.stringify(errors)}`);
      // Without the times nothing shows what was already posted.
      if (data.some(({ created_at }) => !created_at)) throw new Error('X: a post without its time');
      return data;
    },

    async post({ text, alt, picture }) {
      const { data: media } = await call('POST', '/media/upload', {
        media: picture.toString('base64'),
        media_category: 'tweet_image',
      });
      await call('POST', '/media/metadata', { id: media.id, metadata: { alt_text: { text: alt } } });
      const { data } = await call('POST', '/tweets', { text, media: { media_ids: [media.id] } });
      return data.id;
    },
  };
}
