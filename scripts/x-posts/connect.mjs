// Run once on your own computer: node scripts/x-posts/connect.mjs
// Connects the X account with the app and shows the refresh token for the repository secret X_REFRESH_TOKEN.
// The app in console.x.com has to be of the type "Automated App / Bot", with the callback address below.
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline/promises';
import { connect, requestTokens } from './x-api.mjs';

const PORT = 8765;
const CALLBACK = `http://127.0.0.1:${PORT}/callback`;
const SCOPES = 'tweet.read tweet.write users.read media offline.access';

const input = createInterface({ input: process.stdin, output: process.stdout });
const clientId = (await input.question('Client ID: ')).trim();
const clientSecret = (await input.question('Client Secret: ')).trim();
input.close();

const state = randomBytes(16).toString('hex'),
  verifier = randomBytes(32).toString('base64url');
const address = `https://x.com/i/oauth2/authorize?${new URLSearchParams({
  response_type: 'code',
  client_id: clientId,
  redirect_uri: CALLBACK,
  scope: SCOPES,
  state,
  code_challenge: createHash('sha256').update(verifier).digest('base64url'),
  code_challenge_method: 'S256',
})
  .toString()
  .replaceAll('+', '%20')}`;

const code = await new Promise((resolve, reject) => {
  const server = createServer((request, response) => {
    const { pathname, searchParams } = new URL(request.url, CALLBACK);
    if (pathname !== '/callback' || searchParams.get('state') !== state) return response.writeHead(404).end();
    response.end('Done. Go back to the terminal.');
    server.close();
    if (searchParams.has('code')) resolve(searchParams.get('code'));
    else reject(new Error(`X: ${searchParams.get('error')}`));
  });
  server.on('error', reject);
  server.listen(PORT, '127.0.0.1', () =>
    console.log(`\nOpen this address where you are signed in with the account of the map:\n\n${address}\n`),
  );
});

const tokens = await requestTokens(
  { clientId, clientSecret },
  { grant_type: 'authorization_code', code, redirect_uri: CALLBACK, code_verifier: verifier },
);
const { username } = await connect(tokens.access).account();
console.log(`Connected: @${username}\n\nThe secret X_REFRESH_TOKEN, do not share it:\n\n${tokens.refresh}\n`);
