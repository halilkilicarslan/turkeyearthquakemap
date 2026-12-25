// Words for the shaking map. Intensity says how strongly a place was shaken, magnitude how large the earthquake was.
import { t } from '../language.js';
import { formatNumber } from '../utils.js';

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

const STRENGTH = [
  '',
  t('hissedilmez', 'not felt'),
  t('zayıf', 'weak'),
  t('zayıf', 'weak'),
  t('hafif', 'light'),
  t('orta', 'moderate'),
  t('güçlü', 'strong'),
  t('çok güçlü', 'very strong'),
  t('yıkıcı', 'severe'),
  t('çok yıkıcı', 'violent'),
  t('aşırı yıkıcı', 'extreme'),
];

/** 7.4 → "Tahmini şiddet VII, çok güçlü" */
export function intensityText(intensity) {
  if (intensity === null) return t('Bu nokta sarsıntı haritasının dışında', 'This point is outside the shaking map');
  const step = Math.min(10, Math.max(1, Math.round(intensity)));
  return t(`Tahmini şiddet ${ROMAN[step]}, ${STRENGTH[step]}`, `Estimated intensity ${ROMAN[step]}, ${STRENGTH[step]}`);
}

const stationsText = (count) => t(`${count} istasyonun ölçümüyle`, `${count} ${count === 1 ? 'station' : 'stations'}`);

const reportsText = (count) =>
  t(
    `sahadan ${formatNumber(count)} şiddet bilgisiyle`,
    `${formatNumber(count)} ${count === 1 ? 'report' : 'reports'} of the intensity on site`,
  );

/** Where the map comes from and how far it can be trusted, or why there is none. */
export function intensityNote({ missing, distance, magnitude, stations, reports }) {
  switch (missing) {
    case 'none':
      return t(
        'Sarsıntı haritası yok: USGS bu deprem için bir harita yayımlamadı.',
        'No shaking map: USGS has not published one for this earthquake.',
      );
    case 'point':
      return t(
        'Sarsıntı haritası yok: bu büyüklükte uzun bir fay kırılır, USGS ise haritayı tek bir noktadan hesapladı. Uzaktaki illeri olduğundan çok daha az sarsılmış göstereceği için koymadık.',
        'No shaking map: at this magnitude a long fault breaks, but USGS calculated its map from a single point. We left it out because it would show provinces further away as shaken far less than they were.',
      );
    case 'centre':
      return t(
        `Sarsıntı haritası yok: USGS haritasının merkezi buradaki merkez üssünden ${distance} km uzakta.`,
        `No shaking map: the centre of the USGS map is ${distance} km away from the epicentre shown here.`,
      );
    case 'magnitude':
      return t(
        `Sarsıntı haritası yok: USGS haritası depremi ${formatNumber(magnitude, 1)} büyüklüğünde sayıyor.`,
        `No shaking map: the USGS map takes the magnitude to be ${formatNumber(magnitude, 1)}.`,
      );
  }
  const observations = [stations && stationsText(stations), reports && reportsText(reports)].filter(Boolean);
  return observations.length
    ? t(
        `Sarsıntı renkleri: USGS ShakeMap. Model hesabıdır, ${observations.join(' ve ')} düzeltildi.`,
        `Shaking colours: USGS ShakeMap. A model, corrected with ${observations.join(' and ')}.`,
      )
    : t(
        'Sarsıntı renkleri: USGS ShakeMap. Yalnız model hesabıdır, bu depremden ölçüm kullanılmadı.',
        'Shaking colours: USGS ShakeMap. Only a model, no measurement of this earthquake was used.',
      );
}
