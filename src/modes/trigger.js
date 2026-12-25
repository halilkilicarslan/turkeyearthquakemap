// Hypothetical earthquake on the nearest fault. Not a forecast.
import { englishFaultType, t } from '../language.js';
import { $, formatNumber } from '../utils.js';
import { distanceKm, findPlace, nearestPoint, smoothLine } from '../geo.js';
import { state } from '../state.js';
import { CITIES } from '../content/cities.js';
import { faults, provinces } from '../data.js';
import { createRupture, removeRuptures } from '../scene/ruptures.js';
import { flyTo } from '../camera.js';
import { detailsButton, detailsPanel, setBreadcrumb, setPlayButton, updateSpeedButton } from '../ui/panel.js';
import { resetView } from './reset.js';
import { startQuake } from '../waves.js';
import { placeStation } from '../station.js';

export function showTrigger() {
  resetView();
  state.mode = 'trigger';
  $('scene').classList.add('pick-point');
  $('open-trigger').setAttribute('aria-pressed', 'true');
  setBreadcrumb([t('Tetikle', 'Trigger')]);
  $('card').innerHTML =
    `<h2 id="trigger-magnitude"></h2><label for="magnitude-slider" class="visually-hidden">${t('Büyüklük', 'Magnitude')}</label><input class="slider" id="magnitude-slider" type="range" min="5" max="7.8" step="0.1" value="7"><p>${t('Haritaya dokun. Varsayımsaldır, tahmin değil.', 'Choose a point on the map. This is hypothetical, not a forecast.')}</p>` +
    detailsButton() +
    detailsPanel('<p id="trigger-rupture"></p><p class="note" id="trigger-fault"></p>');
  $('card').hidden = false;
  $('magnitude-slider').oninput = (event) =>
    ($('trigger-magnitude').textContent = 'M ' + formatNumber(+event.target.value, 1));
  triggerAt(31.9, 40.8);
  flyTo(32.6, 39.7, 8, 0.7);
  updateSpeedButton();
}

export let lastTrigger = null;

export function triggerAt(lon, lat) {
  lastTrigger = [lon, lat];
  if (state.customRuptures) removeRuptures(state.customRuptures);
  const magnitude = +$('magnitude-slider').value,
    length = 10 ** (-3.55 + 0.74 * magnitude);
  let nearest = null,
    shortest = 22;
  for (const fault of faults) {
    const line = smoothLine(fault.path, 2),
      [index, distance] = nearestPoint(line, [lon, lat]);
    if (distance < shortest) {
      shortest = distance;
      nearest = { fault, line, point: line[index] };
    }
  }
  state.customRuptures = [
    createRupture(
      nearest
        ? nearest.line
        : [
            [lon - length / 173, lat],
            [lon + length / 173, lat],
          ],
      nearest ? nearest.point : [lon, lat],
      0,
      Math.max(length / 2, 2),
    ),
  ];
  state.station = null;
  startQuake(state.customRuptures, magnitude, 18);
  setPlayButton('pause');
  {
    const nearestCity = [...CITIES]
      .map((city) => [distanceKm([city[1], city[2]], [lon, lat]), city])
      .sort((a, b) => a[0] - b[0])
      .find((entry) => entry[0] > 60)[1];
    placeStation(nearestCity[1], nearestCity[2], nearestCity[0]);
  }
  const province = findPlace(provinces, lon, lat);
  $('trigger-magnitude').textContent = 'M ' + formatNumber(magnitude, 1);
  $('trigger-rupture').textContent =
    `${province ? province.name + ', ' : ''}${t('kırık yaklaşık', 'rupture of about')} ${formatNumber(Math.round(state.quake.length))} km`;
  $('trigger-fault').textContent = nearest
    ? describeFault(nearest.fault, length)
    : t(
        'Yakında haritalanmış fay yok, kırık temsilîdir.',
        'No mapped fault nearby, the rupture is only an illustration.',
      );
}

function describeFault({ type, slipRate }, length) {
  const rate = slipRate && formatNumber(slipRate, 1),
    needed = state.quake.length < length * 0.8 && formatNumber(Math.round(length));
  return t(
    `En yakın fay ${type || 'bilinmeyen'} atımlı${rate ? `, yılda yaklaşık ${rate} mm kayıyor` : ''}.` +
      (needed ? ` Bu parça, bu büyüklüğün gerektirdiği ${needed} km'den kısa.` : ''),
    `The nearest fault is ${englishFaultType(type) || 'of unknown type'}${rate ? ` and slips about ${rate} mm a year` : ''}.` +
      (needed ? ` This section is shorter than the ${needed} km that such a magnitude needs.` : ''),
  );
}
