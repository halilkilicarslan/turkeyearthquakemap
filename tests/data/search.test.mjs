// What search engines read: robots.txt, the sitemap and the structured data of both pages. Runs without a browser.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const PAGES = ['index.html', 'en/index.html'];
const SITEMAPS = ['sitemap-tr.xml', 'sitemap-en.xml'];
const read = (file) => readFileSync(file, 'utf8');
const canonical = (file) => read(file).match(/<link rel="canonical" href="([^"]+)"/)[1];
const addresses = PAGES.map(canonical);
const graph = (file) =>
  JSON.parse(read(file).match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1])['@graph'];
const find = (file, type) => graph(file).find((item) => item['@type'] === type);

test('each domain has a sitemap with its own pages and their language links', () => {
  const links = (text) =>
    [...text.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((match) => match.slice(1));
  for (const [index, file] of PAGES.entries()) {
    const sitemap = read(`public/${SITEMAPS[index]}`);
    const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    assert.ok(listed.includes(addresses[index]), `${addresses[index]} is missing`);
    for (const address of listed) assert.equal(new URL(address).host, new URL(addresses[index]).host);
    const entry = sitemap.split('<url>').find((text) => text.includes(`<loc>${addresses[index]}</loc>`));
    assert.deepEqual(links(entry), links(read(file)));
  }
});

test('robots.txt blocks nothing and names the sitemap of each domain', () => {
  const lines = read('public/robots.txt').split('\n');
  assert.ok(!lines.some((line) => /^disallow:\s*\S/i.test(line)));
  assert.deepEqual(
    lines.filter((line) => line.startsWith('Sitemap: ')),
    addresses.map((address, index) => `Sitemap: ${address}${SITEMAPS[index]}`),
  );
});

test('structured data: the site has the name and address of the page', () => {
  for (const [index, file] of PAGES.entries()) {
    const site = find(file, 'WebSite');
    assert.equal(site.url, addresses[index]);
    assert.equal(site.name, read(file).match(/<title>([^<]+)<\/title>/)[1]);
    assert.equal(site.inLanguage, read(file).match(/<html lang="([^"]+)"/)[1]);
  }
});

test('structured data: every part of the dataset has a licence, and its files exist', () => {
  const prefix = 'https://raw.githubusercontent.com/halilkilicarslan/turkeyearthquakemap/master/';
  const readme = read('dataset/README.md');
  for (const file of PAGES) {
    const dataset = find(file, 'Dataset');
    // No common licence: the dataset links to its terms, the parts name their own.
    assert.match(dataset.license, /dataset\/README\.md#terms$/);
    assert.ok(readme.includes('\n## Terms\n'));
    assert.match(dataset.description, /Kandilli/);
    for (const part of [dataset, ...dataset.hasPart]) {
      assert.ok(part.name && part.license.length, part.name);
      assert.ok(part.description.length >= 50 && part.description.length <= 5000, `${part.name}: description`);
      for (const { name, contentUrl } of part.distribution) {
        assert.equal(contentUrl, `${prefix}dataset/${name}`);
        assert.ok(existsSync(`dataset/${name}`), name);
      }
    }
  }
});

test('structured data: the dataset and every part name who made them', () => {
  const site = 'https://halilkilicarslan.com/#person';
  for (const file of PAGES) {
    const dataset = find(file, 'Dataset');
    assert.equal(dataset.creator['@id'], site);
    for (const { name, creator } of [dataset, ...dataset.hasPart]) {
      const creators = [creator ?? []].flat();
      assert.ok(creators.length, `${name}: no creator`);
      for (const one of creators) {
        assert.ok(['Person', 'Organization'].includes(one['@type']) && one.name, `${name}: creator`);
        assert.ok(one.sameAs || one.url, `${one.name}: no link`);
        // The parts are data of others, the author of the site did not make them.
        if (name !== dataset.name) assert.notEqual(one['@id'], site, name);
      }
    }
  }
});

test('structured data: both pages describe the same files under the same licences', () => {
  const facts = (file) => {
    const { hasPart, distribution, license } = find(file, 'Dataset');
    return [
      distribution,
      license,
      hasPart.map((part) => ({
        files: part.distribution,
        licence: part.license,
        from: part.isBasedOn,
        // The names can be translated, the links are the same.
        by: [part.creator].flat().map((one) => one.sameAs ?? one.url),
      })),
    ];
  };
  assert.deepEqual(facts('en/index.html'), facts('index.html'));
});

test('the descriptions of the maps are short enough for a search result', () => {
  for (const file of PAGES) {
    const [, text] = read(file).match(/name="description"\s+content="([^"]+)"/);
    assert.ok(text.length >= 70 && text.length <= 160, `${file}: ${text.length} characters`);
  }
});
