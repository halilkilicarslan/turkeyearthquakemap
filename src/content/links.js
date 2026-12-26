// The names in links: 1999-izmit, ankara, ankara-golbasi. Both languages use the same links.
// map-paths.js makes the address of the map from them.
import { TURKISH_EARTHQUAKES as EARTHQUAKES } from './earthquakes.js'; // in the same order

/** Plain letters, digits and hyphens: "Çaldıran" becomes "caldiran". */
const plain = (text) =>
  text
    .toLocaleLowerCase('tr')
    .replaceAll('ı', 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const yearAndName = (quake) => plain(`${quake.year} ${quake.shortName || quake.name}`);

const names = EARTHQUAKES.map(yearAndName);

/** One name per earthquake, in the order of EARTHQUAKES. The month tells apart two in the same place and year. */
export const EARTHQUAKE_LINKS = EARTHQUAKES.map((quake, i) =>
  names.indexOf(names[i]) === names.lastIndexOf(names[i]) ? names[i] : `${names[i]}-${plain(quake.date.split(' ')[1])}`,
);

/**
 * Position in EARTHQUAKES for a link, or -1.
 * 1966-varto finds the first one of that year. A link stays valid when a second earthquake with its name is added.
 */
export function findEarthquakeLink(link) {
  if (!link) return -1;
  const exact = EARTHQUAKE_LINKS.indexOf(link);
  return exact >= 0 ? exact : names.indexOf(link);
}

/**
 * The link of a province or a district. A district always comes with its province: 24 names exist more than once, and a
 * link must not change its meaning when another district gets the same name.
 */
export function placeLink({ name, province }) {
  const own = plain(name);
  if (!province) return own;
  const start = `${plain(province)}-`;
  // "Adıyaman Merkez" is adiyaman-merkez, not adiyaman-adiyaman-merkez.
  return own.startsWith(start) ? own : start + own;
}

/** The province or district for a link, or undefined. */
export const findPlaceLink = (link, places) => places.find((place) => placeLink(place) === link);

/** The province for the link of one of its districts. Works before the districts are loaded. */
export const findProvinceOfLink = (link, provinces) => findPlaceLink(link.split('-')[0], provinces);
