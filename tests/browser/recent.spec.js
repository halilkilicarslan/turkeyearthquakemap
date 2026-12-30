// The live view of the last seven days. The answers of EMSC and SİSMAR are written here, no test asks the real ones.
import { expect, test } from '@playwright/test';
import { PAGES, expectNoErrors, mode, openMap, press, settle, steps, visibleText } from './helpers.js';

const NOW = '2026-12-25T10:00:00Z';
const EMSC = /^https:\/\/www\.seismicportal\.eu\//;

const quake = (id, mag, lon, lat, time, depth = 7.4) => ({
  id,
  properties: { mag, lon, lat, depth, time, evtype: 'ke' },
});
const FEATURES = [
  quake('aegean', 2.4, 26.6, 38.9, '2026-12-25T09:30:00Z'),
  quake('van', 5.7, 43.7, 38.9, '2026-12-19T21:36:22Z', 10),
  quake('konya', 3.1, 32.5, 38, '2026-12-23T04:00:00Z'),
];

const solution = (id, mag, lon, lat, time, changes) => ({
  id,
  t0: Date.parse(time) / 1000,
  lat,
  lon,
  depth: 9.2,
  mag,
  magtype: 'ML',
  grade: 'B',
  status: 'kesin',
  ...changes,
});
const SOLUTIONS = [
  solution('weak', 2.2, 30.4, 37.8, '2026-12-25T09:45:00Z', { grade: 'D' }),
  solution('aegean2', 2.3, 26.6, 38.9, '2026-12-25T09:30:01Z'),
  solution('van2', 5.6, 43.7, 38.9, '2026-12-19T21:36:23Z', { magtype: 'Mw', grade: 'A' }),
];

/** The script of the live site is not part of the test build. A list, or null for an error. */
async function answerSismar(page, solutions) {
  const source = { solutions, requests: 0 };
  await page.route('**/api/sismar', (route) => {
    source.requests++;
    return source.solutions ? route.fulfill({ json: source.solutions }) : route.fulfill({ status: 502 });
  });
  return source;
}

/** Waits for the list of EMSC first: it draws the card again, and a click on a button of the old card would be lost. */
async function openSismar(page) {
  await press(page, '#open-recent');
  await expect(page.locator('#card [data-recent="aegean"]').first()).toBeVisible();
  await press(page, '#card [data-source="sismar"]');
}

/** The map with EMSC behind a switch: a list of earthquakes, or null for a service that is down. */
async function openWith(page, features, options) {
  await page.clock.setFixedTime(NOW);
  const errors = await openMap(page, options),
    source = { features, requests: 0 };
  await page.route(EMSC, (route) => {
    source.requests++;
    return source.features ? route.fulfill({ json: { features: source.features } }) : route.abort();
  });
  return { errors, source };
}

for (const [language, path] of Object.entries(PAGES))
  test(`recent earthquakes, ${language}`, async ({ page }) => {
    const { errors } = await openWith(page, FEATURES, { path });
    await page.evaluate(() => (__test.state.detailsOpen = true));
    await page.evaluate(() => __test.showRecent());
    await settle(page);
    const text = [`## 24 hours\n${await visibleText(page)}`];
    await press(page, '#card [data-period="week"]');
    text.push(`## 7 days\n${await visibleText(page)}`);
    await press(page, '[data-recent="van"]');
    await settle(page);
    text.push(`## Selected\n${await visibleText(page)}`);
    expect(text.join('\n\n') + '\n').toMatchSnapshot(language === 'tr' ? 'recent.txt' : 'en-recent.txt');
    await expect(page.locator('#labels span', { hasText: /^M 5[.,]7$/ })).toBeVisible();
    expectNoErrors(errors);
  });

test('EMSC is asked only when the view is opened, and a click on a point selects it', async ({ page }) => {
  const { errors, source } = await openWith(page, FEATURES);
  await page.evaluate(() => __test.showOverview(false, 0));
  await settle(page);
  expect(source.requests).toBe(0);
  await press(page, '#open-recent');
  await expect(page.locator('#card [data-recent]'), 'opens with the last 24 hours').toHaveCount(2);
  await press(page, '#card [data-period="week"]');
  await expect(page.locator('#card [data-recent]')).toHaveCount(6);
  await settle(page);
  expect(source.requests).toBe(1);
  await expect(page).toHaveURL('/test/harita/son-depremler/');
  const point = await page.evaluate(() => {
    const { position } = __test.recentQuakes.find(({ id }) => id === 'konya'),
      spot = position.clone().project(__test.camera);
    return [((spot.x + 1) / 2) * innerWidth, ((1 - spot.y) / 2) * document.body.clientHeight];
  });
  await page.mouse.click(...point);
  await expect(page.locator('#recent-selected')).toContainText('M 3,1');
  await page.keyboard.press('Escape');
  await steps(page, 1);
  expect(await mode(page)).toBe('overview');
  await expect(page).toHaveURL('/test/index.html');
  expectNoErrors(errors);
});

test('without EMSC the card says so, the map goes on and a second try works', async ({ page }) => {
  const { source } = await openWith(page, null);
  await press(page, '#open-recent');
  const card = page.locator('#card');
  await expect(card).toContainText('Son depremler şu an alınamıyor');
  await expect(card.locator('a[href*="afad"]')).toBeVisible();
  await press(page, '#quake-0');
  await expect(card.locator('h2')).toHaveText('Kağızman');
  await press(page, '#open-recent');
  await expect(card).toContainText('Son depremler şu an alınamıyor');
  source.features = FEATURES;
  await card.locator('[data-retry]').click();
  await expect(card.locator('[data-recent]')).toHaveCount(2);
  // A list that is already there stays when the next request fails.
  source.features = null;
  await page.evaluate(() => __test.refreshRecent());
  await expect(card).toContainText('Yenilenemedi, liste 13:00 itibarıyla');
  await expect(card.locator('[data-recent]')).toHaveCount(2);
});

test('24 hours or 7 days: chosen in the card, the map follows', async ({ page }) => {
  const { errors, source } = await openWith(page, FEATURES);
  const shown = () => page.evaluate(() => __test.recentQuakes.map(({ id }) => id));
  const card = page.locator('#card');
  await page.locator('#menu-button').click();
  await page.locator('#open-recent').click();
  await expect(card.locator('[data-recent]')).toHaveCount(2);
  await expect(card).toContainText('Son 24 saatte 2 ve üzeri 1 deprem');
  expect(await shown()).toEqual(['aegean']);
  await card.locator('[data-period="week"]').click();
  expect(await shown()).toEqual(['aegean', 'konya', 'van']);
  await expect(card.locator('[data-period="week"]')).toHaveAttribute('aria-pressed', 'true');
  // An earthquake that is no longer shown does not stay selected.
  await card.locator('[data-recent="van"]').first().click();
  await card.locator('[data-period="day"]').click();
  await expect(page.locator('#recent-selected')).toHaveText('');
  await card.locator('[data-period="week"]').click();
  expect(await shown()).toHaveLength(3);
  expect(source.requests, 'both periods come from one answer').toBe(1);
  expectNoErrors(errors);
});

test('the magnitude filter changes the map and works together with the period', async ({ page }) => {
  const { errors, source } = await openWith(page, FEATURES);
  const card = page.locator('#card');
  const shown = () => page.evaluate(() => __test.recentQuakes.map(({ id }) => id));
  await press(page, '#open-recent');
  await card.locator('[data-period="week"]').click();
  await expect(card.locator('[data-recent]')).toHaveCount(6);
  await card.locator('[data-magnitude="3"]').click();
  expect(await shown()).toEqual(['konya', 'van']);
  await card.locator('[data-magnitude="5"]').click();
  expect(await shown()).toEqual(['van']);
  await card.locator('[data-period="day"]').click();
  await expect(card).toContainText('Son 24 saatte 5 ve üzeri deprem yok');
  expect(await shown()).toEqual([]);
  await card.locator('[data-magnitude="2"]').click();
  expect(await shown()).toEqual(['aegean']);
  expect(source.requests).toBe(1);
  expectNoErrors(errors);
});

for (const [language, path] of Object.entries(PAGES))
  test(`SİSMAR as the source, ${language}`, async ({ page }) => {
    const { errors } = await openWith(page, FEATURES, { path });
    await answerSismar(page, SOLUTIONS);
    await page.evaluate(() => (__test.state.detailsOpen = true));
    await openSismar(page);
    await expect(page.locator('#card [data-recent="weak"]').first()).toBeVisible();
    await settle(page);
    const text = [`## 24 hours\n${await visibleText(page)}`];
    await press(page, '#card [data-period="week"]');
    await press(page, '[data-recent="weak"]');
    await settle(page);
    text.push(`## 7 days, selected\n${await visibleText(page)}`);
    expect(text.join('\n\n') + '\n').toMatchSnapshot(language === 'tr' ? 'sismar.txt' : 'en-sismar.txt');
    expectNoErrors(errors);
  });

test('EMSC comes first, SİSMAR is asked only when chosen, and going back needs no new request', async ({ page }) => {
  const { errors, source } = await openWith(page, FEATURES),
    sismar = await answerSismar(page, SOLUTIONS),
    card = page.locator('#card'),
    shown = () => page.evaluate(() => __test.recentQuakes.map(({ id }) => id));
  await press(page, '#open-recent');
  await expect(card.locator('[data-recent]')).toHaveCount(2);
  await expect(card.locator('[data-source="emsc"]')).toHaveAttribute('aria-pressed', 'true');
  expect(sismar.requests).toBe(0);
  await card.locator('[data-source="sismar"]').click();
  await expect(card.locator('[data-recent="weak"] [role="img"]').first()).toHaveAttribute(
    'aria-label',
    'Kesinliği düşük',
  );
  expect(await shown()).toEqual(['weak', 'aegean2']);
  await expect(card).toContainText('resmî kurum değil');
  await expect(card.locator('a[href*="berat623.github.io/Deprem"]')).toBeVisible();
  // An earthquake that SİSMAR withdraws leaves the map with the next answer.
  sismar.solutions = SOLUTIONS.slice(1);
  await page.evaluate(() => __test.refreshRecent());
  expect(await shown()).toEqual(['aegean2']);
  await card.locator('[data-source="emsc"]').click();
  expect(await shown()).toEqual(['aegean']);
  await expect(card).not.toContainText('resmî kurum değil');
  expect([source.requests, sismar.requests]).toEqual([1, 2]);
  expectNoErrors(errors);
});

test('without SİSMAR the card says so and EMSC can still be chosen', async ({ page }) => {
  await openWith(page, FEATURES);
  const sismar = await answerSismar(page, null),
    card = page.locator('#card');
  await openSismar(page);
  await expect(card).toContainText("SİSMAR'ın listesi şu an alınamıyor");
  sismar.solutions = SOLUTIONS;
  await card.locator('[data-retry]').click();
  await expect(card.locator('[data-recent="aegean2"]').first()).toBeVisible();
  await card.locator('[data-source="emsc"]').click();
  await expect(card.locator('[data-recent="aegean"]').first()).toBeVisible();
});

test('an answer of SİSMAR that comes late does not replace the list of EMSC', async ({ page }) => {
  await openWith(page, FEATURES);
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route('**/api/sismar', async (route) => {
    await held;
    await route.fulfill({ json: SOLUTIONS });
  });
  const card = page.locator('#card'),
    answered = page.waitForResponse('**/api/sismar');
  await openSismar(page);
  await expect(card).toContainText('bir dakika kadar sürebilir');
  await card.locator('[data-source="emsc"]').click();
  await expect(card.locator('[data-recent="aegean"]').first()).toBeVisible();
  release();
  await answered;
  await page.evaluate(() => __test.refreshRecent());
  expect(await page.evaluate(() => __test.recentQuakes.map(({ id }) => id))).toEqual(['aegean']);
  await expect(card.locator('[data-source="emsc"]')).toHaveAttribute('aria-pressed', 'true');
});

test('the card names the time of the list, not the time of the answer', async ({ page }) => {
  await openWith(page, FEATURES);
  await page.route('**/api/sismar', (route) =>
    route.fulfill({ json: SOLUTIONS, headers: { 'Last-Modified': 'Fri, 25 Dec 2026 09:54:00 GMT' } }),
  );
  await openSismar(page);
  await expect(page.locator('#card')).toContainText('Güncelleme 12:54');
});

test('a slow answer does not interrupt a visitor who has moved on', async ({ page }) => {
  const errors = await openMap(page);
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.clock.setFixedTime(NOW);
  await page.route(EMSC, async (route) => {
    await held;
    await route.fulfill({ json: { features: FEATURES } });
  });
  await press(page, '#open-recent');
  await expect(page.locator('#card')).toContainText('Son depremler yükleniyor');
  await page.evaluate(() => __test.showEarthquake('1999a'));
  release();
  await expect.poll(() => page.evaluate(() => __test.recentQuakes.length)).toBe(1);
  await expect(page.locator('#card h2')).toHaveText('İzmit');
  expectNoErrors(errors);
});

test('a link opens the recent earthquakes in both languages', async ({ page }) => {
  await openMap(page, { path: '/test/harita/son-depremler/' });
  expect(await mode(page)).toBe('recent');
  await steps(page, 1);
  await expect(page).toHaveTitle('Son depremler · Türkiye Deprem Haritası');
  await page.locator('#language').click();
  await page.waitForURL('/test/map/recent-earthquakes/');
  await expect(page.locator('#card h2')).toHaveText('Recent earthquakes');
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true });

  test('the recent earthquakes fit on the screen', async ({ page }) => {
    const { errors } = await openWith(page, FEATURES);
    await page.evaluate(() => __test.showRecent());
    await press(page, '[data-recent="aegean"]');
    await settle(page);
    const wide = await page.evaluate(() =>
      [...document.querySelectorAll('#card, #card *, #breadcrumb')]
        .filter((element) => element.checkVisibility() && element.getBoundingClientRect().right > innerWidth + 1)
        .map((element) => element.id || element.className || element.tagName),
    );
    expect(wide).toEqual([]);
    expectNoErrors(errors);
  });
});
