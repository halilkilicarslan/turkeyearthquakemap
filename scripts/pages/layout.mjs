// The frame of every page: head, links between the languages and the footer.
import { readFileSync } from 'node:fs';
import { mapPath } from '../../src/content/map-paths.js';
import { SHARE_PICTURE } from './map.mjs';

// The pages carry their style with them. Only the fonts are files, their address depends on the depth of the page.
const readCss = (file) => readFileSync(new URL(file, import.meta.url), 'utf8').replace(/\s*\n\s*/g, '');
export const css = readCss('page.css');
export const fonts = readCss('../../src/fonts.css');

export const SITES = {
  tr: { origin: 'https://turkiyedepremharitasi.com/', folder: 'deprem', map: '' },
  en: { origin: 'https://turkeyearthquakemap.app/', folder: 'earthquake', map: 'en/' },
};

/** The privacy page of each language, written by privacy.mjs. Every other page links to it. */
export const PRIVACY_PATHS = { tr: 'gizlilik/', en: 'privacy/' };

/** The page about methods and sources, written by methods.mjs, and that about the film, written by documentary.mjs. */
export const METHODS_PATHS = { tr: 'yontem-ve-kaynaklar/', en: 'methods-and-sources/' };
export const DOCUMENTARY_PATHS = { tr: 'belgesel/', en: 'documentary/' };

export const escape = (text) => String(text).replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);

export const translate = (language) => (turkish, english) => (language === 'en' ? english : turkish);

export const formatter =
  (language) =>
  (value, digits = 0) =>
    value.toLocaleString(language === 'en' ? 'en-GB' : 'tr-TR', {
      minimumFractionDigits: digits,
      maximumFractionDigits: 2,
    });

/**
 * A link within the site. Each language has its own domain, so the address is complete. Previews and local copies have
 * both languages side by side, the script at the end of the page puts data-here in its place there.
 * root leads from the page to the root of the site.
 */
export const inside = (language, root, path, here = path) =>
  `href="${SITES[language].origin}${path}" data-here="${root}${here}"`;

/** link: 1999-izmit or ankara, empty for the opening view */
export const toMap = (language, root, link = '') =>
  link ? inside(language, root, mapPath(link, language)) : inside(language, root, '', SITES[language].map);

const HOSTS = Object.values(SITES).map(({ origin }) => new URL(origin).host);
const LOCAL_LINKS = `if(!${JSON.stringify(HOSTS)}.includes(location.host))for(const a of document.querySelectorAll('[data-here]'))a.href=a.dataset.here`;

const AUTHOR = {
  '@type': 'Person',
  '@id': 'https://halilkilicarslan.com/#person',
  name: 'Halil Kılıçarslan',
  url: 'https://halilkilicarslan.com',
};

/** For search engines: where the page stands in the site, and what an article is about. */
function structuredData({ language, address, siteName, heading, description, parents, article }) {
  const { origin } = SITES[language];
  const steps = [[siteName, origin], ...parents, [heading, address]];
  const graph = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: steps.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
    },
  ];
  if (article)
    graph.push({
      '@type': 'Article',
      headline: heading,
      description,
      url: address,
      mainEntityOfPage: address,
      inLanguage: language,
      isPartOf: { '@id': `${origin}#website` },
      author: AUTHOR,
      ...article,
    });
  // No "<" inside, so that no text can end the script.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c');
}

/**
 * paths: address of the page in each language, below the root and with a slash at the end
 * picture: file and description of the picture for shared links, otherwise that of the site
 * parents: [name, address] of the pages between the map and this one
 * article: more about the page for search engines, if it is an article
 */
export function layout({
  language,
  paths,
  title,
  heading,
  description,
  body,
  footer = '',
  picture,
  parents = [],
  article,
}) {
  const t = translate(language),
    root = '../'.repeat(paths[language].split('/').length - 1),
    other = t('en', 'tr'),
    siteName = t('Türkiye Deprem Haritası', 'Türkiye Earthquake Map'),
    addressIn = (code) => SITES[code].origin + paths[code],
    image = SITES[language].origin + (picture?.file ?? t('cover.jpg', 'cover-en.jpg'));
  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#000000">
<link rel="canonical" href="${addressIn(language)}">
<link rel="alternate" hreflang="tr" href="${addressIn('tr')}">
<link rel="alternate" hreflang="en" href="${addressIn('en')}">
<link rel="alternate" hreflang="x-default" href="${addressIn('en')}">
<link rel="icon" type="image/svg+xml" href="${root}icon.svg">
<link rel="apple-touch-icon" href="${root}touch-icon.png">
<meta property="og:type" content="article">
<meta property="og:url" content="${addressIn(language)}">
<meta property="og:locale" content="${t('tr_TR', 'en_GB')}">
<meta property="og:site_name" content="${siteName}">
<meta property="og:title" content="${escape(heading)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:image" content="${image}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="${SHARE_PICTURE.width}">
<meta property="og:image:height" content="${SHARE_PICTURE.height}">
${picture ? `<meta property="og:image:alt" content="${escape(picture.alt)}">\n` : ''}<meta name="robots" content="max-image-preview:large">
<script type="application/ld+json">${structuredData({
    language,
    address: addressIn(language),
    siteName,
    heading,
    description,
    parents,
    article: article && { image, ...article },
  })}</script>
<meta name="twitter:card" content="summary_large_image">
<style>${fonts.replaceAll('url(/', `url(${root}`)}${css}</style>
</head>
<body>
<header><a ${toMap(language, root)}>${siteName}</a><a ${inside(other, root, paths[other])} lang="${other}" hreflang="${other}">${t('English', 'Türkçe')}</a></header>
<main>
<h1>${escape(heading)}</h1>
${body}
</main>
<footer>${footer}<p>${t(
    'Burada olmuş depremler anlatılır. Gelecekteki depremler ya da bir binanın güvenliği hakkında bilgi verilmez. Bağımsız, açık kaynak bir projedir. Resmî bilgi için',
    'This is about past earthquakes. It says nothing about future earthquakes or the safety of a building. It is an independent open source project. For official information see',
  )} <a href="https://www.afad.gov.tr" rel="noopener">AFAD</a>.</p><p>${[
    [DOCUMENTARY_PATHS, t('Belgesel', 'Documentary')],
    [METHODS_PATHS, t('Yöntem ve kaynaklar', 'Methods and sources')],
    [PRIVACY_PATHS, t('Gizlilik ve KVKK', 'Privacy')],
  ]
    .filter(([target]) => target !== paths)
    .map(([target, name]) => `<a ${inside(language, root, target[language])}>${name}</a>`)
    .join(' · ')}</p></footer>
<script>${LOCAL_LINKS}</script>
</body>
</html>
`;
}
