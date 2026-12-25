// Below the seismogram: how strongly the chosen point was shaken, marked on the scale of the colours.
import { $, clamp } from '../utils.js';
import { state } from '../state.js';
import { t } from '../language.js';
import { INTENSITY_COLORS } from '../scene/intensity-shader.js';
import { hasIntensity, intensityAt, isIntensityLoading, stationShaken } from '../scene/intensity.js';
import { intensityText } from '../content/intensity.js';

const FIRST = INTENSITY_COLORS[0][0],
  LAST = INTENSITY_COLORS.at(-1)[0],
  share = (intensity) => clamp((intensity - FIRST) / (LAST - FIRST)) * 100;

const bar = $('intensity').querySelector('u'),
  marker = bar.firstElementChild;

bar.style.background = `linear-gradient(90deg, ${INTENSITY_COLORS.map(([value, color]) => `${color} ${share(value).toFixed(1)}%`).join()})`;

$('intensity-steps').innerHTML = ['III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X+']
  .map((step) => `<span>${step}</span>`)
  .join('');

export function updateIntensityScale() {
  const visible = hasIntensity() && state.intensityOn;
  $('intensity').hidden = !visible;
  if (!visible) return;
  const { lon, lat } = state.station,
    shaken = stationShaken(),
    intensity = intensityAt(lon, lat),
    text = isIntensityLoading()
      ? t('Sarsıntı haritası yükleniyor', 'Loading the shaking map')
      : shaken
        ? intensityText(intensity)
        : t('Tahmini şiddet, dalga ulaşınca', 'Estimated intensity, once the wave arrives');
  if ($('intensity-text').textContent !== text) $('intensity-text').textContent = text;
  marker.hidden = !shaken || intensity === null;
  if (!marker.hidden) marker.style.left = `${share(intensity).toFixed(1)}%`;
}
