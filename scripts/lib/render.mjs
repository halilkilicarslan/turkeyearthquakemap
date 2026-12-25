// Opens test builds in a browser without a visitor: fixed random numbers, a stopped frame loop, nothing from outside.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { chromium } from '@playwright/test';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

/** Serves folders: { old: 'dist-old' } answers at <origin>/old/. */
export async function serve(folders) {
  const server = createServer((request, response) => {
    const [, name, ...rest] = decodeURIComponent(new URL(request.url, 'http://localhost').pathname).split('/');
    const file = join(folders[name] ?? '', normalize(`/${rest.join('/')}`));
    if (!folders[name] || !existsSync(file) || statSync(file).isDirectory()) return response.writeHead(404).end();
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(response);
  });
  await new Promise((resolve) => server.listen(0, 'localhost', resolve));
  return { origin: `http://localhost:${server.address().port}`, close: () => server.close() };
}

export const launch = () =>
  chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });

/** With webFonts the page may load its font, which looks better and is not the same on every machine. */
export async function openPage(browser, url, { webFonts = false, ...options }) {
  const page = await browser.newPage({ locale: 'tr-TR', timezoneId: 'Europe/Istanbul', ...options });
  page.setDefaultTimeout(120_000); // drawing without a graphics card is slow
  if (!webFonts)
    await page.route(
      ({ hostname }) => hostname !== 'localhost',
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
  await page.goto(url);
  await page.waitForFunction(() => self.__test, null, { timeout: 60_000 });
  await page.addStyleTag({
    content: '*, *::before, *::after { animation: none !important; transition: none !important; }',
  });
  await page.evaluate(() => __test.districtsReady);
  return page;
}

/**
 * Runs the code of a scene in the page and waits until everything in view has loaded.
 * Only the last frame is painted: without a graphics card the frames nobody looks at took most of the time.
 */
export const showScene = (page, code) =>
  page.evaluate(`(async () => {
    const gl = WebGL2RenderingContext.prototype;
    const paint = {};
    for (const name of ['clear', 'blitFramebuffer', 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      paint[name] = gl[name];
      gl[name] = () => {};
    }
    try {
      ${code}
      __test.finishTransitions();
      for (let i = 0; i < 3; i++) __test.step(.05);
      await __test.tilesLoaded?.();
    } finally {
      Object.assign(gl, paint);
    }
    __test.step(1);
    await new Promise((resolve) => setTimeout(resolve, 300));
  })()`);
