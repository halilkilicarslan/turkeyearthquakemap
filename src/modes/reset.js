// Returns to a neutral state before another mode starts.
import { $ } from '../utils.js';
import { state } from '../state.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { controls, scene, uniforms } from '../scene/scene.js';
import { outlinePlace } from '../scene/borders.js';
import { stationMarker } from '../scene/station-marker.js';
import { closeFilm } from '../film/film.js';

export function resetView() {
  if (state.mode === 'closeup' && state.closeup) state.closeup.kapat();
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
  for (const d of EARTHQUAKES) d.toz.visible = false;
  state.quake = null;
  state.lossProgress = 0;
  state.aftershockDay = 0;
  state.waited = 0;
  uniforms.uT.value = -1;
  if (state.customRuptures) {
    for (const g of state.customRuptures) {
      scene.remove(g.gr);
      g.gr.children.forEach((c) => {
        c.geometry.dispose();
        c.material.dispose();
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
  for (const d of EARTHQUAKES) {
    for (const g of d.g) {
      g.uni.uE.value = 1e6;
      g.uni.uSec.value = 0;
    }
    if (d.isik) {
      d.isik.visible = false;
      d.isik.material.uniforms.uL.value = 0;
      d.isik.material.uniforms.uK.value = 1;
    }
    if (d.art) d.art.visible = false;
  }
  for (const b of $('yillar').children) b.setAttribute('aria-current', 'false');
  $('b-derin').setAttribute('aria-pressed', 'false');
  $('b-tetik').setAttribute('aria-pressed', 'false');
  $('b-arazi').setAttribute('aria-pressed', 'false');
}
