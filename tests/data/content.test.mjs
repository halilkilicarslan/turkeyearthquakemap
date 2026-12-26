// Consistency of the texts and numbers in src/content. Runs without a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { EARTHQUAKES, toEnglish } from '../../src/content/earthquakes.js';
import { anniversariesOn } from '../../src/content/anniversaries.js';
import { ENGLISH_EARTHQUAKES } from '../../src/content/en/earthquakes.js';
import { ENGLISH_CAPTIONS, ENGLISH_NARRATION_CUES } from '../../src/content/en/film.js';
import { linkIn } from '../../src/content/map-paths.js';
import {
  EARTHQUAKE_LINKS,
  findEarthquakeLink,
  findPlaceLink,
  findProvinceOfLink,
  placeLink,
} from '../../src/content/links.js';
import {
  CAMERA_KEYS,
  CAPTIONS,
  CHAPTERS,
  FILM_CHAIN,
  FILM_DISTANCES,
  FILM_LENGTH,
  FILM_MARKS,
  FILM_PROVINCES,
  FILM_QUAKES,
  FILM_RECAP,
  NARRATION_CUES,
  OPENING_NAMES,
  OPENING_PLATES,
} from '../../src/content/film.js';
import { distanceKm, insideMap } from './helpers.mjs';

const ruptures = JSON.parse(readFileSync('public/data/ruptures.json', 'utf8'));
const provinces = JSON.parse(readFileSync('public/data/provinces.json', 'utf8'));
const districts = JSON.parse(readFileSync('public/data/districts.json', 'utf8'));
const places = [...provinces, ...districts];
const number = (value) => value.toLocaleString('tr-TR');

test('earthquakes are in order of time and have unique ids', () => {
  assert.equal(new Set(EARTHQUAKES.map((quake) => quake.id)).size, EARTHQUAKES.length);
  EARTHQUAKES.forEach((quake, i) => {
    if (i) assert.ok(quake.time >= EARTHQUAKES[i - 1].time, `${quake.id} follows ${EARTHQUAKES[i - 1].id}`);
    if (quake.pointOnly) assert.ok(quake.id.startsWith(`${quake.year}-`), quake.id);
  });
});

test('every earthquake has a link of its own', () => {
  assert.equal(new Set(EARTHQUAKE_LINKS).size, EARTHQUAKES.length);
  EARTHQUAKE_LINKS.forEach((link, i) => {
    assert.match(link, /^\d{4}(-[a-z0-9]+)+$/);
    assert.equal(findEarthquakeLink(link), i);
  });
  assert.equal(findEarthquakeLink(''), -1);
  assert.equal(findEarthquakeLink('1999-nowhere'), -1);
});

test('every earthquake is remembered on its day', () => {
  const remembered = new Set();
  for (let day = Date.UTC(2032, 0, 1, 9); day < Date.UTC(2033, 0, 1); day += 86_400_000)
    for (const { index } of anniversariesOn(new Date(day))) remembered.add(EARTHQUAKES[index].id);
  assert.deepEqual(
    EARTHQUAKES.filter((quake) => !remembered.has(quake.id)).map((quake) => quake.id),
    ['2023b'], // together with the first one of that day
  );
});

test('the card of an anniversary', () => {
  const cards = (date) => anniversariesOn(new Date(date)).map(({ when, title, deaths }) => [when, title, deaths]);
  assert.deepEqual(cards('2026-12-27T12:00+03:00'), [
    ['87 yıl önce bugün', '1939 Erzincan depremi', '32.968 kişi hayatını kaybetti'],
  ]);
  assert.deepEqual(cards('2026-12-28T12:00+03:00'), []);
  assert.deepEqual(cards('2027-02-06T12:00+03:00'), [
    ['4 yıl önce bugün', '2023 Kahramanmaraş depremleri', '53.537 kişi hayatını kaybetti'],
  ]);
  assert.equal(cards('2027-08-17T12:00+03:00').length, 2, '1949 and 1999');
  assert.deepEqual(cards('1939-12-27T12:00+03:00'), [], 'not on the day itself');
  // The day begins at midnight in Türkiye.
  assert.equal(cards('2026-12-26T23:59+03:00').length, 0);
  assert.equal(cards('2026-12-27T00:01+03:00').length, 1);
});

test('links that people may have shared still work', () => {
  for (const [link, id] of [
    ['1939-erzincan', '1939'],
    ['1999-izmit', '1999a'],
    ['1976-caldiran', '1976-11-24'],
    ['1966-varto-agustos', '1966-08-19'],
    ['2011-van', '2011'],
    ['2023-pazarcik', '2023a'],
  ])
    assert.equal(EARTHQUAKES[findEarthquakeLink(link)]?.id, id, link);
});

test('every province and district has a link of its own', () => {
  assert.equal(new Set([...EARTHQUAKE_LINKS, ...places.map(placeLink)]).size, EARTHQUAKES.length + 81 + 973);
  for (const place of places) {
    const link = placeLink(place);
    assert.match(link, place.province ? /^[a-z]+(-[a-z0-9]+)+$/ : /^[a-z]+$/);
    assert.equal(findPlaceLink(link, places), place);
    assert.equal(findEarthquakeLink(link), -1);
    assert.equal(findProvinceOfLink(link, provinces).name, place.province ?? place.name);
  }
  for (const link of ['', 'nowhere', 'ankara-nowhere', 'golbasi', '%'])
    assert.equal(findPlaceLink(link, places), undefined, link);
});

test('addresses of places that people may have shared still work', () => {
  for (const [address, name, province] of [
    ['map/istanbul/', 'İstanbul'],
    ['harita/ankara/?ilce=golbasi', 'Gölbaşı', 'Ankara'],
    ['map/adiyaman/?district=golbasi', 'Gölbaşı', 'Adıyaman'],
    ['harita/adiyaman/?ilce=merkez', 'Adıyaman Merkez', 'Adıyaman'],
    ['map/hakkari/?district=merkez', 'Hakkari Merkez', 'Hakkâri'],
    ['harita/istanbul/?ilce=kagithane', 'Kâğıthane', 'İstanbul'],
    ['map/samsun/?district=19-mayis', '19 Mayıs', 'Samsun'],
    ['harita/Izmir/?ilce=Konak', 'Konak', 'İzmir'],
  ]) {
    const place = findPlaceLink(linkIn(new URL(address, 'https://turkeyearthquakemap.app')), places);
    assert.deepEqual([place?.name, place?.province], [name, province], address);
  }
});

for (const quake of EARTHQUAKES)
  test(`${quake.id} ${quake.name}: record is complete`, () => {
    for (const field of ['name', 'magnitudeText', 'date']) assert.ok(quake[field], `${field} is missing`);
    assert.equal(quake.story.length, quake.pointOnly ? 2 : 3, 'number of steps in the story');
    for (const step of quake.story) assert.ok(step.length < 230 && /[.]$/.test(step), `"${step}"`);
    assert.ok(quake.magnitude > (quake.pointOnly ? 4.5 : 6) && quake.magnitude < 8, `magnitude ${quake.magnitude}`);
    assert.ok(insideMap(...quake.epicentre), 'epicentre is outside the map');

    if (!quake.pointOnly) {
      const rupture = ruptures.find((entry) => entry.id === quake.id);
      assert.ok(rupture, 'has no line in ruptures.json');
      const distance = Math.min(...rupture.paths.flat().map((point) => distanceKm(point, quake.epicentre)));
      assert.ok(distance < 30, `epicentre is ${Math.round(distance)} km away from the rupture`);
    }

    if (!quake.losses) return assert.ok(quake.hasFollowUp, 'losses are missing');
    const { deaths, buildings, provinces, note } = quake.losses;
    for (const [label, count] of buildings) assert.ok(label && count > 0, `building count "${label}"`);
    for (const [name, longitude, latitude, count] of provinces)
      assert.ok(name && count > 0 && insideMap(longitude, latitude), `province "${name}"`);
    const sum = provinces.reduce((total, province) => total + province[3], 0);
    assert.ok(Math.abs(sum / deaths - 1) < 0.1, `provinces add up to ${sum}, total is ${deaths}`);
    assert.ok(note, 'the note that explains the sources is missing');
  });

test('the narrator reads every step of a story in one go', () => {
  for (const { id, story, voice } of [...EARTHQUAKES, ...EARTHQUAKES.map(toEnglish)]) {
    assert.ok(voice, `${id} has no recording`);
    assert.equal(voice.length, story.length, id);
    voice.forEach(([start, duration], i) => {
      if (i) assert.ok(start >= voice[i - 1][0] + voice[i - 1][1], `${id}: step ${i} starts too early`);
      const speed = story[i].split(' ').length / duration;
      assert.ok(speed > 1 && speed < 4.5, `${id}: step ${i} has ${speed.toFixed(1)} words per second`);
    });
  }
});

test('a card without a rupture says the same as its numbers', () => {
  for (const { id, date, magnitudeText, story, losses } of EARTHQUAKES.filter((quake) => quake.pointOnly)) {
    assert.ok(story[0].startsWith(date), `${id}: date`);
    assert.ok(story[0].includes(`${magnitudeText} büyüklüğünde`), `${id}: magnitude`);
    assert.ok(story[1].includes(`${number(losses.deaths)} kişi`), `${id}: deaths`);
    if (losses.injured) assert.ok(story[1].includes(`${number(losses.injured)} kişi yaralandı`), `${id}: injured`);
    for (const [, count] of losses.buildings) assert.ok(story[1].includes(`${number(count)} bina`), `${id}: buildings`);
  }
});

test('film: camera keys and chapters move forward and end with the film', () => {
  for (const times of [CAMERA_KEYS.map((key) => key[0]), CHAPTERS])
    times.forEach((time, index) => index && assert.ok(time > times[index - 1], `${time} follows ${times[index - 1]}`));
  assert.equal(CAMERA_KEYS.at(-1)[0], FILM_LENGTH);
});

test('film: captions and narration do not overlap', () => {
  CAPTIONS.forEach(([start, end], index) => {
    assert.ok(start < end && end <= FILM_LENGTH, `caption at ${start}`);
    if (index) assert.ok(start >= CAPTIONS[index - 1][1], `caption at ${start} overlaps the previous one`);
  });
  NARRATION_CUES.forEach(([start, , duration], index) => {
    const next = NARRATION_CUES[index + 1]?.[0] ?? FILM_LENGTH;
    assert.ok(start + duration <= next, `narration at ${start} runs into the next one`);
  });
});

test('film: the names of the opening leave before the cities appear', () => {
  for (const [name, , , start, end] of [...OPENING_NAMES, ...OPENING_PLATES])
    assert.ok(start < end && end + 0.9 <= FILM_MARKS.opening + 1e-9, name);
});

test('film: numbers in the captions match the earthquake cards', () => {
  const text = CAPTIONS.map((caption) => caption.slice(2).join(' ')).join('\n');
  const find = (id) => EARTHQUAKES.find((quake) => quake.id === id);
  for (const id of ['1999a', '2023b']) assert.ok(text.includes(`${number(find(id).losses.injured)} yaralı`), id);
  for (const id of ['1942', '1943', '1944', '1957', '1967']) {
    const quake = find(id);
    const line = `${quake.shortName ?? quake.name}, ${quake.magnitudeText}`;
    assert.ok(text.includes(line), `"${line}" is not in the film`);
  }
});

test('film: every counter belongs to an earthquake of the film', () => {
  for (const id of [...FILM_DISTANCES.map(([id]) => id), ...FILM_CHAIN.ids.map(([id]) => id)])
    assert.ok(
      FILM_QUAKES.some(([filmId]) => filmId === id),
      id,
    );
  for (const [id, end, text] of FILM_DISTANCES) {
    const [, start, duration] = FILM_QUAKES.find(([filmId]) => filmId === id);
    assert.ok(end > start + duration, `${id} leaves before the rupture ends`);
    // A number that is not known must not look like a measured one.
    assert.equal(/^fay/.test(text), !!EARTHQUAKES.find((quake) => quake.id === id).ruptureKm, id);
  }
});

test('film: outlined provinces exist and match the losses', () => {
  const names = JSON.parse(readFileSync('public/data/provinces.json', 'utf8')).map((province) => province.name);
  let last = 0;
  for (const [list, starts, end] of FILM_PROVINCES) {
    for (const name of list) assert.ok(names.includes(name), name);
    if (Array.isArray(starts)) assert.equal(starts.length, list.length);
    const start = [starts].flat()[0];
    assert.ok(start >= last && end > start);
    last = end;
  }
  assert.equal(FILM_PROVINCES.at(-2)[0].length, 11);
  assert.equal(FILM_PROVINCES.at(-1)[0].length, 7);
});

test('the story and the counter name the same length', () => {
  for (const [id, text] of [
    ['1939', '360 kilometre'],
    ['1942', '50 kilometre'],
    ['1943', '280 kilometre'],
    ['1944', '180 kilometre'],
    ['1999a', '145 kilometre'],
    ['1999b', '40 kilometre'],
    ['2020a', '40 kilometre'],
  ]) {
    const quake = EARTHQUAKES.find((entry) => entry.id === id);
    assert.equal(`${quake.ruptureKm} kilometre`, text);
    assert.ok(quake.story.join(' ').includes(text), id);
  }
});

test('film: the chain lights up in order of time', () => {
  const indices = FILM_RECAP.quakes.map(([id]) => EARTHQUAKES.findIndex((quake) => quake.id === id));
  assert.equal(indices.length, 8);
  FILM_RECAP.quakes.forEach(([id, second], i) => {
    assert.ok(indices[i] >= 0, id);
    if (i) assert.ok(indices[i] > indices[i - 1] && second > FILM_RECAP.quakes[i - 1][1], id);
    assert.ok(second > FILM_RECAP.start && second + FILM_RECAP.duration < FILM_RECAP.end, id);
  });
});

/** Numbers of a text without separators: "17.480" and "17,480" → "17480" */
const numbersIn = (text) => new Set((text.match(/\d[\d.,:]*/g) ?? []).map((digits) => digits.replace(/\D/g, '')));

test('the English texts have the same facts as the Turkish ones', () => {
  assert.deepEqual(Object.keys(ENGLISH_EARTHQUAKES).sort(), EARTHQUAKES.map((quake) => quake.id).sort());
  for (const quake of EARTHQUAKES) {
    const english = toEnglish(quake);
    assert.equal(english.story.length, quake.story.length, `${quake.id}: steps`);
    for (const step of english.story) assert.ok(step.length < 260 && /[.]$/.test(step), `"${step}"`);
    assert.match(english.date, /^\d{1,2} [A-Z][a-z]+ \d{4}$/);
    assert.doesNotMatch(english.name, / ve /);
    if (!quake.losses) continue;
    assert.ok(english.losses.note, `${quake.id}: note`);
    for (const [label] of english.losses.buildings) assert.ok(label, `${quake.id}: label of the buildings`);
    assert.deepEqual(numbersIn(english.losses.note), numbersIn(quake.losses.note), `${quake.id}: numbers in the note`);
    if (!quake.pointOnly) continue;
    const text = english.story.join(' ').toLowerCase();
    const words = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
    const { deaths, injured, buildings } = quake.losses;
    assert.ok(text.includes(`on ${english.date.toLowerCase()}`), `${quake.id}: date`);
    assert.ok(text.includes(`magnitude ${english.magnitudeText}`), `${quake.id}: magnitude`);
    for (const count of [deaths, injured, ...buildings.map((row) => row[1])].filter(Boolean))
      assert.ok(
        text.includes(` ${words[count] ?? count.toLocaleString('en-GB')} `) ||
          text.includes(` ${words[count] ?? count}.`),
        `${quake.id}: ${count}`,
      );
  }
});

test('film: the English captions tell the same', () => {
  const headings = (captions) => captions.map(([, , title]) => title).filter(Boolean);
  assert.deepEqual(
    headings(ENGLISH_CAPTIONS).map((title) => title.replace('24.5 million', '24,5 milyon')),
    headings(CAPTIONS),
  );
  ENGLISH_CAPTIONS.forEach(([start, end], index) => {
    assert.ok(start < end && end <= FILM_LENGTH, `caption at ${start}`);
    if (index) assert.ok(start >= ENGLISH_CAPTIONS[index - 1][1], `caption at ${start} overlaps the previous one`);
  });
  ENGLISH_NARRATION_CUES.forEach(([start, position, duration], index) => {
    const next = ENGLISH_NARRATION_CUES[index + 1];
    assert.ok(start + duration <= (next?.[0] ?? FILM_LENGTH), `narration at ${start} runs into the next one`);
    if (next) assert.ok(position + duration <= next[1], `narration at ${start} contains the next one`);
  });
});

test('both pages have the same elements', () => {
  const elements = (file) =>
    [...readFileSync(file, 'utf8').matchAll(/<([a-z][\w-]*)([^>]*)/g)].map(
      ([, tag, attributes]) =>
        tag + (attributes.match(/\bid="[^"]+"/)?.[0] ?? '') + (attributes.match(/\bclass="[^"]+"/)?.[0] ?? ''),
    );
  assert.deepEqual(elements('en/index.html'), elements('index.html'));
  const links = (file) =>
    [...readFileSync(file, 'utf8').matchAll(/<a[^>]*?href="(http[^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(links('en/index.html'), links('index.html'));
});

test('each page has its own address, and both name the same two addresses', () => {
  const pages = ['index.html', 'en/index.html'].map((file) => readFileSync(file, 'utf8'));
  const find = (page, pattern) => page.match(pattern)?.[1];
  const alternates = (page) =>
    Object.fromEntries(
      [...page.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((match) => match.slice(1)),
    );
  const [turkish, english] = pages.map((page) => find(page, /<link rel="canonical" href="([^"]+)"/));
  const domains = [...readFileSync('wrangler.jsonc', 'utf8').matchAll(/"pattern": "([^"]+)"/g)].map(
    (match) => match[1],
  );
  pages.forEach((page, index) => {
    const address = [turkish, english][index];
    assert.deepEqual(alternates(page), { tr: turkish, en: english, 'x-default': english });
    assert.equal(find(page, /property="og:url" content="([^"]+)"/), address);
    assert.equal(new URL(find(page, /property="og:image" content="([^"]+)"/)).host, new URL(address).host);
    assert.ok(domains.includes(new URL(address).host), `${address} is not in wrangler.jsonc`);
  });
});
