// Tour of the places where a fault shaped the land.
import { t } from '../language.js';
import { $, escapeHtml, reducedMotion } from '../utils.js';
import { isTour, state } from '../state.js';
import { groundY, patchAt, tileAt } from '../scene/height.js';
import { loadPatch } from '../scene/patches.js';
import { loadTile } from '../scene/tiles.js';
import { flyTo } from '../camera.js';
import { setBreadcrumb, setHazard, setPlayButton } from '../ui/panel.js';
import { resetView } from './reset.js';
import { TERRAIN_STOPS } from '../content/terrain-stops.js';

$('stop-list').innerHTML = TERRAIN_STOPS.map(
  ({ name, sight }, i) =>
    `<button data-stop="${i}" aria-current="false"><span>${escapeHtml(name)}</span><small>${escapeHtml(sight)}</small></button>`,
).join('');

export let terrainStop = 0;

export const terrainTitle = () =>
  `${TERRAIN_STOPS[terrainStop].name}, ${t('fayın şekillendirdiği yer', 'land shaped by a fault')}`;

export async function showTerrainStop(index) {
  index = (index + TERRAIN_STOPS.length) % TERRAIN_STOPS.length;
  const { name, view, text } = TERRAIN_STOPS[index],
    [lon, lat, distance, tilt, heading] = view,
    patch = patchAt(lon, lat),
    ground = patch ?? tileAt(lon, lat);
  if (!isTour()) {
    resetView();
    state.mode = 'place';
    // The red would cover the shape of the land. The button for it still works.
    state.hazardBefore = state.hazardOn;
    setHazard(false);
  }
  terrainStop = index;
  state.terrainClose = false;
  $('open-terrain').setAttribute('aria-pressed', 'true');
  setBreadcrumb([name]);
  setPlayButton('');
  [...$('stop-list').children].forEach((button, i) => button.setAttribute('aria-current', i === index));
  const button = $('stop-list').children[index];
  $('stop-list').hidden = false;
  $('stop-list').scrollTo({
    left: button.offsetLeft - $('stop-list').offsetLeft - 90,
    behavior: reducedMotion ? 'auto' : 'smooth',
  });
  $('card').innerHTML =
    `<h2>${escapeHtml(name)}</h2><p id="stop-text">${escapeHtml(text)}</p>` +
    `<div class="card-actions"><button class="link-button" data-stop="${index - 1}"><span>${t('Önceki', 'Previous')}</span></button><button class="link-button" data-stop="${index + 1}"><span>${t('Sonraki durak', 'Next stop')}</span></button></div>`;
  $('card').hidden = false;
  if (!ground.heights) $('stop-text').textContent = t('Arazi yükleniyor', 'Loading the terrain');
  try {
    await (patch ? loadPatch(patch) : loadTile(ground));
  } catch {
    if ($('stop-text'))
      $('stop-text').textContent = t('Arazi yüklenemedi. Yeniden dene.', 'The terrain was not loaded. Try again.');
    return;
  }
  if (!isTour() || terrainStop !== index) return;
  $('stop-text').textContent = text;
  flyTo(lon, lat, distance, tilt, heading, 2.8, groundY(lon, lat) * 0.6);
}
