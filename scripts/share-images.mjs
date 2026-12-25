// Draws the cover, the touch icon and the pictures of the README: npm run images
import { readFileSync } from 'node:fs';
import { launch, openPage, serve, showScene } from './lib/render.mjs';

const [build] = process.argv.slice(2);
if (!build) throw new Error('Usage: node scripts/share-images.mjs <test build>');

const COVER = { width: 1200, height: 630 }; // the size link previews expect
const COVERS = {
  'public/cover.jpg': ['Türkiye Deprem Haritası', "Faylar, 1900'den bugüne 103 deprem ve sesli belgesel"],
  'public/cover-en.jpg': ['Türkiye Earthquake Map', 'Faults, 103 earthquakes since 1900 and a film'],
};
const quake = (id) => `__test.showEarthquake('${id}');`;
const README_SCENES = {
  map: `__test.showOverview(true, 0); __test.state.overviewTime = 99; __test.finishTransitions(); __test.step(.06); __test.finishHazardFade();`,
  earthquake: `${quake('2023b')} __test.finishTransitions(); __test.state.quake.time = __test.state.quake.ruptureEnd * .8;`,
  terrain: `await __test.showTerrainStop(1);`,
  film: `await __test.startFilm(); __test.pauseFilm(true); __test.seekFilm(264); document.activeElement.blur();`,
};

const server = await serve({ build });
const browser = await launch();
const open = (viewport) =>
  openPage(browser, `${server.origin}/build/index.html`, { viewport, webFonts: true, deviceScaleFactor: 2 });

/** Draws at twice the size and scales down, which gives smooth edges. */
async function save(page, path, { width, height }) {
  const source = (await page.screenshot({ type: 'png' })).toString('base64');
  const small = await browser.newPage({ viewport: { width, height } });
  await small.setContent(
    `<style>body{margin:0}img{display:block;width:${width}px;height:${height}px}</style><img src="data:image/png;base64,${source}">`,
  );
  await small.screenshot({ path, type: 'jpeg', quality: 84 });
  await small.close();
  console.log(path);
}

try {
  const cover = await open(COVER);
  // The three plates in the opening of the film, without the names, which are too small in a preview.
  await showScene(cover, `await __test.startFilm(); __test.pauseFilm(true); __test.seekFilm(31);`);
  await cover.addStyleTag({
    content: `body > :not(#scene, #cover) { visibility: hidden !important; }
      #cover { position: absolute; left: 64px; bottom: 52px; z-index: 9; }
      #cover b { display: block; font-size: 74px; font-weight: 750; letter-spacing: -0.03em; line-height: 1.1; }
      #cover span { display: block; margin-top: 12px; font-size: 29px; color: rgba(255, 255, 255, 0.78); }`,
  });
  await cover.evaluate(() =>
    document.body.insertAdjacentHTML('beforeend', '<div id="cover"><b></b><span></span></div>'),
  );
  for (const [path, texts] of Object.entries(COVERS)) {
    await cover.evaluate(([title, line]) => {
      document.querySelector('#cover b').textContent = title;
      document.querySelector('#cover span').textContent = line;
    }, texts);
    await cover.evaluate(() => document.fonts.ready);
    await save(cover, path, COVER);
  }
  await cover.close();

  const viewport = { width: 1280, height: 720 };
  const page = await open(viewport);
  for (const [name, code] of Object.entries(README_SCENES)) {
    await showScene(page, code);
    await save(page, `docs/${name}.jpg`, viewport);
  }

  // iOS rounds the corners itself.
  const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
  const svg = readFileSync('public/icon.svg', 'utf8').replace(' rx="14"', '');
  await icon.setContent(`<style>body{margin:0}svg{display:block}</style>${svg}`);
  await icon.screenshot({ path: 'public/touch-icon.png' });
} finally {
  await browser.close();
  server.close();
}
