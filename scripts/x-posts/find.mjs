// First step of .github/workflows/post-earthquakes.yml: is there an earthquake to post? Writes it to a file.
// node scripts/x-posts/find.mjs <file> [--trial]
// A trial takes the latest one of the last 30 days and posts nothing. With the keys of X it also tries to read the posts.
import { appendFileSync, writeFileSync } from 'node:fs';
import { chooseQuake, describe, feedUrl, parseFeed } from './quakes.mjs';
import { connect, readKeys } from './x-api.mjs';

const DAY_MS = 864e5;
const [file, mode] = process.argv.slice(2);
if (!file) throw new Error('Usage: node scripts/x-posts/find.mjs <file> [--trial]');
const trial = mode === '--trial';

const now = Date.now();
const response = await fetch(feedUrl(now, trial ? 30 * DAY_MS : undefined), { signal: AbortSignal.timeout(30_000) });
if (!response.ok) throw new Error(`EMSC: ${response.status}`);
// 204 is the answer of the service when nothing was found.
const quakes = response.status === 204 ? [] : parseFeed(await response.json());

let quake = null;
if (trial) {
  quake = quakes.sort((a, b) => b.time - a.time)[0] ?? null;
  if (process.env.X_API_KEY) {
    const posts = await connect(readKeys(process.env)).posts(now - DAY_MS);
    console.log(`The keys of X work. Posts in the last 24 hours: ${posts.length}`);
  } else console.log('No keys of X, they were not tried.');
} else if (chooseQuake(quakes, [], now)) {
  // X charges for reading, so it is asked only if there is something to post.
  quake = chooseQuake(quakes, await connect(readKeys(process.env)).posts(now - DAY_MS), now);
}

if (quake) {
  writeFileSync(file, JSON.stringify(quake));
  console.log(describe(quake).text);
} else console.log('Nothing to post.');
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `found=${Boolean(quake)}\n`);
