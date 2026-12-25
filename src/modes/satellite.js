// Satellite images of a place before and after the earthquakes of 6 February 2023, with a line to drag between them.
import { t } from '../language.js';
import { $, escapeHtml, reducedMotion } from '../utils.js';
import { state } from '../state.js';
import { SATELLITE_PLACES } from '../content/satellite.js';
import { groundY, patchAt } from '../scene/height.js';
import { loadPatch } from '../scene/patches.js';
import { hideLines, loadSatellite, setSplit } from '../scene/satellite.js';
import { flyTo } from '../camera.js';
import { detailsButton, detailsPanel, setBreadcrumb, setPlayButton, shareButton } from '../ui/panel.js';
import { resetView } from './reset.js';
import { canShare } from '../address.js';

const TITLE = t('Uydu görüntüleri', 'Satellite images');

$('satellite-list').innerHTML = SATELLITE_PLACES.map(
  ({ name, sight }, i) =>
    `<button data-satellite="${i}" aria-current="false"><span>${escapeHtml(name)}</span><small>${escapeHtml(sight)}</small></button>`,
).join('');

export let satellitePlace = 0;

let dateIndex = 0;

let request = 0;

const chosen = () => {
  const place = SATELLITE_PLACES[satellitePlace];
  return { place, image: place.dates[dateIndex] };
};

const dateFormat = (month) => {
  const format = new Intl.DateTimeFormat(t('tr-TR', 'en-GB'), {
    day: 'numeric',
    month,
    year: 'numeric',
    timeZone: 'UTC',
  });
  return (iso) => format.format(new Date(iso));
};

const longDate = dateFormat('long');

const shortDate = dateFormat('short');

/** The notice the licence asks for, in its own words, and the years of the two images. */
export function satelliteCredit() {
  const { image } = chosen(),
    years = [...new Set([image.before.slice(0, 4), image.date.slice(0, 4)])].join(', ');
  return `Sentinel-2. Contains modified Copernicus Sentinel data ${years}`;
}

function renderCard() {
  const { place } = chosen();
  $('card').innerHTML =
    `<div class="card-head satellite-head"><h2>${escapeHtml(place.name)}</h2>${canShare ? shareButton(t('Bu görünümün bağlantısını paylaş', 'Share a link to this view')) : ''}</div>` +
    `<p data-message aria-live="polite">${t('6 Şubat 2023 depremlerinin öncesi ve sonrası.', 'Before and after the earthquakes of 6 February 2023.')}</p>` +
    `<div class="satellite-dates" role="group" aria-label="${t('Depremden sonraki görüntünün tarihi', 'Date of the image after the earthquakes')}">${place.dates
      .map(
        ({ date }, i) =>
          `<button data-satellite-date="${i}" aria-label="${longDate(date)}" aria-pressed="${i === dateIndex}">${shortDate(date)}</button>`,
      )
      .join('')}</div>` +
    '<p id="satellite-text" aria-live="polite"></p>' +
    detailsButton() +
    detailsPanel(
      `<p class="note">${t(
        'İki görüntü aynı mevsimden seçildi ve aynı renk ayarıyla işlendi. Bir nokta 10 metredir. Kabartma 5 kat abartılıdır. Bu görüntüler hasar tespiti değildir.',
        'Both images are from the same season and were processed with the same colour settings. One dot is 10 metres. The relief is exaggerated 5 times. These images are not a damage assessment.',
      )}</p>`,
    );
  $('card').hidden = false;
}

function renderDate() {
  const { image } = chosen();
  for (const button of $('card').querySelectorAll('[data-satellite-date]'))
    button.setAttribute('aria-pressed', +button.dataset.satelliteDate === dateIndex);
  $('swipe-before').innerHTML = `${t('Önce', 'Before')}<b>${longDate(image.before)}</b>`;
  $('swipe-after').innerHTML = `${t('Sonra', 'After')}<b>${longDate(image.date)}</b>`;
}

/** Shows one of the dates of the place. The images on the map stay until the new ones are there. */
export async function chooseSatelliteDate(index) {
  dateIndex = index;
  const { place, image } = chosen(),
    current = ++request,
    text = $('satellite-text');
  for (const button of $('card').querySelectorAll('[data-satellite-date]'))
    button.setAttribute('aria-pressed', +button.dataset.satelliteDate === index);
  text.textContent = t('Görüntü yükleniyor', 'Loading the image');
  try {
    const show = await loadSatellite(place, image);
    if (state.mode !== 'satellite' || current !== request) return;
    show();
    renderDate();
    $('swipe').hidden = false;
    text.textContent = image.text;
  } catch (error) {
    if (state.mode !== 'satellite' || current !== request) return;
    console.warn('Satellite image:', error);
    text.textContent = t(
      'Görüntü yüklenemedi. Tarihe yeniden dokun.',
      'The image was not loaded. Choose the date again.',
    );
  }
}

/** index: position in SATELLITE_PLACES */
export function showSatellite(index = satellitePlace) {
  const entering = state.mode !== 'satellite';
  resetView();
  hideLines();
  state.mode = 'satellite';
  satellitePlace = (index + SATELLITE_PLACES.length) % SATELLITE_PLACES.length;
  // Opens with the first image after the cleared ground became visible, or the only one.
  const { place } = chosen(),
    [lon, lat, distance] = place.view;
  dateIndex = Math.max(
    0,
    place.dates.findIndex(({ date }) => date > '2023-03'),
  );
  document.body.classList.add('satellite');
  $('open-satellite').setAttribute('aria-pressed', 'true');
  setBreadcrumb([TITLE]);
  setPlayButton('');
  [...$('satellite-list').children].forEach((button, i) =>
    button.setAttribute('aria-current', String(i === satellitePlace)),
  );
  const button = $('satellite-list').children[satellitePlace];
  $('satellite-list').hidden = false;
  $('satellite-list').scrollTo({
    left: button.offsetLeft - $('satellite-list').offsetLeft - 90,
    behavior: reducedMotion ? 'auto' : 'smooth',
  });
  renderCard();
  $('card').scrollTop = 0;
  // The middle of the picture. Next to the card it is right of the middle of the screen.
  if (entering) $('swipe-slider').value = state.width < 700 ? 50 : 57;
  // On an upright phone the card takes the upper half, the picture moves below it.
  const narrow = state.width < 700,
    close = narrow ? distance * 0.88 : distance,
    north = narrow ? (close * 0.11 * state.height) / state.width : 0,
    fly = () => flyTo(lon, lat + north, close, 0.3, 0, 2.6, groundY(lon, lat));
  fly();
  const patch = patchAt(lon, lat);
  // The exact ground can be higher than the coarse one the flight started with.
  if (patch && !patch.heights)
    loadPatch(patch)
      .then(() => state.mode === 'satellite' && chosen().place === place && !state.touched && fly())
      .catch(() => {});
  return chooseSatelliteDate(dateIndex);
}

const THUMB = 44;

/** Runs with every frame: the line on the page and the line in the picture are at the same place. */
export function updateSwipe() {
  if (state.mode !== 'satellite') return;
  const share = $('swipe-slider').value / 100,
    x = THUMB / 2 + share * (state.width - THUMB);
  $('swipe').classList.toggle('underground', state.depthView > 0.05);
  $('swipe').style.setProperty('--split', `${x.toFixed(1)}px`);
  setSplit(x / state.width);
}

/** For the title of the page */
export const satelliteTitle = () => `${chosen().place.name}, ${t('uydu görüntüleri', 'satellite images')}`;
