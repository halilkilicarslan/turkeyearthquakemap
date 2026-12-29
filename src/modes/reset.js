// Returns to a neutral state before another mode starts.
import { $ } from '../utils.js';
import { state } from '../state.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { controls, uniforms } from '../scene/scene.js';
import { outlinePlace } from '../scene/borders.js';
import { recordingStations } from '../scene/recording-stations.js';
import { hideSatellite } from '../scene/satellite.js';
import { stationMarker } from '../scene/station-marker.js';
import { setHazard } from '../ui/panel.js';
import { closeFilm } from '../film/film.js';
import { stopRecord } from '../recorded-stations.js';

export function resetView() {
  if (state.hazardBefore !== null) {
    if (state.hazardBefore) setHazard(true);
    state.hazardBefore = null;
  }
  if (document.body.classList.contains('film')) closeFilm();
  controls.enabled = true;
  state.paused = false;
  stopRecord();
  state.station = null;
  state.records = [];
  stationMarker.visible = recordingStations.visible = false;
  $('seismogram').hidden = true;
  $('speed-button').hidden = true;
  for (const quake of EARTHQUAKES) quake.dust.visible = false;
  state.quake = null;
  state.lossProgress = 0;
  state.aftershockDay = 0;
  state.waited = 0;
  uniforms.uT.value = -1;
  hideSatellite();
  document.body.classList.remove('satellite');
  $('swipe').hidden = true;
  $('open-satellite').setAttribute('aria-pressed', 'false');
  $('card').hidden = true;
  $('hint').hidden = true;
  $('year-slider').hidden = $('measured-only-label').hidden = true;
  state.place = null;
  outlinePlace(null);
  state.depthTarget = 0;
  for (const quake of EARTHQUAKES) {
    for (const rupture of quake.ruptures) {
      rupture.uniforms.uE.value = 1e6;
      rupture.uniforms.uSelected.value = 0;
    }
    if (quake.lights) {
      quake.lights.visible = false;
      quake.lights.material.uniforms.uL.value = 0;
      quake.lights.material.uniforms.uK.value = 1;
    }
    if (quake.aftershocks) quake.aftershocks.visible = false;
  }
  for (const button of $('quake-list').children) button.setAttribute('aria-current', 'false');
  $('open-depth').setAttribute('aria-pressed', 'false');
  $('open-recent').setAttribute('aria-pressed', 'false');
  $('open-displacement').setAttribute('aria-pressed', 'false');
  for (const button of $('menu').querySelectorAll('[data-period], [data-source]'))
    button.setAttribute('aria-pressed', 'false');
  $('open-terrain').setAttribute('aria-pressed', 'false');
}
