// The ground movement of February 2023.
import { expect, test } from '@playwright/test';
import { expectNoErrors, mode, openMap, press, settle, steps } from './helpers.js';

const play = (page) => steps(page, 60, 0.1);

test('the ground moves, and a click finds the point that was moved there', async ({ page }) => {
  const errors = await openMap(page);
  await page.evaluate(() => __test.showDisplacement());
  await settle(page);
  await expect(page).toHaveURL('/test/harita/2023-yer-hareketi/');
  const slider = page.locator('#movement-slider');
  await expect(page.locator('#play-button')).toHaveAttribute('data-action', 'pause');
  await play(page);
  await expect(slider).toHaveValue('1');
  await expect(page.locator('#play-button')).toHaveAttribute('data-action', 'again');
  // Ekinözü is drawn about 9 km west of its place now.
  const { x, z } = await page.evaluate(() => {
    const point = { x: (37.189 - 35.2) * 0.86512, z: -(38.061 - 38.95) * 1.1132 };
    return { x: point.x - 0.093, z: point.z - 0.008 };
  });
  await page.evaluate(([atX, atZ]) => __test.chooseMovementAt(atX, atZ), [x, z]);
  await expect(page.locator('#movement-selected')).toContainText(/Ekinözü, Kahramanmaraş: 4,\d metre batıya kaydı/);
  await slider.fill('0');
  await steps(page, 1);
  await page.evaluate(() => __test.chooseMovementAt((30 - 35.2) * 0.86512, 0));
  await expect(page.locator('#movement-selected')).toContainText('burada ölçüm yok');
  await slider.blur();
  await page.keyboard.press('Escape');
  await steps(page, 1);
  expect(await mode(page)).toBe('overview');
  expectNoErrors(errors);
});

// At 60 frames a second, unlike the long steps of the other tests, not every frame redraws the timeline.
test('the counter does not jump from frame to frame', async ({ page }) => {
  await openMap(page);
  for (const show of ['showDisplacement()', 'showRecent()', 'showPlace(__test.provinces[0])']) {
    await page.evaluate(`void __test.${show}`);
    await settle(page);
    const heights = await page.evaluate(() =>
      Array.from({ length: 12 }, () => {
        __test.step(1 / 60);
        return document.getElementById('bottom-right').getBoundingClientRect().height;
      }),
    );
    expect(new Set(heights).size, `${show}: ${heights}`).toBe(1);
  }
});

test('the cards of 2023 lead there, a link too, and a failed download can be tried again', async ({ page }) => {
  await openMap(page);
  await page.route('**/displacement-2023.png', (route) => route.abort());
  await page.evaluate(() => __test.showEarthquake('2023b'));
  await press(page, '#card [data-displacement]');
  await expect(page.locator('#card')).toContainText('Ölçümler yüklenemedi');
  await page.unroute('**/displacement-2023.png');
  await press(page, '#card [data-displacement]');
  await expect(page.locator('#card [data-movement]')).toHaveCount(6);
  await steps(page, 1);
  await page.locator('#language').click();
  await page.waitForURL('/test/map/2023-ground-movement/');
  await expect(page.locator('#card h2')).toHaveText('How the ground moved in 2023');
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true });

  test('the card fits on the screen', async ({ page }) => {
    const errors = await openMap(page);
    await page.evaluate(() => __test.showDisplacement());
    await press(page, '[data-movement="0"]');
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
