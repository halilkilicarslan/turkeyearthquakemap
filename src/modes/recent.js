// The earthquakes of the last seven days, read live. The rest of the map does not need them.
import { placeName, t } from '../language.js';
import { $, escapeHtml, formatNumber, isPhone } from '../utils.js';
import { distanceToOutline, findPlace } from '../geo.js';
import { state } from '../state.js';
import { districts, districtsReady, provinces } from '../data.js';
import { RECENT_DAYS, RECENT_MAGNITUDE, REFRESH_MS, fetchRecent, isNew } from '../recent-feed.js';
import { recentPosition, recentUniforms, setRecentPoints } from '../scene/recent.js';
import { flyTo } from '../camera.js';
import { detailsButton, detailsPanel, setBreadcrumb, setPlayButton, shareButton } from '../ui/panel.js';
import { resetView } from './reset.js';
import { canShare } from '../address.js';

export const RECENT_LINK = 'son-depremler';

export const RECENT_TITLE = t('Son depremler', 'Recent earthquakes');

const LIST_LENGTH = 5;

/** The seven days, newest first, each with its place and its position in the scene. */
let allQuakes = [];

/** Those that the map shows, after the choice of period and magnitude. */
export let recentQuakes = [];

let onlyNew = true;

const MAGNITUDES = [RECENT_MAGNITUDE, 3, 4, 5];

let smallest = RECENT_MAGNITUDE;

export let selectedRecent = null;

let updated = 0;

let failed = false;

let request = null;

const timeFormat = (options) =>
  new Intl.DateTimeFormat(t('tr-TR', 'en-GB'), { timeZone: 'Europe/Istanbul', ...options });

const clock = timeFormat({ hour: '2-digit', minute: '2-digit' });

const day = timeFormat({ day: 'numeric', month: 'short' });

const dayAndClock = timeFormat({ day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/** The clock alone would be read as today. */
const shortTime = ({ time }) => (isNew({ time }, Date.now()) ? clock : day).format(time);

const magnitudeText = ({ magnitude }) => `M ${formatNumber(magnitude, 1)}`;

/** The district below the epicentre, otherwise the nearest one and how far away it is. */
function describePlace({ lon, lat }) {
  const places = districts.length ? districts : provinces,
    name = (place) => (place.province ? `${placeName(place.name)}, ${place.province}` : place.name),
    inside = findPlace(places, lon, lat);
  if (inside) return name(inside);
  let nearest = null,
    shortest = Infinity;
  for (const place of places) {
    const distance = distanceToOutline(place, lon, lat);
    if (distance < shortest) {
      shortest = distance;
      nearest = place;
    }
  }
  const km = formatNumber(Math.max(1, Math.round(shortest)));
  return t(`${name(nearest)} (${km} km uzağında)`, `${km} km from ${name(nearest)}`);
}

/** One line for the card and for the hint next to the pointer. */
export const recentText = (quake) =>
  `${magnitudeText(quake)}, ${quake.place}, ${dayAndClock.format(quake.time)}` +
  (Number.isFinite(quake.depth)
    ? t(`, ${formatNumber(quake.depth)} km derinde`, `, ${formatNumber(quake.depth)} km deep`)
    : '');

const OFFICIAL = t(
  'Resmî bilgi için <a href="https://deprem.afad.gov.tr/last-earthquakes.html" target="_blank" rel="noopener">AFAD</a>.',
  'For official information see <a href="https://deprem.afad.gov.tr/last-earthquakes.html" target="_blank" rel="noopener">AFAD</a>.',
);

const listOf = (quakes, withTime = false) =>
  `<div class="list recent-list">${quakes
    .map(
      (quake) =>
        `<button data-recent="${escapeHtml(quake.id)}" aria-pressed="${quake === selectedRecent}"><span>${escapeHtml(quake.place)}</span><b>${withTime ? `${shortTime(quake)} · ` : ''}${magnitudeText(quake)}</b></button>`,
    )
    .join('')}</div>`;

const retryButton = () =>
  `<div class="card-actions"><button class="link-button" data-retry><span>${t('Yeniden dene', 'Try again')}</span></button></div>`;

function cardText() {
  if (!updated)
    return failed
      ? `<p role="status">${t('Son depremler şu an alınamıyor. Haritanın geri kalanı çalışıyor.', 'The recent earthquakes are not available right now. The rest of the map works.')}</p>${retryButton()}<p class="note">${OFFICIAL}</p>`
      : `<p role="status">${t('Son depremler yükleniyor', 'Loading the recent earthquakes')}</p>`;
  const strongest = recentQuakes.toSorted((a, b) => b.magnitude - a.magnitude).slice(0, LIST_LENGTH),
    count = formatNumber(recentQuakes.length),
    magnitude = formatNumber(smallest),
    turkishPeriod = onlyNew ? '24 saatte' : `${RECENT_DAYS} günde`,
    englishPeriod = onlyNew ? '24 hours' : `${RECENT_DAYS} days`;
  return (
    `<p data-message aria-live="polite">${
      recentQuakes.length
        ? t(
            `Son ${turkishPeriod} ${magnitude} ve üzeri ${count} deprem.`,
            `Earthquakes of magnitude ${magnitude} or more in the last ${englishPeriod}: ${count}.`,
          )
        : t(
            `Son ${turkishPeriod} ${magnitude} ve üzeri deprem yok.`,
            `No earthquakes of magnitude ${magnitude} or more in the last ${englishPeriod}.`,
          )
    }</p>` +
    (onlyNew
      ? ''
      : `<p class="recent-key"><span class="new">${t('Son 24 saat', 'Last 24 hours')}</span><span>${t('Daha eski', 'Older')}</span></p>`) +
    `<p id="recent-selected" aria-live="polite">${selectedRecent ? escapeHtml(recentText(selectedRecent)) : ''}</p>` +
    (failed
      ? `<p class="note" role="status">${t(`Yenilenemedi, liste ${clock.format(updated)} itibarıyla.`, `Could not refresh, the list is from ${clock.format(updated)}.`)}</p>${retryButton()}`
      : '') +
    (recentQuakes.length
      ? `<h3>${t('En büyükleri', 'The largest')}</h3>${listOf(strongest)}` +
        `<h3>${t('En yenileri', 'The latest')}</h3>${listOf(recentQuakes.slice(0, LIST_LENGTH), true)}`
      : '') +
    detailsButton() +
    detailsPanel(
      `<p class="note">${t(
        `Kaynak: <a href="https://www.seismicportal.eu" target="_blank" rel="noopener">EMSC</a>, CC BY 4.0. Güncelleme ${clock.format(updated)}, saatler Türkiye saatidir. İlk değerler sonradan değişebilir, AFAD'ınkinden biraz farklı olabilir. Bu bir uyarı sistemi değildir.`,
        `Source: <a href="https://www.seismicportal.eu" target="_blank" rel="noopener">EMSC</a>, CC BY 4.0. Updated ${clock.format(updated)}, all times are in Türkiye time. First values can change later and differ slightly from those of AFAD. This is not a warning system.`,
      )} ${OFFICIAL}</p>`,
    )
  );
}

const choice = (label, name, options, chosen) =>
  `<div class="period" role="group" aria-label="${label}">${options
    .map(
      ([value, text, spoken = text]) =>
        `<button data-${name}="${value}" aria-label="${spoken}" aria-pressed="${value === chosen}">${text}</button>`,
    )
    .join('')}</div>`;

const filters = () =>
  `<div class="recent-filters">${choice(
    t('Dönem', 'Period'),
    'period',
    [
      ['day', t('24 saat', '24 hours')],
      ['week', t('7 gün', '7 days')],
    ],
    onlyNew ? 'day' : 'week',
  )}<div class="magnitude-filter"><span aria-hidden="true">${t('Büyüklük', 'Magnitude')}</span>${choice(
    t('Büyüklük', 'Magnitude'),
    'magnitude',
    MAGNITUDES.map((value) => [value, `${value}+`, t(`Büyüklük ${value} ve üzeri`, `Magnitude ${value} or more`)]),
    smallest,
  )}</div></div>`;

function renderCard() {
  const card = $('card'),
    scroll = card.scrollTop;
  card.innerHTML =
    `<div class="card-head recent-head"><h2>${RECENT_TITLE}</h2>${canShare && updated ? shareButton(t('Son depremlerin bağlantısını paylaş', 'Share a link to the recent earthquakes')) : ''}</div>` +
    filters() +
    cardText();
  card.hidden = false;
  card.scrollTop = scroll;
}

/** Puts the chosen period and magnitudes on the map. */
function applyFilters() {
  const now = Date.now();
  recentQuakes = allQuakes.filter((quake) => quake.magnitude >= smallest && (!onlyNew || isNew(quake, now)));
  selectedRecent = recentQuakes.find((quake) => quake.id === selectedRecent?.id) ?? null;
  setRecentPoints(recentQuakes);
  for (const button of $('menu').querySelectorAll('[data-period]'))
    button.setAttribute('aria-pressed', state.mode === 'recent' && (button.dataset.period === 'day') === onlyNew);
  markSelected();
}

function markSelected() {
  recentUniforms.uSelected.value = recentQuakes.indexOf(selectedRecent);
}

/** Reads the list again. Two calls at the same time share one request. */
export function refreshRecent() {
  request ??= Promise.all([fetchRecent(), districtsReady])
    .then(([quakes]) => {
      const known = new Map(allQuakes.map((quake) => [quake.id, quake]));
      allQuakes = quakes.map((quake) => {
        const before = known.get(quake.id),
          moved = !before || before.lon !== quake.lon || before.lat !== quake.lat;
        return { ...quake, place: moved ? describePlace(quake) : before.place, position: recentPosition(quake) };
      });
      updated = Date.now();
      failed = false;
      applyFilters();
    })
    .catch((error) => {
      console.warn('Recent earthquakes:', error);
      failed = true;
    })
    .finally(() => {
      request = null;
      if (state.mode === 'recent') renderCard();
    });
  return request;
}

const refreshIfOld = () => {
  if (state.mode === 'recent' && !document.hidden && Date.now() - updated >= REFRESH_MS) refreshRecent();
};

setInterval(refreshIfOld, REFRESH_MS / 5);

document.addEventListener('visibilitychange', refreshIfOld);

export function showRecent() {
  resetView();
  state.mode = 'recent';
  selectedRecent = null;
  // A list that is too old is not shown, not even until the new one arrives.
  if (Date.now() - updated >= 2 * REFRESH_MS) {
    updated = 0;
    allQuakes = [];
  }
  applyFilters();
  failed = false;
  setBreadcrumb([RECENT_TITLE]);
  setPlayButton('');
  $('open-recent').setAttribute('aria-pressed', 'true');
  $('card').scrollTop = 0;
  renderCard();
  // The card covers the west of the country, on a phone the north.
  if (state.width < 700) flyTo(35.15, 41.2, 13.6, 0.6);
  else flyTo(isPhone ? 33 : 33.6, 38.6, 16, 0.5);
  return Date.now() - updated >= REFRESH_MS ? refreshRecent() : Promise.resolve();
}

/** Draws the new choice and keeps the focus on its button. */
function updateFilters(button) {
  applyFilters();
  renderCard();
  $('card').querySelector(button).focus({ preventScroll: true });
}

/** The buttons in the menu and in the card. Opens the view if another one is shown. */
export function choosePeriod(period) {
  onlyNew = period === 'day';
  if (state.mode === 'recent') updateFilters(`[data-period="${period}"]`);
  else showRecent();
}

export function chooseMagnitude(magnitude) {
  smallest = magnitude;
  updateFilters(`[data-magnitude="${magnitude}"]`);
}

export function selectRecent(quake, fly = true) {
  selectedRecent = quake;
  markSelected();
  $('recent-selected').textContent = recentText(quake);
  for (const button of $('card').querySelectorAll('[data-recent]'))
    button.setAttribute('aria-pressed', button.dataset.recent === quake.id);
  if (fly) flyTo(quake.lon, quake.lat + (state.width < 700 ? 0.6 : 0), 4, 0.7);
}

export const selectRecentById = (id) => {
  const quake = recentQuakes.find((candidate) => candidate.id === id);
  if (quake) selectRecent(quake);
};
