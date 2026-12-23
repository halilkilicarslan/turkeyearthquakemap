// On top of the fault.
import { createCloseup } from '../closeup.js';
import { $, formatNumber, isPhone, reducedMotion } from '../utils.js';
import { state } from '../state.js';
import { CLOSEUPS, CLOSEUP_NAMES, EARTHQUAKES } from '../content/earthquakes.js';
import { controls, renderer } from '../scene/scene.js';
import { detailsButton, detailsPanel, setBreadcrumb, setPlayButton, updateSpeedButton } from '../ui/panel.js';
import { resetView } from './reset.js';
import { showEarthquake } from './earthquake.js';

export function showCloseup(k, gor) {
  const gir = state.mode !== 'closeup';
  if (gir) {
    resetView();
    state.mode = 'closeup';
  }
  if (!state.closeup) {
    state.closeup = createCloseup(renderer, $('etiket'), isPhone, reducedMotion);
    state.closeup.boyut(state.width, state.height);
  }
  state.closeupQuake = k || state.closeupQuake;
  const d = EARTHQUAKES.find((q) => q.k === state.closeupQuake);
  controls.enabled = false;
  state.closeup.ac(CLOSEUPS[state.closeupQuake], state.closeupGround);
  state.closeup.sars(state.shakeOn);
  state.paused = false;
  $('b-yakin').setAttribute('aria-pressed', 'true');
  $('kart').classList.add('fu');
  $('in').style.visibility = 'hidden';
  setBreadcrumb(
    [
      `${d.y} ${CLOSEUP_NAMES[state.closeupQuake] === String(d.y) ? d.kisa || d.ad : CLOSEUP_NAMES[state.closeupQuake]}`,
      () => showEarthquake(EARTHQUAKES.indexOf(d)),
    ],
    ['Fayın üstü'],
  );
  for (const b of $('yillar').children) b.setAttribute('aria-current', 'false');
  const c = (ad, l, s) =>
    `<div class="cip"><span class="bas">${ad}</span>${l.map(([a, v]) => `<button class="lk" data-${s}="${v}" aria-pressed="${v === (s === 'dep' ? state.closeupQuake : s === 'zem' ? state.closeupGround : '')}"><span>${a}</span></button>`).join('')}</div>`;
  $('kart').innerHTML =
    `<h2>Fayın üstü</h2><p class="s">En çok ${formatNumber(CLOSEUPS[state.closeupQuake].D, 1)} m kayma</p>` +
    c(
      'Deprem',
      Object.entries(CLOSEUP_NAMES).map(([a, b]) => [b, a]),
      'dep',
    ) +
    c(
      'Zemin',
      [
        ['Kaya', 'kaya'],
        ['Yumuşak', 'yumusak'],
      ],
      'zem',
    ) +
    c(
      'Kamera',
      [
        ['Genel', 'genel'],
        ['Yol', 'iz'],
        ['Binalar', 'bina'],
        ['Kesit', 'kesit'],
      ],
      'gor',
    ) +
    detailsButton() +
    detailsPanel(`<p class="s">Yer temsilî, kayma ölçülmüş değer.</p>`);
  $('kart').hidden = false;
  state.closeup.bak(gor || 'genel', gir ? 0 : 1.6);
  if (reducedMotion) state.closeup.t = state.closeup.SURE;
  setPlayButton('Duraklat');
  updateSpeedButton();
}
