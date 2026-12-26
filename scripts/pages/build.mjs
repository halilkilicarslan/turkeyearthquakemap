// A page of its own for an earthquake, in both languages. Search engines take everything after # for the same page,
// and somebody who arrives from a search finds the numbers here without loading the 3D map.
//   /deprem/1999-izmit/      Turkish
//   /earthquake/1999-izmit/  English
// /deprem/ and /earthquake/ list all of them.
// The pages are written with every build (vite-plugin.mjs) from src/content and dataset/, they are not in the repository.
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { CITIES } from '../../src/content/cities.js';
import { TURKISH_EARTHQUAKES, toEnglish } from '../../src/content/earthquakes.js';
import { ENGLISH_BUILDINGS } from '../../src/content/en/earthquakes.js';
import { EARTHQUAKE_LINKS } from '../../src/content/links.js';
import {
  DAMAGE,
  NAMES,
  NOTES,
  OTHER_NAMES,
  ROMAN,
  RUPTURE_SOURCES,
  SAID_ELSEWHERE,
  SCOPES,
  SOURCE_NAMES,
  STRENGTH,
  VALUE_NOTES,
} from './content.mjs';
import { SITES, escape, formatter, inside, layout, toMap, translate } from './layout.mjs';
import { PROVINCES, provinceListPage, provinceListPath, provincePage, provincePath } from './places.mjs';
import { documentaryPage, documentaryPath } from './documentary.mjs';
import { methodsPage, methodsPath } from './methods.mjs';
import { privacyPage, privacyPath } from './privacy.mjs';
import { PICTURE, epicentreIn, placeNames } from './map.mjs';

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const events = Object.fromEntries(readJson('dataset/events.json').map((event) => [event.site_id, event]));
const sources = readJson('scripts/data/dataset/sources.json');
const shakingMaps = readJson('src/content/intensity.json');
const ruptures = readJson('public/data/ruptures.json');

const NEARBY = 5;
const CITIES_SHOWN = 6;
const WEAKEST = 3; // intensity, below that nobody would look for the place

export const linkOf = (quake) => EARTHQUAKE_LINKS[TURKISH_EARTHQUAKES.indexOf(quake)];
export const pagePath = (quake, language) => `${SITES[language].folder}/${linkOf(quake)}/`;

export const listPath = (language) => `${SITES[language].folder}/`;
const pathsOf = (pathIn) => ({ tr: pathIn('tr'), en: pathIn('en') });
const isLoss = ({ field }) => field !== 'magnitude';
const ROOT = '../../';
const FEBRUARY_2023 = 'Türkiye, both earthquakes of 2023-02-06 together';

/** Names that more than one earthquake of a year has: their titles also give the day. */
const nameIn = (quake, language) => {
  const { shortName, name } = language === 'en' ? toEnglish(quake) : quake;
  return NAMES[quake.id] ?? (shortName || name);
};
const yearAndName = (quake) => `${quake.year} ${nameIn(quake, 'tr')}`;
const allNames = TURKISH_EARTHQUAKES.map(yearAndName);
const isRepeated = (quake) => allNames.indexOf(yearAndName(quake)) !== allNames.lastIndexOf(yearAndName(quake));

/** "1966 Varto depremi (19 Ağustos)" */
export function titleOf(quake, language) {
  const { date } = language === 'en' ? toEnglish(quake) : quake,
    title = `${quake.year} ${nameIn(quake, language)} ${translate(language)('depremi', 'earthquake')}`;
  return isRepeated(quake) ? `${title} (${date.replace(/ \d+$/, '')})` : title;
}

/** The two earthquakes of 6 February 2023 have one common count of losses, it stands with the second one. */
const lossesFrom = (quake) => (quake.hasFollowUp ? TURKISH_EARTHQUAKES.find(({ isFollowUp }) => isFollowUp) : quake);

const squareDistance = ([lon, lat], [x, y]) => ((x - lon) * Math.cos((lat * Math.PI) / 180)) ** 2 + (y - lat) ** 2;

/** Where the intensity is read: the places with deaths by province, otherwise the closest cities. */
function townsFor(quake) {
  const places = lossesFrom(quake).losses.provinces;
  if (places.length > 1) return places;
  return CITIES.toSorted(
    ([, ...a], [, ...b]) => squareDistance(quake.epicentre, a) - squareDistance(quake.epicentre, b),
  ).slice(0, CITIES_SHOWN);
}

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
      return intensity >= WEAKEST ? { name, intensity, step: Math.min(10, Math.round(intensity)) } : [];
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
  return TURKISH_EARTHQUAKES.filter((other) => other !== quake)
    .sort((a, b) => distances.get(a) - distances.get(b))
    .slice(0, NEARBY)
    .sort((a, b) => a.time - b.time);
}

export function earthquakePage(id, language) {
  const quake = TURKISH_EARTHQUAKES.find((entry) => entry.id === id),
    event = events[id],
    text = language === 'en' ? toEnglish(quake) : quake,
    t = translate(language),
    pick = ([turkish, english]) => t(turkish, english),
    number = formatter(language),
    losses = lossesFrom(quake),
    lossEvent = events[losses.id],
    isShared = lossEvent.losses_scope === FEBRUARY_2023;
  const used = new Set();
  const sourceName = (sourceId) => {
    used.add(sourceId);
    return pick(SOURCE_NAMES[sourceId].short);
  };

  const title = titleOf(quake, language),
    time = event.time_local && t(`saat ${event.time_local.replace(':', '.')}`, `${event.time_local} local time`),
    names = OTHER_NAMES[id]?.[language] ?? [],
    magnitude = number(event.magnitude, 1),
    // What the numbers of losses cover, empty if it is Türkiye.
    scope = SCOPES[lossEvent.losses_scope] ? pick(SCOPES[lossEvent.losses_scope]) : '',
    withScope = (label) => (scope ? `${label}, ${scope}` : label),
    { deaths, injured } = lossEvent;
  const description = [
    t(
      `${text.date} ${time ? `${time}, ` : ''}${magnitude} büyüklüğünde.`,
      `${text.date}${time ? `, ${time}` : ''}, magnitude ${magnitude}.`,
    ),
    isShared
      ? t(
          `Aynı günkü iki depremde ${number(deaths)} kişi hayatını kaybetti.`,
          `${number(deaths)} people lost their lives in the two earthquakes of that day.`,
        )
      : t(
          `${number(deaths)} kişi hayatını kaybetti.`,
          `${number(deaths)} ${deaths === 1 ? 'person lost their life' : 'people lost their lives'}.`,
        ),
    t('Haritası ve kaynakların verdiği sayılar.', 'Its map and the numbers that the sources give.'),
  ].join(' ');

  const facts = [
    [magnitude, t('Büyüklük', 'Magnitude') + (event.magnitude_type ? ` (${event.magnitude_type})` : '')],
    [number(deaths), withScope(t('Can kaybı', deaths === 1 ? 'Death' : 'Deaths'))],
    injured && [number(injured), withScope(t('Yaralı', 'Injured'))],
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
  const areas = lossEvent.deaths_by_area,
    areaTotal = areas.reduce((sum, area) => sum + area.deaths, 0),
    mostDeaths = Math.max(...areas.map((area) => area.deaths));
  const areaSources = [...new Set(areas.flatMap(({ source_id }) => source_id.split(';')))];
  const areaSection = areas.length
    ? `<h2>${t('İllere göre can kaybı', 'Deaths by province')}</h2>
<table><thead><tr><th scope="col">${t('İl', 'Province')}</th><th scope="col" class="number">${t('Can kaybı', 'Deaths')}</th><td class="bar"></td></tr></thead><tbody>
${areas
  .map(
    (area) =>
      `<tr><th scope="row">${area.province}</th><td class="number">${number(area.deaths)}</td><td class="bar" aria-hidden="true"><i style="width:${((area.deaths / mostDeaths) * 100).toFixed(1)}%"></i></td></tr>`,
  )
  .join('\n')}
</tbody></table>
<p class="note">${t('Kaynak', 'Source')}: ${areaSources.map(sourceName).join(', ')}. ${
        areaTotal === deaths
          ? ''
          : t(
              `İl sayıları ayrı bir dökümden geliyor. Toplamları ${number(areaTotal)}, ülke toplamı ise ${number(deaths)}.`,
              `The numbers by province come from a separate count. They add up to ${number(areaTotal)}, the national total is ${number(deaths)}.`,
            )
      }</p>`
    : '';

  const shaking = shakingAt(id, townsFor(quake)),
    { stations, reports } = shakingMaps[id];
  const observations = [
    stations && t(`${stations} istasyonun ölçümüyle`, `${stations} ${stations === 1 ? 'station' : 'stations'}`),
    reports &&
      t(
        `sahadan ${number(reports)} şiddet bilgisiyle`,
        `${number(reports)} ${reports === 1 ? 'report' : 'reports'} of the intensity on site`,
      ),
  ].filter(Boolean);
  const shakingSection =
    shaking.length > 1
      ? `<h2>${t('Nerede ne kadar sarsıldı?', 'How strongly places shook')}</h2>
<p>${t(
          'Büyüklük, depremin tamamı için tek bir sayıdır. Şiddet ise bir yerin ne kadar sarsıldığını anlatır ve her yerde farklıdır. Aşağıdaki değerler şehir merkezleri için tahmindir, ölçüm değildir.',
          'Magnitude is one number for the whole earthquake. Intensity says how strongly a place was shaken and differs from place to place. The values below are estimates for the centres of the cities, not measurements.',
        )}</p>
<table class="shaking"><thead><tr><th scope="col">${t('Yer', 'Place')}</th><th scope="col">${t('Tahmini şiddet', 'Estimated intensity')}</th></tr></thead><tbody>
${shaking
  .map(({ name, step }) => `<tr><th scope="row">${name}</th><td>${ROMAN[step]}, ${pick(STRENGTH[step])}</td></tr>`)
  .join('\n')}
</tbody></table>
<p class="note">${t('Kaynak', 'Source')}: USGS ShakeMap. ${
          observations.length
            ? t(
                `Model hesabı, ${observations.join(' ve ')} düzeltildi.`,
                `A model, corrected with ${observations.join(' and ')}.`,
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
  const values = quake === losses ? event.values : [...event.values, ...lossEvent.values.filter(isLoss)];
  const rowsOf = (field) => values.filter((value) => value.field === field);
  const valueRow = ({ field, value, magnitude_type, category, scope: counted, source_id, shown_on_site, note }) => {
    const amount = field === 'magnitude' ? `${number(value, 1)} ${magnitude_type ?? ''}`.trim() : number(value),
      details = [category && damage[category], SCOPES[counted], VALUE_NOTES[note]].filter(Boolean).map(pick);
    return `<tr${shown_on_site ? ' class="used"' : ''}><td>${source_id.split(';').map(sourceName).join(', ')}</td><td>${details.join(
      ', ',
    )}</td><td class="number">${amount}</td></tr>`;
  };
  const groups = [
    ['magnitude', t('Büyüklük', 'Magnitude')],
    ['deaths', t('Can kaybı', 'Deaths')],
    ['injured', t('Yaralı', 'Injured')],
    ['buildings', t('Hasar', 'Damage')],
  ].flatMap(([field, label]) => {
    const rows = rowsOf(field).map(valueRow).join('\n');
    return rows ? `<tbody><tr class="group"><th colspan="3" scope="colgroup">${label}</th></tr>\n${rows}</tbody>` : [];
  });

  // Only the sentences that this page does not already say in another way.
  const noteSentences = (NOTES[id]?.[language] ?? (language === 'en' ? toEnglish(losses) : losses).losses.note)
    .split(/(?<=\.)\s+(?=\p{Lu})/u)
    .filter((sentence) => !SAID_ELSEWHERE.some((said) => said.test(sentence)));
  if (new Set(rowsOf('magnitude').map((value) => value.magnitude_type)).size > 1)
    noteSentences.push(
      t(
        'Büyüklük, Mw, Ms ve mb gibi ayrı ölçeklerle hesaplanır, aynı deprem için farklı çıkabilir.',
        'A magnitude is calculated on different scales such as Mw, Ms and mb, they can differ for the same earthquake.',
      ),
    );
  if (rowsOf('buildings').length > 1)
    noteSentences.push(
      t(
        'Hasar sayılarını birbiriyle karşılaştırmayın: her kaynak farklı şeyi sayar, kimi binaları, kimi konut ve işyerlerini.',
        'Do not compare the numbers of damage with each other: every source counts something else, some buildings, others homes and workplaces.',
      ),
    );

  const nearby = nearbyOf(quake).map((other) => {
    const { date } = language === 'en' ? toEnglish(other) : other,
      size = number(events[other.id].magnitude, 1),
      count = events[other.id].deaths;
    return `<li><a ${inside(language, ROOT, pagePath(other, language))}>${escape(titleOf(other, language))}</a><small>${date}, ${t(
      `${size} büyüklüğünde`,
      `magnitude ${size}`,
    )}${count && !other.isFollowUp ? t(`, ${number(count)} can kaybı`, `, ${number(count)} ${count === 1 ? 'death' : 'deaths'}`) : ''}</small></li>`;
  });

  const source = ([name, url], what) =>
    `<li><a href="${escape(url)}" rel="noopener">${escape(name)}</a>${what ? `<small>${what}</small>` : ''}</li>`;
  const papers = (RUPTURE_SOURCES[id] ?? []).map((paper) => source(paper, t('Fayın kırılan bölümü', 'The rupture')));
  // Collected by sourceName above, in the order of the page.
  used.delete('open');
  const listed = [...used].map((sourceId) =>
    source(
      [pick(SOURCE_NAMES[sourceId].title), sources[sourceId].url],
      sourceId.startsWith('kandilli')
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
    ...(shakingSection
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

  const atDistrict = event.position_quality === 'district centre',
    place = NAMES[id] ?? text.name,
    // Where the title has only a part of the name: "Bolu ve Gerede"
    longName = place === nameIn(quake, language) ? '' : place;
  const body = `<p class="when"><time datetime="${event.date_local}${event.time_local ? `T${event.time_local}` : ''}">${text.date}${time ? `, ${time}` : ''}</time></p>
${longName ? `<p class="names">${t('Yer', 'Place')}: ${escape(longName)}</p>` : ''}
${names.length ? `<p class="names">${t('Diğer adları', 'Also known as')}: ${names.join(', ')}</p>` : ''}
<dl class="facts">${facts.map(([value, label]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
<figure>
<div class="map"><img src="../../earthquakes/${linkOf(quake)}.webp" srcset="../../earthquakes/${linkOf(quake)}-small.webp 800w, ../../earthquakes/${linkOf(quake)}.webp ${PICTURE.width}w" sizes="(max-width: 1040px) 100vw, 1000px" width="${PICTURE.width}" height="${PICTURE.height}" fetchpriority="high" alt="${escape(pictureText)}"><i style="left:${epicentreLeft};top:${epicentreTop}"></i>${placeNames(
    linkOf(quake),
    nameIn(quake, language),
    t('Merkez üssü', 'Epicentre'),
  )
    .map(
      ({ name, side, isEpicentre, left, top }) =>
        `<span class="${side}${isEpicentre ? ' at-epicentre' : ''}" style="left:${left.toFixed(1)}%;top:${top.toFixed(1)}%" aria-hidden="true"><b>${name}</b></span>`,
    )
    .join('')}</div>
<figcaption>${key(
    'is-epicentre',
    atDistrict
      ? t(
          'Merkez üssü kesin değil, ilçe merkezine konuldu',
          'Epicentre not certain, placed on the centre of the district',
        )
      : t('Merkez üssü, yaklaşık', 'Epicentre, approximate'),
  )}${
    quake.pointOnly
      ? ''
      : key(
          'is-rupture',
          quake.blind
            ? t('Yerin altında kalan kırık', 'Rupture that stayed below the ground')
            : t('Bu depremde kırılan fay', 'Fault that broke in this earthquake'),
        )
  }${key('', t('Diğer aktif faylar', 'Other active faults'))}${quake.pointOnly ? `<span>${t('Kırığın yeri bilinmiyor', 'The position of the rupture is not known')}</span>` : ''}<span>${t('Yükseklikler beş kat abartılı', 'Heights exaggerated five times')}</span></figcaption>
</figure>
<a class="open-map" ${toMap(language, ROOT, linkOf(quake))}>${t('Depremi 3B haritada izle', 'Watch it on the 3D map')}</a>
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
${noteSentences.length ? `<p class="note">${escape(noteSentences.join(' '))}</p>` : ''}
<h2>${t('Yakınındaki diğer yıkıcı depremler', 'Other deadly earthquakes nearby')}</h2>
<ul class="nearby">
${nearby.join('\n')}
</ul>
<h2>${t('Kaynaklar', 'Sources')}</h2>
<ul class="sources">
${[...listed, ...papers, ...mapSources].join('\n')}
</ul>`;

  return layout({
    language,
    paths: pathsOf((code) => pagePath(quake, code)),
    title: `${title}${names.length ? ` (${names[0].split(' ')[0]})` : ''}: ${t('büyüklük, can kaybı, harita', 'magnitude, deaths, map')}`,
    heading: title,
    description,
    body,
    picture: { file: `earthquakes/${linkOf(quake)}-share.jpg`, alt: pictureText },
    parents: [[t('Deprem listesi', 'List of earthquakes'), SITES[language].origin + listPath(language)]],
    article: {
      about: {
        '@type': 'Place',
        name: atDistrict
          ? t('İlçe merkezi, merkez üssü kesin değil', 'Centre of the district, epicentre not certain')
          : t('Merkez üssü, yaklaşık', 'Epicentre, approximate'),
        geo: { '@type': 'GeoCoordinates', latitude: quake.epicentre[1], longitude: quake.epicentre[0] },
      },
    },
    footer: `<p><a ${inside(language, ROOT, listPath(language))}>${t("1900'den bugüne bütün depremler", 'All earthquakes since 1900')}</a></p>`,
  });
}

/** The list of all earthquakes by decade, the latest first. */
export function listPage(language) {
  const t = translate(language),
    number = formatter(language),
    root = '../',
    count = TURKISH_EARTHQUAKES.length,
    decades = Map.groupBy(TURKISH_EARTHQUAKES.toReversed(), ({ year }) => Math.floor(year / 10) * 10);
  const row = (quake) => {
    const event = events[quake.id],
      { date } = language === 'en' ? toEnglish(quake) : quake;
    return `<tr><th scope="row"><a ${inside(language, root, pagePath(quake, language))}>${escape(
      nameIn(quake, language),
    )}</a><small>${date}</small></th><td class="number">${number(event.magnitude, 1)}</td><td class="number">${
      quake.hasFollowUp ? '*' : number(event.deaths)
    }</td></tr>`;
  };
  const heading = t(
    `1900'den bugüne Türkiye'de can kaybı olan ${count} deprem`,
    `${count} deadly earthquakes in Türkiye since 1900`,
  );
  return layout({
    language,
    paths: pathsOf(listPath),
    title: heading,
    heading,
    description: t(
      `Türkiye'de 1900'den bugüne can kaybı olan ${count} depremin listesi: tarih, büyüklük ve can kaybı. Her birinin haritası, hasarı ve kaynakları kendi sayfasında.`,
      `The ${count} deadly earthquakes in Türkiye since 1900 with date, magnitude and deaths. Each has a page with its map, damage and sources.`,
    ),
    body: `<p class="when">${t(
      'Her depremin sayfasında haritası, hasarı ve kaynakların verdiği sayılar var.',
      'The page of each earthquake has its map, the damage and the numbers that the sources give.',
    )}</p>
<a class="open-map" ${toMap(language, root)}>${t('3B haritayı aç', 'Open the 3D map')}</a>
${[...decades]
  .map(
    ([decade, quakes]) => `<h2>${decade}-${decade + 9}</h2>
<table class="list"><thead><tr><th scope="col">${t('Deprem', 'Earthquake')}</th><th scope="col" class="number">${t('Büyüklük', 'Magnitude')}</th><th scope="col" class="number">${t('Can kaybı', 'Deaths')}</th></tr></thead><tbody>
${quakes.map(row).join('\n')}
</tbody></table>${
      quakes.some(({ hasFollowUp }) => hasFollowUp)
        ? `<p class="note">${t(
            "* 6 Şubat 2023'teki iki depremin can kaybı birlikte sayıldı, Elbistan satırında yazıyor.",
            '* The deaths of the two earthquakes of 6 February 2023 were counted together, they are in the row of Elbistan.',
          )}</p>`
        : ''
    }`,
  )
  .join('\n')}
<p class="note">${t(
      "Hangi depremler var: Kandilli Rasathanesi'nin tablosundaki can kaybı olan depremler, eksik kalan yıllar için NOAA kaydı. Hakkâri 1930 sınırın iki yanındaki kaybı, Kars 1988 yalnız Kars tarafını sayar.",
      'Which earthquakes are here: those with deaths in the table of Kandilli Observatory, and the record of NOAA for what it lacks. Hakkari 1930 counts the deaths on both sides of the border, Kars 1988 only those on the side of Kars.',
    )}</p>`,
    footer: `<p><a ${inside(language, root, provinceListPath(language))}>${t('İllere göre deprem tehlikesi', 'Seismic hazard by province')}</a></p>
<p>${t('3B haritada', 'On the 3D map')}: ${[
      ['son-depremler', t('son depremler', 'recent earthquakes')],
      ['2023-yer-hareketi', t("2023'te yer nasıl kaydı", 'how the ground moved in 2023')],
      ['uydu-antakya', t('uydu görüntüleri', 'satellite images')],
      ['arazi-istanbul', t('fayın şekillendirdiği yerler', 'land shaped by faults')],
      ['derinlik', t('depremlerin derinliği', 'depth of the earthquakes')],
    ]
      .map(([link, text]) => `<a ${toMap(language, root, link)}>${text}</a>`)
      .join(', ')}</p>`,
  });
}

/** Every page: the path of its file and its text. */
export const earthquakePages = () =>
  Object.keys(SITES).flatMap((language) => [
    { path: `${listPath(language)}index.html`, html: listPage(language) },
    { path: `${documentaryPath(language)}index.html`, html: documentaryPage(language) },
    { path: `${methodsPath(language)}index.html`, html: methodsPage(language) },
    { path: `${privacyPath(language)}index.html`, html: privacyPage(language) },
    ...TURKISH_EARTHQUAKES.map((quake) => ({
      path: `${pagePath(quake, language)}index.html`,
      html: earthquakePage(quake.id, language),
    })),
    { path: `${provinceListPath(language)}index.html`, html: provinceListPage(language) },
    ...PROVINCES.map((name) => ({
      path: `${provincePath(name, language)}index.html`,
      html: provincePage(name, language, { titleOf, pagePath }),
    })),
  ]);
