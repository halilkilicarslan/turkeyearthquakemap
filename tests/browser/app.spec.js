// What a visitor can do: buttons, map, search, keyboard, film.
import { expect, test } from '@playwright/test';
import { PAGES, blockExternal, collectErrors, expectNoErrors, mode, openMap, press, settle, steps } from './helpers.js';

test('every menu entry opens its view', async ({ page }) => {
  const errors = await openMap(page);
  for (const [button, expected] of [
    ['#open-depth', 'depth'],
    ['#open-recent', 'recent'],
    ['#open-satellite', 'satellite'],
    ['#open-terrain', 'place'],
    ['#open-overview', 'overview'],
    ['#quake-0', 'earthquake'],
  ]) {
    await press(page, button);
    await expect.poll(() => mode(page), { message: button }).toBe(expected);
    await steps(page, 5);
  }
  expectNoErrors(errors);
});

test('the menu links to the repository in a new tab', async ({ page }) => {
  await openMap(page);
  await page.locator('#menu-button').click();
  const link = page.locator('#menu a', { hasText: 'GitHub' });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', 'https://github.com/halilkilicarslan/turkeyearthquakemap');
  await expect(link).toHaveAttribute('target', '_blank');
});

for (const [language, path] of Object.entries(PAGES))
  test(`the name of the author is in the menu and in the credits (${language})`, async ({ page }) => {
    await openMap(page, { path });
    await page.locator('#menu-button').click();
    const link = page.locator('#menu a').last();
    await expect(link).toHaveText('Halil Kılıçarslan');
    await expect(link).toHaveAttribute('href', 'https://halilkilicarslan.com');
    await expect(page.locator('#film-credits > p')).toHaveText('Halil Kılıçarslan');
  });

test('detailed terrain replaces the coarse height map', async ({ page }) => {
  const errors = await openMap(page);
  const height = () => page.evaluate(() => __test.groundY(29.95, 40.71) / 5e-5);
  const coarse = await height();
  await page.evaluate(() => __test.showTerrainStop(1));
  const detailed = await height();
  expect(Math.abs(detailed - coarse), `${coarse} m before, ${detailed} m after`).toBeGreaterThan(10);
  expectNoErrors(errors);
});

test('the story of an earthquake follows the animation', async ({ page }) => {
  const errors = await openMap(page);
  const shown = () => page.locator('#story .shown').count();
  await page.evaluate(() => __test.showEarthquake('1939'));
  await steps(page, 2);
  expect(await shown(), 'before the rupture').toBe(1);
  await page.evaluate(() => (__test.state.quake.time = 20));
  await steps(page, 2);
  expect(await shown(), 'while it grows').toBe(2);
  await page.evaluate(() => (__test.state.quake.time = __test.state.quake.ruptureEnd + 1));
  await steps(page, 2);
  expect(await shown(), 'afterwards').toBe(3);
  await page.setViewportSize({ width: 1400, height: 1000 });
  await expect(page.locator('#story p:visible'), 'room for all steps').toHaveCount(3);
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(page.locator('#story p:visible'), 'a phone shows the current step').toHaveCount(1);
  await press(page, '#card [data-details]');
  await expect(page.locator('#story p:visible'), 'and all of them with the details').toHaveCount(3);
  expectNoErrors(errors);
});

const VIEWPORTS = Object.entries({
  desktop: { width: 1280, height: 720 },
  phone: { width: 360, height: 640 },
  'phone held sideways': { width: 780, height: 330 },
  'small phone held sideways': { width: 568, height: 320 },
});
for (const [name, viewport] of VIEWPORTS)
  test(`the link to the page of an earthquake is always in sight, ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    for (const [path, href] of [
      [PAGES.tr, '/test/deprem/2023-pazarcik-ve-elbistan/'],
      [PAGES.en, '/test/earthquake/2023-pazarcik-ve-elbistan/'],
    ]) {
      await openMap(page, { path });
      const link = page.locator('#card .page-link');
      for (const details of [false, true]) {
        await page.evaluate((open) => {
          __test.state.detailsOpen = open;
          __test.showEarthquake('2023b');
        }, details);
        await settle(page);
        const card = await page.locator('#card').boundingBox(),
          box = await link.boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.y + box.height).toBeLessThanOrEqual(Math.min(card.y + card.height, viewport.height) + 1);
        // Nothing lies on top of it.
        await link.click({ trial: true });
      }
      expect(new URL(await link.evaluate((element) => element.href)).pathname).toBe(href);
    }
  });

for (const [name, viewport] of VIEWPORTS)
  test(`the card of a province and of a district links to the page of the province, ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    for (const [path, href] of [
      [PAGES.tr, '/test/il/istanbul/'],
      [PAGES.en, '/test/province/istanbul/'],
    ]) {
      await openMap(page, { path });
      const link = page.locator('#card .page-link');
      for (const place of ['İstanbul', 'Tuzla']) {
        await page.evaluate((query) => {
          __test.showPlace([...__test.provinces, ...__test.districts].find((entry) => entry.name === query));
        }, place);
        await settle(page);
        const card = await page.locator('#card').boundingBox(),
          box = await link.boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.y + box.height).toBeLessThanOrEqual(Math.min(card.y + card.height, viewport.height) + 1);
        await link.click({ trial: true });
        expect(new URL(await link.evaluate((element) => element.href)).pathname).toBe(href);
      }
    }
  });

test('a link opens its earthquake and the address follows the map', async ({ page, context }) => {
  const errors = await openMap(page, { path: '/test/harita/1999-izmit/' });
  const selected = () => page.evaluate(() => __test.EARTHQUAKES[__test.state.selected].id);
  expect(await mode(page)).toBe('earthquake');
  expect(await selected()).toBe('1999a');
  await expect(page).toHaveTitle('1999 İzmit depremi · Türkiye Deprem Haritası');

  await page.evaluate(() => __test.showEarthquake('2023b'));
  await steps(page, 1);
  await expect(page).toHaveURL('/test/harita/2023-pazarcik-ve-elbistan/');

  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.locator('#card [data-share]').click();
  await expect(page.locator('#quake-date')).toHaveText('Bağlantı kopyalandı');
  await expect(page.locator('#quake-date')).toHaveText('6 Şubat 2023, 7,7 ve 7,6 büyüklüğünde');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());

  await page.evaluate(() => __test.showDepth());
  await steps(page, 1);
  await expect(page).toHaveURL('/test/harita/derinlik/');
  await expect(page).toHaveTitle('Derinlik · Türkiye Deprem Haritası');
  await page.keyboard.press('Escape');
  await steps(page, 1);
  await expect(page).toHaveURL('/test/');
  await expect(page).toHaveTitle('Türkiye Deprem Haritası');
  expectNoErrors(errors);
});

/** The address without the folder of the build */
const addressOf = (page) => page.url().replace(/^https?:\/\/[^/]+\/test\//, '');
const placeShown = (page) =>
  page.evaluate(() => [__test.state.place?.name, __test.state.place?.province].filter(Boolean).join(', '));

for (const [home, folder, key, title, heading, copied] of [
  ['', 'harita', 'ilce', 'Gölbaşı, Ankara · Türkiye Deprem Haritası', 'Gölbaşı', 'Bağlantı kopyalandı'],
  ['en/', 'map', 'district', 'Gölbaşı, Ankara · Türkiye Earthquake Map', 'Gölbaşı', 'Link copied'],
])
  test(`a link opens its district and the address follows the map, ${folder}`, async ({ page, context }) => {
    const errors = await openMap(page, { path: `/test/${folder}/ankara/?${key}=golbasi` });
    expect(await placeShown(page)).toBe('Gölbaşı, Ankara');
    await expect(page.locator('#card h2')).toHaveText(heading);
    await expect(page).toHaveTitle(title);
    expect(addressOf(page)).toBe(`${folder}/ankara/?${key}=golbasi`);

    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const line = page.locator('#card [data-message]'),
      before = await line.innerHTML();
    await page.locator('#card [data-share]').click();
    await expect(line).toHaveText(copied);
    await expect.poll(() => line.innerHTML()).toBe(before);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());

    // The breadcrumb leads to the province, the title of the page to the overview.
    await press(page, '#breadcrumb button:nth-of-type(2)');
    await steps(page, 1);
    expect(addressOf(page)).toBe(`${folder}/ankara/`);
    await page.keyboard.press('Escape');
    await steps(page, 1);
    expect(addressOf(page)).toBe(home);
    await press(page, '#open-terrain');
    await steps(page, 1);
    expect(addressOf(page)).toBe(`${folder}/${folder === 'map' ? 'terrain' : 'arazi'}-istanbul/`);
    expectNoErrors(errors);
  });

test('a district link shows its province until the districts are loaded', async ({ page }) => {
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route('**/districts.json', async (route) => {
    await held;
    await route.continue();
  });
  const opened = openMap(page, { path: '/test/harita/ankara/?ilce=golbasi' });
  await page.waitForFunction(() => self.__test);
  await steps(page, 2);
  expect(await placeShown(page)).toBe('Ankara');
  expect(addressOf(page), 'the link is not lost').toBe('harita/ankara/?ilce=golbasi');
  release();
  const errors = await opened;
  expect(await placeShown(page)).toBe('Gölbaşı, Ankara');
  expect(addressOf(page)).toBe('harita/ankara/?ilce=golbasi');
  expectNoErrors(errors);
});

test('a district that loads late does not interrupt the visitor', async ({ page }) => {
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route('**/districts.json', async (route) => {
    await held;
    await route.continue();
  });
  const opened = openMap(page, { path: '/test/harita/ankara/?ilce=golbasi' });
  await page.waitForFunction(() => self.__test);
  await page.evaluate(() => __test.showEarthquake('1999a'));
  release();
  const errors = await opened;
  expect(await mode(page)).toBe('earthquake');
  expect(addressOf(page)).toBe('harita/1999-izmit/');
  expectNoErrors(errors);
});

test('an unknown district opens its province', async ({ page }) => {
  const errors = await openMap(page, { path: '/test/harita/ankara/?ilce=nowhere' });
  expect(await placeShown(page)).toBe('Ankara');
  expect(addressOf(page)).toBe('harita/ankara/');
  expectNoErrors(errors);
});

test('the back button leaves the map, going forward opens the last view again', async ({ page }) => {
  await page.goto('/test/icon.svg');
  const errors = await openMap(page, { path: '/test/harita/1999-izmit/' });
  // Choosing on the map adds nothing to the history.
  await page.evaluate(() => __test.showPlace(__test.provinces.find((place) => place.name === 'Konya')));
  await steps(page, 1);
  expect(addressOf(page)).toBe('harita/konya/');
  await page.goBack();
  await expect(page).toHaveURL(/icon\.svg$/);
  await page.goForward();
  await page.waitForFunction(() => self.__test);
  await expect.poll(() => placeShown(page)).toBe('Konya');
  expectNoErrors(errors);
});

/** One minute of silence stands in for the recordings. */
function silence() {
  const samples = 60 * 8000,
    wav = Buffer.alloc(44 + samples, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + samples, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  for (const [offset, value] of [
    [20, 1],
    [22, 1],
    [32, 1],
    [34, 8],
  ])
    wav.writeUInt16LE(value, offset);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(8000, 28);
  wav.write('data', 36);
  wav.writeUInt32LE(samples, 40);
  return { body: wav, contentType: 'audio/wav' };
}

test('a voice that fails or comes late is not lost', async ({ page }) => {
  let requests = 0;
  await page.route('**/narration/*.mp3', (route) => (++requests === 1 ? route.abort() : route.fulfill(silence())));
  await openMap(page);
  await page.evaluate(() => __test.showEarthquake('1939'));
  await steps(page, 2);
  const listen = page.locator('#card [data-listen]');
  await listen.click();
  const update = async () => {
    await page.waitForTimeout(60);
    await steps(page, 1, 0);
    return { label: await listen.textContent(), ...(await page.evaluate(() => __test.storyVoiceInfo())) };
  };
  expect(await update()).toMatchObject({ label: 'Ses yükleniyor', loading: true });
  await expect.poll(update, 'after the second attempt').toMatchObject({ label: 'Sesi kapat', playing: 0 });
  expect(requests).toBe(2);
});

test('the narrator follows the animation of an earthquake', async ({ page }) => {
  await page.route('**/narration/*.mp3', (route) => route.fulfill(silence()));

  const errors = await openMap(page);
  // The sound follows the clock, not the steps of the test.
  const voice = async () => {
    await page.waitForTimeout(60);
    await steps(page, 1, 0);
    return page.evaluate(() => __test.storyVoiceInfo());
  };
  await page.evaluate(() => __test.showEarthquake('1939'));
  await steps(page, 2);
  await expect(page.locator('#card [data-listen]')).toHaveText('Dinle');
  await page.locator('#card [data-listen]').click();
  await expect(page.locator('#card [data-listen]')).toHaveText('Sesi kapat');
  await expect.poll(voice, 'starts with the first step').toEqual({ playing: 0, waiting: [], loading: false });
  await press(page, '#play-button');
  expect(await voice(), 'is silent while paused').toMatchObject({ playing: null });
  await press(page, '#play-button');
  expect(await voice(), 'goes on afterwards').toMatchObject({ playing: 0 });
  await page.evaluate(() => (__test.state.quake.time = 20));
  expect(await voice(), 'finishes a step before the next one').toMatchObject({ playing: 0, waiting: [1] });
  await page.evaluate(() => __test.showEarthquake('1942'));
  await expect.poll(voice, 'starts again with another earthquake').toMatchObject({ playing: 0, waiting: [] });
  await page.evaluate(() => __test.showOverview(false));
  expect(await voice(), 'stops with the card').toMatchObject({ playing: null, waiting: [] });
  expectNoErrors(errors);
});

test('choosing an earthquake starts its narrator, unless the sound was turned off', async ({ page }) => {
  await page.route('**/narration/*.mp3', (route) => route.fulfill(silence()));
  const errors = await openMap(page);
  const listen = page.locator('#card [data-listen]');
  const playing = async () => {
    await page.waitForTimeout(60);
    await steps(page, 1, 0);
    return page.evaluate(() => __test.storyVoiceInfo().playing);
  };
  await press(page, '#quake-1');
  await expect(listen).toHaveText('Sesi kapat');
  await expect.poll(playing).toBe(0);
  await listen.click();
  await press(page, '#quake-2');
  await expect(listen).toHaveText('Dinle');
  expect(await playing()).toBe(null);
  expectNoErrors(errors);
});

test('the narrator plays on a silent iPhone only while the sound is on', async ({ page }) => {
  // Only Safari has an audio session, the test brings its own.
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' }, configurable: true }),
  );
  await page.route('**/narration/*.mp3', (route) => route.fulfill(silence()));
  const errors = await openMap(page);
  const session = () => page.evaluate(() => navigator.audioSession.type);
  expect(await session()).toBe('auto');
  await press(page, '#quake-1');
  expect(await session()).toBe('playback');
  await page.locator('#card [data-listen]').click();
  expect(await session()).toBe('auto');
  expectNoErrors(errors);
});

test('the first strong wave sounds once, also when the animation runs slowly', async ({ page }) => {
  await page.route('**/narration/*.mp3', (route) => route.fulfill({ status: 404 }));
  const errors = await openMap(page);
  const thuds = await page.evaluate(() => {
    // 1992 shakes slowly on the screen, its shaking grows over many frames.
    __test.showEarthquake('1992');
    __test.finishTransitions();
    __test.setSound(true);
    const { createOscillator } = AudioContext.prototype;
    let count = 0;
    AudioContext.prototype.createOscillator = function () {
      count++;
      return createOscillator.call(this);
    };
    const { quake } = __test.state;
    quake.time = 0.1;
    const run = (seconds) => {
      for (let i = 0; i < seconds * 60; i++) __test.step(1 / 60);
      return count;
    };
    const before = run(1);
    while (quake.time < 25) run(0.1);
    const during = count;
    __test.state.paused = true;
    run(0.1);
    __test.state.paused = false;
    return [before, during, run(0.1)];
  });
  expect(thuds, 'before, during and after a pause').toEqual([0, 1, 1]);
  expectNoErrors(errors);
});

for (const [language, path, real, illustration] of [
  ['tr', PAGES.tr, /^Gerçek kayıt, AFAD 2708, en çok 1,09 g$/, 'Temsilî eğri, kayıt değil'],
  ['en', PAGES.en, /^Real recording, AFAD 2708, peak 1.09 g$/, 'Illustration, not a recording'],
])
  test(`the seismogram says whether it is a recording (${language})`, async ({ page }) => {
    const errors = await openMap(page, { path });
    const source = page.locator('#station-source');
    const listen = page.locator('#play-record');
    await page.evaluate(() => __test.showEarthquake('2023a'));
    await page.waitForFunction(() => __test.state.records.length);
    await steps(page, 3);
    await expect(source).toHaveText(real);
    await expect(listen).toBeVisible();

    await listen.click();
    expect(await page.evaluate(() => __test.heardSecond())).not.toBeNull();
    await listen.click();
    expect(await page.evaluate(() => __test.heardSecond())).toBeNull();

    // Any other point has no recording.
    await page.evaluate(() => __test.placeStation(33, 39));
    await steps(page, 3);
    await expect(source).toHaveText(illustration);
    await expect(listen).toBeHidden();

    await page.evaluate(() => __test.showEarthquake('1999a'));
    await steps(page, 3);
    await expect(source).toHaveText(illustration);
    expect(await page.evaluate(() => __test.state.records.length)).toBe(0);
    expectNoErrors(errors);
  });

test('a click on a station shows its recording', async ({ page }) => {
  const errors = await openMap(page);
  await page.evaluate(() => __test.showEarthquake('2023a'));
  await page.waitForFunction(() => __test.state.records.length);
  await settle(page);
  // The first station in view that the interface does not cover
  const code = await page.evaluate(() => {
    const scene = document.getElementById('scene');
    for (const record of __test.state.records.slice(1)) {
      const point = record.position.clone().project(__test.camera),
        x = ((point.x + 1) / 2) * innerWidth,
        y = ((1 - point.y) / 2) * innerHeight;
      if (document.elementFromPoint(x, y) !== scene) continue;
      for (const type of ['pointerdown', 'pointerup'])
        scene.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, bubbles: true }));
      return record.code;
    }
  });
  expect(await page.evaluate(() => __test.state.station.record?.code)).toBe(code);
  await expect(page.locator('#station-source')).toContainText(`AFAD ${code}`);
  expectNoErrors(errors);
});

test('without its file the seismogram stays an illustration', async ({ page }) => {
  await openMap(page);
  await page.route('**/recordings/*.json', (route) => route.fulfill({ status: 404 }));
  const missing = page.waitForResponse('**/recordings/2020a.json');
  await page.evaluate(() => __test.showEarthquake('2020a'));
  await missing;
  await steps(page, 3);
  await expect(page.locator('#station-source')).toHaveText('Temsilî eğri, kayıt değil');
});

test('the terrain tour has one list of places and leaves the hazard colours as they were', async ({ page }) => {
  const errors = await openMap(page);
  const heading = page.locator('#card h2');
  const hazard = page.locator('#toggle-hazard');
  await press(page, '#open-terrain');
  await steps(page, 2);
  await expect(heading).toHaveText('İstanbul');
  await expect(page.locator('#quake-list')).toBeHidden();
  await expect(page.locator('#stop-list')).toBeVisible();
  await expect(hazard).toHaveAttribute('aria-checked', 'false');
  await page.getByRole('button', { name: 'Sonraki durak' }).click();
  await expect(heading).toHaveText('İzmit');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(heading).toHaveText('İzmir');
  await page.keyboard.press('Escape');
  await steps(page, 2);
  await expect(page.locator('#quake-list')).toBeVisible();
  await expect(page.locator('#stop-list')).toBeHidden();
  await expect(hazard).toHaveAttribute('aria-checked', 'true');
  expectNoErrors(errors);
});

test('every stop of the terrain tour has detailed ground', async ({ page }) => {
  const errors = await openMap(page);
  const count = await page.evaluate(() => __test.TERRAIN_STOPS.length);
  for (let index = 0; index < count; index++) {
    const { name, detailed } = await page.evaluate(async (i) => {
      const {
        name,
        view: [lon, lat],
      } = __test.TERRAIN_STOPS[i];
      await __test.showTerrainStop(i);
      const isLoaded = ({ heights, bounds: [west, east, south, north] }) =>
        heights && lon > west && lon < east && lat > south && lat < north;
      return { name, detailed: [...__test.PATCHES, ...__test.TILES].some(isLoaded) };
    }, index);
    expect(detailed, name).toBe(true);
    await expect(page.locator('#card h2')).toHaveText(name);
  }
  expectNoErrors(errors);
});

test('tiles load where the visitor looks and give way underground', async ({ page }) => {
  const errors = await openMap(page);
  const loaded = () => page.evaluate(() => __test.TILES.filter((tile) => tile.mesh?.visible).map((tile) => tile.id));
  const summit = () => page.evaluate(() => __test.groundY(35.447, 38.531) / 5e-5);
  await page.evaluate(() => __test.showOverview(false, 0));
  await settle(page);
  expect(await loaded(), 'nothing extra for the whole country').toEqual([]);
  const coarse = await summit();
  await page.evaluate(async () => {
    __test.flyTo(35.4, 38.5, 1, 1, 0, 0);
    await __test.tilesLoaded();
  });
  expect(await loaded()).toContain('6-2');
  expect(await summit(), `Erciyes was ${coarse} m on the coarse map`).toBeGreaterThan(3500);
  await page.evaluate(() => __test.showDepth());
  await steps(page, 60);
  expect(await loaded(), 'the coarse map is used underground').toEqual([]);
  expectNoErrors(errors);
});

test('far away tiles are released again', async ({ page }) => {
  const errors = await openMap(page);
  await page.evaluate(() => __test.showOverview(false, 0));
  await settle(page);
  for (const [longitude, latitude] of [
    [28, 39],
    [33, 39],
    [38, 39],
    [42, 39],
    [35, 41],
  ])
    await page.evaluate(
      async ([lon, lat]) => {
        __test.flyTo(lon, lat, 4, 0.8, 0, 0);
        await __test.tilesLoaded();
      },
      [longitude, latitude],
    );
  expect(await page.evaluate(() => __test.TILES.filter((tile) => tile.mesh).length)).toBeLessThanOrEqual(14);
  expectNoErrors(errors);
});

test('search finds a district without Turkish letters', async ({ page }) => {
  const errors = await openMap(page);
  await page.locator('#search-button').click();
  await page.locator('#search-input').fill('uskudar');
  await expect(page.locator('#search-results button').first()).toContainText('Üsküdar');
  await page.keyboard.press('Enter');
  await expect(page.locator('#card h2')).toHaveText('Üsküdar');
  await page.locator('#search-button').click();
  await page.locator('#search-input').fill('xyz');
  await expect(page.locator('#search-results')).toContainText('Böyle bir yer yok');
  expectNoErrors(errors);
});

test('a click on the map selects the province, a second one the district', async ({ page }) => {
  const errors = await openMap(page);
  await page.evaluate(() => __test.showOverview(false, 0));
  await settle(page);
  const at = (longitude, latitude) =>
    page.evaluate(
      ([lon, lat]) => {
        const point = __test.controls.target.clone().set((lon - 35.2) * 0.86512, 0.05, -(lat - 38.95) * 1.1132);
        point.project(__test.camera);
        return [((point.x + 1) / 2) * innerWidth, ((1 - point.y) / 2) * document.body.clientHeight];
      },
      [longitude, latitude],
    );
  await page.mouse.click(...(await at(32.5, 38)));
  await expect(page.locator('#card h2')).toHaveText('Konya');
  await settle(page);
  await page.mouse.click(...(await at(33.0, 37.6)));
  await expect(page.locator('#card h2')).not.toHaveText('Konya');
  expect(await page.evaluate(() => __test.state.place.province)).toBe('Konya');
  expectNoErrors(errors);
});

test('an epicentre opens its earthquake, the search finds it too', async ({ page }) => {
  const errors = await openMap(page);
  await page.evaluate(() => __test.showOverview(false, 0));
  await settle(page);
  const point = await page.evaluate(() => {
    const [lon, lat] = __test.EARTHQUAKES.find((quake) => quake.id === '1938-04-19').epicentre;
    const target = __test.controls.target
      .clone()
      .set((lon - 35.2) * 0.86512, __test.groundY(lon, lat), -(lat - 38.95) * 1.1132);
    target.project(__test.camera);
    return [((target.x + 1) / 2) * innerWidth, ((1 - target.y) / 2) * document.body.clientHeight];
  });
  await page.mouse.click(...point);
  await expect(page.locator('#card h2')).toHaveText('Kırşehir');
  await steps(page, 2);
  expect(await page.locator('#story .shown').count(), 'where').toBe(1);
  await page.evaluate(() => (__test.state.quake.time = __test.state.quake.ruptureEnd + 1));
  await steps(page, 2);
  expect(await page.locator('#story .shown').count(), 'losses').toBe(2);
  await page.locator('#search-button').click();
  await page.locator('#search-input').fill('caldiran');
  await page.locator('#search-results button', { hasText: '1976' }).click();
  await expect(page.locator('#card h2')).toHaveText('Çaldıran ve Muradiye');
  expectNoErrors(errors);
});

test('keyboard: arrows, space and escape', async ({ page }) => {
  const errors = await openMap(page);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#card h2')).toHaveText('Kağızman');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#card h2')).toHaveText('Malazgirt');
  await page.keyboard.press('Space');
  expect(await page.evaluate(() => __test.state.paused)).toBe(true);
  await page.keyboard.press('Escape');
  expect(await mode(page)).toBe('overview');
  expectNoErrors(errors);
});

test('the method dialog opens at the top and closes with escape', async ({ page }) => {
  await openMap(page);
  await press(page, '#open-methods');
  const dialog = page.locator('#methods');
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((element) => element.scrollTop)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('the film opens with the three plates, without cities and faults', async ({ page }) => {
  const errors = await openMap(page);
  await page.evaluate(() => __test.startFilm());
  await page.evaluate(() => __test.pauseFilm(true));
  const shown = async (second) => {
    await page.evaluate((time) => __test.seekFilm(time), second);
    await steps(page, 3);
    return page.evaluate(() =>
      [...document.querySelectorAll('#labels span')]
        .filter((label) => label.style.display !== 'none' && label.textContent)
        .map((label) => label.textContent),
    );
  };
  expect(await shown(12)).toEqual(['Karadeniz', 'Ege Denizi', 'Akdeniz']);
  expect((await shown(31.5)).sort()).toEqual(['Afrika levhası', 'Anadolu', 'Arabistan levhası', 'Avrasya levhası']);
  expect(await shown(45)).toContain('Ankara');
  expectNoErrors(errors);
});

test('the film counts the broken kilometres and outlines the provinces that were hit', async ({ page }) => {
  const errors = await openMap(page);
  const started = page.evaluate(() => __test.startFilm());
  await expect(page.locator('#film-title')).toBeVisible();
  await expect(page.locator('#film-title')).not.toHaveClass('gone');
  await started;
  await expect(page.locator('#film-title')).toHaveClass('gone');
  const at = async (second) => {
    await page.evaluate((time) => __test.seekFilm(time), second);
    await steps(page, 1, 0.01);
    return page.evaluate(() => ({
      counter: +document.getElementById('film-distance').style.opacity
        ? document.getElementById('film-distance').textContent
        : '',
      provinces: __test.affectedNow(),
    }));
  };
  const during = await at(60);
  expect(parseInt(during.counter)).toBeGreaterThan(20);
  expect(parseInt(during.counter)).toBeLessThan(360);
  expect(during.provinces).toEqual([]);
  expect(await at(66)).toEqual({
    counter: '360 kmfay kırıldı',
    provinces: ['Erzincan', 'Sivas', 'Tokat', 'Giresun', 'Amasya', 'Ordu', 'Gümüşhane'],
  });
  expect((await at(116)).counter).toBe('Kırık yüzeye çıkmadı');
  expect((await at(240)).provinces).toHaveLength(11);
  // Before the last chapter only the northern chain is lit.
  const brightness = () =>
    page.evaluate(() =>
      Object.fromEntries(
        ['1939', '1999a', '2023a'].map((id) => [
          id,
          __test.EARTHQUAKES.find((quake) => quake.id === id).ruptures[0].uniforms.uSelected.value,
        ]),
      ),
    );
  expect((await at(252)).counter).toMatch(/km.*yaklaşık$/);
  expect(await brightness()).toEqual({ 1939: 1, '1999a': -1.5, '2023a': -1.5 });
  expect((await at(259)).counter).toContain('1.000 km');
  expect((await at(283)).provinces).toHaveLength(7);
  await at(296);
  await expect(page.locator('#film-credits')).toContainText('OpenStreetMap');
  expect(await page.locator('#film-credits').evaluate((element) => element.style.opacity)).toBe('1');
  await at(66);
  expect(await brightness(), 'after going back').toEqual({ 1939: 1, '1999a': 0, '2023a': 0 });
  await page.evaluate(() => __test.showOverview(false));
  await steps(page, 1);
  expect(await page.evaluate(() => __test.affectedNow())).toEqual([]);
  expectNoErrors(errors);
});

test('the film can be paused, skipped and left', async ({ page }) => {
  const errors = await openMap(page);
  await page.evaluate(() => __test.startFilm());
  await steps(page, 40);
  const time = () => page.evaluate(() => __test.filmTime);
  expect(await time()).toBeGreaterThan(1.5);
  await page.locator('#film-play').click();
  const stopped = await time();
  await steps(page, 10);
  expect(await time()).toBe(stopped);
  await page.keyboard.press('ArrowRight');
  expect(await time()).toBeCloseTo(33.5);
  await page.keyboard.press('Escape');
  expect(await mode(page)).toBe('overview');
  expectNoErrors(errors);
});

for (const [language, lines] of [
  ['tr', ['87 yıl önce bugün', '1939 Erzincan depremi', '32.968 kişi hayatını kaybetti', 'Saygıyla anıyoruz.']],
  [
    'en',
    ['87 years ago today', '1939 Erzincan earthquake', '32,968 people lost their lives', 'Remembered with respect.'],
  ],
])
  test(`an anniversary is recalled on the opening view and opens the earthquake (${language})`, async ({ page }) => {
    await page.clock.setFixedTime('2026-12-27T09:00:00+03:00');
    const errors = await openMap(page, { path: PAGES[language] });
    const button = page.locator('#anniversary button');
    await expect(page.locator('#anniversary :is(small, b, span, p)')).toHaveText(lines);
    await button.click();
    await steps(page, 1);
    await expect(page.locator('#card h2')).toHaveText('Erzincan');
    expect(addressOf(page)).toMatch(/^(harita|map)\/1939-erzincan\/$/);
    await expect(button).toBeHidden();
    await page.keyboard.press('Escape');
    await steps(page, 1);
    await expect(button).toBeVisible();
    await page.evaluate(() => __test.startFilm());
    await steps(page, 1);
    await expect(button).toBeHidden();
    expectNoErrors(errors);
  });

test('other days have no anniversary', async ({ page }) => {
  await page.clock.setFixedTime('2026-12-28T09:00:00+03:00');
  await openMap(page);
  await expect(page.locator('#anniversary button')).toHaveCount(0);
});

test('the address can show the anniversaries of another day', async ({ page }) => {
  await page.clock.setFixedTime('2026-12-28T09:00:00+03:00');
  await openMap(page, { path: `${PAGES.tr}?day=2026-12-27` });
  await expect(page.locator('#anniversary b')).toHaveText('1939 Erzincan depremi');
  const errors = await openMap(page, { path: `${PAGES.tr}?day=nonsense` });
  await expect(page.locator('#anniversary button')).toHaveCount(0);
  expectNoErrors(errors);
});

for (const [name, viewport] of Object.entries({
  desktop: { width: 1280, height: 720 },
  phone: { width: 390, height: 664 },
  'small phone': { width: 320, height: 568 },
  'phone held sideways': { width: 780, height: 330 },
}))
  for (const language of Object.keys(PAGES))
    test(`two anniversaries on one day have room, ${name}, ${language}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      // 1949 Karlıova and 1999 İzmit
      await page.clock.setFixedTime('2027-08-17T09:00:00+03:00');
      await openMap(page, { path: PAGES[language] });
      await expect(page.locator('#anniversary button')).toHaveCount(2);
      const covering = await page.evaluate(() => {
        const box = (id) => document.getElementById(id).getBoundingClientRect(),
          own = box('anniversary');
        return ['watch-film', 'depth-control', 'zoom', 'settings', 'bottom-left', 'bottom-right'].filter((id) => {
          const other = box(id);
          return (
            other.width &&
            own.left < other.right &&
            other.left < own.right &&
            own.top < other.bottom &&
            other.top < own.bottom
          );
        });
      });
      expect(covering).toEqual([]);
    });

for (const [language, { sound, shake, hazard }] of Object.entries({
  tr: {
    sound: ['Ses', 'Ses: açık'],
    shake: ['Kamera sarsıntısı', 'Kamera sarsıntısı: kapalı'],
    hazard: ['Tehlike renkleri', 'Tehlike renkleri: kapalı'],
  },
  en: {
    sound: ['Sound', 'Sound: on'],
    shake: ['Camera shake', 'Camera shake: off'],
    hazard: ['Hazard colours', 'Hazard colours: off'],
  },
}))
  test(`sound, shake and hazard colours are one click away and say what changed (${language})`, async ({ page }) => {
    const errors = await openMap(page, { path: PAGES[language] });
    for (const [name, message] of [sound, shake, hazard]) {
      const button = page.getByRole('switch', { name });
      const before = await button.getAttribute('aria-checked');
      await button.click();
      await expect(button).toHaveAttribute('aria-checked', before === 'true' ? 'false' : 'true');
      await expect(page.locator('#setting-message')).toHaveText(message);
    }
    expect(await page.evaluate(() => [__test.state.shakeOn, __test.state.hazardOn])).toEqual([false, false]);
    await expect(page.locator('#setting-message')).toBeHidden();
    expectNoErrors(errors);
  });

test('hazard colours that were turned on do not wait for the end of the opening', async ({ page }) => {
  const errors = await openMap(page);
  const level = async () => {
    await page.evaluate(() => (__test.state.overviewTime = 0));
    await steps(page, 80);
    return page.evaluate(() => __test.state.hazardLevel);
  };
  expect(await level()).toBeLessThan(0.2);
  await page.locator('#toggle-hazard').click();
  expect(await level()).toBeLessThan(0.05);
  await page.locator('#toggle-hazard').click();
  expect(await level()).toBeGreaterThan(0.9);
  expectNoErrors(errors);
});

test('the settings leave with the interface, the hazard colours only show where the map has them', async ({ page }) => {
  const errors = await openMap(page);
  const settings = page.locator('#settings');
  const hazard = page.locator('#toggle-hazard');
  await expect(hazard).toBeVisible();
  await page.evaluate(() => __test.showEarthquake('1999a'));
  await settle(page);
  await expect(page.locator('#toggle-sound')).toBeVisible();
  await expect(page.locator('#toggle-shake')).toBeVisible();
  await expect(hazard).toBeHidden();
  await page.evaluate(() => __test.setCleanView(true));
  await expect(settings).toBeHidden();
  await page.evaluate(() => __test.setCleanView(false));
  await expect(settings).toBeVisible();
  await page.evaluate(() => __test.startFilm());
  await expect(settings).toBeHidden();
  expectNoErrors(errors);
});

for (const [name, viewport] of Object.entries({
  desktop: { width: 1280, height: 720 },
  'low window': { width: 1000, height: 490 },
  phone: { width: 390, height: 664 },
  'small phone': { width: 320, height: 568 },
  'phone held sideways': { width: 780, height: 330 },
  'small phone held sideways': { width: 568, height: 320 },
}))
  test(`the settings have room, ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openMap(page);
    for (const show of ['showOverview(false, 0)', 'showEarthquake("2023b")', 'showDepth()', 'showTerrainStop(2)']) {
      await page.evaluate(`void __test.${show}`);
      await settle(page);
      const covering = await page.evaluate(() => {
        const own = document.getElementById('settings').getBoundingClientRect();
        if (own.right > innerWidth || own.bottom > innerHeight) return ['edge of the screen'];
        return ['tools', 'card', 'watch-film', 'depth-control', 'zoom', 'bottom-left', 'bottom-right'].filter((id) => {
          const other = document.getElementById(id).getBoundingClientRect();
          return (
            other.width &&
            own.left < other.right &&
            other.left < own.right &&
            own.top < other.bottom &&
            other.top < own.bottom
          );
        });
      });
      expect(covering, show).toEqual([]);
    }
  });

test.describe('phone held sideways', () => {
  // The space that Chrome on an iPhone leaves for the page.
  test.use({ viewport: { width: 780, height: 330 }, hasTouch: true });

  test('the card, the film button and the timeline do not cover each other', async ({ page }) => {
    const errors = await openMap(page);
    const box = (selector) => page.locator(selector).boundingBox();
    const right = ({ x, width }) => x + width;
    await page.evaluate('__test.showOverview(false, 0)');
    await settle(page);
    expect(right(await box('#watch-film'))).toBeLessThan((await box('#bottom-right')).x);
    for (const id of ['1999a', '2023b', '1976-11-24']) {
      await page.evaluate((quake) => __test.showEarthquake(quake), id);
      await settle(page);
      const card = await box('#card');
      expect(right(card), id).toBeLessThan((await box('#bottom-right')).x);
      const listen = await box('#card [data-listen]');
      expect(listen.y + listen.height, `${id}: the sound button is visible without scrolling`).toBeLessThanOrEqual(
        card.y + card.height,
      );
    }
    expectNoErrors(errors);
  });
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true });

  test('nothing is wider than the screen', async ({ page }) => {
    const errors = await openMap(page);
    for (const show of [
      'showOverview(false, 0)',
      'showEarthquake("2023b")',
      'showEarthquake("1976-11-24")',
      'showDepth()',
    ]) {
      await page.evaluate(`__test.${show}`);
      await settle(page);
      const wide = await page.evaluate(() =>
        [...document.querySelectorAll('#card, #card *, #breadcrumb, #timeline, #timeline *')]
          .filter((element) => element.checkVisibility() && element.getBoundingClientRect().right > innerWidth + 1)
          .map((element) => element.id || element.className || element.tagName),
      );
      expect(wide, show).toEqual([]);
    }
    expectNoErrors(errors);
  });
});

test('production build: loads, plays the film and has no test access', async ({ page }) => {
  const errors = collectErrors(page);
  await blockExternal(page);
  // The only test with the real frame loop. Without a graphics card a large window takes seconds per frame.
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 800, height: 450 });
  await page.goto('/site/index.html');
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 60_000 });
  expect(await page.evaluate(() => '__test' in self)).toBe(false);
  await page.locator('#watch-film').click();
  await expect(page.locator('#caption-text')).toContainText('Türkiye, Asya', { timeout: 180_000 });
  expectNoErrors(errors);
});

test('the language button opens the same earthquake in the other language', async ({ page }) => {
  const errors = await openMap(page);
  await page.evaluate(() => __test.showEarthquake('1999a'));
  await settle(page);
  await page.locator('#language').click();
  await page.waitForURL('/test/map/1999-izmit/');
  await page.waitForFunction(() => self.__test);
  await expect(page).toHaveTitle('1999 İzmit earthquake · Türkiye Earthquake Map');
  await page.locator('#language').click();
  await page.waitForURL('/test/harita/1999-izmit/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  expectNoErrors(errors);
});

test('the language button opens the same district in the other language', async ({ page }) => {
  const errors = await openMap(page, { path: '/test/harita/adiyaman/?ilce=merkez' });
  await expect(page.locator('#card h2')).toHaveText('Adıyaman Merkez');
  await page.locator('#language').click();
  await page.waitForURL('/test/map/adiyaman/?district=merkez');
  await expect(page.locator('#card h2')).toHaveText('Adıyaman (centre)');
  await steps(page, 1);
  await expect(page).toHaveTitle('Adıyaman (centre) · Türkiye Earthquake Map');
  await page.locator('#language').click();
  await page.waitForURL('/test/harita/adiyaman/?ilce=merkez');
  await expect(page.locator('#card h2')).toHaveText('Adıyaman Merkez');
  expectNoErrors(errors);
});

test('on its own domain the English page works at the root and leads to the Turkish domain', async ({ page }) => {
  // The rules in Cloudflare are not part of the repository. This does the same as the rewrite of / to /en/.
  const pages = {
    'https://turkeyearthquakemap.app/': '/test/en/index.html',
    'https://turkiyedepremharitasi.com/': '/test/index.html',
  };
  const errors = collectErrors(page);
  await blockExternal(page);
  await page.route(/^https:\/\/(turkeyearthquakemap\.app|turkiyedepremharitasi\.com)\//, async (route) => {
    const { origin, pathname } = new URL(route.request().url());
    const path = pathname === '/' ? pages[origin + '/'] : '/test' + pathname;
    await route.fulfill({ response: await page.request.get(path) });
  });
  await page.addInitScript(() => (self.__manualSteps = true));
  await page.goto('https://turkeyearthquakemap.app/');
  await page.waitForFunction(() => self.__test);
  await page.evaluate(() => __test.showEarthquake('1999a'));
  await steps(page, 1);
  await expect(page).toHaveTitle('1999 İzmit earthquake · Türkiye Earthquake Map');
  await expect(page).toHaveURL('https://turkeyearthquakemap.app/map/1999-izmit/');
  await page.locator('#language').click();
  await page.waitForURL('https://turkiyedepremharitasi.com/harita/1999-izmit/');
  await page.waitForFunction(() => self.__test);
  await steps(page, 1);
  await expect(page).toHaveTitle('1999 İzmit depremi · Türkiye Deprem Haritası');
  // Closing the view leads to the root of the domain, also from a page that was opened with a view.
  await page.evaluate(() => __test.showOverview(false, 0));
  await steps(page, 1);
  await expect(page).toHaveURL('https://turkiyedepremharitasi.com/');
  await expect(page.locator('#language')).toHaveAttribute('href', 'https://turkeyearthquakemap.app/');
  await page.goto('https://turkeyearthquakemap.app/map/recent-earthquakes/');
  await page.waitForFunction(() => self.__test);
  await page.evaluate(() => __test.showOverview(false, 0));
  await steps(page, 1);
  await expect(page).toHaveURL('https://turkeyearthquakemap.app/');
  expectNoErrors(errors);
});

test('the address of a view opens it, and the links of the page lead to the right places', async ({ page }) => {
  for (const [address, title, list, language] of [
    ['harita/1999-izmit/', '1999 İzmit depremi · Türkiye Deprem Haritası', 'deprem/', 'map/1999-izmit/'],
    [
      'harita/ankara/?ilce=golbasi&ref=x',
      'Gölbaşı, Ankara · Türkiye Deprem Haritası',
      'deprem/',
      'map/ankara/?district=golbasi',
    ],
    [
      'harita/2023-yer-hareketi/',
      "2023'te yer nasıl kaydı · Türkiye Deprem Haritası",
      'deprem/',
      'map/2023-ground-movement/',
    ],
    [
      'map/satellite-antakya/',
      'Antakya, satellite images · Türkiye Earthquake Map',
      'earthquake/',
      'harita/uydu-antakya/',
    ],
    ['map/istanbul/', 'İstanbul · Türkiye Earthquake Map', 'earthquake/', 'harita/istanbul/'],
    ['harita/derinlik/', 'Derinlik · Türkiye Deprem Haritası', 'deprem/', 'map/depth/'],
    [
      'map/terrain-tuz-golu/',
      'Lake Tuz, land shaped by a fault · Türkiye Earthquake Map',
      'earthquake/',
      'harita/arazi-tuz-golu/',
    ],
  ]) {
    const errors = await openMap(page, { path: `/test/${address}` });
    await expect(page).toHaveTitle(title);
    // What else stands in the address stays, only its order may change.
    expect(new URL(page.url()).pathname).toBe(`/test/${address.split('?')[0]}`);
    expect(new URL(page.url()).searchParams.get('ref')).toBe(address.includes('ref') ? 'x' : null);
    const target = (selector) =>
      page.locator(selector).evaluate((link) => link.href.replace(`${location.origin}/test/`, ''));
    expect(await target('#earthquake-list')).toBe(list);
    expect(await target('#language')).toBe(language);
    expectNoErrors(errors);
  }
});

test('the timeline ends in the year of the newest earthquake', async ({ page }) => {
  await page.route('**/data/earthquakes.csv', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: `${(await response.text()).trim()}\n30,39,10,4.5,2031-01-02\n` });
  });
  await openMap(page);
  await page.evaluate(() => __test.showOverview(false, 0));
  await settle(page);
  await expect(page.locator('#chart-axis')).toContainText('2031');
});

test('the address of the film waits for a click, then plays with sound', async ({ page }) => {
  const errors = await openMap(page, { path: '/test/harita/belgesel/' });
  await expect(page).toHaveTitle('Deprem Kuşağı: Türkiye · Türkiye Deprem Haritası');
  await expect(page.locator('#language')).toHaveJSProperty('href', 'http://localhost:4173/test/map/documentary/');
  await steps(page, 20);
  expect(await page.evaluate(() => __test.filmTime)).toBe(0);
  const start = page.locator('#film-start');
  await expect(start).toBeFocused();
  await start.click();
  await expect(start).toBeHidden();
  await expect(page.locator('#film-title')).toHaveClass('gone', { timeout: 15_000 });
  await steps(page, 20);
  expect(await page.evaluate(() => __test.filmTime)).toBeGreaterThan(0.5);
  expect(await page.evaluate(() => __test.narrationInfo().soundOn)).toBe(true);
  await page.keyboard.press('Escape');
  await steps(page, 1);
  expect(await mode(page)).toBe('overview');
  await expect(page).toHaveURL('/test/');
  expectNoErrors(errors);
});

test('the film and the methods open on the map, their links lead to a page of their own', async ({ page }) => {
  const errors = await openMap(page);
  for (const [id, path, heading] of [
    ['#open-film', 'belgesel/', 'Deprem Kuşağı: Türkiye'],
    ['#open-methods', 'yontem-ve-kaynaklar/', 'Yöntem ve kaynaklar'],
  ]) {
    const address = await page.locator(id).evaluate((link) => link.href);
    expect(address).toBe(`http://localhost:4173/test/${path}`);
    const html = await (await page.request.get(address)).text();
    expect(html).toContain(`<h1>${heading}</h1>`);
  }
  await press(page, '#open-film');
  await expect.poll(() => mode(page)).toBe('film');
  await steps(page, 1);
  await expect(page).toHaveURL('/test/harita/belgesel/');
  await expect(page.locator('#film-start')).toBeHidden();
  expectNoErrors(errors);
});
