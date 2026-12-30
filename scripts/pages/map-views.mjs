// A page for every address of the map, see src/content/map-paths.js: /harita/1999-izmit/ and /map/1999-izmit/.
// Each is a copy of the map with its own title, description and picture for shared links, the script opens the view.
// Earthquakes and provinces have a page with their numbers, search engines are sent there (canonical). The other views
// have only this address, so it is the one in the sitemap.
import { TURKISH_EARTHQUAKES } from '../../src/content/earthquakes.js';
import { placeLink } from '../../src/content/links.js';
import { mapPath } from '../../src/content/map-paths.js';
import { SATELLITE_PLACES, satelliteLink } from '../../src/content/satellite.js';
import { terrainStops } from '../../src/content/terrain-stops.js';
import { FILM_LINK, documentaryPath } from './documentary.mjs';
import { linkOf, pagePath, titleOf } from './build.mjs';
import { SITES, escape, translate } from './layout.mjs';
import { PROVINCES, provincePath } from './places.mjs';

const STOPS = { tr: terrainStops(translate('tr')), en: terrainStops(translate('en')) };

/** The views that have no other page: link, [title, description] in Turkish and in English */
const OWN = [
  {
    link: 'son-depremler',
    tr: [
      'Son depremler',
      "Türkiye ve çevresinde son 24 saatte ve son 7 günde olan, 2 ve üzeri büyüklükteki depremler üç boyutlu haritada. EMSC'den ya da SİSMAR'dan canlı okunur.",
    ],
    en: [
      'Recent earthquakes',
      'Earthquakes of magnitude 2 and above in and around Türkiye in the last 24 hours and 7 days, on a 3D map. Read live from EMSC or SİSMAR.',
    ],
  },
  {
    link: '2023-yer-hareketi',
    tr: [
      "2023'te yer nasıl kaydı",
      'Şubat 2023 depremlerinde yer kaç metre kaydı? Uydu ölçümleri üç boyutlu haritada, istediğiniz noktayı seçip bakın.',
    ],
    en: [
      'How the ground moved in 2023',
      'How many metres did the ground move in the earthquakes of February 2023? Satellite measurements on a 3D map, choose any point.',
    ],
  },
  {
    link: 'derinlik',
    tr: [
      'Derinlik',
      "Depremler yerin kaç kilometre altında oluyor? Türkiye'de 1990'dan beri kaydedilen, 3 ve üzeri büyüklükteki depremler üç boyutlu haritada, yerin altında.",
    ],
    en: [
      'Depth',
      'How deep are the earthquakes of Türkiye? Those of magnitude 3 and above recorded since 1990, below the ground on a 3D map.',
    ],
  },
  ...STOPS.tr.map((stop, i) => ({
    link: stop.link,
    tr: [
      `${stop.name}, fayın şekillendirdiği yer`,
      `${stop.name}: ${stop.sight}. Fayların araziyi nasıl şekillendirdiğini üç boyutlu haritada görün, ${STOPS.tr.length} duraklık tur.`,
    ],
    en: [
      `${STOPS.en[i].name}, land shaped by a fault`,
      `${STOPS.en[i].name}: ${STOPS.en[i].sight}. See how faults shaped the land on a 3D map, a tour of ${STOPS.en.length} stops.`,
    ],
  })),
  ...SATELLITE_PLACES.map((place) => ({
    link: satelliteLink(place),
    tr: [
      `${place.name}, uydu görüntüleri`,
      `${place.name}, 6 Şubat 2023 depremlerinden önce ve sonra. Sentinel-2 uydu görüntülerini üç boyutlu arazide iki tarih arasında karşılaştırın.`,
    ],
    en: [
      `${place.name}, satellite images`,
      `${place.name} before and after the earthquakes of 6 February 2023. Compare the images of the Sentinel-2 satellites on the 3D terrain.`,
    ],
  })),
];

/** All views of a language: link, title, description, picture, and canonical, the path that search engines keep. */
export function mapViews(language) {
  const t = translate(language);
  return [
    ...OWN.map((view) => ({
      link: view.link,
      title: view[language][0],
      description: view[language][1],
      canonical: (code) => mapPath(view.link, code),
      isOwn: true,
    })),
    {
      link: FILM_LINK,
      title: t('Deprem Kuşağı: Türkiye', 'Earthquake Belt: Türkiye'),
      description: t(
        "Türkiye'nin depremlerini anlatan 5 dakikalık sesli belgeseli üç boyutlu haritada izleyin.",
        'Watch the narrated 5 minute documentary about the earthquakes of Türkiye on the 3D map.',
      ),
      canonical: documentaryPath,
    },
    ...TURKISH_EARTHQUAKES.map((quake) => {
      const title = titleOf(quake, language);
      return {
        link: linkOf(quake),
        title,
        description: t(
          `${title} üç boyutlu haritada: yeri, sarsıntının yayılışı ve kayıplar.`,
          `${title} on the 3D map: where it was, how the shaking spread and what was lost.`,
        ),
        picture: `earthquakes/${linkOf(quake)}-share.jpg`,
        canonical: (code) => pagePath(quake, code),
      };
    }),
    ...PROVINCES.map((name) => ({
      link: placeLink({ name }),
      title: name,
      description: t(
        `${name} üç boyutlu haritada: hesaplanan deprem tehlikesi, ilçeler ve aktif faylar.`,
        `${name} on the 3D map: the calculated seismic hazard, the districts and the active faults.`,
      ),
      picture: `places/${placeLink({ name })}-share.jpg`,
      canonical: (code) => provincePath(name, code),
    })),
  ];
}

/** The addresses that belong in the sitemap */
export const OWN_VIEW_PATHS = OWN.map(
  ({ link }) =>
    (language) =>
      mapPath(link, language),
);

const FROM = { tr: '', en: 'en/' };
const ROOT = '../../';

/** The page of a view. html is the built page of the map in this language. */
export function mapViewPage(html, { link, title, description, picture, canonical, isOwn }, language) {
  const { origin } = SITES[language],
    siteName = html.match(/<meta property="og:site_name" content="([^"]+)"/)[1],
    address = origin + canonical(language),
    image = picture && origin + picture,
    fullTitle = escape(`${title} · ${siteName}`);
  const replace = (pattern, text) => {
    if (html.match(new RegExp(pattern, 'g'))?.length !== 1) throw new Error(`${link}: ${pattern} has to be there once`);
    html = html.replace(pattern, () => text);
  };
  const content = (name, text) =>
    replace(new RegExp(`<meta\\s+(?:name|property)="${name}"\\s+content="[^"]*"\\s*/?>`), meta(name, text));
  const meta = (name, text) =>
    `<meta ${/^(og:)/.test(name) ? 'property' : 'name'}="${name}" content="${escape(text)}" />`;

  replace(/<title>[^<]+<\/title>/, `<title>${fullTitle}</title>`);
  content('description', description);
  content('og:url', address);
  content('og:title', title);
  content('og:description', description);
  if (image) {
    content('og:image', image);
    content('og:image:alt', title);
  }
  replace(/<link rel="canonical" href="[^"]+"\s*\/?>/, `<link rel="canonical" href="${address}" />`);
  for (const [name, code] of [
    ['tr', 'tr'],
    ['en', 'en'],
    ['x-default', 'en'],
  ])
    replace(
      new RegExp(`<link rel="alternate" hreflang="${name}" href="[^"]+"\\s*/?>`),
      `<link rel="alternate" hreflang="${name}" href="${SITES[code].origin}${canonical(code)}" />`,
    );
  // The site and the dataset are described on the opening page. Here only the place of the page in the site.
  const steps = [
    [siteName, origin],
    [title, address],
  ];
  replace(
    /<!-- For search engines[^>]*-->\s*<script type="application\/ld\+json">[\s\S]+?<\/script>/,
    isOwn
      ? `<script type="application/ld+json">${JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: steps.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
        }).replaceAll('<', '\\u003c')}</script>`
      : '',
  );
  // Readable while the map loads, and without WebGL.
  replace(/(?<=<div id="loading" role="status">)[^<]+/, `${escape(title)}. ${escape(description)}`);

  // The page is two folders deep, relative addresses have to lead to the same files as before.
  html = html.replace(
    /(\s(?:href|src)=")(?![a-z]+:|[/#])([^"]*)"/g,
    (_, start, path) =>
      `${start}${ROOT}${new URL(path, `http://site/${FROM[language]}`).href.slice('http://site/'.length)}"`,
  );
  const other = language === 'en' ? 'tr' : 'en';
  replace(/(?<=<a\s+id="language"\s+href=")[^"]+/, ROOT + mapPath(link, other));
  return html;
}
