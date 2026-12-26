// Makes the picture that a shared link shows, from the picture of the page: part of npm run images:pages
// Writes public/earthquakes/<link>-share.jpg. Not every app that draws previews reads WebP, and all of them expect the
// proportions of public/cover.jpg. The epicentre is part of the picture here, nothing can lie on top of a preview.
import { readFileSync, writeFileSync } from 'node:fs';
import { launch } from '../lib/render.mjs';
import { SHARE_PICTURE } from './map.mjs';

const FOLDER = 'public/earthquakes';
const pictures = JSON.parse(readFileSync('scripts/pages/pictures.json', 'utf8'));

/** Runs in an empty page: fills the size, what is too high is cut off above and below. */
async function toShare({ source, width, height, epicentre: [left, top] }) {
  const image = new Image();
  image.src = source;
  await image.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width, height }),
    context = canvas.getContext('2d'),
    fullHeight = (image.height * width) / image.width,
    offset = (height - fullHeight) / 2;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, offset, width, fullHeight);
  context.shadowColor = '#000';
  context.shadowBlur = 8;
  context.strokeStyle = '#fff';
  context.lineWidth = 5;
  context.beginPath();
  context.arc(left * width, top * fullHeight + offset, 17, 0, 2 * Math.PI);
  context.stroke();
  return canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
}

const browser = await launch();
try {
  const page = await browser.newPage();
  let bytes = 0;
  for (const [link, { epicentre }] of Object.entries(pictures)) {
    const source = `data:image/webp;base64,${readFileSync(`${FOLDER}/${link}.webp`).toString('base64')}`,
      picture = Buffer.from(await page.evaluate(toShare, { source, ...SHARE_PICTURE, epicentre }), 'base64');
    writeFileSync(`${FOLDER}/${link}-share.jpg`, picture);
    bytes += picture.length;
  }
  console.log(`${Object.keys(pictures).length} pictures for shared links, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
} finally {
  await browser.close();
}
