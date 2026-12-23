// Returns to a neutral state before another mode starts.
import { $ } from '../utils.js';
import { state } from '../state.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { controls, scene, uniforms } from '../scene/scene.js';
import { outlinePlace } from '../scene/borders.js';
import { stationMarker } from '../scene/station-marker.js';
import { closeFilm } from '../film/film.js';

export function resetView() {
  if (state.mode === 'closeup' && state.closeup) state.closeup.close();
  if (document.body.classList.contains('film')) closeFilm();
  controls.enabled = true;
  state.paused = false;
  state.station = null;
  stationMarker.visible = false;
  $('sism').hidden = true;
  $('hiz').hidden = true;
  $('b-yakin').setAttribute('aria-pressed', 'false');
  $('kart').classList.remove('fu');
  $('in').style.visibility = '';
  for (const quake of EARTHQUAKES) quake.dust.visible = false;
  state.quake = null;
  state.lossProgress = 0;
  state.aftershockDay = 0;
  state.waited = 0;
  uniforms.uT.value = -1;
  if (state.customRuptures) {
    for (const rupture of state.customRuptures) {
      scene.remove(rupture.group);
      rupture.group.children.forEach((mesh) => {
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
    }
    state.customRuptures = null;
  }
  $('kart').hidden = true;
  $('ipucu').hidden = true;
  $('yil').hidden = $('olcl').hidden = true;
  $('sahne').classList.remove('dokun');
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
  for (const button of $('yillar').children) button.setAttribute('aria-current', 'false');
  $('b-derin').setAttribute('aria-pressed', 'false');
  $('b-tetik').setAttribute('aria-pressed', 'false');
  $('b-arazi').setAttribute('aria-pressed', 'false');
}
