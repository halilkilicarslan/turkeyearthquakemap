// The address bar follows the open earthquake, province or district, so that a copied link opens it again.
import { placeName, t } from './language.js';
import { state } from './state.js';
import { districts, districtsReady, provinces } from './data.js';
import { EARTHQUAKES } from './content/earthquakes.js';
import { EARTHQUAKE_LINKS, findEarthquakeLink, findPlaceLink, findProvinceOfLink, placeLink } from './content/links.js';
import { SATELLITE_PLACES, findSatelliteLink, satelliteLink } from './content/satellite.js';
import { showOverview } from './modes/overview.js';
import { showEarthquake } from './modes/earthquake.js';
import { showPlace } from './modes/place.js';
import { DISPLACEMENT_LINK, DISPLACEMENT_TITLE, showDisplacement } from './modes/displacement.js';
import { satellitePlace, satelliteTitle, showSatellite } from './modes/satellite.js';
import { RECENT_LINK, RECENT_TITLE, showRecent } from './modes/recent.js';

const siteTitle = document.title;

let shown = null;

/** The link of a district that is still loading, and its province, which is shown until then. */
let waiting = null;

/** What the map shows: the part of the address after # and a title. Both are empty for a view without a link. */
function current() {
  if (state.mode === 'earthquake') {
    const quake = EARTHQUAKES[state.selected];
    return {
      link: EARTHQUAKE_LINKS[state.selected],
      title: `${quake.year} ${quake.shortName || quake.name} ${t('depremi', 'earthquake')}`,
    };
  }
  if (state.mode === 'recent') return { link: RECENT_LINK, title: RECENT_TITLE };
  if (state.mode === 'displacement') return { link: DISPLACEMENT_LINK, title: DISPLACEMENT_TITLE };
  if (state.mode === 'satellite')
    return { link: satelliteLink(SATELLITE_PLACES[satellitePlace]), title: satelliteTitle() };
  const { place } = state;
  if (!place) return { link: '', title: '' };
  const { name, province } = place;
  return {
    link: waiting?.province === place ? waiting.link : placeLink(place),
    title: province && !name.endsWith(' Merkez') ? `${name}, ${province}` : placeName(name),
  };
}

/** Runs with every frame, so no mode has to know about the address. */
export function updateAddress() {
  const { link, title } = current();
  if (link === shown) return;
  shown = link;
  document.title = link ? `${title} · ${siteTitle}` : siteTitle;
  if (location.hash === (link && '#' + link)) return;
  try {
    // Replaced, not added: the back button leaves the map instead of walking through everything that was open.
    history.replaceState(null, '', link ? '#' + link : location.pathname + location.search);
    // A page that embeds the map can follow along.
    dispatchEvent(new HashChangeEvent('hashchange'));
  } catch {
    // Browsers limit how often the address may change. The next view sets it again.
  }
}

const openPlace = (place) => {
  if (state.place !== place) showPlace(place);
};

/** Opens what the address names. False if there is no such earthquake or province. */
export function openLink() {
  const { hash } = location;
  waiting = null;
  if (hash.toLowerCase() === '#' + RECENT_LINK) {
    if (state.mode !== 'recent') showRecent();
    return true;
  }
  if (hash.toLowerCase() === '#' + DISPLACEMENT_LINK) {
    if (state.mode !== 'displacement') showDisplacement();
    return true;
  }
  const image = findSatelliteLink(hash);
  if (image >= 0) {
    if (state.mode !== 'satellite' || satellitePlace !== image) showSatellite(image);
    return true;
  }
  const index = findEarthquakeLink(hash);
  if (index >= 0) {
    if (state.mode !== 'earthquake' || state.selected !== index) showEarthquake(index);
    return true;
  }
  const place = findPlaceLink(hash, [...provinces, ...districts]);
  if (place) {
    openPlace(place);
    return true;
  }
  // The districts load after the first view. A district that does not exist leaves its province open.
  const province = findProvinceOfLink(hash, provinces);
  if (!province) return false;
  openPlace(province);
  if (!districts.length) {
    const request = (waiting = { link: hash.slice(1).toLowerCase(), province });
    districtsReady.then(() => {
      // Without the file the address stays as it is, so that loading the page again can open the district.
      if (waiting !== request || !districts.length) return;
      waiting = null;
      shown = null; // The link stays the same, the title does not.
      const district = findPlaceLink(hash, districts);
      if (district && state.place === province) showPlace(district);
    });
  }
  return true;
}

addEventListener('hashchange', () => {
  // The next frame corrects an address that names nothing or is written differently.
  shown = null;
  if (
    !openLink() &&
    !location.hash &&
    (['earthquake', 'recent', 'displacement', 'satellite'].includes(state.mode) || state.place)
  )
    showOverview(false);
});

/** Inside a frame the address belongs to the page around it, a copied link would lead nowhere. */
export const canShare = self === top;

/** Resolves with a message for the visitor. The share sheet of a phone speaks for itself. */
export async function shareView() {
  const { link, title } = current(),
    url = new URL('#' + link, location.href).href;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    // Closing the share sheet is not an error.
    await navigator.share({ title, url }).catch(() => {});
    return '';
  }
  try {
    await navigator.clipboard.writeText(url);
    return t('Bağlantı kopyalandı', 'Link copied');
  } catch {
    return t('Kopyalanamadı, adres çubuğundan al', 'Could not copy, take it from the address bar');
  }
}
