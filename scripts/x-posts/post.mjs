// Draws the picture of the earthquake that find.mjs chose, and posts it on X unless it is a trial.
// node scripts/x-posts/post.mjs <test build> <file of find.mjs> <picture> [--trial]
import { readFileSync, writeFileSync } from 'node:fs';
import { drawPicture } from './picture.mjs';
import { describe } from './quakes.mjs';
import { connect, readKeys } from './x-api.mjs';

const [build, file, path, mode] = process.argv.slice(2);
if (!path) throw new Error('Usage: node scripts/x-posts/post.mjs <test build> <file> <picture> [--trial]');

const quake = JSON.parse(readFileSync(file, 'utf8'));
const words = describe(quake);
const picture = await drawPicture(build, quake, words);
writeFileSync(path, picture);

if (mode === '--trial') console.log(`Trial, nothing was posted. Picture: ${path}\n\n${words.text}\n\n${words.alt}`);
else console.log(`Posted: ${await connect(readKeys(process.env)).post({ ...words, picture })}`);
