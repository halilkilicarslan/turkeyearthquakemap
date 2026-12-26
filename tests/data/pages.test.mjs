// The pages of the earthquakes. Runs without a browser.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { earthquakePage, earthquakePages, listPage, listPath, pagePath } from '../../scripts/pages/build.mjs';
import { ROMAN, STRENGTH } from '../../scripts/pages/content.mjs';
import { SITES } from '../../scripts/pages/layout.mjs';
import { documentaryPath, filmText } from '../../scripts/pages/documentary.mjs';
import { methodsPath } from '../../scripts/pages/methods.mjs';
import { privacyPath } from '../../scripts/pages/privacy.mjs';
import { OWN_VIEW_PATHS, mapViewPage, mapViews } from '../../scripts/pages/map-views.mjs';
import { notFoundPage } from '../../scripts/pages/not-found.mjs';
import { PROVINCES, earthquakesOf, provinceListPath, provincePath } from '../../scripts/pages/places.mjs';
import { PLACE_FILES, readPlaces } from '../../scripts/lib/places.mjs';
import { sitemap } from '../../scripts/pages/sitemaps.mjs';
import { placeLink } from '../../src/content/links.js';
import { linkIn, mapPath } from '../../src/content/map-paths.js';
import { TURKISH_EARTHQUAKES } from '../../src/content/earthquakes.js';

const LANGUAGES = ['tr', 'en'];
const pages = new Map(earthquakePages().map(({ path, html }) => [path, html]));
const body = (html) => html.slice(html.indexOf('<main>'), html.indexOf('</main>'));
const words = (html) =>
  body(html)
    .replace(/<[^>]+>/g, ' ')
    .replaceAll('&#34;', '"')
    .replace(/\s+/g, ' ');

test('pages: one for each earthquake and each province and their lists, the film, the methods, the privacy page, in each language, each names the other', () => {
  assert.equal(pages.size, (TURKISH_EARTHQUAKES.length + PROVINCES.length + 5) * 2);
  const addresses = [
    listPath,
    documentaryPath,
    methodsPath,
    privacyPath,
    ...TURKISH_EARTHQUAKES.map((quake) => (language) => pagePath(quake, language)),
    provinceListPath,
    ...PROVINCES.map((name) => (language) => provincePath(name, language)),
  ];
  for (const pathIn of addresses)
    for (const language of LANGUAGES) {
      const html = pages.get(`${pathIn(language)}index.html`),
        address = (other) => SITES[other].origin + pathIn(other);
      assert.ok(html.includes(`<html lang="${language}">`));
      assert.ok(html.includes(`<link rel="canonical" href="${address(language)}">`));
      for (const other of LANGUAGES)
        assert.ok(html.includes(`<link rel="alternate" hreflang="${other}" href="${address(other)}">`));
      assert.doesNotMatch(html, /undefined|null|NaN|\[object/, pathIn(language));
    }
});

test('pages: every title and description is there once', () => {
  for (const pattern of [/<title>(.+?)<\/title>/, /<h1>(.+?)<\/h1>/, /<meta name="description" content="(.+?)">/]) {
    const texts = [...pages.values()].map((html) => html.match(pattern)[1]);
    const repeated = texts.filter((text, i) => texts.indexOf(text) !== i);
    assert.deepEqual(repeated, []);
  }
});

test('pages: links between the pages lead to a page', () => {
  const views = new Set(LANGUAGES.flatMap((language) => mapViews(language).map(({ link }) => mapPath(link, language))));
  for (const [path, html] of pages)
    for (const [, language, target] of html.matchAll(
      /href="https:\/\/(turkiyedepremharitasi\.com|turkeyearthquakemap\.app)\/([^"#?]+\/)[^"]*"/g,
    ))
      assert.ok(pages.has(`${target}index.html`) || views.has(target), `${path} leads to ${language}/${target}`);
});

test('pages: both languages have the same numbers in their tables', () => {
  const cells = (html) =>
    [...body(html).matchAll(/<td class="number">([^<]+)<\/td>/g)].map(([, text]) => text.replace(/[.,]/g, ''));
  for (const pageIn of [
    listPage,
    ...TURKISH_EARTHQUAKES.map(
      ({ id }) =>
        (language) =>
          earthquakePage(id, language),
    ),
  ]) {
    const turkish = cells(pageIn('tr'));
    assert.ok(turkish.length);
    assert.deepEqual(turkish, cells(pageIn('en')));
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

test('pages: the common losses of 6 February 2023 are on both pages and say so', () => {
  for (const [id, magnitude] of [
    ['2023a', '7,7'],
    ['2023b', '7,6'],
  ]) {
    const text = words(earthquakePage(id, 'tr'));
    assert.ok(text.includes(`${magnitude} Büyüklük`) || text.includes(`Büyüklük (Mw) ${magnitude}`), id);
    assert.ok(text.includes('53.537') && text.includes('Can kaybı, iki depremin toplamı'), id);
  }
});

test('pages: the sitemap of each domain names all of its pages, npm run data:sitemaps writes it', () => {
  for (const language of LANGUAGES) {
    const file = readFileSync(`public/sitemap-${language}.xml`, 'utf8');
    assert.equal(file, sitemap(language));
    const listed = [...file.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, address]) => address);
    const canonical = [...pages.values()]
      .filter((html) => html.includes(`<html lang="${language}">`))
      .map((html) => html.match(/<link rel="canonical" href="([^"]+)">/)[1]);
    const views = OWN_VIEW_PATHS.map((pathIn) => SITES[language].origin + pathIn(language));
    assert.equal(views.length, 21);
    assert.deepEqual(listed.toSorted(), [SITES[language].origin, ...views, ...canonical].toSorted());
  }
});

test('pages: the epicentre is well inside every picture', () => {
  const pictures = Object.entries(JSON.parse(readFileSync('scripts/pages/pictures.json', 'utf8')));
  assert.equal(pictures.length, TURKISH_EARTHQUAKES.length);
  for (const [link, { epicentre }] of pictures)
    for (const share of epicentre) assert.ok(share > 0.1 && share < 0.9, `${link}: ${epicentre}`);
});

test('pages: every page has its picture in two sizes, small enough for a phone', () => {
  for (const { id } of TURKISH_EARTHQUAKES) {
    const html = earthquakePage(id, 'tr'),
      files = new Set([...html.matchAll(/earthquakes\/[\w-]+\.webp/g)].map(([file]) => `public/${file}`));
    assert.equal(files.size, 2);
    for (const file of files) assert.ok(statSync(file).size < (file.includes('-small') ? 120_000 : 260_000), file);
    assert.match(html, /<span class="[\w -]+" [^>]*><b>\p{Lu}/u, `${id}: names of towns`);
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

test('pages: every page leads to the privacy page, and none asks another site for a file', () => {
  for (const language of LANGUAGES) {
    const address = SITES[language].origin + privacyPath(language);
    for (const [path, html] of pages)
      if (html.includes(`<html lang="${language}">`)) assert.ok(html.includes(address), path);
  }
  const files = new Map([...pages, ['404.html', notFoundPage()]]);
  for (const file of ['index.html', 'en/index.html', 'src/fonts.css', 'src/styles.css'])
    files.set(file, readFileSync(file, 'utf8'));
  for (const [path, html] of files) {
    assert.doesNotMatch(html, /<(script|img|iframe)[^>]+src="https?:/, path);
    assert.doesNotMatch(html, /<link[^>]+rel="(stylesheet|preconnect|preload)"[^>]+href="https?:/, path);
    assert.doesNotMatch(html, /url\(['"]?https?:/, path);
  }
});

test('pages: a shared link shows the picture of its own earthquake', () => {
  for (const quake of TURKISH_EARTHQUAKES)
    for (const language of LANGUAGES) {
      const html = earthquakePage(quake.id, language),
        [, address] = html.match(/<meta property="og:image" content="([^"]+)">/),
        link = pagePath(quake, language).split('/')[1];
      assert.equal(address, `${SITES[language].origin}earthquakes/${link}-share.jpg`);
      const { size } = statSync(`public/earthquakes/${link}-share.jpg`);
      assert.ok(size > 10_000 && size < 250_000, `${link}: ${size} bytes`);
    }
});

test('pages: structured data names the page, its place in the site and its picture', () => {
  const graph = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
  for (const [path, html] of pages) {
    const [breadcrumb, article] = graph(html),
      canonical = html.match(/<link rel="canonical" href="([^"]+)">/)[1],
      steps = breadcrumb.itemListElement;
    assert.deepEqual(
      steps.map(({ position }) => position),
      steps.map((_, i) => i + 1),
    );
    assert.equal(steps.at(-1).item, canonical);
    for (const { item } of steps) assert.equal(new URL(item).host, new URL(canonical).host);
    if (!/^(deprem|earthquake)\/.+\//.test(path)) continue;
    assert.equal(steps.length, 3);
    assert.ok(pages.has(`${new URL(steps[1].item).pathname.slice(1)}index.html`));
    assert.equal(article['@type'], 'Article');
    assert.equal(article.url, canonical);
    assert.ok(html.includes(`<meta property="og:image" content="${article.image}">`));
  }
});

test('pages: an address that does not exist leads on in both languages and stays out of the search', () => {
  const html = notFoundPage();
  assert.match(html, /<meta name="robots" content="noindex">/);
  for (const language of LANGUAGES)
    for (const target of ['', listPath(language), privacyPath(language)])
      assert.ok(html.includes(`href="${SITES[language].origin}${target}"`), target);
});

test('pages: a province has its picture, all of its districts and a word of caution', () => {
  const [provinces, districts] = PLACE_FILES.map(readPlaces);
  assert.equal(PROVINCES.length, 81);
  const cells = (html) =>
    [...body(html).matchAll(/<td class="number">([^<]+)<\/td>/g)].map(([, text]) => text.replace(/[.,]/g, ''));
  for (const name of PROVINCES) {
    const [turkish, english] = LANGUAGES.map((language) => pages.get(`${provincePath(name, language)}index.html`)),
      link = provincePath(name, 'tr').split('/')[1];
    assert.deepEqual(cells(turkish), cells(english));
    assert.match(words(turkish), /Resmî veri değildir.+güvenli olup olmadığını göstermez/);
    assert.match(words(english), /Not official data.+does not show whether a place or a building is safe/);
    const own = districts.filter((district) => district.province === name);
    for (const district of own) assert.ok(turkish.includes(`>${district.name}</a>`), district.name);
    for (const ending of ['.webp', '-small.webp', '-share.jpg'])
      assert.ok(statSync(`public/places/${link}${ending}`).size < 260_000, link + ending);
    for (const quake of earthquakesOf(provinces.find((province) => province.name === name)))
      assert.ok(turkish.includes(`${SITES.tr.origin}${pagePath(quake, 'tr')}`), quake.id);
  }
});

test('map views: an address names its view', () => {
  const districts = readPlaces(PLACE_FILES[1]);
  const links = [...mapViews('tr').map(({ link }) => link), ...districts.map(placeLink)];
  assert.equal(links.length, 21 + 1 + 103 + 81 + 973);
  for (const language of LANGUAGES) {
    const paths = links.map((link) => mapPath(link, language));
    assert.equal(new Set(paths).size, links.length);
    for (const [i, path] of paths.entries()) {
      const { pathname, search } = new URL(path, 'https://example.org/folder/');
      assert.equal(linkIn({ pathname, search }), links[i], path);
    }
  }
  assert.equal(linkIn({ pathname: '/en/', search: '?day=2026-12-27' }), '');
});

test('map views: each has its own title and description, and one address for search engines', () => {
  const seen = new Set();
  for (const language of LANGUAGES) {
    const map = readFileSync({ tr: 'index.html', en: 'en/index.html' }[language], 'utf8');
    for (const view of mapViews(language)) {
      const html = mapViewPage(map, view, language),
        find = (pattern) => html.match(pattern)[1],
        canonical = find(/<link rel="canonical" href="([^"]+)"/).replace(SITES[language].origin, '');
      assert.ok(
        view.isOwn ? canonical === mapPath(view.link, language) : pages.has(`${canonical}index.html`),
        view.link,
      );
      for (const text of [find(/<title>([^<]+)</), find(/<meta name="description" content="([^"]+)"/)]) {
        assert.ok(!seen.has(text), text);
        seen.add(text);
      }
      assert.ok(view.description.length <= 160, `${view.link}: ${view.description.length} characters`);
      if (view.picture) assert.ok(statSync(`public/${view.picture}`).size);
      assert.doesNotMatch(html, /undefined|\[object/);
      // Two folders deep: nothing may still be relative to the opening page.
      assert.doesNotMatch(html, /\s(href|src)="(?!\.\.\/\.\.\/|[a-z]+:|[/#])/);
    }
  }
});

test('the page of the film has all its text, in chapters', () => {
  for (const language of LANGUAGES) {
    const chapters = filmText(language);
    assert.ok(chapters.every(({ lines }) => lines.length));
    // The heading of a chapter about an earthquake begins with its year, which its captions repeat.
    for (const { heading, lines } of chapters) {
      const year = heading.match(/^\d{4} /)?.[0].trim();
      if (year)
        assert.ok(
          lines.some(({ headline, text }) => headline === year || text.includes(year)),
          heading,
        );
    }
    const html = pages.get(`${documentaryPath(language)}index.html`);
    for (const deaths of [32_968, 53_537]) assert.ok(html.includes(deaths.toLocaleString(language)), `${deaths}`);
    assert.doesNotMatch(body(html), /\*/);
  }
});

test('the page of the methods has the whole text of the map', () => {
  for (const [language, file] of Object.entries({ tr: 'index.html', en: 'en/index.html' })) {
    const map = readFileSync(file, 'utf8'),
      dialog = map.slice(map.indexOf('<dialog id="methods"'), map.indexOf('<button id="methods-close">')),
      html = pages.get(`${methodsPath(language)}index.html`);
    for (const tag of ['p', 'a', 'h3'])
      assert.ok(html.split(`<${tag === 'h3' ? 'h2' : tag}`).length >= dialog.split(`<${tag}`).length, tag);
  }
});

test('nothing on the site leads to an address with #', () => {
  for (const [path, html] of [
    ...pages,
    ...['index.html', 'en/index.html'].map((file) => [file, readFileSync(file, 'utf8')]),
  ])
    assert.doesNotMatch(html, /href="[^"]*#/, path);
});
