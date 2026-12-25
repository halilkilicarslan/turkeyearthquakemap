// The pages of the earthquakes. Runs without a browser.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { SITES, earthquakePage, earthquakePages, pagePath } from '../../scripts/pages/build.mjs';
import { PAGE_IDS, ROMAN, STRENGTH } from '../../scripts/pages/content.mjs';
import { TURKISH_EARTHQUAKES } from '../../src/content/earthquakes.js';

const quakes = PAGE_IDS.map((id) => TURKISH_EARTHQUAKES.find((quake) => quake.id === id));
const body = (html) => html.slice(html.indexOf('<main>'), html.indexOf('</main>'));
const words = (html) => body(html).replace(/<[^>]+>/g, ' ');

test('pages: one for each language, each names the other', () => {
  const pages = new Map(earthquakePages().map(({ path, html }) => [path, html]));
  assert.equal(pages.size, PAGE_IDS.length * 2);
  for (const quake of quakes)
    for (const language of ['tr', 'en']) {
      const html = pages.get(`${pagePath(quake, language)}index.html`),
        address = (other) => SITES[other].origin + pagePath(quake, other);
      assert.ok(html.includes(`<html lang="${language}">`));
      assert.ok(html.includes(`<link rel="canonical" href="${address(language)}">`));
      for (const other of ['tr', 'en'])
        assert.ok(html.includes(`<link rel="alternate" hreflang="${other}" href="${address(other)}">`));
      assert.doesNotMatch(html, /undefined|NaN|\[object/);
    }
});

test('pages: both languages have the same numbers in their tables', () => {
  const cells = (html) =>
    [...body(html).matchAll(/<td class="number">([^<]+)<\/td>/g)].map(([, text]) => text.replace(/[.,]/g, ''));
  for (const id of PAGE_IDS) {
    const turkish = cells(earthquakePage(id, 'tr'));
    assert.ok(turkish.length);
    assert.deepEqual(turkish, cells(earthquakePage(id, 'en')), id);
  }
});

test('pages: the numbers of the site and the sources that disagree', () => {
  const text = words(earthquakePage('1999a', 'tr'));
  for (const part of [
    '7,6 Mw',
    '7,8 Ms',
    '17.480',
    '17.118',
    '23.781',
    '50.000',
    '145 km',
    '18.373',
    '1999 Düzce depremi',
    ' İzmit ',
  ])
    assert.ok(text.includes(part), part);
});

test('pages: every page has its picture in two sizes, small enough for a phone', () => {
  for (const id of PAGE_IDS) {
    const html = earthquakePage(id, 'tr'),
      files = new Set([...html.matchAll(/earthquakes\/[\w-]+\.webp/g)].map(([file]) => `public/${file}`));
    assert.equal(files.size, 2);
    for (const file of files) assert.ok(statSync(file).size < (file.includes('-small') ? 90_000 : 260_000), file);
    assert.match(html, /<span class="\w+" [^>]*><b>\p{Lu}/u, 'names of towns');
    assert.match(html, /<img [^>]*alt="[^"]{30,}"/);
  }
});

test('pages: the words for the intensity are those of the map', () => {
  // Read as text, that module needs a browser.
  const source = readFileSync('src/content/intensity.js', 'utf8');
  const onMap = [...source.matchAll(/^ {2}t\('([^']+)', '([^']+)'\),$/gm)].map(([, turkish, english]) => [
    turkish,
    english,
  ]);
  assert.deepEqual(STRENGTH.slice(1), onMap);
  assert.equal(ROMAN.length, STRENGTH.length);
});
