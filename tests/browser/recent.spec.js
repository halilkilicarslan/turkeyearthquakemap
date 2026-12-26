// The live view of the last seven days. The answers of EMSC are written here, no test asks the real service.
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

test('24 hours or 7 days: chosen in the card and in the menu, the map follows', async ({ page }) => {
  const { errors, source } = await openWith(page, FEATURES);
  const shown = () => page.evaluate(() => __test.recentQuakes.map(({ id }) => id));
  const card = page.locator('#card');
  await page.locator('#menu-button').click();
  await page.locator('#menu [data-period="day"]').click();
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
  await page.locator('#menu-button').click();
  await page.locator('#menu [data-period="week"]').click();
  expect(await shown()).toHaveLength(3);
  expect(source.requests, 'both periods come from one answer').toBe(1);
  expectNoErrors(errors);
});

test('the magnitude filter changes the map and works together with the period', async ({ page }) => {
  const { errors, source } = await openWith(page, FEATURES);
  const card = page.locator('#card');
  const shown = () => page.evaluate(() => __test.recentQuakes.map(({ id }) => id));
  await press(page, '#menu [data-period="week"]');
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
  await openMap(page, { path: '/test/index.html#son-depremler' });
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
