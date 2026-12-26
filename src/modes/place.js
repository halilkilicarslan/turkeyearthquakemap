// Province and district card.
import { placeLink } from '../content/links.js';
import { formatDate, placeName, t } from '../language.js';
import { $, clamp, escapeHtml, formatNumber } from '../utils.js';
import { LAT_SCALE, LON_SCALE } from '../geo.js';
import { state } from '../state.js';
import { districts, districtsReady, provinces } from '../data.js';
import { patchAt } from '../scene/height.js';
import { loadPatch } from '../scene/patches.js';
import { outlinePlace } from '../scene/borders.js';
import { flyTo } from '../camera.js';
import { setBreadcrumb, setPlayButton, shareButton } from '../ui/panel.js';
import { resetView } from './reset.js';
import { canShare } from '../address.js';

const AFAD_MAP = '<a href="https://tdth.afad.gov.tr" target="_blank" rel="noopener">AFAD</a>';
const MTA_MAP = '<a href="https://yerbilimleri.mta.gov.tr" target="_blank" rel="noopener">MTA</a>';

/**
 * The numbers of the card come from open models, people must not take them for those of the authorities.
 * The distance to a fault needs more: the map of MTA has faults that GEM does not have.
 */
const unofficial = (isDistrict) =>
  t(
    `Resmî veri değildir, ${isDistrict ? 'ESHM20 modelinden ve GEM fay haritasından' : 'ESHM20 modelinden'} hesaplandı. Bir yerin ya da binanın güvenli olup olmadığını göstermez. ${isDistrict ? "GEM'de olmayan yakın bir fay bulunabilir. " : ''}Resmî tehlike haritası: ${AFAD_MAP}.${isDistrict ? ` Resmî diri fay haritası: ${MTA_MAP}.` : ''}`,
    `Not official data, calculated from the ${isDistrict ? 'ESHM20 model and the GEM fault map' : 'ESHM20 model'}. It does not show whether a place or a building is safe. ${isDistrict ? 'There may be a nearby fault that GEM does not have. ' : ''}Official hazard map: ${AFAD_MAP}.${isDistrict ? ` Official active fault map: ${MTA_MAP}.` : ''}`,
  );

/** The page of a province, see scripts/pages. The English map is one folder deeper or at the root of its domain. */
const pageOf = (province) => `${t('il/', '../province/')}${placeLink(province)}/`;

export function showPlace(place, fly = true) {
  const isDistrict = !!place.province;
  resetView();
  state.mode = 'place';
  state.place = place;
  const province = isDistrict ? provinces.find((candidate) => candidate.name === place.province) : place;
  setBreadcrumb(
    ...(isDistrict ? [[province.name, () => showPlace(province)], [placeName(place.name)]] : [[place.name]]),
  );
  outlinePlace(place, province.name);
  const mostQuakes = Math.max(1, ...place.quakesByPeriod),
    accelerationBar = (label, value) =>
      `<div><span>${label}<b>${formatNumber(value, 2)} g</b></span><u><i style="width:${clamp(value / 0.8) * 100}%"></i></u></div>`;
  $('card').innerHTML =
    `<div class="card-scroll"><div class="card-head"><h2>${escapeHtml(placeName(place.name))}</h2>${canShare ? shareButton(isDistrict ? t('Bu ilçenin bağlantısını paylaş', 'Share a link to this district') : t('Bu ilin bağlantısını paylaş', 'Share a link to this province')) : ''}</div>` +
    `<div class="hazard-value"><strong>${formatNumber(place.hazard, 2)} g</strong><span data-message aria-live="polite">${t(`beklenen yer ivmesi,<br>${isDistrict ? '973 ilçe' : '81 il'} içinde ${place.rank}. sırada`, `expected ground acceleration,<br>number ${place.rank} of ${isDistrict ? '973 districts' : '81 provinces'}`)}</span></div>` +
    (isDistrict
      ? `<div class="list" style="margin-top:14px"><div><span>${t('En yakın fay', 'Nearest fault')}</span><b>${place.faultDistance < 1 ? t('içinden geçiyor', 'runs through it') : place.faultDistance + ' km'}</b></div></div>`
      : '') +
    `<p class="note place-note">${unofficial(isDistrict)}</p>` +
    (isDistrict ? '' : '<div id="top-districts"></div>') +
    `<h3>${t('Yer ivmesi', 'Ground acceleration')}</h3><div class="bars" style="margin-top:4px">${accelerationBar(t('Ortalama', 'Average'), place.hazard)}${accelerationBar(t('En yüksek yeri', 'Highest value'), place.highestHazard)}</div>` +
    `<h3>${t(`1990'dan beri 4 ve üzeri ${formatNumber(place.quakeCount)} deprem`, `Earthquakes of magnitude 4 or more since 1990: ${formatNumber(place.quakeCount)}`)}</h3><div class="columns">${place.quakesByPeriod.map((count, i) => `<div><b>${count}</b><i style="height:${Math.max(1, (count / mostQuakes) * 30)}px"></i><em>${1990 + i * 5}</em></div>`).join('')}</div>` +
    (place.strongestQuake
      ? `<p class="note" style="font-size:13px">${t('En büyüğü', 'The largest:')} M ${formatNumber(place.strongestQuake[0], 1)}, ${formatDate(place.strongestQuake[1])}. ${t('Sayım 30 km çevreyi de kapsar.', 'The count includes the area within 30 km.')}</p>`
      : '') +
    `</div><a class="page-link" href="${pageOf(province)}">${isDistrict ? t(`${escapeHtml(province.name)} ilinin bütün ilçeleri`, `All districts of ${escapeHtml(province.name)}`) : t('Bütün ilçeler ve depremler', 'All districts and earthquakes')}</a>`;
  $('card').hidden = false;
  $('card').scrollTop = 0;
  setPlayButton('');
  if (!isDistrict)
    districtsReady.then(() => {
      const districtList = $('top-districts');
      if (state.place !== place || !districtList) return;
      const topDistricts = districts
        .filter((district) => district.province === place.name)
        .sort((a, b) => b.hazard - a.hazard)
        .slice(0, 5);
      districtList.innerHTML = `<h3>${t('Tehlikesi en yüksek ilçeler', 'Districts with the highest hazard')}</h3><div class="list">${topDistricts.map((district) => `<button data-district="${districts.indexOf(district)}"><span>${escapeHtml(placeName(district.name))}</span><b>${formatNumber(district.hazard, 2)}</b></button>`).join('')}</div>`;
    });
  if (fly) {
    let west = 1e9,
      east = -1e9,
      south = 1e9,
      north = -1e9;
    for (const ring of place.outline)
      for (let i = 0; i < ring.length; i += 2) {
        west = Math.min(west, ring[i]);
        east = Math.max(east, ring[i]);
        south = Math.min(south, ring[i + 1]);
        north = Math.max(north, ring[i + 1]);
      }
    const distance = clamp(
      Math.max((east - west) * LON_SCALE, (north - south) * LAT_SCALE * 1.5) * 2.1,
      patchAt((west + east) / 2, (south + north) / 2) ? 0.6 : 0.95,
      8,
    );
    flyTo(
      (west + east) / 2 - (state.width > 1000 ? distance * 0.11 : 0),
      (south + north) / 2 - 0.05,
      distance,
      0.8,
      0.12,
      2.2,
    );
    const patch = patchAt(...place.centre);
    if (patch && distance < 3.4) loadPatch(patch).catch(() => {});
  }
}
