// The address bar follows the open earthquake, so that a copied link opens it again.
import { t } from './language.js';
import { state } from './state.js';
import { EARTHQUAKES } from './content/earthquakes.js';
import { EARTHQUAKE_LINKS, findEarthquakeLink } from './content/links.js';
import { showOverview } from './modes/overview.js';
import { showEarthquake } from './modes/earthquake.js';

const siteTitle = document.title;

let shown = null;

const titleOf = (quake) => `${quake.year} ${quake.shortName || quake.name} ${t('depremi', 'earthquake')}`;

export const linkedEarthquake = () => findEarthquakeLink(location.hash);

/** Runs with every frame, so no mode has to know about the address. */
export function updateAddress() {
  const link = state.mode === 'earthquake' ? EARTHQUAKE_LINKS[state.selected] : '';
  if (link === shown) return;
  shown = link;
  document.title = link ? `${titleOf(EARTHQUAKES[state.selected])} · ${siteTitle}` : siteTitle;
  if (location.hash === (link && '#' + link)) return;
  try {
    // Replaced, not added: the back button leaves the map instead of walking through every earthquake.
    history.replaceState(null, '', link ? '#' + link : location.pathname + location.search);
    // A page that embeds the map can follow along.
    dispatchEvent(new HashChangeEvent('hashchange'));
  } catch (error) {
    // Browsers limit how often the address may change. The next earthquake sets it again.
  }
}

addEventListener('hashchange', () => {
  const index = linkedEarthquake();
  if (index >= 0) {
    if (state.mode !== 'earthquake' || state.selected !== index) showEarthquake(index);
  } else if (!location.hash && state.mode === 'earthquake') showOverview(false);
});

/** Inside a frame the address belongs to the page around it, a copied link would lead nowhere. */
export const canShare = self === top;

/** Resolves with a message for the visitor. The share sheet of a phone speaks for itself. */
export async function shareEarthquake() {
  const url = new URL('#' + EARTHQUAKE_LINKS[state.selected], location.href).href;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    // Closing the share sheet is not an error.
    await navigator.share({ title: titleOf(EARTHQUAKES[state.selected]), url }).catch(() => {});
    return '';
  }
  try {
    await navigator.clipboard.writeText(url);
    return t('Bağlantı kopyalandı', 'Link copied');
  } catch (error) {
    return t('Kopyalanamadı, adres çubuğundan al', 'Could not copy, take it from the address bar');
  }
}
