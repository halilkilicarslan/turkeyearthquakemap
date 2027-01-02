// The few calls of the X API that the posts need: https://docs.x.com/x-api
// An app signs in with OAuth 2.0. Its access token lasts two hours. A new one costs the refresh token, which works only
// once: X answers with the next one, which has to be stored before anything else happens.
import { execFileSync } from 'node:child_process';

const API = 'https://api.x.com/2';
const TIMEOUT_MS = 30_000;

/** Never repeats a call: a post whose answer got lost may be online. The next run sees it among the posts. */
async function call(send, method, path, headers, body) {
  const response = await send(`${API}${path}`, { method, headers, body, signal: AbortSignal.timeout(TIMEOUT_MS) });
  const text = await response.text();
  if (!response.ok) throw new Error(`X: ${method} ${path.split('?')[0]} answered ${response.status}: ${text}`);
  return JSON.parse(text);
}

/** Trades a code or a refresh token for new tokens. */
export async function requestTokens({ clientId, clientSecret }, grant, send = fetch) {
  const headers = {
    authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
    'content-type': 'application/x-www-form-urlencoded',
  };
  const answer = await call(send, 'POST', '/oauth2/token', headers, new URLSearchParams(grant).toString());
  if (!answer.access_token || !answer.refresh_token) throw new Error('X: an answer without both tokens');
  return { access: answer.access_token, refresh: answer.refresh_token };
}

const NAMES = {
  clientId: 'X_CLIENT_ID',
  clientSecret: 'X_CLIENT_SECRET',
  refreshToken: 'X_REFRESH_TOKEN',
  secretsToken: 'X_SECRETS_TOKEN',
  repository: 'GITHUB_REPOSITORY',
};

export function readKeys(environment) {
  const missing = Object.values(NAMES).filter((name) => !environment[name]);
  if (missing.length) throw new Error(`Missing: ${missing.join(', ')}`);
  return Object.fromEntries(Object.entries(NAMES).map(([key, name]) => [key, environment[name].trim()]));
}

/** The secrets of the repository on GitHub, where the refresh token is kept. */
export function repositorySecrets({ secretsToken, repository }) {
  const gh = (args, input) =>
    execFileSync('gh', args, {
      env: { ...process.env, GH_TOKEN: secretsToken },
      input,
      stdio: ['pipe', 'pipe', 'inherit'],
    });
  return {
    check: () => gh(['api', `repos/${repository}/actions/secrets/public-key`]),
    save: (value) => gh(['secret', 'set', NAMES.refreshToken, '--repo', repository], value),
  };
}

const SAVE_ATTEMPTS = 3;

/** A new access token. The refresh token is used only if its successor can be stored. */
export async function signIn(keys, secrets = repositorySecrets(keys), send = fetch) {
  secrets.check();
  const { access, refresh } = await requestTokens(
    keys,
    { grant_type: 'refresh_token', refresh_token: keys.refreshToken },
    send,
  );
  for (let attempt = 1; ; attempt++)
    try {
      secrets.save(refresh);
      return access;
    } catch (error) {
      if (attempt === SAVE_ATTEMPTS)
        throw new Error('The refresh token was not stored. Run scripts/x-posts/connect.mjs again.', { cause: error });
    }
}

export function connect(accessToken, send = fetch) {
  const headers = { authorization: `Bearer ${accessToken}` };
  const get = (path) => call(send, 'GET', path, headers);
  const post = (path, body) =>
    call(send, 'POST', path, { ...headers, 'content-type': 'application/json' }, JSON.stringify(body));

  return {
    account: async () => (await get('/users/me')).data,

    /** The posts of this account since a time. */
    async posts(since) {
      const { id } = await this.account();
      const query = new URLSearchParams({
        max_results: 100,
        start_time: `${new Date(since).toISOString().slice(0, 19)}Z`,
        exclude: 'replies,retweets',
        'post.fields': 'created_at',
      });
      const { data = [], errors } = await get(`/users/${id}/tweets?${query}`);
      if (errors?.length) throw new Error(`X: ${JSON.stringify(errors)}`);
      // Without the times nothing shows what was already posted.
      if (data.some(({ created_at }) => !created_at)) throw new Error('X: a post without its time');
      return data;
    },

    async post({ text, alt, picture }) {
      const { data: media } = await post('/media/upload', {
        media: picture.toString('base64'),
        media_category: 'tweet_image',
      });
      await post('/media/metadata', { id: media.id, metadata: { alt_text: { text: alt } } });
      const { data } = await post('/tweets', { text, media: { media_ids: [media.id] } });
      return data.id;
    },
  };
}
