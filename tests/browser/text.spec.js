// Text of every screen in both languages, compared with the files in snapshots/.
// After an intended change run `npm run test:update` and review the difference in the pull request.
import { expect, test } from '@playwright/test';
import { PAGES, expectNoErrors, openMap, press, settle, steps, visibleText } from './helpers.js';

for (const [language, path] of Object.entries(PAGES)) {
  const snapshot = (name) => (language === 'tr' ? name : `${language}-${name}`);

  test(`earthquake cards, ${language}`, async ({ page }) => {
    const errors = await openMap(page, { path });
    await page.evaluate(() => (__test.state.detailsOpen = true));
    // The cards of the others follow the same pattern, a few of them are enough.
    const ids = await page.evaluate(() =>
      __test.EARTHQUAKES.filter(
        ({ pointOnly, year }) => !pointOnly || [1900, 1933, 1976, 1988, 2003].includes(year),
      ).map((quake) => quake.id),
    );
    const text = [];
    for (const id of ids) {
      await page.evaluate((quake) => __test.showEarthquake(quake), id);
      await settle(page);
      text.push(`## ${id}, before the waves\n${await visibleText(page)}`);
      await page.evaluate(() => (__test.state.quake.time = __test.state.quake.end));
      if (id === '2023a') continue; // goes on to the second earthquake by itself
      await steps(page, 60, 0.2);
      text.push(`## ${id}, losses\n${await visibleText(page)}`);
    }
    expect(text.join('\n\n') + '\n').toMatchSnapshot(snapshot('earthquakes.txt'));
    expectNoErrors(errors);
  });

  test(`places, ${language}`, async ({ page }) => {
    const errors = await openMap(page, { path });
    const text = [];
    for (const name of ['İstanbul', 'Erzincan', 'Hatay', 'Konya', 'Tuzla', 'Antakya']) {
      await page.evaluate((query) => {
        const place = [...__test.provinces, ...__test.districts].find((entry) => entry.name === query);
        __test.showPlace(place);
      }, name);
      await settle(page);
      text.push(`## ${name}\n${await visibleText(page)}`);
    }
    expect(text.join('\n\n') + '\n').toMatchSnapshot(snapshot('places.txt'));
    expectNoErrors(errors);
  });

  test(`other views, ${language}`, async ({ page }) => {
    const errors = await openMap(page, { path });
    await page.evaluate(() => (__test.state.detailsOpen = true));
    const text = [];
    const add = async (title) => text.push(`## ${title}\n${await visibleText(page)}`);

    await page.evaluate(() => __test.showOverview(false, 0));
    await settle(page);
    await add('Overview');

    await page.evaluate(() => __test.showDepth());
    await settle(page);
    await add('Depth');

    await page.evaluate(() => __test.showTrigger());
    await settle(page);
    await add('Trigger, default');
    await page.evaluate(() => __test.triggerAt(33.5, 38.5));
    await steps(page, 100);
    await add('Trigger, no fault nearby');

    await page.evaluate(() => __test.showDisplacement());
    await settle(page);
    await steps(page, 30, 0.2);
    await press(page, '[data-movement="0"]');
    await add('Ground movement of 2023');

    for (let stop = 0; stop < 12; stop++) {
      await page.evaluate((index) => __test.showTerrainStop(index), stop);
      await settle(page);
      await add(`Terrain ${stop + 1}`);
    }

    expect(text.join('\n\n') + '\n').toMatchSnapshot(snapshot('views.txt'));
    expectNoErrors(errors);
  });

  test(`film captions and end card, ${language}`, async ({ page }) => {
    await openMap(page, { path });
    const length = await page.evaluate(() =>
      __test.startFilm().then(() => +document.getElementById('film-slider').max),
    );
    const lines = [];
    for (let second = 0.05; second < length; second += 0.5) {
      await page.evaluate((time) => __test.seekFilm(time), second);
      await steps(page, 1, 0.01);
      const line = await page.evaluate(() =>
        document.getElementById('film-caption').style.opacity > 0.5
          ? ['caption-headline', 'caption-text', 'caption-note']
              .map((id) => document.getElementById(id).textContent.trim())
              .filter(Boolean)
              .join(' | ')
          : '',
      );
      // The counters run, the last value of a caption is the one that matters.
      const key = line.replace(/^[\d.]+ \| /, '');
      if (line && lines.at(-1)?.key === key) lines[lines.length - 1].line = line;
      else if (line) lines.push({ key, line });
    }
    await page.evaluate((end) => __test.seekFilm(end), length - 0.01);
    await steps(page, 3);
    await expect(page.locator('#end-card')).toBeVisible();
    const end = await page.locator('#end-card').innerText();
    expect(`${lines.map((entry) => entry.line).join('\n')}\n\n## End card\n${end}\n`).toMatchSnapshot(
      snapshot('film.txt'),
    );
  });

  test(`methods and sources, ${language}`, async ({ page }) => {
    await openMap(page, { path });
    await press(page, '#open-methods');
    const text = await page.evaluate(() =>
      [...document.querySelectorAll('#methods h2, #methods h3, #methods p')]
        .map((element) => element.textContent.replace(/\s+/g, ' ').trim())
        .join('\n'),
    );
    expect(text + '\n').toMatchSnapshot(snapshot('methods.txt'));
  });
}
