// Compares how two builds look: node scripts/visual-diff.mjs <old build> <new build>
// Both are drawn on the same machine, so the result does not depend on the graphics card or the installed fonts.
// Writes visual-diff/report.md and, for every scene that changed, an image with old, new and difference.
import { createReadStream, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { chromium } from '@playwright/test';
import { PNG } from 'pngjs';

const [oldBuild, newBuild] = process.argv.slice(2);
if (!oldBuild || !newBuild) throw new Error('Usage: node scripts/visual-diff.mjs <old build> <new build>');

const OUT = 'visual-diff';
const CHANGED = 0.0005; // share of pixels
const TOLERANCE = 8; // of 255, ignores rounding
const SIZES = { desktop: { width: 1280, height: 720 }, phone: { width: 390, height: 800 } };

const film = (second) => `await __test.startFilm(); __test.pauseFilm(true); __test.seekFilm(${second});`;
// Each scene runs in the page. The names are the file names of the images.
// Positions in the list differ between versions, ids do not.
const quake = (id) => `__test.showEarthquake(__test.EARTHQUAKES.findIndex((entry) => entry.id === '${id}'));`;
const SCENES = {
  overview: `__test.showOverview(true, 0); __test.state.overviewTime = 99; __test.finishTransitions(); __test.step(.06); __test.finishHazardFade();`,
  menu: `__test.showOverview(false, 0); document.getElementById('b-menu').click();`,
  province: `__test.showPlace(__test.provinces.find((place) => place.name === 'İzmir'));`,
  'earthquake-1944': `${quake('1944')} __test.state.quake.time = __test.state.quake.end; __test.state.lossProgress = .99;`,
  'earthquake-2023': `${quake('2023b')} __test.state.quake.time = __test.state.quake.end; __test.state.lossProgress = .99; __test.state.aftershockDay = 29;`,
  depth: `__test.showDepth(); __test.setCatalogYear(2026.7); __test.state.depthView = 1;`,
  trigger: `__test.showTrigger(); __test.finishTransitions(); __test.step(.05); __test.state.quake.time = 25;`,
  'terrain-izmit': `await __test.showTerrainStop(1);`,
  'terrain-hatay': `await __test.showTerrainStop(__test.TERRAIN_STOPS.findIndex((stop) => (stop.name ?? stop[0]) === 'Hatay'));`,
  'close-van': `__test.showOverview(false, 0); __test.flyTo(42.9, 38.6, 2.2, .9, .1, 0);`,
  'close-erciyes': `__test.showOverview(false, 0); __test.flyTo(35.3, 38.55, .9, 1.05, .2, 0);`,
  'film-opening': film(32),
  'film-1939': film(73.5),
  'film-1999': film(154.5),
  'film-2023': film(245),
  'film-marmara': film(271),
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer((request, response) => {
  const [, build, ...rest] = decodeURIComponent(new URL(request.url, 'http://localhost').pathname).split('/');
  const file = join(build === 'old' ? oldBuild : newBuild, normalize(`/${rest.join('/')}`));
  if (!existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(response);
});
await new Promise((resolve) => server.listen(0, 'localhost', resolve));
const { port } = server.address();

const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

async function capture(build, viewport) {
  const page = await browser.newPage({ viewport, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' });
  page.setDefaultTimeout(120_000); // drawing without a graphics card is slow
  await page.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.addInitScript(() => {
    self.__manualSteps = true;
    // Smooth scrolling would end at a different place in every run.
    const { scrollTo } = Element.prototype;
    Element.prototype.scrollTo = function (options) {
      scrollTo.call(this, { ...options, behavior: 'instant' });
    };
    let seed = 7;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  });
  await page.goto(`http://localhost:${port}/${build}/index.html`);
  await page.waitForFunction(() => self.__test, null, { timeout: 60_000 });
  await page.addStyleTag({
    content: '*, *::before, *::after { animation: none !important; transition: none !important; }',
  });
  await page.evaluate(() => __test.districtsReady);
  const images = {};
  for (const [name, code] of Object.entries(SCENES)) {
    try {
      await page.evaluate(`(async () => {
        ${code}
        __test.finishTransitions();
        for (let i = 0; i < 3; i++) __test.step(.05);
        await __test.tilesLoaded?.();
        __test.step(1);
        await new Promise((resolve) => setTimeout(resolve, 300));
      })()`);
      images[name] = PNG.sync.read(await page.screenshot());
    } catch (error) {
      images[name] = String(error).split('\n')[0];
    }
  }
  await page.close();
  return images;
}

function compare(before, after) {
  const { width, height } = before;
  const sheet = new PNG({ width: width * 3, height });
  PNG.bitblt(before, sheet, 0, 0, width, height, 0, 0);
  PNG.bitblt(after, sheet, 0, 0, width, height, width, 0);
  let changed = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const from = (y * width + x) * 4;
      const to = (y * width * 3 + width * 2 + x) * 4;
      const delta = Math.max(...[0, 1, 2].map((c) => Math.abs(before.data[from + c] - after.data[from + c])));
      const isChanged = delta > TOLERANCE;
      if (isChanged) changed++;
      // Changed pixels in red over a dim copy of the new image.
      for (let c = 0; c < 3; c++) sheet.data[to + c] = isChanged ? (c ? 40 : 255) : after.data[from + c] * 0.35;
      sheet.data[to + 3] = 255;
    }
  return { share: changed / (width * height), sheet };
}

const rows = [];
try {
  for (const [size, viewport] of Object.entries(SIZES)) {
    const [before, after] = await Promise.all([capture('old', viewport), capture('new', viewport)]);
    for (const name of Object.keys(SCENES)) {
      if (typeof after[name] === 'string') throw new Error(`${name} (${size}): ${after[name]}`);
      if (typeof before[name] === 'string') {
        rows.push({ name, size, text: 'yeni sahne' });
        continue;
      }
      const { share, sheet } = compare(before[name], after[name]);
      const isChanged = share > CHANGED;
      if (isChanged) writeFileSync(`${OUT}/${name}-${size}.png`, PNG.sync.write(sheet));
      rows.push({
        name,
        size,
        isChanged,
        text: `%${(share * 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 })}`,
      });
    }
  }
} finally {
  await browser.close();
  server.close();
}

const changed = rows.filter((row) => row.isChanged);
const cell = (name, size) => {
  const { isChanged, text } = rows.find((row) => row.name === name && row.size === size);
  return isChanged ? `**${text}**` : text;
};
const report = [
  '## Görsel karşılaştırma',
  '',
  changed.length
    ? `${rows.length} görüntünün ${changed.length} tanesi değişti. Eski, yeni ve fark görüntüleri bu çalışmanın "visual-diff" ekinde.`
    : `${rows.length} görüntünün hiçbiri değişmedi.`,
  '',
  '| Sahne | Masaüstü | Telefon |',
  '| ----- | -------- | ------- |',
  ...Object.keys(SCENES).map((name) => `| ${name} | ${cell(name, 'desktop')} | ${cell(name, 'phone')} |`),
  '',
].join('\n');
writeFileSync(`${OUT}/report.md`, report);
console.log(report);
