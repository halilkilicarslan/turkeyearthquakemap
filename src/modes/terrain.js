// Terrain tour.
import { $, escapeHtml } from '../utils.js';
import { state } from '../state.js';
import { groundY, patchAt } from '../scene/height.js';
import { loadPatch } from '../scene/patches.js';
import { flyTo } from '../camera.js';
import { setBreadcrumb, setPlayButton } from '../ui/panel.js';
import { resetView } from './reset.js';
import { TERRAIN_STOPS } from '../content/terrain-stops.js';

export let terrainStop = 0;

export async function showTerrainStop(i) {
  const o = TERRAIN_STOPS[i],
    q = patchAt(o[1], o[2]);
  if (state.mode !== 'place' || state.place) {
    resetView();
    state.mode = 'place';
  }
  terrainStop = i;
  state.terrainClose = false;
  $('b-arazi').setAttribute('aria-pressed', 'true');
  setBreadcrumb(['Arazi', () => showTerrainStop(terrainStop)], [o[0]]);
  setPlayButton('');
  $('kart').innerHTML =
    `<h2>${o[0]}</h2><p id="bolm">${escapeHtml(o[6])}</p><div class="cip" style="margin-top:14px">${TERRAIN_STOPS.map((b, j) => `<button class="lk" data-bol="${j}" aria-pressed="${j === i}"><span>${b[0]}</span></button>`).join('')}</div>`;
  $('kart').hidden = false;
  if (!q.H) $('bolm').textContent = 'Arazi yükleniyor';
  try {
    await loadPatch(q);
  } catch (e) {
    if ($('bolm')) $('bolm').textContent = 'Arazi yüklenemedi. Yeniden dene.';
    return;
  }
  if (state.mode !== 'place' || state.place || terrainStop !== i) return;
  $('bolm').textContent = o[6];
  flyTo(o[1], o[2], o[3], o[4], o[5], 2.8, groundY(o[1], o[2]) * 0.6);
}
