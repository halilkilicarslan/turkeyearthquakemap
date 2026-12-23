// Underground view.
import { $, isPhone, reducedMotion } from '../utils.js';
import { state } from '../state.js';
import { uniforms } from '../scene/scene.js';
import { flyTo } from '../camera.js';
import { detailsButton, detailsPanel, setBreadcrumb, setPlayButton } from '../ui/panel.js';
import { resetView } from './reset.js';

export function showDepth() {
  resetView();
  state.mode = 'depth';
  state.depthTarget = 1;
  setBreadcrumb(['Derinlik']);
  flyTo(35.4, 38.3, isPhone ? 12 : 15, 1.2, -0.3, 2.6, -1.5);
  $('yil').hidden = $('olcl').hidden = false;
  $('b-derin').setAttribute('aria-pressed', 'true');
  $('kart').innerHTML =
    '<h2>Derinlik</h2><p>14.220 deprem. Açık renk sığ, mor derin.</p>' +
    detailsButton() +
    detailsPanel(
      '<p class="s">Noktalar depremin kaydedildiği derinlikte. Güneybatıda, Ege ve Akdeniz\'in altına dalan levhayla aşağı iner. Bir noktaya dokun.</p>',
    );
  $('kart').hidden = false;
  setCatalogYear(reducedMotion ? 2026.7 : 1990);
  state.playing = !reducedMotion;
  setPlayButton(state.playing ? 'Durdur' : 'Oynat');
}

export const setCatalogYear = (year) => {
  uniforms.uYear.value = year;
  $('yil').value = year;
};
