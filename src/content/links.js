// The name of each earthquake in a link: #1999-izmit. Both languages use the same links.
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
 * Position in EARTHQUAKES for the part of an address after #, or -1.
 * #1966-varto finds the first one of that year. A link stays valid when a second earthquake with its name is added.
 */
export function findEarthquakeLink(hash) {
  const link = hash.replace(/^#/, '').toLowerCase();
  if (!link) return -1;
  const exact = EARTHQUAKE_LINKS.indexOf(link);
  return exact >= 0 ? exact : names.indexOf(link);
}
