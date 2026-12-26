// Writes the sitemap of each domain with its map and its pages: npm run data:sitemaps
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { TURKISH_EARTHQUAKES } from '../../src/content/earthquakes.js';
import { listPath, pagePath } from './build.mjs';
import { OWN_VIEW_PATHS } from './map-views.mjs';
import { SITES } from './layout.mjs';
import { PROVINCES, provinceListPath, provincePath } from './places.mjs';
import { documentaryPath } from './documentary.mjs';
import { methodsPath } from './methods.mjs';
import { privacyPath } from './privacy.mjs';

const LANGUAGES = Object.keys(SITES);

/** Every address in both languages, the map first. */
const PATHS = [
  () => '',
  ...OWN_VIEW_PATHS,
  listPath,
  ...TURKISH_EARTHQUAKES.map((quake) => (language) => pagePath(quake, language)),
  provinceListPath,
  ...PROVINCES.map((name) => (language) => provincePath(name, language)),
  documentaryPath,
  methodsPath,
  privacyPath,
];

export function sitemap(language) {
  const entries = PATHS.map((pathIn) => {
    const address = (other) => SITES[other].origin + pathIn(other);
    const alternates = [...LANGUAGES.map((other) => [other, address(other)]), ['x-default', address('en')]];
    return `  <url>
    <loc>${address(language)}</loc>
${alternates.map(([name, href]) => `    <xhtml:link rel="alternate" hreflang="${name}" href="${href}" />`).join('\n')}
  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Only pages of this domain, see robots.txt. Written by scripts/pages/sitemaps.mjs, a test compares them. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href)
  for (const language of LANGUAGES) writeFileSync(`public/sitemap-${language}.xml`, sitemap(language));
