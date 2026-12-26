// Underground view.
import { t } from '../language.js';
import { $, formatNumber, isPhone, reducedMotion } from '../utils.js';
import { state } from '../state.js';
import { uniforms } from '../scene/scene.js';
import { CATALOG_END, CATALOG_START, catalogSize } from '../scene/catalog.js';
import { flyTo } from '../camera.js';
import { detailsButton, detailsPanel, setBreadcrumb, setPlayButton } from '../ui/panel.js';
import { resetView } from './reset.js';

export const DEPTH_LINK = 'derinlik';
export const DEPTH_TITLE = t('Derinlik', 'Depth');

$('year-slider').max = CATALOG_END;

export function showDepth() {
  resetView();
  state.mode = 'depth';
  state.depthTarget = 1;
  setBreadcrumb([DEPTH_TITLE]);
  flyTo(35.4, 38.3, isPhone ? 12 : 15, 1.2, -0.3, 2.6, -1.5);
  $('year-slider').hidden = $('measured-only-label').hidden = false;
  $('open-depth').setAttribute('aria-pressed', 'true');
  $('card').innerHTML =
    t(
      `<h2>Derinlik</h2><p>${formatNumber(catalogSize)} deprem. Açık renk sığ, mor derin.</p>`,
      `<h2>Depth</h2><p>${formatNumber(catalogSize)} earthquakes. Light is shallow, purple is deep.</p>`,
    ) +
    detailsButton() +
    detailsPanel(
      `<p class="note">${t("Noktalar depremin kaydedildiği derinlikte. Güneybatıda, Ege ve Akdeniz'in altına dalan levhayla aşağı iner. Bir noktaya dokun.", 'Each point is at the depth recorded for the earthquake. In the southwest they go down with the plate that dives below the Aegean and the Mediterranean. Choose a point.')}</p>`,
    );
  $('card').hidden = false;
  setCatalogYear(reducedMotion ? CATALOG_END : CATALOG_START);
  state.playing = !reducedMotion;
  setPlayButton(state.playing ? 'stop' : 'play');
}

export const setCatalogYear = (year) => {
  uniforms.uYear.value = year;
  $('year-slider').value = year;
};
