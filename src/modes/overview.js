// Overview: all earthquakes in order.
import { reducedMotion } from '../utils.js';
import { state } from '../state.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { flyHome } from '../camera.js';
import { setBreadcrumb, setPlayButton } from '../ui/panel.js';
import { resetView } from './reset.js';

export const OVERVIEW_STEP = 0.92;

export const OVERVIEW_END = EARTHQUAKES.length * OVERVIEW_STEP + 1.2;

export function showOverview(oynat = true, s) {
  resetView();
  state.mode = 'overview';
  state.overviewTime = oynat && !reducedMotion ? -0.6 : OVERVIEW_END;
  state.playing = oynat && !reducedMotion;
  setBreadcrumb();
  flyHome(s);
  setPlayButton(state.playing ? 'Durdur' : 'Sırayla izle');
}
