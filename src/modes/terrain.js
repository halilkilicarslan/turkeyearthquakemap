// Terrain tour.
import { $, escapeHtml } from '../utils.js';
import { state } from '../state.js';
import { groundY, patchAt, tileAt } from '../scene/height.js';
import { loadPatch } from '../scene/patches.js';
import { loadTile } from '../scene/tiles.js';
import { flyTo } from '../camera.js';
import { setBreadcrumb, setPlayButton } from '../ui/panel.js';
import { resetView } from './reset.js';
import { TERRAIN_STOPS } from '../content/terrain-stops.js';

export let terrainStop = 0;

export async function showTerrainStop(index) {
  const stop = TERRAIN_STOPS[index],
    patch = patchAt(stop[1], stop[2]),
    ground = patch ?? tileAt(stop[1], stop[2]);
  if (state.mode !== 'place' || state.place) {
    resetView();
    state.mode = 'place';
  }
  terrainStop = index;
  state.terrainClose = false;
  $('b-arazi').setAttribute('aria-pressed', 'true');
  setBreadcrumb(['Arazi', () => showTerrainStop(terrainStop)], [stop[0]]);
  setPlayButton('');
  $('kart').innerHTML =
    `<h2>${stop[0]}</h2><p id="bolm">${escapeHtml(stop[6])}</p><div class="cip" style="margin-top:14px">${TERRAIN_STOPS.map((other, otherIndex) => `<button class="lk" data-stop="${otherIndex}" aria-pressed="${otherIndex === index}"><span>${other[0]}</span></button>`).join('')}</div>`;
  $('kart').hidden = false;
  if (!ground.heights) $('bolm').textContent = 'Arazi yükleniyor';
  try {
    await (patch ? loadPatch(patch) : loadTile(ground));
  } catch (error) {
    if ($('bolm')) $('bolm').textContent = 'Arazi yüklenemedi. Yeniden dene.';
    return;
  }
  if (state.mode !== 'place' || state.place || terrainStop !== index) return;
  $('bolm').textContent = stop[6];
  flyTo(stop[1], stop[2], stop[3], stop[4], stop[5], 2.8, groundY(stop[1], stop[2]) * 0.6);
}
