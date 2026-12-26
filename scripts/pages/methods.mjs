// The page about the methods and sources of the site.
//   /yontem-ve-kaynaklar/  Turkish
//   /methods-and-sources/  English
// Its text is the dialog of the map (index.html, en/index.html), so that it is written in one place.
import { readFileSync } from 'node:fs';
import { METHODS_PATHS, layout, toMap, translate } from './layout.mjs';

const MAPS = { tr: 'index.html', en: 'en/index.html' };
const DIALOG = /<dialog id="methods"[^>]*>\s*<h2[^>]*>([^<]+)<\/h2>([\s\S]+?)<button id="methods-close">/;

export const methodsPath = (language) => METHODS_PATHS[language];

export function methodsPage(language) {
  const t = translate(language),
    [, heading, text] = readFileSync(MAPS[language], 'utf8').match(DIALOG);
  return layout({
    language,
    paths: METHODS_PATHS,
    title: `${heading} · ${t('Türkiye Deprem Haritası', 'Türkiye Earthquake Map')}`,
    heading,
    description: t(
      'Türkiye Deprem Haritası hangi verilere dayanır, neler ölçüm, neler model, neler temsilîdir? Büyüklük, can kaybı, fay ve tehlike verilerinin kaynakları.',
      'What Türkiye Earthquake Map is based on: what is measured, modelled or only illustrated, and the sources for magnitudes, deaths, faults and hazard.',
    ),
    body: `${text.trim().replaceAll('h3>', 'h2>')}
<a class="open-map" ${toMap(language, '../')}>${t('3B haritayı aç', 'Open the 3D map')}</a>`,
  });
}
