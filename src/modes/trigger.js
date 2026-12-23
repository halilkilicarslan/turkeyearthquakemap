// Hypothetical earthquake on the nearest fault. Not a forecast.
import { $, formatNumber } from '../utils.js';
import { distanceKm, findPlace, nearestPoint, smoothLine } from '../geo.js';
import { state } from '../state.js';
import { CITIES } from '../content/cities.js';
import { faults, provinces } from '../data.js';
import { scene } from '../scene/scene.js';
import { createRupture } from '../scene/ruptures.js';
import { flyTo } from '../camera.js';
import { detailsButton, detailsPanel, setBreadcrumb, setPlayButton, updateSpeedButton } from '../ui/panel.js';
import { resetView } from './reset.js';
import { startQuake } from '../waves.js';
import { placeStation } from '../station.js';

export function showTrigger() {
  resetView();
  state.mode = 'trigger';
  $('sahne').classList.add('dokun');
  $('b-tetik').setAttribute('aria-pressed', 'true');
  setBreadcrumb(['Tetikle']);
  $('kart').innerHTML =
    '<h2 id="tm"></h2><label for="mag" class="giz">Büyüklük</label><input class="yatay" id="mag" type="range" min="5" max="7.8" step="0.1" value="7"><p>Haritaya dokun. Varsayımsaldır, tahmin değil.</p>' +
    detailsButton() +
    detailsPanel('<p id="tb"></p><p class="s" id="tf"></p>');
  $('kart').hidden = false;
  $('mag').oninput = (event) => ($('tm').textContent = 'M ' + formatNumber(+event.target.value, 1));
  triggerAt(31.9, 40.8);
  flyTo(32.6, 39.7, 8, 0.7);
  updateSpeedButton();
}

export let lastTrigger = null;

export function triggerAt(lon, lat) {
  lastTrigger = [lon, lat];
  if (state.customRuptures) {
    for (const rupture of state.customRuptures) {
      scene.remove(rupture.group);
      rupture.group.children.forEach((mesh) => {
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
    }
  }
  const magnitude = +$('mag').value,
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
  setPlayButton('Duraklat');
  {
    const nearestCity = [...CITIES]
      .map((city) => [distanceKm([city[1], city[2]], [lon, lat]), city])
      .sort((a, b) => a[0] - b[0])
      .find((entry) => entry[0] > 60)[1];
    placeStation(nearestCity[1], nearestCity[2], nearestCity[0]);
  }
  const province = findPlace(provinces, lon, lat);
  $('tm').textContent = 'M ' + formatNumber(magnitude, 1);
  $('tb').textContent =
    `${province ? province.name + ', ' : ''}kırık yaklaşık ${formatNumber(Math.round(state.quake.length))} km`;
  $('tf').textContent = nearest
    ? `En yakın fay ${nearest.fault.type || 'bilinmeyen'} atımlı${nearest.fault.slipRate ? `, yılda yaklaşık ${formatNumber(nearest.fault.slipRate, 1)} mm kayıyor` : ''}.` +
      (state.quake.length < length * 0.8
        ? ` Bu parça, bu büyüklüğün gerektirdiği ${formatNumber(Math.round(length))} km'den kısa.`
        : '')
    : 'Yakında haritalanmış fay yok, kırık temsilîdir.';
}
