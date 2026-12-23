// On top of the fault.
import { createCloseup } from '../closeup.js';
import { $, formatNumber, isPhone, reducedMotion } from '../utils.js';
import { state } from '../state.js';
import { CLOSEUPS, CLOSEUP_NAMES, EARTHQUAKES } from '../content/earthquakes.js';
import { controls, renderer } from '../scene/scene.js';
import { detailsButton, detailsPanel, setBreadcrumb, setPlayButton, updateSpeedButton } from '../ui/panel.js';
import { resetView } from './reset.js';
import { showEarthquake } from './earthquake.js';

export function showCloseup(quakeId, view) {
  const entering = state.mode !== 'closeup';
  if (entering) {
    resetView();
    state.mode = 'closeup';
  }
  if (!state.closeup) {
    state.closeup = createCloseup(renderer, $('etiket'), isPhone, reducedMotion);
    state.closeup.resize(state.width, state.height);
  }
  state.closeupQuake = quakeId || state.closeupQuake;
  const quake = EARTHQUAKES.find((candidate) => candidate.id === state.closeupQuake);
  controls.enabled = false;
  state.closeup.open(CLOSEUPS[state.closeupQuake], state.closeupGround);
  state.closeup.setShake(state.shakeOn);
  state.paused = false;
  $('b-yakin').setAttribute('aria-pressed', 'true');
  $('kart').classList.add('fu');
  $('in').style.visibility = 'hidden';
  setBreadcrumb(
    [
      `${quake.year} ${CLOSEUP_NAMES[state.closeupQuake] === String(quake.year) ? quake.shortName || quake.name : CLOSEUP_NAMES[state.closeupQuake]}`,
      () => showEarthquake(EARTHQUAKES.indexOf(quake)),
    ],
    ['Fayın üstü'],
  );
  for (const button of $('yillar').children) button.setAttribute('aria-current', 'false');
  const choices = (title, options, dataKey) =>
    `<div class="cip"><span class="bas">${title}</span>${options.map(([label, value]) => `<button class="lk" data-${dataKey}="${value}" aria-pressed="${value === (dataKey === 'quake' ? state.closeupQuake : dataKey === 'soil' ? state.closeupGround : '')}"><span>${label}</span></button>`).join('')}</div>`;
  $('kart').innerHTML =
    `<h2>Fayın üstü</h2><p class="s">En çok ${formatNumber(CLOSEUPS[state.closeupQuake].slip, 1)} m kayma</p>` +
    choices(
      'Deprem',
      Object.entries(CLOSEUP_NAMES).map(([id, name]) => [name, id]),
      'quake',
    ) +
    choices(
      'Zemin',
      [
        ['Kaya', 'rock'],
        ['Yumuşak', 'soft'],
      ],
      'soil',
    ) +
    choices(
      'Kamera',
      [
        ['Genel', 'overview'],
        ['Yol', 'road'],
        ['Binalar', 'buildings'],
        ['Kesit', 'section'],
      ],
      'view',
    ) +
    detailsButton() +
    detailsPanel(`<p class="s">Yer temsilî, kayma ölçülmüş değer.</p>`);
  $('kart').hidden = false;
  state.closeup.setView(view || 'overview', entering ? 0 : 1.6);
  if (reducedMotion) state.closeup.time = state.closeup.duration;
  setPlayButton('Duraklat');
  updateSpeedButton();
}
