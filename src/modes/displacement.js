// How the ground moved in the two earthquakes of 6 February 2023, measured by satellites.
import { placeName, t } from '../language.js';
import { $, clamp, easeInOut, escapeHtml, formatNumber, isPhone, reducedMotion } from '../utils.js';
import { findPlace } from '../geo.js';
import { state } from '../state.js';
import { districts } from '../data.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { DISPLACEMENT_PLACES } from '../content/displacement-places.js';
import { EXAGGERATION, SMALLEST, directionIndex } from '../displacement.js';
import { camera, uniforms } from '../scene/scene.js';
import {
  arrows,
  faultTrace,
  groundPointAt,
  loadDisplacement,
  measuredAt,
  placeOnShiftedGround,
  setDisplacement,
} from '../scene/displacement.js';
import { stationMarker } from '../scene/station-marker.js';
import { flyTo } from '../camera.js';
import { detailsButton, detailsPanel, setBreadcrumb, setPlayButton, shareButton } from '../ui/panel.js';
import { resetView } from './reset.js';
import { canShare } from '../address.js';

export const DISPLACEMENT_LINK = '2023-yer-hareketi';

export const DISPLACEMENT_TITLE = t("2023'te yer nasıl kaydı", 'How the ground moved in 2023');

const SECONDS = 5;

/** 0 before the earthquakes, 1 after them */
let time = 0;

let playing = false;

let loaded = false;

let failed = false;

/** The chosen point: { lon, lat, text } */
let chosen = null;

const DIRECTIONS = t(
  ['doğuya', 'kuzeydoğuya', 'kuzeye', 'kuzeybatıya', 'batıya', 'güneybatıya', 'güneye', 'güneydoğuya'],
  ['east', 'northeast', 'north', 'northwest', 'west', 'southwest', 'south', 'southeast'],
);

const metres = (value) => `${formatNumber(value, 1)} ${t('metre', 'metres')}`;

const wayText = (movement) =>
  t(
    `${metres(movement.distance)} ${DIRECTIONS[directionIndex(movement)]}`,
    `${metres(movement.distance)} ${DIRECTIONS[directionIndex(movement)]}`,
  );

/** One sentence about a point. The numbers are those of the measurement, not of the enlarged movement. */
export function movementText(name, movement) {
  if (!movement) return `${name}: ${t('burada ölçüm yok.', 'no measurement here.')}`;
  const { distance, up, onFault } = movement,
    parts = [
      distance < SMALLEST
        ? t(
            'yarım metreden az, ölçümün hata payına yakın.',
            'less than half a metre, close to the error of the measurement.',
          )
        : t(`${wayText(movement)} kaydı.`, `moved ${wayText(movement)}.`),
    ];
  if (Math.abs(up) >= SMALLEST)
    parts.push(
      up > 0
        ? t(`${metres(up)} yükseldi.`, `It rose by ${metres(up)}.`)
        : t(`${metres(-up)} alçaldı.`, `It sank by ${metres(-up)}.`),
    );
  if (onFault)
    parts.push(
      t(
        'Fay buradan geçiyor, birkaç yüz metre ötesi ters yöne gitmiş olabilir.',
        'The fault runs through here, a few hundred metres away the ground may have moved the other way.',
      ),
    );
  return `${name}: ${parts.join(' ')}`;
}

function cardText() {
  if (!loaded)
    return failed
      ? `<p role="status">${t('Ölçümler yüklenemedi.', 'The measurements could not be loaded.')}</p><div class="card-actions"><button class="link-button" data-displacement><span>${t('Yeniden dene', 'Try again')}</span></button></div>`
      : `<p role="status">${t('Ölçümler yükleniyor', 'Loading the measurements')}</p>`;
  const exaggeration = formatNumber(EXAGGERATION);
  return (
    `<p data-message aria-live="polite">${t('6 Şubat depremlerinde fayın iki yanındaki zemin ters yönlere kaydı. Uydular bunu ölçtü.', 'In the earthquakes of 6 February the ground on the two sides of the fault moved in opposite directions. Satellites measured it.')}</p>` +
    `<div class="movement-time"><span aria-hidden="true">${t('Önce', 'Before')}</span><input class="slider" id="movement-slider" type="range" min="0" max="1" step="0.01" value="${time}" aria-label="${t('Depremlerden önce ve sonra', 'Before and after the earthquakes')}" /><span aria-hidden="true">${t('Sonra', 'After')}</span></div>` +
    `<div class="movement-scale"><u></u><div><span>${formatNumber(SMALLEST, 1)} m</span><span>${t('gerçek kayma', 'real movement')}</span><span>5 m</span></div></div>` +
    `<p id="movement-selected" aria-live="polite"></p>` +
    `<h3>${t('Bazı yerler', 'Some places')}</h3><div class="list recent-list">${DISPLACEMENT_PLACES.map(
      ([name, lon, lat], i) =>
        `<button data-movement="${i}" aria-pressed="false"><span>${escapeHtml(name)}</span><b>${wayText(measuredAt(lon, lat))}</b></button>`,
    ).join('')}</div>` +
    detailsButton() +
    detailsPanel(
      `<p class="note">${t(
        `Kayma miktarı ölçümdür, haritadaki hareket görünsün diye ${exaggeration} kat büyütüldü. Gerçekte her şey saniyeler içinde oldu. Çizgiler 10 km aralıklıdır, oklar zeminin gittiği yolu, turuncu çizgi yüzeye çıkan kırığı gösterir. Yarık ve içindeki ışık temsilîdir: zemin böyle açılmadı, esas olarak yana kaydı. İki yan birbirine göre en çok nerede kaydıysa yarık orada en geniş ve en parlaktır.`,
        `The distances are measured. The movement on the map is enlarged ${exaggeration} times so that it can be seen. In reality it took seconds. The lines are 10 km apart, the arrows show the way the ground went, the orange line where the fault broke. The crack and the light in it are an illustration: the ground did not open like this, it mainly slid sideways. The crack is widest and brightest where the two sides slid furthest past each other.`,
      )}</p>` +
        `<p class="note">${t(
          'Ocak ile Mart 2023 başı arasındaki uydu geçişleri karşılaştırıldı. Bu yüzden iki deprem ve sonraki haftaların küçük hareketleri birlikte görünür. Hata payı yaklaşık 0,3 metredir. Yarım metreden küçük kaymalar çizilmez, mavinin içindeki soluk gri lekelerde güvenilir ölçüm yok, oradaki renk ve hareket çevresinden alındı. Her değer yaklaşık 1 km genişliğinde bir alanın ortancasıdır.',
          'The satellite passes between January and early March 2023 were compared. That is why both earthquakes and the small movements of the following weeks appear together. The error is about 0.3 metres. Movements below half a metre are not drawn, and the pale grey spots inside the blue have no reliable measurement, their colour and movement come from the ground around them. Each value is the median of an area about 1 km wide.',
        )}</p>` +
        `<p class="note">${t('Kaynak', 'Source')}: <a href="https://doi.org/10.5281/zenodo.14927371" target="_blank" rel="noopener">Nergizci ${t('ve diğ.', 'et al.')} 2025</a>, Sentinel-1, CC BY 4.0. ${t('Kırık', 'Fault')}: <a href="https://doi.org/10.5066/P985I7U2" target="_blank" rel="noopener">USGS</a>.</p>`,
    )
  );
}

function renderCard() {
  $('card').innerHTML =
    `<div class="card-head movement-head"><h2>${DISPLACEMENT_TITLE}</h2>${canShare && loaded ? shareButton(t('Bu görünümün bağlantısını paylaş', 'Share a link to this view')) : ''}</div>` +
    cardText();
  $('card').hidden = false;
  if ($('movement-slider'))
    $('movement-slider').oninput = (event) => {
      playing = false;
      time = +event.target.value;
    };
  showChosen();
}

function showChosen() {
  if (!$('movement-selected')) return;
  $('movement-selected').textContent =
    chosen?.text ??
    t('Haritada bir yere dokun, ne kadar kaydığını gör.', 'Choose a point on the map to see how far it moved.');
  for (const button of $('card').querySelectorAll('[data-movement]'))
    button.setAttribute('aria-pressed', DISPLACEMENT_PLACES[button.dataset.movement][0] === chosen?.name);
}

function choose(lon, lat, name) {
  const district = findPlace(districts, lon, lat),
    label =
      name ?? (district ? `${placeName(district.name)}, ${district.province}` : t('Seçtiğin nokta', 'Your point'));
  chosen = { lon, lat, name, text: movementText(label, measuredAt(lon, lat)) };
  stationMarker.visible = true;
  showChosen();
}

/** x and z: a point of the scene. The ground there may have come from somewhere else. */
export function chooseMovementAt(x, z) {
  if (loaded) choose(...groundPointAt(x, z));
}

export function chooseMovementPlace(index) {
  const [name, lon, lat] = DISPLACEMENT_PLACES[index];
  choose(lon, lat, name);
}

export async function showDisplacement() {
  resetView();
  state.mode = 'displacement';
  // The measurements show the fault themselves, the lines of the fault map would be a few kilometres off.
  for (const quake of EARTHQUAKES) for (const rupture of quake.ruptures) rupture.uniforms.uE.value = -1;
  chosen = null;
  failed = false;
  time = 0;
  playing = false;
  setBreadcrumb([DISPLACEMENT_TITLE]);
  setPlayButton('');
  $('open-displacement').setAttribute('aria-pressed', 'true');
  $('card').scrollTop = 0;
  renderCard();
  // The card covers the west of the area, on a phone the north.
  if (state.width < 700) flyTo(37.3, 38.45, 2.9, 0.4);
  else flyTo(isPhone ? 36.7 : 36.9, 37.55, 4.1, 0.55);
  if (!loaded)
    try {
      await loadDisplacement();
      loaded = true;
    } catch (error) {
      console.warn('Ground movement:', error);
      failed = true;
    }
  if (state.mode !== 'displacement') return;
  renderCard();
  if (!loaded) return;
  if (reducedMotion) time = 1;
  else playing = true;
}

/** The round button: pause, go on, or once more from the beginning. */
export function toggleMovement() {
  if (!loaded) return;
  if (time >= 1) {
    time = 0;
    playing = true;
  } else playing = !playing;
}

/** Runs with every frame, in every mode. */
export function updateDisplacement(delta) {
  const active = state.mode === 'displacement' && loaded,
    shown = clamp(uniforms.uMoveShown.value + (active ? delta : -delta) / 0.8);
  uniforms.uMoveShown.value = shown;
  arrows.visible = faultTrace.visible = shown > 0;
  if (!active) {
    if (!shown) setDisplacement(0);
    return;
  }
  // The ground waits until the camera has arrived.
  if (playing && !state.flight) {
    time = Math.min(1, time + delta / SECONDS);
    if (time >= 1) playing = false;
  }
  setDisplacement(easeInOut(time));
  const slider = $('movement-slider');
  if (slider && +slider.value !== time) slider.value = time;
  const action = time >= 1 ? 'again' : playing ? 'pause' : 'resume';
  if ($('play-button').dataset.action !== action) setPlayButton(action);
  if (chosen) {
    placeOnShiftedGround(stationMarker.position, chosen.lon, chosen.lat);
    stationMarker.scale.setScalar(camera.position.distanceTo(stationMarker.position) * 0.055);
  }
}
