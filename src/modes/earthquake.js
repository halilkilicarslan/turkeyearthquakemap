// One earthquake: card, losses and terrain close-up.
import { $, clamp, escapeHtml, formatNumber, reducedMotion, smoothstep } from '../utils.js';
import { distanceKm } from '../geo.js';
import { state } from '../state.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { CITIES } from '../content/cities.js';
import { groundY, patchAt } from '../scene/height.js';
import { loadPatch } from '../scene/patches.js';
import { flyTo } from '../camera.js';
import { detailsButton, detailsPanel, setBreadcrumb, setPlayButton, updateSpeedButton } from '../ui/panel.js';
import { resetView } from './reset.js';
import { startQuake } from '../waves.js';
import { placeStation } from '../station.js';

function renderEarthquakeCard(d) {
  const k = d.k_,
    bn = ([a, n], i) =>
      `<div><span>${escapeHtml(a)}<b id="kb${i}">0</b></span><u><i id="kc${i}" style="width:0"></i></u></div>`;
  $('kart').innerHTML =
    `<h2>${escapeHtml(d.ad)}</h2><p>${escapeHtml(d.o)}, ${escapeHtml(d.m)} büyüklüğünde</p>` +
    detailsButton('', d.ar ? `<button class="lk" data-arazi><span>Araziye yaklaş</span></button>` : '') +
    (k
      ? `<div id="kay" style="visibility:hidden"><div class="dev"><strong id="ko">0</strong><span>can kaybı</span></div>${k.y ? `<div class="yar"><span id="ky">0</span> yaralı</div>` : ''}<div class="bina">${bn(k.b[0], 0)}</div></div>`
      : '') +
    detailsPanel(
      (k && k.b.length > 1
        ? `<div class="bina">${k.b
            .slice(1)
            .map((b, i) => bn(b, i + 1))
            .join('')}</div>`
        : '') +
        (k && k.i.length > 1
          ? `<h3>Can kaybı, illere göre</h3><div class="lis">${[...k.i]
              .sort((a, b) => b[3] - a[3])
              .slice(0, 5)
              .map((q) => `<div><span>${escapeHtml(q[0])}</span><b>${formatNumber(q[3])}</b></div>`)
              .join('')}</div>`
          : '') +
        `<p style="margin-top:14px">${escapeHtml(d.t)}</p>` +
        (k ? `<p class="s">${escapeHtml(k.n)} Her ışık on can.</p>` : '') +
        `<p class="s">Haritaya dokun, o noktanın sarsıntısını gör.</p>`,
    );
  $('kart').hidden = false;
  $('kart').scrollTop = 0;
}

export async function toggleTerrainClose(b) {
  const d = EARTHQUAKES[state.selected],
    i = state.selected,
    q = patchAt(d.ar[0], d.ar[1]),
    y = b.firstChild;
  if (state.terrainClose) {
    state.terrainClose = false;
    y.textContent = 'Araziye yaklaş';
    flyTo(d.c[0], d.c[1], d.c[2], 0.74, 0, 2.4);
    return;
  }
  if (!q.H) y.textContent = 'Arazi yükleniyor';
  try {
    await loadPatch(q);
  } catch (e) {
    y.textContent = 'Yüklenemedi, yeniden dene';
    return;
  }
  if (state.mode !== 'earthquake' || state.selected !== i) return;
  state.terrainClose = true;
  y.textContent = 'Uzaktan bak';
  flyTo(d.ar[0], d.ar[1], d.ar[2], d.ar[3], d.ar[4], 3.2, groundY(d.ar[0], d.ar[1]) * 0.6);
  if (state.quake && !d.es) {
    for (const g of d.g) g.uni.uE.value = -1;
    state.quake.t = -state.quake.hiz * 2.4;
    state.lossProgress = 0;
    state.aftershockDay = 0;
    state.waited = 0;
    state.playing = false;
    state.paused = false;
    if (d.art) d.art.material.uniforms.uGun.value = 0;
    if (d.isik) d.isik.material.uniforms.uL.value = 0;
    updateLosses();
  }
}

export function showEarthquake(i, hepsi = false) {
  state.terrainClose = false;
  resetView();
  state.mode = 'earthquake';
  state.selected = i;
  state.playing = hepsi;
  const d = EARTHQUAKES[i];
  EARTHQUAKES.forEach((q, j) =>
    q.g.forEach((g) => {
      g.gr.visible = true;
      if (j > i || (d.kor && j < i)) g.uni.uE.value = -1;
    }),
  );
  const by = d.es ? i - 1 : i;
  const b = $('d' + by);
  b.setAttribute('aria-current', 'true');
  $('yillar').scrollTo({
    left: b.offsetLeft - $('yillar').offsetLeft - 90,
    behavior: reducedMotion ? 'auto' : 'smooth',
  });
  setBreadcrumb([d.es || d.sonra ? '2023 depremleri' : `${d.y} ${d.kisa || d.ad}`]);
  renderEarthquakeCard(d);
  flyTo(d.c[0], d.c[1], d.c[2], 0.74, ((i % 3) - 1) * 0.2, 2.6);
  startQuake(d.g, d.mw);
  state.quake.t = -state.quake.hiz * 1.7;
  if (d.es) EARTHQUAKES[i - 1].g.forEach((g) => (g.uni.uSec.value = 1));
  d.toz.visible = true;
  {
    const c = [...CITIES]
      .map((q) => [distanceKm([q[1], q[2]], d.bas), q])
      .sort((a, b) => a[0] - b[0])
      .find((q) => (d.ist ? q[1][0] === d.ist : q[0] > 70))[1];
    placeStation(c[1], c[2], c[0]);
  }
  if (d.isik) d.isik.visible = true;
  if (d.art) {
    d.art.visible = true;
    d.art.material.uniforms.uGun.value = 0;
  }
  if (reducedMotion) {
    state.quake.t = state.quake.top;
    state.lossProgress = 1;
    state.aftershockDay = 30;
  }
  setPlayButton('Duraklat');
  updateSpeedButton();
}

export function updateLosses() {
  const k = EARTHQUAKES[state.selected].k_;
  if (!k || !$('kay')) return;
  $('kay').style.visibility = state.lossProgress > 0 ? 'visible' : 'hidden';
  const s = smoothstep(clamp(state.lossProgress));
  $('ko').textContent = formatNumber(Math.round(k.o * s));
  if ($('ky')) $('ky').textContent = formatNumber(Math.round(k.y * s));
  const mx = Math.max(...k.b.map((b) => b[1]));
  k.b.forEach(([, n], i) => {
    $('kb' + i).textContent = formatNumber(Math.round(n * s));
    $('kc' + i).style.width = (n / mx) * s * 100 + '%';
  });
}
