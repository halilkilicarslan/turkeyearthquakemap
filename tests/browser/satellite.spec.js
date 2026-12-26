// Satellite images before and after the earthquakes of 6 February 2023.
import { expect, test } from '@playwright/test';
import { PAGES, expectNoErrors, mode, openMap, press, settle, steps, visibleText } from './helpers.js';

const count = (page) => page.locator('#satellite-list button').count();

for (const [language, path] of Object.entries(PAGES))
  test(`satellite images, ${language}`, async ({ page }) => {
    const errors = await openMap(page, { path });
    await page.evaluate(() => (__test.state.detailsOpen = true));
    const text = [];
    for (let place = 0; place < (await count(page)); place++) {
      await page.evaluate((index) => __test.showSatellite(index), place);
      const dates = await page.locator('[data-satellite-date]').count();
      for (let date = 0; date < dates; date++) {
        await page.evaluate((index) => __test.chooseSatelliteDate(index), date);
        await settle(page);
        const line = await page.locator('#swipe').evaluate((element) => element.innerText.replace(/\s+/g, ' ').trim());
        text.push(`## ${place + 1}.${date + 1}\n${await visibleText(page)}\nline: ${line}`);
      }
    }
    expect(text.join('\n\n') + '\n').toMatchSnapshot(language === 'tr' ? 'satellite.txt' : 'en-satellite.txt');
    expectNoErrors(errors);
  });

test('from the menu and from the card of 2023, with a link, and back', async ({ page }) => {
  const errors = await openMap(page);
  await press(page, '#open-satellite');
  await expect(page.locator('#swipe')).toBeVisible();
  await settle(page);
  await expect(page).toHaveURL('/test/harita/uydu-antakya/');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#card h2')).toHaveText('Kahramanmaraş');
  // A tap on the picture stays in the view.
  await settle(page);
  await page.mouse.click(1000, 250);
  expect(await mode(page)).toBe('satellite');
  await page.evaluate(() => __test.showEarthquake('2023b'));
  await steps(page, 1);
  await expect(page.locator('#swipe')).toBeHidden();
  await press(page, '#card [data-satellite]');
  expect(await mode(page)).toBe('satellite');
  await page.keyboard.press('Escape');
  await steps(page, 1);
  expect(await mode(page)).toBe('overview');
  await expect(page.locator('#swipe')).toBeHidden();
  await expect(page.locator('#satellite-list')).toBeHidden();
  await page.evaluate(() => (location.hash = '#uydu-islahiye'));
  await expect(page.locator('#card h2')).toHaveText('İslahiye');
  expectNoErrors(errors);
});

test('the line follows the handle and the keyboard', async ({ page }) => {
  await openMap(page);
  await page.evaluate(() => __test.showSatellite(0));
  await settle(page);
  const line = async () => {
    await steps(page, 1);
    return page.locator('#swipe i').evaluate((element) => element.getBoundingClientRect().x + 1);
  };
  // From the top of the page to the bottom
  expect(await page.locator('#swipe i').boundingBox()).toMatchObject({ y: 0, height: 720 });
  // The handle is in the middle of it.
  const slider = await page.locator('#swipe-slider').boundingBox();
  expect(slider.y + slider.height / 2).toBe(360);
  const start = await line(),
    handle = await page.locator('#swipe-slider').boundingBox();
  await page.mouse.move(start, handle.y + 22);
  await page.mouse.down();
  await page.mouse.move(900, handle.y + 22, { steps: 4 });
  await page.mouse.up();
  expect(Math.abs((await line()) - 900)).toBeLessThan(4);
  await page.locator('#swipe-slider').press('Home');
  expect(await line()).toBeLessThan(30);
  // The arrow keys move the line and not to the next place.
  await page.locator('#swipe-slider').press('ArrowRight');
  await expect(page.locator('#card h2')).toHaveText('Antakya');
});

test('an image that does not load says so, choosing the date again works', async ({ page }) => {
  await openMap(page);
  await page.route('**/satellite/antakya-2024*', (route) => route.abort());
  await page.evaluate(() => __test.showSatellite(0));
  await press(page, '[data-satellite-date="2"]');
  await expect(page.locator('#satellite-text')).toContainText('yüklenemedi');
  // The images that are still on the map keep their dates.
  await expect(page.locator('#swipe-after')).toContainText('17 Eylül 2023');
  await page.unroute('**/satellite/antakya-2024*');
  await press(page, '[data-satellite-date="2"]');
  await expect(page.locator('#swipe-after')).toContainText('26 Eylül 2024');
});
