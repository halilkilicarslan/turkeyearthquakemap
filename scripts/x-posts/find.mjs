// First step of .github/workflows/post-earthquakes.yml: is there an earthquake to post? Writes it to a file.
// node scripts/x-posts/find.mjs <file> <file for the access token of X> [--trial]
// A trial takes the latest one of the last 30 days and posts nothing. With the keys of X it also tries to read the posts.
import { appendFileSync, writeFileSync } from 'node:fs';
import { chooseQuake, describe, feedUrl, parseFeed } from './quakes.mjs';
import { connect, readKeys, signIn } from './x-api.mjs';

const DAY_MS = 864e5;
const [file, tokenFile, mode] = process.argv.slice(2);
if (!tokenFile) throw new Error('Usage: node scripts/x-posts/find.mjs <file> <token file> [--trial]');
const trial = mode === '--trial';

/** The posts of the last day. post.mjs goes on with the same access token, because the refresh token works only once. */
async function readPosts() {
  const token = await signIn(readKeys(process.env));
  writeFileSync(tokenFile, token, { mode: 0o600 });
  return connect(token).posts(now - DAY_MS);
}

const now = Date.now();
const response = await fetch(feedUrl(now, trial ? 30 * DAY_MS : undefined), { signal: AbortSignal.timeout(30_000) });
if (!response.ok) throw new Error(`EMSC: ${response.status}`);
// 204 is the answer of the service when nothing was found.
const quakes = response.status === 204 ? [] : parseFeed(await response.json());

let quake = null;
if (trial) {
  quake = quakes.sort((a, b) => b.time - a.time)[0] ?? null;
  if (process.env.X_CLIENT_ID) {
    const posts = await readPosts();
    console.log(`The keys of X work. Posts in the last 24 hours: ${posts.length}`);
  } else console.log('No keys of X, they were not tried.');
} else if (chooseQuake(quakes, [], now)) {
  // X charges for reading, so it is asked only if there is something to post.
  quake = chooseQuake(quakes, await readPosts(), now);
}

if (quake) {
  writeFileSync(file, JSON.stringify(quake));
  console.log(describe(quake).text);
} else console.log('Nothing to post.');
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `found=${Boolean(quake)}\n`);
