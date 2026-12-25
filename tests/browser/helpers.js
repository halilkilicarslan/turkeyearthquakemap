import { expect } from '@playwright/test';

/** Path of the page in each language */
export const PAGES = { tr: '/test/index.html', en: '/test/en/index.html' };

/**
 * Opens the test build with a fixed random seed and a stopped frame loop, so that every run shows the same thing.
 * With draw: false nothing is painted, not even an empty frame, which makes tests that only read text and state much faster.
 */
export async function openMap(page, { draw = false, path = PAGES.tr } = {}) {
  const errors = collectErrors(page);
  await blockExternal(page);
  await page.addInitScript((shouldDraw) => {
    self.__manualSteps = true;
    let seed = 7;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    if (!shouldDraw)
      for (const name of [
        'clear',
        'blitFramebuffer',
        'drawElements',
        'drawArrays',
        'drawElementsInstanced',
        'drawArraysInstanced',
      ])
        WebGL2RenderingContext.prototype[name] = () => {};
  }, draw);
  await page.goto(path);
  await page.waitForFunction(() => self.__test);
  await page.addStyleTag({
    content: '*, *::before, *::after { animation: none !important; transition: none !important; }',
  });
  await page.evaluate(() => __test.districtsReady);
  await settle(page);
  return errors;
}

// The narrator is not in the repository, everything works without it. See DATA_LICENSES.md.
const OPTIONAL_FILES = /\/narration(\/[\w-]+)*\.mp3$/;

export function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('response', (response) => {
    const { pathname } = new URL(response.url());
    if (response.status() >= 400 && !OPTIONAL_FILES.test(pathname)) errors.push(`${response.status()} ${pathname}`);
  });
  page.on('console', (message) => {
    // Chrome reports missing files without a name, the listener above does it with one.
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource'))
      errors.push(message.text());
  });
  return errors;
}

// Web fonts and links must not decide whether a test passes.
export const blockExternal = (page) =>
  page.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );

export const steps = (page, count, seconds = 0.05) =>
  page.evaluate(
    ([n, delta]) => {
      for (let i = 0; i < n; i++) __test.step(delta);
    },
    [count, seconds],
  );

/** Ends the running camera flight and lets the page catch up. */
export async function settle(page) {
  await page.evaluate(() => __test.finishTransitions());
  await steps(page, 3);
}

/** Clicks like a script would: works for buttons that are hidden inside the closed menu. */
export const press = (page, selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => element.click());

/** Every text a visitor can read right now, one entry per line. */
export const visibleText = (page) =>
  page.evaluate(() => {
    const clean = (text) => text.replace(/\s+/g, ' ').trim();
    const parts = {
      breadcrumb: 'path',
      card: 'card',
      counter: 'counter',
      'counter-detail': 'detail',
      'station-text': 'station',
      'station-source': 'source',
      'play-button': 'play',
      'speed-button': 'speed',
    };
    const lines = [];
    for (const [id, name] of Object.entries(parts)) {
      const element = document.getElementById(id);
      if (!element.checkVisibility()) continue;
      // Elements inside the card are separated so that a change shows up on its own line.
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const texts = [];
      while (walker.nextNode()) {
        const text = clean(walker.currentNode.data);
        if (text && walker.currentNode.parentElement.checkVisibility()) texts.push(text);
      }
      if (texts.length) lines.push(`${name}: ${texts.join(' | ')}`);
    }
    return lines.join('\n');
  });

export const mode = (page) => page.evaluate(() => __test.state.mode);

export const expectNoErrors = (errors) => expect(errors).toEqual([]);
