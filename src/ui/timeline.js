// Counter and chart at the bottom.
import { t } from '../language.js';
import { $, clamp, formatNumber } from '../utils.js';
import { S_WAVE_SPEED, distanceKm } from '../geo.js';
import { isTour, state } from '../state.js';
import { EXAGGERATION } from '../displacement.js';
import { TERRAIN_STOPS } from '../content/terrain-stops.js';
import { terrainStop } from '../modes/terrain.js';
import { satelliteCredit } from '../modes/satellite.js';
import { EARTHQUAKES, TOTAL_DEATHS, TOTAL_DEATHS_RANGE } from '../content/earthquakes.js';
import { uniforms } from '../scene/scene.js';
import { CATALOG_END, CATALOG_START, CURRENT_YEAR, catalogMagnitudes, catalogYears } from '../scene/catalog.js';
import { OVERVIEW_END, overviewTimeAt, overviewYear } from '../modes/overview.js';
import { setPlayButton } from './panel.js';
import { heardSecond } from '../recorded-stations.js';
import { motionRange } from '../seismic-records.js';
import { stationMotion } from '../station.js';
import { updateLosses } from '../modes/earthquake.js';
import { updateIntensityScale } from './intensity-scale.js';

const quarterCounts = new Array(Math.ceil((CATALOG_END - CATALOG_START) * 4)).fill(0);

catalogYears.forEach((year, i) => {
  if (catalogMagnitudes[i] >= 4)
    quarterCounts[Math.min(quarterCounts.length - 1, Math.floor((year - CATALOG_START) * 4))]++;
});

const CHART_START = 1900;

const dayText = (day) => t(`${day}. gün`, `Day ${day}`);

const secondText = (second) => t(`${second}. saniye`, `${second} ${second === 1 ? 'second' : 'seconds'}`);

const epicentreDistanceText = (km) => t(`merkez üssüne ${km} km`, `${km} km from the epicentre`);

const waveDistanceText = (km) => t(`dalga ${km} km ötede`, `wave ${km} km away`);

const waveComingText = (seconds) => t(`güçlü dalgaya ${seconds} saniye`, `strong wave in ${seconds} s`);

const shakenText = (second) => t(`${second}. saniyede sarsıldı`, `shaken after ${second} s`);

const brokenText = (length) => `${formatNumber(Math.round(length))} ${t('km kırıldı', 'km broken')}`;

const deathsUntil = (year) =>
  EARTHQUAKES.reduce((sum, quake) => sum + (quake.time <= year ? (quake.losses?.deaths ?? 0) : 0), 0);

/** The sources disagree, so a sum over several earthquakes is never shown to the last digit. */
function aboutDeathsText(deaths) {
  const step = deaths >= 10_000 ? 1000 : deaths >= 1000 ? 100 : 10,
    rounded = formatNumber(Math.round(deaths / step) * step);
  return deaths ? t(`yaklaşık ${rounded} can kaybı`, `about ${rounded} deaths`) : t('0 can kaybı', '0 deaths');
}

const deathsRangeText = () => {
  const range = TOTAL_DEATHS_RANGE.map((deaths) => formatNumber(deaths));
  return t(`yaklaşık ${range.join('–')} can kaybı`, `about ${range.join('–')} deaths`);
};

const NETWORKS = { TK: 'AFAD', GE: 'GEOFON' };

/** Says whether the line was measured, and by whom. */
function updateRecordTexts(record, heard) {
  const source = record
      ? `${t('Gerçek kayıt', 'Real recording')}, ${NETWORKS[record.network]} ${record.code}, ${t('en çok', 'peak')} ${formatNumber(record.peak, 2)} g`
      : t('Temsilî eğri, kayıt değil', 'Illustration, not a recording'),
    button = $('play-record'),
    label = heard === null ? t('Kaydı dinle', 'Hear it') : t('Durdur', 'Stop');
  if ($('station-source').textContent !== source) $('station-source').textContent = source;
  if (button.hidden !== !record) button.hidden = !record;
  if (button.firstChild.textContent !== label) button.firstChild.textContent = label;
}

export function updateTimeline() {
  if (state.mode === 'film') return;
  const canvas = $('chart'),
    pixelRatio = Math.min(devicePixelRatio || 1, 2),
    width = canvas.clientWidth,
    height = canvas.clientHeight;
  if (width && canvas.width !== Math.round(width * pixelRatio)) {
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
  }
  const context = canvas.getContext('2d');
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, width, height);
  let title = '',
    subtitle = '',
    startLabel = '',
    endLabel = '';
  const drawArea = (valueAt, from, to, current, color) => {
    const path = new Path2D();
    path.moveTo(0, height - 1);
    for (let x = 0; x <= width; x += 2)
      path.lineTo(x, height - 1 - valueAt(from + (x / width) * (to - from)) * (height - 7));
    path.lineTo(width, height - 1);
    path.closePath();
    context.fillStyle = 'rgba(255,255,255,.17)';
    context.fill(path);
    const currentX = clamp((current - from) / (to - from)) * width;
    context.save();
    context.beginPath();
    context.rect(0, 0, currentX, height);
    context.clip();
    context.fillStyle = color;
    context.fill(path);
    context.restore();
    context.beginPath();
    for (let x = 0; x <= width; x += 2) {
      const y = height - 1 - valueAt(from + (x / width) * (to - from)) * (height - 7);
      x ? context.lineTo(x, y) : context.moveTo(x, y);
    }
    context.strokeStyle = 'rgba(255,255,255,.65)';
    context.lineWidth = 1.2;
    context.stroke();
    if (currentX > 0 && currentX < width) {
      context.fillStyle = '#fff';
      context.fillRect(currentX - 0.75, 0, 1.5, height);
    }
  };
  if (state.mode === 'overview') {
    const finished = state.overviewTime >= OVERVIEW_END,
      year = overviewYear(state.overviewTime);
    title = finished ? `${EARTHQUAKES[0].year}–${EARTHQUAKES.at(-1).year}` : String(Math.floor(year));
    subtitle = finished
      ? `${EARTHQUAKES.length} ${t('deprem', 'earthquakes')}, ${deathsRangeText()}`
      : aboutDeathsText(deathsUntil(year));
    drawArea((year) => deathsUntil(year) / TOTAL_DEATHS, CHART_START, CURRENT_YEAR, year, 'rgba(255,138,69,.62)');
    startLabel = String(CHART_START);
    endLabel = String(CURRENT_YEAR);
  } else if (state.quake) {
    const time = clamp(state.quake.time, 0, state.quake.end),
      pointOnly = state.mode === 'earthquake' && EARTHQUAKES[state.selected].pointOnly;
    title =
      state.lossProgress > 0 || state.aftershockDay > 0
        ? state.aftershockDay > 0 && EARTHQUAKES[state.selected].aftershocks && state.mode === 'earthquake'
          ? dayText(Math.min(30, Math.ceil(state.aftershockDay)))
          : secondText(Math.round(state.quake.end))
        : secondText(Math.round(time));
    subtitle =
      state.mode === 'earthquake' && state.aftershockDay > 0 && EARTHQUAKES[state.selected].aftershocks
        ? `${formatNumber(EARTHQUAKES[state.selected].aftershockDays.filter((day) => day <= state.aftershockDay).length)} ${t('artçı', 'aftershocks')}`
        : pointOnly
          ? t(
              `Yıkıcı dalga ${formatNumber(Math.round(time * S_WAVE_SPEED))} km'de`,
              `Destructive wave at ${formatNumber(Math.round(time * S_WAVE_SPEED))} km`,
            )
          : time < state.quake.ruptureEnd
            ? brokenText(state.quake.brokenKm(time))
            : brokenText(state.quake.length);
    if (
      !pointOnly &&
      state.quake.time >= state.quake.end &&
      !(state.aftershockDay > 0 && EARTHQUAKES[state.selected].aftershocks && state.mode === 'earthquake')
    )
      subtitle = brokenText(state.quake.length);
    drawArea(
      (second) => (pointOnly ? second / state.quake.end : state.quake.brokenKm(second) / state.quake.length),
      0,
      state.quake.end,
      time,
      'rgba(255,138,69,.62)',
    );
    startLabel = t('0 sn', '0 s');
    endLabel = Math.round(state.quake.end) + t(' sn', ' s');
  } else if (state.mode === 'depth') {
    const year = uniforms.uYear.value,
      largest = Math.max(...quarterCounts);
    // The end is rounded up and can be the first day of the next year.
    title = String(Math.floor(Math.min(year, catalogYears.at(-1))));
    subtitle = '';
    quarterCounts.forEach((count, i) => {
      const quarter = CATALOG_START + i / 4,
        x = 9 + ((quarter - CATALOG_START) / (CATALOG_END - CATALOG_START)) * (width - 18),
        barHeight = Math.max(1.5, Math.sqrt(count / largest) * (height - 12));
      context.fillStyle = quarter <= year ? '#ff8a45' : 'rgba(255,255,255,.28)';
      context.fillRect(x, height - 10 - barHeight, Math.max(1.4, (width - 18) / quarterCounts.length - 1), barHeight);
    });
  } else if (isTour()) {
    title = TERRAIN_STOPS[terrainStop].fault;
    subtitle = t(
      `${terrainStop + 1}. durak, toplam ${TERRAIN_STOPS.length}`,
      `Stop ${terrainStop + 1} of ${TERRAIN_STOPS.length}`,
    );
  } else if (state.mode === 'satellite') {
    subtitle = satelliteCredit();
  } else if (state.mode === 'place') {
    title = '';
    subtitle = '';
  }
  if (state.mode === 'displacement') {
    title = `${formatNumber(EXAGGERATION)}×`;
    subtitle = t('Hareket bu kadar büyütüldü', 'The movement is enlarged this much');
  }
  if ($('counter').textContent !== title) $('counter').textContent = title;
  if ($('counter-detail').textContent !== subtitle) $('counter-detail').textContent = subtitle;
  const axisLabels = $('chart-axis').children;
  axisLabels[0].textContent = startLabel;
  axisLabels[1].textContent = endLabel;
  canvas.classList.toggle('scrubbable', state.mode === 'earthquake' || state.mode === 'overview');
  if (state.station && state.quake && !$('seismogram').hidden) {
    const canvas = $('seismogram-chart'),
      width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width) return;
    if (canvas.width !== Math.round(width * pixelRatio)) {
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
    }
    const context = canvas.getContext('2d');
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, width, height);
    const middle = height / 2,
      time = Math.min(state.quake.time, state.quake.end);
    context.fillStyle = 'rgba(255,255,255,.16)';
    context.fillRect(0, middle - 0.5, width, 1);
    const { record } = state.station,
      heard = record && heardSecond();
    context.fillStyle = context.strokeStyle = '#9fe3f5';
    if (record) {
      // Whoever listens sees the whole recording, with a line that follows the sound.
      const secondsPerStep = state.quake.end / width / 2;
      for (let x = 0; x < (heard === null ? (width * time) / state.quake.end : width); x += 0.5) {
        const second = (x / width) * state.quake.end,
          range = motionRange(record, second, second + secondsPerStep);
        if (!range) continue;
        const top = middle - range[1] * (middle - 1);
        context.fillRect(x, top - 0.4, 0.6, (range[1] - range[0]) * (middle - 1) + 0.8);
      }
      if (heard !== null) {
        context.fillStyle = '#fff';
        context.fillRect((heard / state.quake.end) * width - 0.75, 0, 1.5, height);
      }
    } else {
      context.beginPath();
      for (let x = 0; x <= (width * Math.max(0, time)) / state.quake.end; x += 0.5) {
        const y = middle - stationMotion((x / width) * state.quake.end) * (middle - 2);
        x ? context.lineTo(x, y) : context.moveTo(x, y);
      }
      context.lineWidth = 1.1;
      context.stroke();
    }
    updateRecordTexts(record, heard);
    const text =
      state.station.name +
      ', ' +
      (record
        ? epicentreDistanceText(
            formatNumber(Math.round(distanceKm([record.lon, record.lat], EARTHQUAKES[state.selected].epicentre))),
          )
        : time < state.station.pArrival
          ? waveDistanceText(formatNumber(Math.round(state.station.distance)))
          : time < state.station.sArrival
            ? waveComingText(formatNumber(Math.ceil(state.station.sArrival - time)))
            : shakenText(formatNumber(Math.max(1, Math.round(state.station.sArrival)))));
    if ($('station-text').textContent !== text) $('station-text').textContent = text;
    updateIntensityScale();
  }
}

/* Drag the chart to move through time */
{
  const canvas = $('chart'),
    scrubTo = (event) => {
      const box = canvas.getBoundingClientRect(),
        fraction = clamp((event.clientX - box.left) / box.width);
      if (state.mode === 'overview') {
        const year = CHART_START + fraction * (CURRENT_YEAR - CHART_START);
        state.overviewTime = year >= CURRENT_YEAR - 0.1 ? OVERVIEW_END : overviewTimeAt(year);
      } else if (state.quake) {
        state.quake.time = fraction * state.quake.end;
        if (state.quake.time < state.quake.ruptureEnd + 40) {
          state.lossProgress = 0;
          state.aftershockDay = 0;
          const quake = EARTHQUAKES[state.selected];
          if (state.mode === 'earthquake') {
            if (quake.lights) quake.lights.material.uniforms.uL.value = 0;
            if (quake.aftershocks) quake.aftershocks.material.uniforms.uDay.value = 0;
            updateLosses();
          }
        }
      }
      updateTimeline();
    };
  canvas.onpointerdown = (event) => {
    if (!canvas.classList.contains('scrubbable')) return;
    state.scrubbing = true;
    canvas.setPointerCapture(event.pointerId);
    scrubTo(event);
  };
  canvas.onpointermove = (event) => {
    if (state.scrubbing) scrubTo(event);
  };
  canvas.onpointerup = canvas.onpointercancel = () => {
    if (state.scrubbing && state.mode === 'overview' && state.overviewTime < OVERVIEW_END) {
      state.playing = true;
      setPlayButton('stop');
    }
    state.scrubbing = false;
  };
}
