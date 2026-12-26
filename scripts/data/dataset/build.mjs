// Writes the open dataset in dataset/ from the content of the site and the values of its sources.
//   npm run data:dataset
// source-values.json holds what each source says about an earthquake, copied from the source and compared by hand on
// 25 and 26 December 2026. sources.json holds the sources and their terms. Nothing is downloaded here.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { TURKISH_EARTHQUAKES } from '../../../src/content/earthquakes.js';
import { ENGLISH_BUILDINGS, ENGLISH_EARTHQUAKES } from '../../../src/content/en/earthquakes.js';
import { EARTHQUAKE_LINKS, placeLink } from '../../../src/content/links.js';

const VERSION = '0.1.0';
const MONTHS = 'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split(' ');
const FAULT_TYPES = { 'sağ yanal': 'right-lateral', 'sol yanal': 'left-lateral', normal: 'normal', ters: 'reverse' };
const DEFAULT_DEPTHS = [0, 5, 10, 33]; // km, the same list as in src/scene/catalog.js
const COMMERCIAL_LIMIT = 'attribution, commercial use only with written permission';
const FEBRUARY_2023 = 'Türkiye, both earthquakes of 2023-02-06 together';

/** The source with the same value as the site is named in this order, the others come after these. */
const PRIORITY = ['afad-tbmm-table', 'afad-golyaka-2022', 'kandilli', 'noaa'];
const priorityOf = ({ source_id }) => PRIORITY.indexOf(source_id) + 1 || Infinity;

/** What the deaths and injured of the site cover, where it is not Türkiye. */
const SITE_SCOPES = {
  '1930-05-07': 'both sides of the border',
  '1988-12-07': 'Kars side only',
  '2023b': FEBRUARY_2023,
};

/** Sources that the site names for values which none of the compared sources has. */
const NAMED_SOURCES = {
  1939: { areas: 'losses-1939-list;gecer-2021' },
  1943: { deaths: 'ladik-1943', injured: 'ladik-1943', buildings: 'ladik-1943', areas: 'ladik-1943' },
  1944: { areas: 'ozcelik-1944' },
  1957: { injured: 'abant-1957-wikipedia' },
  1992: { injured: 'jmo-1992', buildings: 'mitchell-1993' },
  '1999a': { injured: 'afad-sakarya-1999', buildings: 'imo-1999', areas: 'provinces-1999-press' },
  '1999b': { injured: 'duzce-1999-press', buildings: 'duzce-1999-press' },
  // One source for each number of buildings. 5,215 is 11,232 damaged less 6,017 uninhabitable ones.
  2011: {
    injured: 'van-2011-wikipedia',
    buildings: ['itu-van-2011', 'van-2011-wikipedia', 'van-2011-wikipedia'],
  },
  '2020a': {
    injured: 'malatya-2020-press',
    buildings: 'malatya-2020-press',
    areas: 'elazig-2020-press',
  },
  '2020b': { injured: 'izmir-2020-press', buildings: 'izmir-2020-press' },
  '2023b': {
    deaths: 'trt-2023',
    injured: 'trt-2023',
    buildings: 'buildings-2023-press',
    areas: 'provinces-2023-press',
  },
};

/** Epicentres that are not exactly those of NOAA. The site rounds some of them. */
const POSITION_SOURCES = {
  '1939-09-22': 'jmo-samos-2020',
  1992: 'noaa',
  '1999a': 'usgs-comcat',
  2011: 'noaa',
  '2020a': 'jmo-elazig-2020',
};

const NO_MAP = {
  none: 'not published',
  point: 'computed from a single point',
  centre: 'centre more than 25 km away',
  magnitude: 'different magnitude',
};

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

const isoDate = (date) => {
  const [day, month, year] = date.split(' ');
  return `${year}-${String(MONTHS.indexOf(month) + 1).padStart(2, '0')}-${day.padStart(2, '0')}`;
};

const minutesOf = (time) => +time.slice(0, 2) * 60 + +time.slice(3);

/** NOAA gives UTC, Türkiye was 2 or 3 hours ahead. One minute of rounding is allowed. */
const isLocalTimeOf = (utc, local) =>
  [120, 180].some((ahead) => {
    const difference = (minutesOf(utc) + ahead - minutesOf(local) + 1440) % 1440;
    return difference <= 1 || difference === 1439;
  });

/** All values that the sources give for one earthquake. The one that the site shows is marked. */
function valuesOf(quake, eventId, sourceValues, sources) {
  const values = [],
    named = NAMED_SOURCES[quake.id] ?? {},
    siteScope = SITE_SCOPES[quake.id] ?? 'Türkiye';
  const add = (field, value, source, more = {}) => {
    if (!value) return;
    values.push({
      event_id: eventId,
      field,
      category: '',
      value,
      magnitude_type: '',
      scope: field === 'magnitude' ? '' : siteScope,
      source_id: source,
      shown_on_site: 'no',
      check: 'compared',
      terms: source.startsWith('kandilli') ? COMMERCIAL_LIMIT : '',
      note: '',
      ...more,
    });
  };
  // A source with numbers for two areas has a list of entries.
  for (const [source, entry] of Object.entries(sourceValues).flatMap(([id, list]) =>
    [list].flat().map((e) => [id, e]),
  )) {
    const { magnitude, type = '', deaths, injured, buildings, scope, note = '', deathsNote = '' } = entry;
    // Only NOAA counts more than the site does, and says so in its scope.
    const losses = { scope: scope ?? (source === 'noaa' ? 'Türkiye' : siteScope) };
    add('magnitude', magnitude, source, { magnitude_type: type });
    add('deaths', deaths, source, { ...losses, note: deathsNote });
    add('injured', injured, source, { ...losses, note });
    add('buildings', buildings, source, {
      ...losses,
      category: source.startsWith('kandilli') ? 'damaged' : 'collapsed or heavily damaged',
    });
  }
  const show = (field, value, category = '', source = named[field]) => {
    if (!value) return;
    const [same] = values
      .filter((entry) => entry.field === field && entry.value === value)
      .sort((a, b) => (priorityOf(a) < priorityOf(b) ? -1 : 1));
    if (same) same.shown_on_site = 'yes';
    else
      add(field, value, source ?? 'open', {
        category,
        shown_on_site: 'yes',
        check: source ? 'compared' : 'open',
      });
  };
  show('magnitude', magnitudeOf(quake));
  show('deaths', quake.losses?.deaths);
  show('injured', quake.losses?.injured);
  for (const [i, [label, count]] of (quake.losses?.buildings ?? []).entries())
    show('buildings', count, ENGLISH_BUILDINGS[label].toLowerCase(), [named.buildings].flat()[i] ?? named.buildings);
  for (const { source_id } of values)
    for (const source of source_id.split(';'))
      if (source !== 'open' && !sources[source]) throw new Error(`${quake.id}: unknown source ${source}`);
  return values;
}

// The card of the second earthquake of 6 February 2023 names both, the dataset has a row for each.
const magnitudeOf = (quake) => (quake.isFollowUp ? 7.6 : +quake.magnitudeText.replace(',', '.'));

function eventOf(quake, eventId, values, { kandilli, noaa, ...others }, usgsId) {
  const shown = (field) => values.find((value) => value.field === field && value.shown_on_site === 'yes'),
    [magnitude, deaths, injured] = ['magnitude', 'deaths', 'injured'].map(shown),
    time = quake.story.join(' ').match(/[Ss]aat (\d\d)\.(\d\d)/),
    local = time ? `${time[1]}:${time[2]}` : '',
    // The note says where no epicentre was found.
    atDistrict = /Merkez üssü kesin değil/.test(quake.losses?.note ?? ''),
    [longitude, latitude] = quake.epicentre,
    atNoaa = noaa && Math.abs(noaa.longitude - longitude) < 0.002 && Math.abs(noaa.latitude - latitude) < 0.002,
    positionSource = atNoaa ? 'noaa' : POSITION_SOURCES[quake.id];
  // Where a rupture is drawn, the starting point was chosen for the map.
  const positionQuality = atDistrict
    ? 'district centre'
    : positionSource || quake.pointOnly
      ? 'epicentre'
      : 'approximate start of the rupture';
  let timeSource = '';
  if (local)
    timeSource = kandilli?.time === local ? 'kandilli' : noaa?.utc && isLocalTimeOf(noaa.utc, local) ? 'noaa' : 'open';
  const fromKandilli = [
    ['time', timeSource],
    ['magnitude', magnitude.source_id],
    ['deaths', deaths?.source_id ?? ''],
  ].filter(([, source]) => source.startsWith('kandilli'));
  return {
    event_id: eventId,
    site_id: quake.id,
    name_tr: quake.isFollowUp ? 'Elbistan' : quake.name,
    name_en: quake.isFollowUp ? 'Elbistan' : (ENGLISH_EARTHQUAKES[quake.id].name ?? quake.name),
    date_local: isoDate(quake.date),
    time_local: local,
    time_source: timeSource,
    longitude,
    latitude,
    position_quality: positionQuality,
    position_source: positionQuality === 'epicentre' ? (positionSource ?? 'open') : '',
    magnitude: magnitude.value,
    magnitude_type: magnitude.magnitude_type,
    magnitude_source: magnitude.source_id,
    deaths: deaths?.value,
    deaths_source: deaths?.source_id,
    injured: injured?.value,
    injured_source: injured?.source_id,
    losses_scope: quake.hasFollowUp
      ? 'counted with the second earthquake of this day'
      : (SITE_SCOPES[quake.id] ?? 'Türkiye'),
    rupture_length_km: quake.ruptureKm,
    max_slip_m: quake.slip,
    surface_rupture: quake.pointOnly ? '' : quake.blind ? 'no' : 'yes',
    commercial_use_needs_permission: fromKandilli.map(([field]) => field).join(';'),
    noaa_id: noaa?.id,
    usgs_event_id: usgsId,
    in_afad_table: others['afad-tbmm-table'] ? 'yes' : 'no',
    in_kandilli_table: kandilli ? 'yes' : 'no',
  };
}

const cell = (value) => {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};
const toCsv = (rows) => {
  const columns = Object.keys(rows[0]);
  return [columns, ...rows.map((row) => columns.map((column) => row[column]))]
    .map((cells) => cells.map(cell).join(',') + '\n')
    .join('');
};

/** The same row for JSON: null for unknown, true and false for yes and no. */
const YES_NO = { yes: true, no: false };
const toRecord = (row) =>
  Object.fromEntries(
    Object.entries(row).map(([column, value]) => [column, value === '' ? null : (YES_NO[value] ?? value ?? null)]),
  );
// One record per line, so that a change of one earthquake is one line in a diff.
const toJson = (records) => `[\n${records.map((record) => JSON.stringify(record)).join(',\n')}\n]\n`;

const toGeoJson = (features) =>
  `{"type":"FeatureCollection","features":[\n${features.map((feature) => JSON.stringify(feature)).join(',\n')}\n]}\n`;
const feature = (properties, type, coordinates) => ({
  type: 'Feature',
  properties,
  geometry: { type, coordinates },
});

function columnType(name, rows) {
  if (/_id$|_code$/.test(name)) return 'string';
  if (/^date_|_date$/.test(name)) return 'date';
  const values = rows.map((row) => row[name] ?? '').filter((value) => value !== '');
  if (!values.length || values.some((value) => typeof value !== 'number')) return 'string';
  return values.every(Number.isInteger) ? 'integer' : 'number';
}

/** Name → text of every file in dataset/ except the README. */
export function buildDataset() {
  const sources = readJson('scripts/data/dataset/sources.json'),
    sourceValues = readJson('scripts/data/dataset/source-values.json'),
    usgsIds = readJson('scripts/data/intensity-events.json'),
    shakingMaps = readJson('src/content/intensity.json'),
    provinces = readJson('public/data/provinces.json'),
    districts = readJson('public/data/districts.json');
  const eventIds = Object.fromEntries(TURKISH_EARTHQUAKES.map(({ id }, i) => [id, EARTHQUAKE_LINKS[i]]));

  const events = [],
    eventValues = [],
    deathsByArea = [];
  for (const quake of TURKISH_EARTHQUAKES) {
    const eventId = eventIds[quake.id];
    if (!sourceValues[quake.id]) throw new Error(`${quake.id} is missing in source-values.json`);
    const values = valuesOf(quake, eventId, sourceValues[quake.id], sources);
    eventValues.push(...values);
    events.push(eventOf(quake, eventId, values, sourceValues[quake.id], usgsIds[quake.id]));
    // One entry only means that the site gathers all lights in one place.
    if (!quake.pointOnly && quake.losses?.provinces.length > 1)
      for (const [name, , , deaths] of quake.losses.provinces)
        deathsByArea.push({
          event_id: eventId,
          province: name,
          deaths,
          source_id: NAMED_SOURCES[quake.id].areas,
          check: 'compared',
        });
  }

  const places = [...provinces, ...districts];
  const tables = {
    events: ['One row per deadly earthquake since 1900, with the values that the site shows', events],
    event_values: ['Every value that a source gives for an earthquake, also where the sources disagree', eventValues],
    deaths_by_area: ['Deaths by province, often from older counts than the total', deathsByArea],
    sources: [
      'Every source and its terms',
      Object.entries(sources).map(([id, { title, url, terms, kind }]) => ({ source_id: id, title, url, terms, kind })),
    ],
    catalogue_since_1990: [
      'Earthquakes of magnitude 3 and above',
      readFileSync('public/data/earthquakes.csv', 'utf8')
        .trim()
        .split('\n')
        .slice(1)
        .map((row) => {
          const [longitude, latitude, depth, magnitude, date] = row.split(',');
          return {
            date_utc: date,
            longitude: +longitude,
            latitude: +latitude,
            depth_km: +depth,
            depth_is_default: DEFAULT_DEPTHS.includes(+depth) ? 'yes' : 'no',
            magnitude: +magnitude,
          };
        }),
    ],
    places: [
      'Provinces and districts with their hazard, nearest fault and number of earthquakes',
      places.map((place) => ({
        place_id: placeLink(place),
        level: place.province ? 'district' : 'province',
        name: place.name,
        province: place.province ?? place.name,
        longitude: place.centre[0],
        latitude: place.centre[1],
        pga_475_mean_g: place.hazard,
        pga_475_max_g: place.highestHazard,
        hazard_rank: place.rank,
        nearest_fault_km: place.faultDistance,
        nearest_fault_type: FAULT_TYPES[place.faultType],
        m4_count_since_1990: place.quakeCount,
        strongest_magnitude: place.strongestQuake?.[0],
        strongest_date: place.strongestQuake?.[1],
      })),
    ],
    shaking_maps: [
      'Which earthquake has a shaking map, or why it has none',
      TURKISH_EARTHQUAKES.map(({ id }) => [id, shakingMaps[id]]).map(
        ([id, { missing, event, bounds = [], stations, reports }]) => ({
          event_id: eventIds[id],
          available: missing ? 'no' : 'yes',
          reason_missing: NO_MAP[missing],
          usgs_event_id: event,
          west: bounds[0],
          east: bounds[1],
          south: bounds[2],
          north: bounds[3],
          stations,
          reports,
          file: missing ? '' : `public/data/intensity/${id}.png`,
        }),
      ),
    ],
    station_records: [
      'Index of the station recordings',
      ['2020a', '2023a', '2023b'].flatMap((id) => {
        const { rate, stations } = readJson(`public/data/recordings/${id}.json`);
        return stations.map((station) => ({
          event_id: eventIds[id],
          network: station.network,
          station_code: station.code,
          station_name: station.name,
          longitude: station.lon,
          latitude: station.lat,
          peak_acceleration_g: station.peak,
          first_sample_s: station.start,
          samples_per_second: rate,
          source_id: station.network === 'TK' ? 'afad-tk-esm' : 'geofon',
          file: `public/data/recordings/${id}.json`,
        }));
      }),
    ],
  };

  const files = {
    'faults.geojson': toGeoJson(
      readJson('public/data/faults.json').map(({ type, slipRate, path }, i) =>
        feature(
          { fault_id: i + 1, fault_type: FAULT_TYPES[type], slip_rate_mm_per_year: slipRate ?? null },
          'LineString',
          path,
        ),
      ),
    ),
    // That file also has two sections that have not broken, 'marmara' and 'yedisu'. They are no earthquakes.
    'ruptures.geojson': toGeoJson(
      readJson('public/data/ruptures.json')
        .filter(({ id }) => eventIds[id])
        .map(({ id, paths }) => feature({ event_id: eventIds[id] }, 'MultiLineString', paths)),
    ),
    // Lines, not polygons: the source files do not say which ring is a hole.
    'place_outlines.geojson': toGeoJson(
      places.map((place) =>
        feature(
          { place_id: placeLink(place) },
          'MultiLineString',
          place.outline.map((ring) =>
            Array.from({ length: ring.length / 2 }, (_, i) => [ring[i * 2], ring[i * 2 + 1]]),
          ),
        ),
      ),
    ),
  };
  for (const [name, [, rows]] of Object.entries(tables)) files[`${name}.csv`] = toCsv(rows);
  // The JSON files come from the same rows. An earthquake holds everything that belongs to it.
  const [, shakingRows] = tables.shaking_maps,
    [, stationRows] = tables.station_records;
  const of = (rows, eventId) =>
    rows
      .filter((row) => row.event_id === eventId)
      .map((row) => {
        const record = toRecord(row);
        delete record.event_id; // it is in the earthquake that holds this record
        return record;
      });
  files['events.json'] = toJson(
    events.map((event) => ({
      ...toRecord(event),
      values: of(eventValues, event.event_id),
      deaths_by_area: of(deathsByArea, event.event_id),
      shaking_map: of(shakingRows, event.event_id)[0],
      station_records: of(stationRows, event.event_id),
    })),
  );
  for (const name of ['sources', 'catalogue_since_1990', 'places'])
    files[`${name}.json`] = toJson(tables[name][1].map(toRecord));
  files['datapackage.json'] =
    JSON.stringify(
      {
        name: 'turkiye-earthquake-dataset',
        title: 'Türkiye Earthquake Dataset',
        version: VERSION,
        homepage: 'https://turkeyearthquakemap.app/',
        resources: Object.entries(tables).map(([name, [description, rows]]) => ({
          name,
          path: `${name}.csv`,
          description,
          schema: { fields: Object.keys(rows[0]).map((column) => ({ name: column, type: columnType(column, rows) })) },
        })),
      },
      null,
      2,
    ) + '\n';
  return files;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = buildDataset();
  for (const [name, text] of Object.entries(files)) writeFileSync(`dataset/${name}`, text);
  console.log(`✓ ${Object.keys(files).length} files in dataset/`);
}
