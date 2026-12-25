// The shaking map of an earthquake: colours, the reading at a point and the reasons for leaving it out.
import { expect, test } from '@playwright/test';
import { PAGES, expectNoErrors, openMap, settle, steps } from './helpers.js';

/** Opens an earthquake and goes to a second of its animation. */
async function show(page, id, time) {
  await page.evaluate(async (quake) => {
    __test.showEarthquake(quake);
    await __test.intensityReady;
    __test.state.paused = true;
  }, id);
  await page.evaluate((second) => (__test.state.quake.time = second ?? __test.state.quake.end), time);
  await settle(page);
}

const measureAt = async (page, lon, lat) => {
  await page.evaluate((point) => __test.placeStation(...point), [lon, lat]);
  await steps(page, 2);
};

for (const [language, strong, weak, outside] of [
  ['tr', 'Tahmini şiddet IX, çok yıkıcı', 'Tahmini şiddet VI, güçlü', 'Bu nokta sarsıntı haritasının dışında'],
  ['en', 'Estimated intensity IX, violent', 'Estimated intensity VI, strong', 'This point is outside the shaking map'],
])
  test(`a chosen point says how strongly it was shaken (${language})`, async ({ page }) => {
    const errors = await openMap(page, { path: PAGES[language] });
    await show(page, '1999a');
    const text = page.locator('#intensity-text');
    await measureAt(page, 29.92, 40.76); // İzmit
    await expect(text).toHaveText(strong);
    await measureAt(page, 28.95, 41.01); // İstanbul
    await expect(text).toHaveText(weak);
    await expect(page.locator('#intensity i')).toBeVisible();
    await show(page, '1998-06-27');
    await measureAt(page, 28.95, 41.01);
    await expect(text).toHaveText(outside);
    await expect(page.locator('#intensity i')).toBeHidden();
    expectNoErrors(errors);
  });

test('the intensity of a place waits for the strong wave', async ({ page }) => {
  const errors = await openMap(page);
  await show(page, '1999a', 1);
  await expect(page.locator('#intensity-text')).toHaveText('Tahmini şiddet, dalga ulaşınca');
  expectNoErrors(errors);
});

test('an earthquake without a reliable map says why and has no button for it', async ({ page }) => {
  const errors = await openMap(page);
  await page.evaluate(() => (__test.state.detailsOpen = true));
  const button = page.locator('#toggle-intensity');
  await show(page, '2011');
  await expect(button).toBeVisible();
  await expect(page.locator('.card-details')).toContainText('USGS ShakeMap. Model hesabıdır, 38 istasyonun ölçümüyle');
  await show(page, '1939');
  await expect(button).toBeHidden();
  await expect(page.locator('#intensity')).toBeHidden();
  await expect(page.locator('.card-details')).toContainText('tek bir noktadan hesapladı');
  expect(await page.evaluate(() => __test.intensityAt(39.5, 39.75))).toBeNull();
  expectNoErrors(errors);
});

test('the shaking colours can be turned off', async ({ page }) => {
  const errors = await openMap(page);
  await show(page, '1999a');
  await page.locator('#toggle-intensity').click();
  await expect(page.locator('#toggle-intensity')).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('#setting-message')).toHaveText('Sarsıntı şiddeti: kapalı');
  await steps(page, 1);
  await expect(page.locator('#intensity')).toBeHidden();
  expectNoErrors(errors);
});
