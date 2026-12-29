// The earthquakes of the last seven days, read live. The rest of the map does not need them.
import { placeName, t } from '../language.js';
import { $, escapeHtml, formatNumber, isPhone } from '../utils.js';
import { ROOT } from '../assets.js';
import { distanceToOutline, findPlace } from '../geo.js';
import { state } from '../state.js';
import { districts, districtsReady, provinces } from '../data.js';
import { RECENT_DAYS, RECENT_MAGNITUDE, REFRESH_MS, SOURCES, fetchRecent, isNew } from '../recent-feed.js';
import { recentPosition, recentUniforms, setRecentPoints } from '../scene/recent.js';
import { flyTo } from '../camera.js';
import { detailsButton, detailsPanel, setBreadcrumb, setPlayButton, shareButton } from '../ui/panel.js';
import { resetView } from './reset.js';
import { canShare } from '../address.js';

export const RECENT_LINK = 'son-depremler';

export const RECENT_TITLE = t('Son depremler', 'Recent earthquakes');

const LIST_LENGTH = 5;

/**
 * What is known from each source. quakes: the seven days, newest first, each with its position in the scene.
 * updated: the time of the last answer, 0 without a list.
 */
const feeds = Object.fromEntries(
  Object.keys(SOURCES).map((name) => [name, { quakes: [], updated: 0, failed: false, request: null }]),
);

let source = 'emsc';

/** Those that the map shows, after the choice of period and magnitude. */
export let recentQuakes = [];

let onlyNew = true;

const MAGNITUDES = [RECENT_MAGNITUDE, 3, 4, 5];

let smallest = RECENT_MAGNITUDE;

export let selectedRecent = null;

const timeFormat = (options) =>
  new Intl.DateTimeFormat(t('tr-TR', 'en-GB'), { timeZone: 'Europe/Istanbul', ...options });

const clock = timeFormat({ hour: '2-digit', minute: '2-digit' });

const day = timeFormat({ day: 'numeric', month: 'short' });

const dayAndClock = timeFormat({ day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/** The clock alone would be read as today. */
const shortTime = ({ time }) => (isNew({ time }, Date.now()) ? clock : day).format(time);

const magnitudeText = ({ magnitude }) => `M ${formatNumber(magnitude, 1)}`;

/** The district below the epicentre, otherwise the nearest one and how far away it is. */
function findPlaceName({ lon, lat }) {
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

const UNCERTAIN = t('Kesinliği düşük', 'Low certainty');

const placeNames = new Map();

/** Looked up only for the earthquakes that are named: for hundreds at once it would stop the map for a moment. */
function placeOf(quake) {
  const key = `${quake.lon},${quake.lat}`;
  if (!placeNames.has(key)) placeNames.set(key, findPlaceName(quake));
  return placeNames.get(key);
}

/** One line for the card and for the hint next to the pointer. */
export const recentText = (quake) =>
  `${magnitudeText(quake)}, ${placeOf(quake)}, ${dayAndClock.format(quake.time)}` +
  (Number.isFinite(quake.depth)
    ? t(`, ${formatNumber(quake.depth)} km derinde`, `, ${formatNumber(quake.depth)} km deep`)
    : '') +
  (quake.uncertain ? `, ${UNCERTAIN.toLocaleLowerCase(t('tr', 'en'))}` : '');

const OFFICIAL = t(
  'Resmî bilgi için <a href="https://deprem.afad.gov.tr/last-earthquakes.html" target="_blank" rel="noopener">AFAD</a>.',
  'For official information see <a href="https://deprem.afad.gov.tr/last-earthquakes.html" target="_blank" rel="noopener">AFAD</a>.',
);

/** How each source is named and explained below the list. */
const EXPLAINED = {
  emsc: (time) =>
    t(
      `Kaynak: <a href="https://www.seismicportal.eu" target="_blank" rel="noopener">EMSC</a>, CC BY 4.0. Güncelleme ${time}, saatler Türkiye saatidir. İlk değerler sonradan değişebilir, AFAD'ınkinden biraz farklı olabilir. Bu bir uyarı sistemi değildir.`,
      `Source: <a href="https://www.seismicportal.eu" target="_blank" rel="noopener">EMSC</a>, CC BY 4.0. Updated ${time}, all times are in Türkiye time. First values can change later and differ slightly from those of AFAD. This is not a warning system.`,
    ),
  sismar: (time) =>
    t(
      `Güncelleme ${time}, saatler Türkiye saatidir. SİSMAR depremleri istasyon kayıtlarından kendiliğinden hesaplar. Küçük depremleri EMSC'den daha çok gösterir. Değerler sonradan değişebilir, bir deprem listeden çıkabilir. İçi boş noktaların kesinliği düşüktür: SİSMAR çözümü zayıf (D) saymış, yalnız ilk çözümü vermiş ya da büyüklüğü yalnız P dalgasından bulmuştur. Bu bir uyarı sistemi değildir.`,
      `Updated ${time}, all times are in Türkiye time. SİSMAR computes earthquakes automatically from the records of seismic stations. It shows more of the small ones than EMSC. Values can change later, and an earthquake can leave the list. Hollow points have a low certainty: SİSMAR grades the solution as weak (D), has only a first solution, or found the magnitude from the P wave alone. This is not a warning system.`,
    ),
};

/** Always visible: the name of SİSMAR can be taken for that of an institution. */
const sourceNote = () =>
  source === 'sismar'
    ? `<p class="note">${t(
        'Kaynak: <a href="https://berat623.github.io/Deprem/" target="_blank" rel="noopener">SİSMAR</a>, bağımsız bir proje, resmî kurum değil.',
        'Source: <a href="https://berat623.github.io/Deprem/" target="_blank" rel="noopener">SİSMAR</a>, an independent project, not an official institution.',
      )} ${OFFICIAL}</p>`
    : '';

const uncertainMark = `<i class="uncertain" role="img" aria-label="${UNCERTAIN}" title="${UNCERTAIN}"></i>`;

const listOf = (quakes, withTime = false) =>
  `<div class="list recent-list">${quakes
    .map(
      (quake) =>
        `<button data-recent="${escapeHtml(quake.id)}" aria-pressed="${quake === selectedRecent}"><span>${quake.uncertain ? uncertainMark : ''}${escapeHtml(placeOf(quake))}</span><b>${withTime ? `${shortTime(quake)} · ` : ''}${magnitudeText(quake)}</b></button>`,
    )
    .join('')}</div>`;

const retryButton = () =>
  `<div class="card-actions"><button class="link-button" data-retry><span>${t('Yeniden dene', 'Try again')}</span></button></div>`;

/** What the points on the map mean, as far as they differ. */
function pointKey() {
  const uncertain = recentQuakes.filter((quake) => quake.uncertain).length,
    parts = [
      ...(onlyNew
        ? []
        : [`<span class="new">${t('Son 24 saat', 'Last 24 hours')}</span>`, `<span>${t('Daha eski', 'Older')}</span>`]),
      ...(uncertain ? [`<span class="uncertain">${UNCERTAIN}: ${formatNumber(uncertain)}</span>`] : []),
    ];
  return parts.length ? `<p class="recent-key">${parts.join('')}</p>` : '';
}

function cardText() {
  const { updated, failed } = feeds[source];
  if (!updated)
    return failed
      ? `<p role="status">${
          source === 'emsc'
            ? t(
                'Son depremler şu an alınamıyor. Haritanın geri kalanı çalışıyor.',
                'The recent earthquakes are not available right now. The rest of the map works.',
              )
            : t(
                "SİSMAR'ın listesi şu an alınamıyor. EMSC'yi seçebilirsin.",
                'The list of SİSMAR is not available right now. You can choose EMSC.',
              )
        }</p>${retryButton()}${sourceNote() || `<p class="note">${OFFICIAL}</p>`}`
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
    pointKey() +
    `<p id="recent-selected" aria-live="polite">${selectedRecent ? escapeHtml(recentText(selectedRecent)) : ''}</p>` +
    (failed
      ? `<p class="note" role="status">${t(`Yenilenemedi, liste ${clock.format(updated)} itibarıyla.`, `Could not refresh, the list is from ${clock.format(updated)}.`)}</p>${retryButton()}`
      : '') +
    (recentQuakes.length
      ? `<h3>${t('En büyükleri', 'The largest')}</h3>${listOf(strongest)}` +
        `<h3>${t('En yenileri', 'The latest')}</h3>${listOf(recentQuakes.slice(0, LIST_LENGTH), true)}`
      : '') +
    sourceNote() +
    detailsButton() +
    detailsPanel(
      `<p class="note">${EXPLAINED[source](clock.format(updated))}${source === 'emsc' ? ` ${OFFICIAL}` : ''}</p>`,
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
  )}</div><div class="magnitude-filter"><span aria-hidden="true">${t('Kaynak', 'Source')}</span>${choice(
    t('Kaynak', 'Source'),
    'source',
    Object.entries(SOURCES).map(([key, { name }]) => [key, name]),
    source,
  )}</div></div>`;

function renderCard() {
  const card = $('card'),
    scroll = card.scrollTop;
  card.innerHTML =
    `<div class="card-head recent-head"><h2>${RECENT_TITLE}</h2>${canShare && feeds[source].updated ? shareButton(t('Son depremlerin bağlantısını paylaş', 'Share a link to the recent earthquakes')) : ''}</div>` +
    filters() +
    cardText();
  card.hidden = false;
  card.scrollTop = scroll;
}

/** Puts the chosen period and magnitudes on the map. */
function applyFilters() {
  const now = Date.now();
  recentQuakes = feeds[source].quakes.filter((quake) => quake.magnitude >= smallest && (!onlyNew || isNew(quake, now)));
  selectedRecent = recentQuakes.find((quake) => quake.id === selectedRecent?.id) ?? null;
  setRecentPoints(recentQuakes);
  for (const button of $('menu').querySelectorAll('[data-period]'))
    button.setAttribute('aria-pressed', state.mode === 'recent' && (button.dataset.period === 'day') === onlyNew);
  for (const button of $('menu').querySelectorAll('[data-source]'))
    button.setAttribute('aria-pressed', state.mode === 'recent' && button.dataset.source === source);
  markSelected();
}

function markSelected() {
  recentUniforms.uSelected.value = recentQuakes.indexOf(selectedRecent);
}

/** Reads the list of the chosen source again. Two calls at the same time share one request. */
export function refreshRecent() {
  const asked = source,
    feed = feeds[asked];
  feed.request ??= Promise.all([fetchRecent(SOURCES[asked], ROOT), districtsReady])
    .then(([quakes]) => {
      feed.quakes = quakes.map((quake) => ({ ...quake, position: recentPosition(quake) }));
      feed.updated = Date.now();
      feed.failed = false;
      if (source === asked) applyFilters();
    })
    .catch((error) => {
      console.warn('Recent earthquakes:', error);
      feed.failed = true;
    })
    .finally(() => {
      feed.request = null;
      if (state.mode === 'recent' && source === asked) renderCard();
    });
  return feed.request;
}

const refreshIfOld = () => {
  if (state.mode === 'recent' && !document.hidden && Date.now() - feeds[source].updated >= REFRESH_MS) refreshRecent();
};

setInterval(refreshIfOld, REFRESH_MS / 5);

document.addEventListener('visibilitychange', refreshIfOld);

/** A list that is too old is not shown, not even until the new one arrives. */
function dropOldList() {
  const feed = feeds[source];
  if (Date.now() - feed.updated >= 2 * REFRESH_MS) {
    feed.updated = 0;
    feed.quakes = [];
  }
  feed.failed = false;
}

const askIfOld = () => (Date.now() - feeds[source].updated >= REFRESH_MS ? refreshRecent() : Promise.resolve());

export function showRecent() {
  resetView();
  state.mode = 'recent';
  selectedRecent = null;
  dropOldList();
  applyFilters();
  setBreadcrumb([RECENT_TITLE]);
  setPlayButton('');
  $('open-recent').setAttribute('aria-pressed', 'true');
  $('card').scrollTop = 0;
  renderCard();
  // The card covers the west of the country, on a phone the north.
  if (state.width < 700) flyTo(35.15, 41.2, 13.6, 0.6);
  else flyTo(isPhone ? 33 : 33.6, 38.6, 16, 0.5);
  return askIfOld();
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

export function chooseSource(name) {
  source = name;
  if (state.mode !== 'recent') {
    showRecent();
    return;
  }
  selectedRecent = null;
  dropOldList();
  updateFilters(`[data-source="${name}"]`);
  askIfOld();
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
