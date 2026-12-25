// Draws the picture of every page from the 3D map: npm run images:pages
// Writes public/earthquakes/<link>.webp in two sizes and pictures.json with their place in it.
// The names and the epicentre are not part of a picture, they lie on top of it and stay readable on a phone.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch, openPage, serve, showScene } from '../lib/render.mjs';
import { TURKISH_EARTHQUAKES } from '../../src/content/earthquakes.js';
import { CITIES } from '../../src/content/cities.js';
import { EARTHQUAKE_LINKS } from '../../src/content/links.js';

const [build, ...only] = process.argv.slice(2);
if (!build) throw new Error('Usage: node scripts/pages/pictures.mjs <test build> [id of an earthquake ...]');

const FOLDER = 'public/earthquakes';
const LIST = 'scripts/pages/pictures.json';
const VIEW = { width: 1000, height: 600 };
const WIDTHS = { '': 1400, '-small': 800 };
const ruptures = JSON.parse(readFileSync('public/data/ruptures.json', 'utf8'));

// Close to the border the land around fades to black: degrees by which the camera moves towards Türkiye.
const ASIDE = {
  '1926-10-22': [-0.9, 0],
  '1930-05-07': [-0.9, 0],
  '1968-09-03': [0, -0.5],
  '1988-12-07': [-0.9, 0],
  '2004-07-02': [-0.9, 0],
  '2020-02-23': [-0.9, 0],
};

/** Middle of the points and the distance of the camera, so that the rupture fills about half of the picture. */
function cameraFor({ id, epicentre, view }) {
  const points = [epicentre, ...(ruptures.find((rupture) => rupture.id === id)?.paths.flat() ?? [])],
    middle = (axis) => {
      const values = points.map((point) => point[axis]);
      return (Math.min(...values) + Math.max(...values)) / 2;
    };
  const [east, north] = ASIDE[id] ?? [0, 0];
  return [middle(0) + east, middle(1) + north, view[2] * 0.72];
}

/** The places with deaths, which get their name first, and the cities of the map. İzmit is both, as a city and as the capital of Kocaeli. */
const townsFor = ({ losses, pointOnly }) => [
  ...(pointOnly ? [] : (losses?.provinces ?? [])).filter(
    ([, lon, lat]) => !CITIES.some(([, x, y]) => Math.hypot(x - lon, y - lat) < 0.1),
  ),
  ...CITIES,
];

/** Runs in the page: draws the rupture, returns where the epicentre and the towns are in the picture. */
function compose({ epicentre, paths, blind, towns }) {
  const { camera, groundY, lonToX, latToZ } = __test;
  const at = ([x, y]) => {
    const { x: right, y: up } = camera.position
      .clone()
      .set(lonToX(x), groundY(x, y) + 0.004, latToZ(y))
      .project(camera);
    return [((right + 1) / 2) * innerWidth, ((1 - up) / 2) * innerHeight];
  };
  const line = paths.map((path) => 'M' + path.map((point) => at(point).join(' ')).join('L')).join('');
  document.querySelector('#marks')?.remove();
  document.body.insertAdjacentHTML(
    'beforeend',
    `<svg id="marks" viewBox="0 0 ${innerWidth} ${innerHeight}" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <g stroke-dasharray="${blind ? '9 9' : 'none'}">
      <path d="${line}" stroke="#ff5a1f" stroke-width="20" opacity=".5" style="filter:blur(9px)"/>
      <path d="${line}" stroke="#ff7a35" stroke-width="7" opacity=".85" style="filter:blur(2px)"/>
      <path d="${line}" stroke="#fff0d8" stroke-width="3"/></g></svg>`,
  );
  const share = ([left, top]) => [left / innerWidth, top / innerHeight].map((value) => +value.toFixed(4));
  return {
    epicentre: share(at(epicentre)),
    towns: towns
      .map(([name, lon, lat]) => [name, ...share(at([lon, lat]))])
      .filter(([, left, top]) => left > 0.01 && left < 0.99 && top > 0.02 && top < 0.98),
  };
}

/** Runs in an empty page: the screenshot as WebP in one size. */
async function toWebp({ source, width, height }) {
  const image = new Image();
  image.src = source;
  await image.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width, height }),
    context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL('image/webp', 0.66).split(',')[1];
}

const pictures = JSON.parse(readFileSync(LIST, 'utf8'));
mkdirSync(FOLDER, { recursive: true });
const server = await serve({ build });
const browser = await launch();
try {
  const page = await openPage(browser, `${server.origin}/build/index.html`, { viewport: VIEW, deviceScaleFactor: 1.6 });
  await page.addStyleTag({
    content: `body *:not(#scene, #marks, #marks *) { visibility: hidden !important; }
      #marks { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 9; }`,
  });
  const converter = await browser.newPage();
  for (const id of only.length ? only : TURKISH_EARTHQUAKES.map((quake) => quake.id)) {
    const quake = TURKISH_EARTHQUAKES.find((entry) => entry.id === id),
      link = EARTHQUAKE_LINKS[TURKISH_EARTHQUAKES.indexOf(quake)],
      camera = cameraFor(quake);
    // Before the first wave: only the land and its faults. The rupture is drawn on top.
    await showScene(
      page,
      `document.querySelector('#marks')?.remove();
      __test.showEarthquake('${id}');
      __test.state.intensityOn = false;
      __test.state.paused = true;
      __test.flyTo(${camera}, 0.62, 0, 0);
      // The app leaves room for its card on the left, a picture has none.
      const shift = __test.camera.position.distanceTo(__test.controls.target) * 0.08;
      __test.camera.position.x += shift;
      __test.controls.target.x += shift;
      __test.epicentres.material.visible = __test.stationMarker.material.visible = false;`,
    );
    pictures[link] = await page.evaluate(compose, {
      epicentre: quake.epicentre,
      paths: ruptures.find((rupture) => rupture.id === id)?.paths ?? [],
      blind: !!quake.blind,
      towns: townsFor(quake),
    });
    const source = `data:image/png;base64,${(await page.screenshot({ type: 'png' })).toString('base64')}`;
    for (const [suffix, width] of Object.entries(WIDTHS)) {
      const height = (width * VIEW.height) / VIEW.width,
        picture = Buffer.from(await converter.evaluate(toWebp, { source, width, height }), 'base64');
      writeFileSync(`${FOLDER}/${link}${suffix}.webp`, picture);
      console.log(`${link}${suffix}.webp ${Math.round(picture.length / 1024)} kB`);
    }
  }
} finally {
  await browser.close();
  server.close();
}
const sorted = Object.fromEntries(Object.entries(pictures).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(LIST, JSON.stringify(sorted, null, 2) + '\n');
