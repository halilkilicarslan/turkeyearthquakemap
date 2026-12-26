// The page of a province, in both languages.
//   /il/istanbul/        Turkish
//   /province/istanbul/  English
// /il/ and /province/ list all of them.
// The numbers are those of the province card on the map, from public/data and dataset/. None is written here by hand.
import { readFileSync } from 'node:fs';
import { TURKISH_EARTHQUAKES, toEnglish } from '../../src/content/earthquakes.js';
import { placeLink } from '../../src/content/links.js';
import { PLACE_FILES, inside as isInside, readPlaces } from '../lib/places.mjs';
import { SCOPES } from './content.mjs';
import { SITES, escape, formatter, inside, layout, toMap, translate } from './layout.mjs';
import { PICTURE, namesOn } from './map.mjs';

const FOLDERS = { tr: 'il', en: 'province' };
const ROOT = '../../';
const NEAR_KM = 30; // the same distance as the count of earthquakes on the card
const KM_PER_DEGREE = 111.32;

const [provinces, districts] = PLACE_FILES.map(readPlaces);
const events = JSON.parse(readFileSync('dataset/events.json', 'utf8'));
const ruptures = JSON.parse(readFileSync('public/data/ruptures.json', 'utf8'));
const pictures = JSON.parse(readFileSync('scripts/pages/place-pictures.json', 'utf8'));
const eventOf = Object.fromEntries(events.map((event) => [event.site_id, event]));

/** In the order of the alphabet. Each needs its picture: npm run images:provinces */
export const PROVINCES = provinces.map(({ name }) => name).sort((a, b) => a.localeCompare(b, 'tr'));

export const provinceListPath = (language) => `${FOLDERS[language]}/`;
export const provincePath = (name, language) => `${FOLDERS[language]}/${placeLink({ name })}/`;

/** Distance in km from a point to the border of a province, 0 inside it. */
function distanceTo({ outline }, [x, y]) {
  if (outline.some((ring) => isInside(ring, x, y))) return 0;
  const squeeze = Math.cos((y * Math.PI) / 180);
  let shortest = Infinity;
  for (const ring of outline)
    for (let i = 2; i < ring.length; i += 2) {
      const ax = (ring[i - 2] - x) * squeeze,
        ay = ring[i - 1] - y,
        dx = (ring[i] - x) * squeeze - ax,
        dy = ring[i + 1] - y - ay,
        along = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      shortest = Math.min(shortest, Math.hypot(ax + along * dx, ay + along * dy));
    }
  return shortest * KM_PER_DEGREE;
}

const caution = (t) =>
  `<p class="when">${t(
    'Resmî veri değildir, ESHM20 modelinden hesaplandı. Bir yerin ya da binanın güvenli olup olmadığını göstermez. Resmî tehlike haritası:',
    'Not official data, calculated from the ESHM20 model. It does not show whether a place or a building is safe. Official hazard map:',
  )} <a href="https://tdth.afad.gov.tr" rel="noopener">AFAD</a>.</p>`;

const deathsIn = (quake, { name }) => eventOf[quake.id].deaths_by_area.find((area) => area.province === name)?.deaths;

/** The deadly earthquakes that broke in or near the province, or are known to have cost lives in it. */
export const earthquakesOf = (province) =>
  TURKISH_EARTHQUAKES.filter(
    (quake) =>
      deathsIn(quake, province) !== undefined ||
      [quake.epicentre, ...(ruptures.find(({ id }) => id === quake.id)?.paths.flat() ?? [])].some(
        (point) => distanceTo(province, point) <= NEAR_KM,
      ),
  );

/** titleOf and pagePath are those of the pages of the earthquakes, build.mjs hands them over. */
export function provincePage(name, language, { titleOf, pagePath }) {
  const t = translate(language),
    number = formatter(language),
    province = provinces.find((entry) => entry.name === name),
    link = placeLink(province),
    own = districts.filter((district) => district.province === name).sort((a, b) => a.rank - b.rank),
    quakes = earthquakesOf(province).toReversed(),
    acceleration = (value) => number(value, 2),
    districtName = (district) => t(district.name, district.name.replace(/ Merkez$/, ' (centre)'));
  const day = (date) =>
    new Date(date).toLocaleDateString(t('tr-TR', 'en-GB'), {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });

  const facts = [
    [
      `${acceleration(province.hazard)} g`,
      t('Hesaplanan yer ivmesi, ortalama', 'Calculated ground acceleration, average'),
    ],
    [`${acceleration(province.highestHazard)} g`, t('En yüksek yerinde', 'At its highest place')],
    [
      `${province.rank}.`.replace('.', t('.', '')),
      t('81 il içindeki sırası, ortalamaya göre', 'Rank among the 81 provinces, by the average'),
    ],
    [
      number(province.quakeCount),
      t(
        "1990'dan beri 4 ve üzeri deprem, 30 km çevresiyle",
        'Earthquakes of magnitude 4 or more since 1990, within 30 km',
      ),
    ],
  ];
  const pictureText = t(
    `${name} ilinin üç boyutlu arazi haritası: il sınırı, ilçeler ve aktif faylar`,
    `3D terrain map of the province of ${name}: its border, its districts and the active faults`,
  );

  const quakeRow = (quake) => {
    const event = eventOf[quake.id],
      { date } = language === 'en' ? toEnglish(quake) : quake,
      here = deathsIn(quake, province),
      scope = SCOPES[event.losses_scope];
    return `<tr><th scope="row"><a ${inside(language, ROOT, pagePath(quake, language))}>${escape(
      titleOf(quake, language),
    )}</a><small>${date}${scope && !quake.isFollowUp && !quake.hasFollowUp ? `, ${t(...scope)}` : ''}</small></th><td class="number">${number(event.magnitude, 1)}</td><td class="number">${
      quake.hasFollowUp ? '*' : number(event.deaths)
    }</td><td class="number">${here === undefined ? (quake.hasFollowUp ? '*' : '–') : number(here)}</td></tr>`;
  };
  const quakeSection = `<h2>${t('Can kaybı olan depremler', 'Deadly earthquakes')}</h2>
<p>${t(
    `1900'den bugüne, merkez üssü veya kırığı ilin içinde ya da ${NEAR_KM} km yakınında olan, ya da bu ilde can kaybına yol açtığı bilinen depremler. Uzaktaki başka depremler de burada hissedilmiş olabilir.`,
    `Earthquakes since 1900 with their epicentre or rupture in the province or within ${NEAR_KM} km of it, or known to have cost lives in it. Others further away may have been felt here too.`,
  )}</p>
${
  quakes.length
    ? `<table class="list places-list"><thead><tr><th scope="col">${t('Deprem', 'Earthquake')}</th><th scope="col" class="number">${t('Büyüklük', 'Magnitude')}</th><th scope="col" class="number">${t('Can kaybı', 'Deaths')}</th><th scope="col" class="number">${t('Bu ilde', 'Here')}</th></tr></thead><tbody>
${quakes.map(quakeRow).join('\n')}
</tbody></table>
<p class="note">${t('– işareti, ile ait sayının sitede olmadığını gösterir, sıfır demek değildir.', 'A – means that the site has no number for the province, not that it was zero.')}${
        quakes.some(({ hasFollowUp }) => hasFollowUp)
          ? t(
              " * 6 Şubat 2023'teki iki depremin can kaybı birlikte sayıldı, Elbistan satırında yazıyor.",
              ' * The deaths of the two earthquakes of 6 February 2023 were counted together, they are in the row of Elbistan.',
            )
          : ''
      }</p>`
    : `<p>${t('Bu tanıma uyan deprem yok. Bu, ilde deprem olmayacağı anlamına gelmez.', 'No earthquake fits this description. It does not mean that there will be none.')}</p>`
}`;

  const mostQuakes = Math.max(1, ...province.quakesByPeriod),
    lastYear = Math.max(...provinces.map(({ strongestQuake }) => +(strongestQuake?.[1] ?? '0').slice(0, 4))),
    periods = province.quakesByPeriod.map((count, i) => [1990 + i * 5, count]).filter(([start]) => start <= lastYear);

  const source = (text, url, what) => `<li><a href="${url}" rel="noopener">${text}</a><small>${what}</small></li>`;

  return layout({
    language,
    paths: { tr: provincePath(name, 'tr'), en: provincePath(name, 'en') },
    title: t(
      `${name} deprem haritası: tehlike, ilçeler, geçmiş depremler`,
      `${name} earthquake map: hazard, districts, past earthquakes`,
    ),
    heading: t(`${name} deprem haritası`, `${name} earthquake map`),
    description: t(
      `${name} ilinin ${own.length} ilçesinde hesaplanan deprem tehlikesi, 1900'den bugüne can kaybı olan depremler ve 1990'dan beri kaydedilenler. Kaynaklarıyla.`,
      `The calculated seismic hazard in the ${own.length} districts of ${name}, its deadly earthquakes since 1900 and those recorded since 1990. With sources.`,
    ),
    picture: { file: `places/${link}-share.jpg`, alt: pictureText },
    parents: [[t('İl listesi', 'List of provinces'), SITES[language].origin + provinceListPath(language)]],
    body: `${caution(t)}
<dl class="facts">${facts.map(([value, label]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
<figure>
<div class="map"><img src="${ROOT}places/${link}.webp" srcset="${ROOT}places/${link}-small.webp 800w, ${ROOT}places/${link}.webp ${PICTURE.width}w" sizes="(max-width: 1040px) 100vw, 1000px" width="${PICTURE.width}" height="${PICTURE.height}" fetchpriority="high" alt="${escape(pictureText)}">${namesOn(
      pictures[link].map(([district, ...at]) => [districtName({ name: district }), ...at]),
    )
      .map(
        ({ name: text, side, left, top }) =>
          `<span class="${side}" style="left:${left.toFixed(1)}%;top:${top.toFixed(1)}%" aria-hidden="true"><b>${text}</b></span>`,
      )
      .join('')}</div>
<figcaption><span class="key"><i class="is-border"></i>${t('İl sınırı', 'Border of the province')}</span><span class="key"><i></i>${t('Aktif faylar', 'Active faults')}</span><span>${t('Noktalar ilçelerin ortasıdır, sığmayan adlar yazılmadı', 'The dots are the middle of the districts, names without room are left out')}</span><span>${t('Yükseklikler beş kat abartılı', 'Heights exaggerated five times')}</span></figcaption>
</figure>
<a class="open-map" ${toMap(language, ROOT, link)}>${t('İli 3B haritada aç', 'Open the province on the 3D map')}</a>
<h2>${t('Yer ivmesi ne demek?', 'What ground acceleration means')}</h2>
<p>${t(
      "Yer ivmesi, sarsıntıda yerin ne kadar sert hareket ettiğini gösterir, birimi g yer çekimi ivmesidir. Buradaki değerler 2020 Avrupa Sismik Tehlike Modeli'nin (ESHM20) kaya zemin için hesapladığı, 50 yılda yaklaşık yüzde 10 olasılıkla aşılan değerlerdir. Ne zaman deprem olacağını söylemezler.",
      'Ground acceleration says how hard the ground moves in a shock, its unit g is the acceleration of gravity. The values here are those that the 2020 European Seismic Hazard Model (ESHM20) calculates for rock, exceeded with a probability of about 10 percent in 50 years. They do not say when an earthquake will happen.',
    )}</p>
<p>${t(
      'Tehlikeyi anlatırlar, riski değil: binanın sağlamlığı, zemin ve nüfus hesapta yoktur. Bir binayı yalnız yerinde yapılan mühendislik incelemesi değerlendirebilir.',
      'They describe the hazard, not the risk: the strength of a building, the soil and the population are not part of them. Only an engineering inspection on site can assess a building.',
    )}</p>
${quakeSection}
<h2>${t('İlçelere göre hesaplanan tehlike', 'Calculated hazard by district')}</h2>
<p>${t(
      'Ortalaması yüksek olandan düşük olana. Sıra, 973 ilçe içindeki yeridir. Düşük bir değer güvenli demek değildir.',
      'From the highest average to the lowest. The rank is that among the 973 districts. A low value does not mean safe.',
    )}</p>
<table class="list places-list"><thead><tr><th scope="col">${t('İlçe', 'District')}</th><th scope="col" class="number">${t('Ortalama', 'Average')}</th><th scope="col" class="number">${t('En yüksek', 'Highest')}</th><th scope="col" class="number">${t('Sıra', 'Rank')}</th></tr></thead><tbody>
${own
  .map(
    (district) =>
      `<tr><th scope="row"><a ${toMap(language, ROOT, placeLink(district))}>${escape(districtName(district))}</a></th><td class="number">${acceleration(district.hazard)} g</td><td class="number">${acceleration(district.highestHazard)} g</td><td class="number">${number(district.rank)}</td></tr>`,
  )
  .join('\n')}
</tbody></table>
<h2>${t("1990'dan beri kaydedilen depremler", 'Earthquakes recorded since 1990')}</h2>
<p>${t(
      `İlde ve ${NEAR_KM} km çevresinde 4 ve üzeri ${number(province.quakeCount)} deprem.`,
      `${number(province.quakeCount)} earthquakes of magnitude 4 or more in the province and within ${NEAR_KM} km of it.`,
    )}${
      province.strongestQuake
        ? ` ${t(
            `En büyüğü ${number(province.strongestQuake[0], 1)}, ${day(province.strongestQuake[1])}.`,
            `The largest: ${number(province.strongestQuake[0], 1)}, ${day(province.strongestQuake[1])}.`,
          )}`
        : ''
    } ${t(
      "Büyüklükler USGS kaydından gelir, AFAD'ınkinden farklı olabilir.",
      'The magnitudes come from the record of USGS and can differ from those of AFAD.',
    )}</p>
<table><thead><tr><th scope="col">${t('Yıllar', 'Years')}</th><th scope="col" class="number">${t('Deprem', 'Earthquakes')}</th><td class="bar"></td></tr></thead><tbody>
${periods
  .map(
    ([start, count]) =>
      `<tr><th scope="row">${start}-${Math.min(start + 4, lastYear)}</th><td class="number">${number(count)}</td><td class="bar" aria-hidden="true">${count ? `<i style="width:${((count / mostQuakes) * 100).toFixed(1)}%"></i>` : ''}</td></tr>`,
  )
  .join('\n')}
</tbody></table>
<h2>${t('Kaynaklar', 'Sources')}</h2>
<ul class="sources">
${[
  source(
    'ESHM20',
    'https://doi.org/10.12686/a15',
    t('Yer ivmesi, Danciu ve diğerleri 2021, CC BY 4.0', 'Ground acceleration, Danciu et al. 2021, CC BY 4.0'),
  ),
  source(
    'USGS ComCat',
    'https://earthquake.usgs.gov/data/comcat/',
    t("1990'dan beri kaydedilen depremler", 'Earthquakes recorded since 1990'),
  ),
  source(
    t('Depremlerin kendi sayfaları', 'The pages of the earthquakes'),
    SITES[language].origin + `${SITES[language].folder}/`,
    t(
      'Büyüklük ve can kaybı, her sayının kaynağı orada yazar',
      'Magnitude and deaths, each page names the source of every number',
    ),
  ),
  source(
    'GEM Global Active Faults Database',
    'https://github.com/GEMScienceTools/gem-global-active-faults',
    t(
      'Haritadaki faylar, Styron ve Pagani 2020, CC BY-SA 4.0',
      'Faults on the map, Styron and Pagani 2020, CC BY-SA 4.0',
    ),
  ),
  source(
    t('© OpenStreetMap katkıcıları', '© OpenStreetMap contributors'),
    'https://www.openstreetmap.org/copyright',
    t('Sınırlar ve göller, Overture Maps, ODbL 1.0', 'Borders and lakes, Overture Maps, ODbL 1.0'),
  ),
  source(
    'Copernicus DEM',
    'https://registry.opendata.aws/copernicus-dem/',
    t(
      'Haritadaki arazi. Deniz tabanı NOAA ETOPO 2022, arazi örtüsü Natural Earth II. © DLR e.V. 2010-2014 ve © Airbus Defence and Space GmbH 2014-2018, COPERNICUS kapsamında Avrupa Birliği ve ESA tarafından sağlandı',
      'Terrain on the map. Sea floor NOAA ETOPO 2022, land cover Natural Earth II. © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA',
    ),
  ),
].join('\n')}
</ul>`,
    footer: `<p><a ${inside(language, ROOT, provinceListPath(language))}>${t('81 ilin listesi', 'All 81 provinces')}</a></p><p><a ${inside(language, ROOT, `${SITES[language].folder}/`)}>${t("1900'den bugüne bütün depremler", 'All earthquakes since 1900')}</a></p>`,
  });
}

/** The list of all provinces in the order of the alphabet. */
export function provinceListPage(language) {
  const t = translate(language),
    number = formatter(language),
    root = '../',
    heading = t('İllere göre deprem tehlikesi', 'Seismic hazard by province');
  const row = (name) => {
    const { hazard, highestHazard, rank } = provinces.find((province) => province.name === name);
    return `<tr><th scope="row"><a ${inside(language, root, provincePath(name, language))}>${escape(name)}</a></th><td class="number">${number(hazard, 2)} g</td><td class="number">${number(highestHazard, 2)} g</td><td class="number">${number(rank)}</td></tr>`;
  };
  return layout({
    language,
    paths: { tr: provinceListPath('tr'), en: provinceListPath('en') },
    title: t('İllere göre deprem tehlikesi: 81 ilin haritası', 'Seismic hazard by province: maps of all 81 in Türkiye'),
    heading,
    description: t(
      "Türkiye'nin 81 ilinde hesaplanan yer ivmesi ve sıralaması. Her ilin haritası, ilçeleri ve geçmiş depremleri kendi sayfasında.",
      'The calculated ground acceleration in the 81 provinces of Türkiye and their rank. Each has a page with its map, its districts and past earthquakes.',
    ),
    body: `${caution(t)}
<a class="open-map" ${toMap(language, root)}>${t('3B haritayı aç', 'Open the 3D map')}</a>
<p>${t(
      "Değerler, 2020 Avrupa Sismik Tehlike Modeli'nin (ESHM20) kaya zemin için hesapladığı, 50 yılda yaklaşık yüzde 10 olasılıkla aşılan yer ivmesidir. Sıra, 81 il içinde ortalamaya göredir. Düşük bir değer güvenli demek değildir.",
      'The values are the ground acceleration that the 2020 European Seismic Hazard Model (ESHM20) calculates for rock, exceeded with a probability of about 10 percent in 50 years. The rank is that among the 81 provinces, by the average. A low value does not mean safe.',
    )}</p>
<table class="list places-list"><thead><tr><th scope="col">${t('İl', 'Province')}</th><th scope="col" class="number">${t('Ortalama', 'Average')}</th><th scope="col" class="number">${t('En yüksek', 'Highest')}</th><th scope="col" class="number">${t('Sıra', 'Rank')}</th></tr></thead><tbody>
${PROVINCES.map(row).join('\n')}
</tbody></table>
<p class="note">${t('Kaynak', 'Source')}: <a href="https://doi.org/10.12686/a15" rel="noopener">ESHM20</a>, ${t('Danciu ve diğerleri 2021', 'Danciu et al. 2021')}, CC BY 4.0</p>`,
    footer: `<p><a ${inside(language, root, `${SITES[language].folder}/`)}>${t("1900'den bugüne bütün depremler", 'All earthquakes since 1900')}</a></p>`,
  });
}
