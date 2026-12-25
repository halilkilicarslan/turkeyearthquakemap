// Puts a refreshed catalogue on a branch and opens a pull request, or updates the open one.
// Runs in .github/workflows/refresh-catalogue.yml. With --dry-run it only prints the title and the text.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const CATALOG = 'public/data/earthquakes.csv';
const LISTED_MAGNITUDE = 5;

const run = (command, ...args) => execFileSync(command, args, { encoding: 'utf8' }).trim();

const diff = run('git', 'diff', '-U0', 'HEAD', '--', CATALOG).split('\n');
const rowsWith = (sign) =>
  diff
    .filter((line) => line.startsWith(sign) && /\d/.test(line[1]))
    .map((line) => {
      const [lon, lat, , magnitude, date] = line.slice(1).split(',');
      return { lon, lat, magnitude, date };
    });
const added = rowsWith('+');
const removed = rowsWith('-');

const lines = readFileSync(CATALOG, 'utf8').trim().split('\n').slice(1);
const lastDay = new Date(lines.at(-1).split(',')[4]).toLocaleDateString('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const strong = added.filter(({ magnitude }) => +magnitude >= LISTED_MAGNITUDE);

const title = `data: earthquake catalogue until ${lastDay}`;
const body = `## What changed and why

The monthly refresh of the catalogue, \`npm run data:earthquakes\`. It also updates the counts of the provinces and districts, the texts that name the number and the last day, and the text snapshots.

**Before merging:** press "Approve workflows to run" below, GitHub holds back the checks of a pull request opened by a workflow. Then merge when they pass.

## Data and sources

[USGS ComCat](https://earthquake.usgs.gov/data/comcat/), public domain. ${lines.length.toLocaleString('en-GB')} earthquakes, last day ${lastDay}.

- ${added.length} rows added, ${removed.length} removed. An earthquake that USGS corrected counts as both.
- Magnitude ${LISTED_MAGNITUDE} and above among the added rows: ${strong.length || 'none'}
${strong.map(({ lon, lat, magnitude, date }) => `  - ${date}, M ${magnitude}, [${lat}, ${lon}](https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=8/${lat}/${lon})`).join('\n')}

A new deadly earthquake is not added to the stories by this refresh, that is done by hand.

## How it was tested

\`npm run check\`, the data tests and the build passed in the workflow that opened this pull request.
`;

if (process.argv.includes('--dry-run')) {
  console.log(`${title}\n\n${body}`);
  process.exit();
}

const { BRANCH, GH_TOKEN, GITHUB_REPOSITORY } = process.env;
const base = run('git', 'branch', '--show-current');
run('git', 'config', 'user.name', 'github-actions[bot]');
run('git', 'config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com');
run('git', 'switch', '-C', BRANCH);
run('git', 'commit', '-am', title);
// The branch belongs to this workflow, last month's version is replaced.
run('git', 'push', '--force', `https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git`, BRANCH);

const open = run('gh', 'pr', 'list', '--head', BRANCH, '--state', 'open', '--json', 'number', '--jq', '.[0].number');
if (open) run('gh', 'pr', 'edit', open, '--title', title, '--body', body);
else run('gh', 'pr', 'create', '--head', BRANCH, '--base', base, '--title', title, '--body', body);
