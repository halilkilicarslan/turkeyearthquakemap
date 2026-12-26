// The address bar follows the open earthquake, province or district, so that a copied link opens it again.
import { ROOT } from './assets.js';
import { isEnglish, placeName, t } from './language.js';
import { state } from './state.js';
import { districts, districtsReady, provinces } from './data.js';
import { EARTHQUAKES } from './content/earthquakes.js';
import { EARTHQUAKE_LINKS, findEarthquakeLink, findPlaceLink, findProvinceOfLink, placeLink } from './content/links.js';
import { isViewPath, linkIn, mapPath, otherQuery } from './content/map-paths.js';
import { SATELLITE_PLACES, findSatelliteLink, satelliteLink } from './content/satellite.js';
import { $ } from './utils.js';
import { showOverview } from './modes/overview.js';
import { showEarthquake } from './modes/earthquake.js';
import { showPlace } from './modes/place.js';
import { DISPLACEMENT_LINK, DISPLACEMENT_TITLE, showDisplacement } from './modes/displacement.js';
import { satellitePlace, satelliteTitle, showSatellite } from './modes/satellite.js';
import { RECENT_LINK, RECENT_TITLE, showRecent } from './modes/recent.js';

const siteTitle = document.querySelector('meta[property="og:site_name"]').content;

// Links of the page are relative to the address it was opened with, which the first view changes.
for (const link of document.querySelectorAll('a[href]:not([href^=http]), link[rel*=icon]'))
  link.href = String(link.href);

// On the live site each language has its own domain, named in the head of the page. The English page is served at the
// root of its domain. Previews and local copies have both languages side by side.
const inHead = (selector) => new URL(document.querySelector(`head link${selector}`).href);
const isLive = location.host === inHead('[rel=canonical]').host;
const [language, otherLanguage] = isEnglish ? ['en', 'tr'] : ['tr', 'en'];
const otherRoot = isLive ? `${inHead(`[hreflang=${otherLanguage}]`).origin}/` : ROOT;
const homeIn = (code, root) => (code === 'en' && !isLive ? `${root}en/` : root);
const home = isViewPath(location.pathname) ? homeIn(language, ROOT) : location.origin + location.pathname;

/** The address of a view in this language */
function addressOf(link) {
  const address = new URL(link ? ROOT + mapPath(link, language) : home);
  for (const [key, value] of otherQuery(location.search)) address.searchParams.append(key, value);
  return address.href;
}

let shown = null;

/** The link of a district that is still loading, and its province, which is shown until then. */
let waiting = null;

/** What the map shows: its link and a title. Both are empty for a view without a link. */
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
  $('language').href = link ? otherRoot + mapPath(link, otherLanguage) : homeIn(otherLanguage, otherRoot);
  const address = addressOf(link);
  if (location.href === address) return;
  try {
    // Replaced, not added: the back button leaves the map instead of walking through everything that was open.
    history.replaceState(null, '', address);
  } catch {
    // Browsers limit how often the address may change. The next view sets it again.
  }
}

const openPlace = (place) => {
  if (state.place !== place) showPlace(place);
};

/** Opens what the address names. False if there is no such earthquake or province. */
export function openLink() {
  const link = linkIn(location);
  waiting = null;
  if (link === RECENT_LINK) {
    if (state.mode !== 'recent') showRecent();
    return true;
  }
  if (link === DISPLACEMENT_LINK) {
    if (state.mode !== 'displacement') showDisplacement();
    return true;
  }
  const image = findSatelliteLink(link);
  if (image >= 0) {
    if (state.mode !== 'satellite' || satellitePlace !== image) showSatellite(image);
    return true;
  }
  const index = findEarthquakeLink(link);
  if (index >= 0) {
    if (state.mode !== 'earthquake' || state.selected !== index) showEarthquake(index);
    return true;
  }
  const place = findPlaceLink(link, [...provinces, ...districts]);
  if (place) {
    openPlace(place);
    return true;
  }
  // The districts load after the first view. A district that does not exist leaves its province open.
  const province = findProvinceOfLink(link, provinces);
  if (!province) return false;
  openPlace(province);
  if (!districts.length) {
    const request = (waiting = { link, province });
    districtsReady.then(() => {
      // Without the file the address stays as it is, so that loading the page again can open the district.
      if (waiting !== request || !districts.length) return;
      waiting = null;
      shown = null; // The link stays the same, the title does not.
      const district = findPlaceLink(link, districts);
      if (district && state.place === province) showPlace(district);
    });
  }
  return true;
}

/** The back button, or an old address with # typed into the open map */
function followAddress() {
  // The next frame corrects an address that names nothing or is written differently.
  shown = null;
  if (
    !openLink() &&
    !linkIn(location) &&
    (['earthquake', 'recent', 'displacement', 'satellite'].includes(state.mode) || state.place)
  )
    showOverview(false);
}
addEventListener('popstate', followAddress);
addEventListener('hashchange', followAddress);

/** Inside a frame the address belongs to the page around it, a copied link would lead nowhere. */
export const canShare = self === top;

/** Resolves with a message for the visitor. The share sheet of a phone speaks for itself. */
export async function shareView() {
  const { link, title } = current(),
    url = addressOf(link);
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
