// Hypothetical earthquake on the nearest fault. Not a forecast.
import { $, formatNumber } from '../utils.js';
import { densify, distanceKm, findPlace, nearestPoint } from '../geo.js';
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
  $('mag').oninput = (e) => ($('tm').textContent = 'M ' + formatNumber(+e.target.value, 1));
  triggerAt(31.9, 40.8);
  flyTo(32.6, 39.7, 8, 0.7);
  updateSpeedButton();
}

export let lastTrigger = null;

export function triggerAt(b, e) {
  lastTrigger = [b, e];
  if (state.customRuptures) {
    for (const g of state.customRuptures) {
      scene.remove(g.gr);
      g.gr.children.forEach((c) => {
        c.geometry.dispose();
        c.material.dispose();
      });
    }
  }
  const m = +$('mag').value,
    U = 10 ** (-3.55 + 0.74 * m);
  let q = null,
    mn = 22;
  for (const f of faults) {
    const p = densify(f.p),
      [i, d] = nearestPoint(p, [b, e]);
    if (d < mn) {
      mn = d;
      q = { f, p, c: p[i] };
    }
  }
  state.customRuptures = [
    createRupture(
      q
        ? q.p
        : [
            [b - U / 173, e],
            [b + U / 173, e],
          ],
      q ? q.c : [b, e],
      0,
      Math.max(U / 2, 2),
    ),
  ];
  state.station = null;
  startQuake(state.customRuptures, m, 18);
  setPlayButton('Duraklat');
  {
    const c = [...CITIES]
      .map((q) => [distanceKm([q[1], q[2]], [b, e]), q])
      .sort((x, y) => x[0] - y[0])
      .find((q) => q[0] > 60)[1];
    placeStation(c[1], c[2], c[0]);
  }
  const il = findPlace(provinces, b, e);
  $('tm').textContent = 'M ' + formatNumber(m, 1);
  $('tb').textContent = `${il ? il.a + ', ' : ''}kırık yaklaşık ${formatNumber(Math.round(state.quake.uz))} km`;
  $('tf').textContent = q
    ? `En yakın fay ${q.f.t || 'bilinmeyen'} atımlı${q.f.v ? `, yılda yaklaşık ${formatNumber(q.f.v, 1)} mm kayıyor` : ''}.` +
      (state.quake.uz < U * 0.8
        ? ` Bu parça, bu büyüklüğün gerektirdiği ${formatNumber(Math.round(U))} km'den kısa.`
        : '')
    : 'Yakında haritalanmış fay yok, kırık temsilîdir.';
}
