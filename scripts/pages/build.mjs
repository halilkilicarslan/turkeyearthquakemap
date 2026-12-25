// A page of its own for an earthquake, in both languages. Search engines take everything after # for the same page,
// and somebody who arrives from a search finds the numbers here without loading the 3D map.
//   /deprem/1999-izmit/      Turkish
//   /earthquake/1999-izmit/  English
// The pages are written with every build (vite-plugin.mjs) from src/content and dataset/, they are not in the repository.
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { TURKISH_EARTHQUAKES, toEnglish } from '../../src/content/earthquakes.js';
import { ENGLISH_BUILDINGS } from '../../src/content/en/earthquakes.js';
import { EARTHQUAKE_LINKS } from '../../src/content/links.js';
import { DAMAGE, NOTES, OTHER_NAMES, PAGE_IDS, ROMAN, RUPTURE_SOURCES, SOURCE_NAMES, STRENGTH } from './content.mjs';
import { PICTURE, epicentreIn, placeNames } from './map.mjs';

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const events = Object.fromEntries(readJson('dataset/events.json').map((event) => [event.site_id, event]));
const sources = readJson('scripts/data/dataset/sources.json');
const shakingMaps = readJson('src/content/intensity.json');
const ruptures = readJson('public/data/ruptures.json');
const css = readFileSync(new URL('page.css', import.meta.url), 'utf8').replace(/\s*\n\s*/g, '');

export const SITES = {
  tr: { origin: 'https://turkiyedepremharitasi.com/', folder: 'deprem', map: '' },
  en: { origin: 'https://turkeyearthquakemap.app/', folder: 'earthquake', map: 'en/' },
};
const NEARBY = 5;

const escape = (text) => String(text).replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);
const linkOf = (quake) => EARTHQUAKE_LINKS[TURKISH_EARTHQUAKES.indexOf(quake)];
export const pagePath = (quake, language) => `${SITES[language].folder}/${linkOf(quake)}/`;

/**
 * A link within the site. Each language has its own domain, so the address is complete. Previews and local copies have
 * both languages side by side, the script at the end of the page puts data-here in its place there.
 */
const inside = (language, path, here = path) => `href="${SITES[language].origin}${path}" data-here="../../${here}"`;
const toMap = (language, link = '') => inside(language, link && `#${link}`, SITES[language].map + (link && `#${link}`));

/** Estimated intensity from the shaking map at the towns [name, longitude, latitude], the strongest first. */
function shakingAt(id, towns) {
  const { missing, bounds } = shakingMaps[id];
  if (missing) return [];
  const [west, east, south, north] = bounds,
    { width, height, data } = PNG.sync.read(readFileSync(`public/data/intensity/${id}.png`));
  return towns
    .flatMap(([name, lon, lat]) => {
      const column = Math.round(((lon - west) / (east - west)) * (width - 1)),
        row = Math.round(((north - lat) / (north - south)) * (height - 1));
      if (column < 0 || row < 0 || column >= width || row >= height) return [];
      const intensity = data[(row * width + column) * 4] / 10; // the grey value is ten times the intensity
      return intensity ? { name, intensity, step: Math.min(10, Math.round(intensity)) } : [];
    })
    .sort((a, b) => b.intensity - a.intensity);
}

/** Every place that belongs to an earthquake: its epicentre and the line of its rupture. */
const pointsOf = ({ id, epicentre }) => [
  epicentre,
  ...(ruptures.find((rupture) => rupture.id === id)?.paths.flat() ?? []),
];

/** The closest other earthquakes, in order of time. The distance is that between the ruptures, where they are known. */
function nearbyOf(quake) {
  const own = pointsOf(quake),
    squeeze = Math.cos((quake.epicentre[1] * Math.PI) / 180);
  const distances = new Map(
    TURKISH_EARTHQUAKES.map((other) => [
      other,
      Math.min(
        ...pointsOf(other).flatMap(([x, y]) => own.map(([lon, lat]) => Math.hypot((x - lon) * squeeze, y - lat))),
      ),
    ]),
  );
  return TURKISH_EARTHQUAKES.filter((other) => other !== quake && other.losses)
    .sort((a, b) => distances.get(a) - distances.get(b))
    .slice(0, NEARBY)
    .sort((a, b) => a.time - b.time);
}

export function earthquakePage(id, language) {
  const quake = TURKISH_EARTHQUAKES.find((entry) => entry.id === id),
    event = events[id],
    text = language === 'en' ? toEnglish(quake) : quake,
    t = (turkish, english) => (language === 'en' ? english : turkish),
    pick = ([turkish, english]) => t(turkish, english),
    number = (value, digits = 0) =>
      value.toLocaleString(t('tr-TR', 'en-GB'), { minimumFractionDigits: digits, maximumFractionDigits: 2 }),
    titleOf = (entry) => {
      const { shortName, name } = language === 'en' ? toEnglish(entry) : entry;
      return `${entry.year} ${shortName || name} ${t('depremi', 'earthquake')}`;
    };
  const used = new Set();
  const sourceName = (sourceId) => {
    used.add(sourceId);
    return pick(SOURCE_NAMES[sourceId].short);
  };

  const title = titleOf(quake),
    siteName = t('Türkiye Deprem Haritası', 'Türkiye Earthquake Map'),
    time = event.time_local && t(`saat ${event.time_local.replace(':', '.')}`, `${event.time_local} local time`),
    names = OTHER_NAMES[id]?.[language] ?? [],
    magnitude = `${number(event.magnitude, 1)}`;
  const description = [
    t(
      `${text.date} ${time ? `${time}, ` : ''}${magnitude} büyüklüğünde.`,
      `${text.date}${time ? `, ${time}` : ''}, magnitude ${magnitude}.`,
    ),
    event.deaths &&
      t(`${number(event.deaths)} kişi hayatını kaybetti.`, `${number(event.deaths)} people lost their lives.`),
    t(
      'Haritası, illere göre can kaybı, hasar ve kaynakların verdiği farklı sayılar.',
      'Map, deaths by province, damage, and where the sources disagree.',
    ),
  ]
    .filter(Boolean)
    .join(' ');

  const facts = [
    [magnitude, `${t('Büyüklük', 'Magnitude')} (${event.magnitude_type})`],
    event.deaths && [number(event.deaths), t('Can kaybı', 'Deaths')],
    event.injured && [number(event.injured), t('Yaralı', 'Injured')],
    event.rupture_length_km && [
      `${number(event.rupture_length_km)} km`,
      t('Kırılan fayın uzunluğu', 'Length of the rupture'),
    ],
    event.max_slip_m && [`${number(event.max_slip_m)} m`, t('En büyük kayma', 'Largest slip')],
  ].filter(Boolean);

  const [epicentreLeft, epicentreTop] = epicentreIn(linkOf(quake));
  const pictureText = t(
    `${title}, üç boyutlu arazi haritası: merkez üssü${quake.pointOnly ? '' : ', kırılan fay'} ve çevredeki şehirler`,
    `${title}, 3D terrain map: the epicentre${quake.pointOnly ? '' : ', the rupture'} and the cities around it`,
  );
  const key = (kind, label) => `<span class="key"><i class="${kind}"></i>${label}</span>`;

  // One province means that the site gathers all lights in one place, there is no count by province.
  const areas = event.deaths_by_area,
    areaTotal = areas.reduce((sum, { deaths }) => sum + deaths, 0),
    mostDeaths = Math.max(...areas.map(({ deaths }) => deaths));
  const areaSources = [...new Set(areas.flatMap(({ source_id }) => source_id.split(';')))];
  const areaSection = areas.length
    ? `<h2>${t('İllere göre can kaybı', 'Deaths by province')}</h2>
<table><thead><tr><th scope="col">${t('İl', 'Province')}</th><th scope="col" class="number">${t('Can kaybı', 'Deaths')}</th><td class="bar"></td></tr></thead><tbody>
${areas
  .map(
    ({ province, deaths }) =>
      `<tr><th scope="row">${province}</th><td class="number">${number(deaths)}</td><td class="bar" aria-hidden="true"><i style="width:${((deaths / mostDeaths) * 100).toFixed(1)}%"></i></td></tr>`,
  )
  .join('\n')}
</tbody></table>
<p class="note">${t('Kaynak', 'Source')}: ${areaSources.map(sourceName).join(', ')}. ${
        areaTotal === event.deaths
          ? ''
          : t(
              `İl sayıları ayrı bir dökümden geliyor. Toplamları ${number(areaTotal)}, ülke toplamı ise ${number(event.deaths)}.`,
              `The numbers by province come from a separate count. They add up to ${number(areaTotal)}, the national total is ${number(event.deaths)}.`,
            )
      }</p>`
    : '';

  const shaking = shakingAt(id, quake.losses?.provinces ?? []),
    { stations, reports } = shakingMaps[id];
  const shakingSection = shaking.length
    ? `<h2>${t('Nerede ne kadar sarsıldı?', 'How strongly places shook')}</h2>
<p>${t(
        'Büyüklük, depremin tamamı için tek bir sayıdır. Şiddet ise bir yerin ne kadar sarsıldığını anlatır ve her yerde farklıdır. Aşağıdaki değerler il merkezleri için tahmindir, ölçüm değildir.',
        'Magnitude is one number for the whole earthquake. Intensity says how strongly a place was shaken and differs from place to place. The values below are estimates for the provincial capitals, not measurements.',
      )}</p>
<table class="shaking"><thead><tr><th scope="col">${t('Yer', 'Place')}</th><th scope="col">${t('Tahmini şiddet', 'Estimated intensity')}</th></tr></thead><tbody>
${shaking
  .map(({ name, step }) => `<tr><th scope="row">${name}</th><td>${ROMAN[step]}, ${pick(STRENGTH[step])}</td></tr>`)
  .join('\n')}
</tbody></table>
<p class="note">${t('Kaynak', 'Source')}: USGS ShakeMap. ${
        stations || reports
          ? t(
              `Model hesabı, ${stations} istasyonun ölçümü ve sahadan ${number(reports)} şiddet bilgisiyle düzeltildi.`,
              `A model, corrected with ${stations} stations and ${number(reports)} reports of the intensity on site.`,
            )
          : t(
              'Yalnız model hesabı, bu depremden ölçüm kullanılmadı.',
              'Only a model, no measurement of this earthquake was used.',
            )
      }</p>`
    : '';

  const damage = {
    ...Object.fromEntries(
      Object.entries(ENGLISH_BUILDINGS).map(([turkish, english]) => [english.toLowerCase(), [turkish, english]]),
    ),
    ...DAMAGE,
  };
  const valueRows = (field) =>
    event.values
      .filter((value) => value.field === field && value.source_id !== 'open')
      .map(({ value, magnitude_type, category, source_id, shown_on_site }) => {
        const amount = field === 'magnitude' ? `${number(value, 1)} ${magnitude_type ?? ''}`.trim() : number(value);
        return `<tr${shown_on_site ? ' class="used"' : ''}><td>${source_id.split(';').map(sourceName).join(', ')}</td><td>${
          category ? pick(damage[category]) : ''
        }</td><td class="number">${amount}</td></tr>`;
      })
      .join('\n');
  const groups = [
    ['magnitude', t('Büyüklük', 'Magnitude')],
    ['deaths', t('Can kaybı', 'Deaths')],
    ['injured', t('Yaralı', 'Injured')],
    ['buildings', t('Hasar', 'Damage')],
  ].flatMap(([field, label]) => {
    const rows = valueRows(field);
    return rows ? `<tbody><tr class="group"><th colspan="3" scope="colgroup">${label}</th></tr>\n${rows}</tbody>` : [];
  });

  const nearby = nearbyOf(quake).map((other) => {
    const entry = language === 'en' ? toEnglish(other) : other,
      link = PAGE_IDS.includes(other.id) ? inside(language, pagePath(other, language)) : toMap(language, linkOf(other)),
      deaths = other.losses.deaths;
    return `<li><a ${link}>${escape(titleOf(other))}</a><small>${entry.date}, ${t(
      `${entry.magnitudeText} büyüklüğünde, ${number(deaths)} can kaybı`,
      `magnitude ${entry.magnitudeText}, ${number(deaths)} ${deaths === 1 ? 'death' : 'deaths'}`,
    )}</small></li>`;
  });

  const source = ([name, url], what) =>
    `<li><a href="${escape(url)}" rel="noopener">${escape(name)}</a>${what ? `<small>${what}</small>` : ''}</li>`;
  const papers = (RUPTURE_SOURCES[id] ?? []).map((paper) =>
    source(paper, t('Kırığın uzunluğu ve kayma', 'Length of the rupture and slip')),
  );
  // Collected by sourceName above, in the order of the page.
  const listed = [...used].map((sourceId) =>
    source(
      [pick(SOURCE_NAMES[sourceId].title), sources[sourceId].url],
      sourceId === 'kandilli'
        ? t(
            'Kaynak gösterilerek kullanılır, ticari kullanım yazılı izne bağlıdır',
            'Used with attribution, commercial use only with written permission',
          )
        : '',
    ),
  );
  const mapSources = [
    source(
      ['Copernicus DEM', 'https://registry.opendata.aws/copernicus-dem/'],
      t(
        'Haritadaki arazi. Deniz tabanı NOAA ETOPO 2022, arazi örtüsü Natural Earth II. © DLR e.V. 2010-2014 ve © Airbus Defence and Space GmbH 2014-2018, COPERNICUS kapsamında Avrupa Birliği ve ESA tarafından sağlandı',
        'Terrain on the map. Sea floor NOAA ETOPO 2022, land cover Natural Earth II. © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA',
      ),
    ),
    ...(shaking.length
      ? [source(['USGS ShakeMap', sources['usgs-shakemap'].url], t('Tahmini şiddet', 'Estimated intensity'))]
      : []),
    source(
      ['GEM Global Active Faults Database', 'https://github.com/GEMScienceTools/gem-global-active-faults'],
      t(
        'Haritadaki faylar, Styron ve Pagani 2020, CC BY-SA 4.0',
        'Faults on the map, Styron and Pagani 2020, CC BY-SA 4.0',
      ),
    ),
    source(
      [t('© OpenStreetMap katkıcıları', '© OpenStreetMap contributors'), 'https://www.openstreetmap.org/copyright'],
      t('İl sınırları ve göller, Overture Maps, ODbL 1.0', 'Borders and lakes, Overture Maps, ODbL 1.0'),
    ),
  ];

  const other = language === 'en' ? 'tr' : 'en',
    note = NOTES[id]?.[language] ?? text.losses?.note,
    canonical = SITES[language].origin + pagePath(quake, language),
    cover = `${SITES[language].origin}${t('cover.jpg', 'cover-en.jpg')}`,
    pageTitle = `${title}${names.length ? ` (${names[0].split(' ')[0]})` : ''}: ${t('büyüklük, can kaybı, harita', 'magnitude, deaths, map')}`;

  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<title>${escape(pageTitle)}</title>
<meta name="description" content="${escape(description)}">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#000000">
<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="tr" href="${SITES.tr.origin}${pagePath(quake, 'tr')}">
<link rel="alternate" hreflang="en" href="${SITES.en.origin}${pagePath(quake, 'en')}">
<link rel="alternate" hreflang="x-default" href="${SITES.en.origin}${pagePath(quake, 'en')}">
<link rel="icon" type="image/svg+xml" href="../../icon.svg">
<link rel="apple-touch-icon" href="../../touch-icon.png">
<meta property="og:type" content="article">
<meta property="og:url" content="${canonical}">
<meta property="og:locale" content="${t('tr_TR', 'en_GB')}">
<meta property="og:site_name" content="${siteName}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:image" content="${cover}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400..800&display=swap">
<style>${css}</style>
</head>
<body>
<header><a ${toMap(language)}>${siteName}</a><a ${inside(other, pagePath(quake, other))} lang="${other}" hreflang="${other}">${t('English', 'Türkçe')}</a></header>
<main>
<h1>${escape(title)}</h1>
<p class="when"><time datetime="${event.date_local}${event.time_local ? `T${event.time_local}` : ''}">${text.date}${time ? `, ${time}` : ''}</time></p>
${names.length ? `<p class="names">${t('Diğer adları', 'Also known as')}: ${names.join(', ')}</p>` : ''}
<dl class="facts">${facts.map(([value, label]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
<figure>
<div class="map"><img src="../../earthquakes/${linkOf(quake)}.webp" srcset="../../earthquakes/${linkOf(quake)}-small.webp 800w, ../../earthquakes/${linkOf(quake)}.webp ${PICTURE.width}w" sizes="(max-width: 1040px) 100vw, 1000px" width="${PICTURE.width}" height="${PICTURE.height}" fetchpriority="high" alt="${escape(pictureText)}"><i style="left:${epicentreLeft};top:${epicentreTop}"></i>${placeNames(
    linkOf(quake),
  )
    .map(
      ({ name, side, left, top }) =>
        `<span class="${side}" style="left:${left.toFixed(1)}%;top:${top.toFixed(1)}%" aria-hidden="true"><b>${name}</b></span>`,
    )
    .join('')}</div>
<figcaption>${key('is-epicentre', t('Merkez üssü, yaklaşık', 'Epicentre, approximate'))}${
    quake.pointOnly ? '' : key('is-rupture', t('Bu depremde kırılan fay', 'Fault that broke in this earthquake'))
  }${key('', t('Diğer aktif faylar', 'Other active faults'))}<span>${t('Yükseklikler beş kat abartılı', 'Heights exaggerated five times')}</span></figcaption>
</figure>
<a class="open-map" ${toMap(language, linkOf(quake))}>${t('Depremi 3B haritada izle', 'Watch it on the 3D map')}</a>
<h2>${t('Ne oldu?', 'What happened')}</h2>
${text.story.map((step) => `<p>${escape(step)}</p>`).join('\n')}
${areaSection}
${shakingSection}
<h2>${t('Kaynaklar ne diyor?', 'What the sources say')}</h2>
<p>${t(
    'Kaynaklar aynı deprem için farklı sayılar verebiliyor. Koyu yazılanlar bu sitede kullandıklarımız.',
    'Sources can give different numbers for the same earthquake. The ones in bold are used on this site.',
  )}</p>
<table>${groups.join('\n')}</table>
<p class="note">${escape(note ?? '')} ${t(
    'Mw ve Ms büyüklüğü hesaplamanın iki ayrı yoludur, aynı deprem için farklı çıkabilir. Hasar sayılarını birbiriyle karşılaştırmayın: kimi kaynak binaları, kimi konut ve işyerlerini sayar.',
    'Mw and Ms are two ways to calculate a magnitude and can differ for the same earthquake. Do not compare the numbers of damage with each other: some sources count buildings, others homes and workplaces.',
  )}</p>
<h2>${t('Yakınındaki diğer yıkıcı depremler', 'Other deadly earthquakes nearby')}</h2>
<ul class="nearby">
${nearby.join('\n')}
</ul>
<h2>${t('Kaynaklar', 'Sources')}</h2>
<ul class="sources">
${[...listed, ...papers, ...mapSources].join('\n')}
</ul>
</main>
<footer><p>${t(
    'Bu sayfa olmuş bir depremi anlatır. Gelecekteki depremler ya da bir binanın güvenliği hakkında bilgi vermez. Bağımsız, açık kaynak bir projedir. Resmî bilgi için',
    'This page is about a past earthquake. It says nothing about future earthquakes or the safety of a building. It is an independent open source project. For official information see',
  )} <a href="https://www.afad.gov.tr" rel="noopener">AFAD</a>.</p></footer>
<script>if(![${Object.values(SITES)
    .map(({ origin }) => `'${new URL(origin).host}'`)
    .join()}].includes(location.host))for(const a of document.querySelectorAll('[data-here]'))a.href=a.dataset.here</script>
</body>
</html>
`;
}

/** Every page: the path of its file and its text. */
export const earthquakePages = () =>
  PAGE_IDS.flatMap((id) => {
    const quake = TURKISH_EARTHQUAKES.find((entry) => entry.id === id);
    return Object.keys(SITES).map((language) => ({
      path: `${pagePath(quake, language)}index.html`,
      html: earthquakePage(id, language),
    }));
  });
