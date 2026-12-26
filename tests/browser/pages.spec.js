// The pages of the earthquakes, which search engines find.
import { expect, test } from '@playwright/test';
import { blockExternal, collectErrors, expectNoErrors } from './helpers.js';

test('the page of an earthquake leads to the map and to the other language', async ({ page }) => {
  const errors = collectErrors(page);
  await blockExternal(page);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/test/deprem/1999-izmit/');
  await expect(page.locator('h1')).toHaveText('1999 İzmit depremi');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  // Outside the live site both languages are in the same place.
  await expect(page.locator('.open-map')).toHaveJSProperty('href', 'http://localhost:4173/test/harita/1999-izmit/');
  await page.locator('header a[lang=en]').click();
  await expect(page).toHaveURL('/test/earthquake/1999-izmit/');
  await expect(page.locator('h1')).toHaveText('1999 İzmit earthquake');
  await expect(page.locator('.open-map')).toHaveJSProperty('href', 'http://localhost:4173/test/map/1999-izmit/');
  expectNoErrors(errors);
});

test('on the live site the links of a page use the domain of each language', async ({ page }) => {
  await blockExternal(page);
  await page.route('https://turkiyedepremharitasi.com/**', async (route) => {
    const { pathname } = new URL(route.request().url());
    await route.fulfill({ response: await page.request.get(`/test${pathname}`) });
  });
  await page.goto('https://turkiyedepremharitasi.com/deprem/1999-izmit/');
  const address = (selector) => page.locator(selector).evaluate((link) => link.href);
  expect(await address('.open-map')).toBe('https://turkiyedepremharitasi.com/harita/1999-izmit/');
  expect(await address('header a[lang=en]')).toBe('https://turkeyearthquakemap.app/earthquake/1999-izmit/');
});
