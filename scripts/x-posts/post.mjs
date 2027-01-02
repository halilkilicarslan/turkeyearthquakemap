// Draws the picture of the earthquake that find.mjs chose, and posts it on X unless it is a trial.
// node scripts/x-posts/post.mjs <test build> <file of find.mjs> <its token file> <picture> [--trial]
import { readFileSync, writeFileSync } from 'node:fs';
import { drawPicture } from './picture.mjs';
import { describe } from './quakes.mjs';
import { connect } from './x-api.mjs';

const [build, file, tokenFile, path, mode] = process.argv.slice(2);
if (!path) throw new Error('Usage: node scripts/x-posts/post.mjs <test build> <file> <token file> <picture> [--trial]');

const quake = JSON.parse(readFileSync(file, 'utf8'));
const words = describe(quake);
const picture = await drawPicture(build, quake, words);
writeFileSync(path, picture);

if (mode === '--trial') console.log(`Trial, nothing was posted. Picture: ${path}\n\n${words.text}\n\n${words.alt}`);
else console.log(`Posted: ${await connect(readFileSync(tokenFile, 'utf8')).post({ ...words, picture })}`);
