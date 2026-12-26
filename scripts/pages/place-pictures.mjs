// Draws the picture of every province page from the 3D map: npm run images:provinces
// Writes public/places/<link>.webp in two sizes, <link>-share.jpg for shared links, and place-pictures.json with the
// middle of the districts in the picture. Their names lie on top as text.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { placeLink } from '../../src/content/links.js';
import { launch, openPage, serve, showScene } from '../lib/render.mjs';
import { PICTURE, SHARE_PICTURE } from './map.mjs';
import { PROVINCES } from './places.mjs';

const [build, ...only] = process.argv.slice(2);
if (!build) throw new Error('Usage: node scripts/pages/place-pictures.mjs <test build> [name of a province ...]');

const FOLDER = 'public/places';
const LIST = 'scripts/pages/place-pictures.json';
const LARGEST = 250_000; // bytes, a mountainous province gets a lower quality
const VIEW = { width: 1000, height: 600 };
const FILES = [
  ['.webp', { ...PICTURE, type: 'image/webp', quality: 0.66 }],
  ['-small.webp', { width: 800, height: 480, type: 'image/webp', quality: 0.66 }],
  ['-share.jpg', { ...SHARE_PICTURE, type: 'image/jpeg', quality: 0.6 }],
];

/** Runs in the page: [name, left, top] of the districts as shares of the picture, the largest district first. */
function districtsIn(province) {
  const { camera, districts, groundY, lonToX, latToZ } = __test;
  const size = ({ outline }) => Math.max(...outline.map((ring) => ring.length && extent(ring)));
  const extent = (ring) => {
    const lons = ring.filter((_, i) => i % 2 === 0),
      lats = ring.filter((_, i) => i % 2 === 1);
    return (Math.max(...lons) - Math.min(...lons)) * (Math.max(...lats) - Math.min(...lats));
  };
  return districts
    .filter((district) => district.province === province)
    .sort((a, b) => size(b) - size(a))
    .map(({ name, centre: [x, y] }) => {
      const at = camera.position.clone().set(lonToX(x), groundY(x, y), latToZ(y)).project(camera);
      return [name, +((at.x + 1) / 2).toFixed(4), +((1 - at.y) / 2).toFixed(4)];
    });
}

/** Runs in an empty page: fills the size, what is too high is cut off above and below. */
async function encode({ source, width, height, type, quality }) {
  const image = new Image();
  image.src = source;
  await image.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width, height }),
    context = canvas.getContext('2d'),
    fullHeight = (image.height * width) / image.width;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, (height - fullHeight) / 2, width, fullHeight);
  return canvas.toDataURL(type, quality).split(',')[1];
}

const pictures = JSON.parse(readFileSync(LIST, 'utf8'));
mkdirSync(FOLDER, { recursive: true });
const server = await serve({ build });
const browser = await launch();
try {
  const page = await openPage(browser, `${server.origin}/build/index.html`, { viewport: VIEW, deviceScaleFactor: 1.6 });
  await page.addStyleTag({ content: 'body *:not(#scene) { visibility: hidden !important; }' });
  const converter = await browser.newPage();
  for (const name of only.length ? only : PROVINCES) {
    const link = placeLink({ name });
    // Without the colours of the hazard, the picture shows the land.
    await showScene(
      page,
      `__test.state.hazardOn = false;
      const province = __test.provinces.find((province) => province.name === '${name}');
      __test.showPlace(province, false);
      // Closer than the app, which leaves room for its card.
      const lons = province.outline.flatMap((ring) => ring.filter((_, i) => i % 2 === 0)),
        lats = province.outline.flatMap((ring) => ring.filter((_, i) => i % 2 === 1)),
        ends = (values) => [Math.min(...values), Math.max(...values)],
        [west, east] = ends(lons),
        [south, north] = ends(lats),
        wide = Math.abs(__test.lonToX(east) - __test.lonToX(west)),
        high = Math.abs(__test.latToZ(north) - __test.latToZ(south));
      __test.flyTo((west + east) / 2, (south + north) / 2, Math.max(wide * 1.28, high * 2, 0.6), 0.62, 0, 0);
      __test.epicentres.material.visible = false;
      __test.state.paused = true;`,
    );
    pictures[link] = await page.evaluate(districtsIn, name);
    const source = `data:image/png;base64,${(await page.screenshot({ type: 'png' })).toString('base64')}`;
    for (const [ending, format] of FILES) {
      let { quality } = format,
        picture;
      do {
        picture = Buffer.from(await converter.evaluate(encode, { source, ...format, quality }), 'base64');
        quality -= 0.04;
      } while (picture.length > LARGEST);
      writeFileSync(`${FOLDER}/${link}${ending}`, picture);
      console.log(`${link}${ending} ${Math.round(picture.length / 1024)} kB`);
    }
  }
} finally {
  await browser.close();
  server.close();
}
writeFileSync(LIST, JSON.stringify(pictures, null, 2) + '\n');
