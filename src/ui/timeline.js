// Counter and chart at the bottom.
import { $, clamp, formatNumber } from '../utils.js';
import { state } from '../state.js';
import { EARTHQUAKES, TOTAL_DEATHS } from '../content/earthquakes.js';
import { uniforms } from '../scene/scene.js';
import { catalogMagnitudes, catalogYears } from '../scene/catalog.js';
import { OVERVIEW_END, OVERVIEW_STEP } from '../modes/overview.js';
import { setPlayButton } from './panel.js';
import { stationMotion } from '../station.js';
import { updateLosses } from '../modes/earthquake.js';

const quarterCounts = new Array(147).fill(0);

catalogYears.forEach((year, i) => {
  if (catalogMagnitudes[i] >= 4) quarterCounts[Math.min(146, Math.floor((year - 1990) * 4))]++;
});

export function updateTimeline() {
  if (state.mode === 'film') return;
  $('zaman').hidden = state.mode === 'place';
  const canvas = $('cizim'),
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
    const index = Math.floor(state.overviewTime / OVERVIEW_STEP),
      finished = state.overviewTime >= OVERVIEW_END,
      year = finished
        ? 2026
        : state.overviewTime < 0
          ? 1939
          : index >= EARTHQUAKES.length
            ? 2023
            : EARTHQUAKES[index].year +
              ((EARTHQUAKES[index + 1]?.year || 2023) - EARTHQUAKES[index].year) *
                clamp(state.overviewTime / OVERVIEW_STEP - index - 0.75, 0, 0.25) *
                4;
    const deathsUntil = (until) =>
      EARTHQUAKES.reduce(
        (sum, quake) =>
          sum + (quake.losses && quake.year + (quake.id === '1999b' ? 0.3 : 0) <= until ? quake.losses.deaths : 0),
        0,
      );
    title = finished ? '1939–2023' : String(Math.floor(year));
    subtitle = finished
      ? `14 deprem, ${formatNumber(TOTAL_DEATHS)} can kaybı`
      : `${formatNumber(deathsUntil(Math.floor(year) + 0.9))} can kaybı`;
    drawArea((year) => deathsUntil(year) / TOTAL_DEATHS, 1935, 2026, year, 'rgba(255,138,69,.62)');
    startLabel = '1935';
    endLabel = '2026';
  } else if (state.quake) {
    const time = clamp(state.quake.time, 0, state.quake.end);
    title =
      state.lossProgress > 0 || state.aftershockDay > 0
        ? state.aftershockDay > 0 && EARTHQUAKES[state.selected].aftershocks && state.mode === 'earthquake'
          ? `${Math.min(30, Math.ceil(state.aftershockDay))}. gün`
          : `${Math.round(state.quake.end)}. saniye`
        : `${Math.round(time)}. saniye`;
    subtitle =
      state.mode === 'earthquake' && state.aftershockDay > 0 && EARTHQUAKES[state.selected].aftershocks
        ? `${formatNumber(EARTHQUAKES[state.selected].aftershockDays.filter((day) => day <= state.aftershockDay).length)} artçı`
        : time < state.quake.ruptureEnd
          ? `${formatNumber(Math.round(state.quake.brokenKm(time)))} km kırıldı`
          : `${formatNumber(Math.round(state.quake.length))} km kırıldı`;
    if (
      state.quake.time >= state.quake.end &&
      !(state.aftershockDay > 0 && EARTHQUAKES[state.selected].aftershocks && state.mode === 'earthquake')
    )
      subtitle = `${formatNumber(Math.round(state.quake.length))} km kırıldı`;
    drawArea(
      (second) => state.quake.brokenKm(second) / state.quake.length,
      0,
      state.quake.end,
      time,
      'rgba(255,138,69,.62)',
    );
    startLabel = '0 sn';
    endLabel = Math.round(state.quake.end) + ' sn';
  } else if (state.mode === 'closeup') {
    const time = state.closeup.time,
      params = state.closeup.params,
      slip = state.closeup.slip(),
      seconds = (value) => formatNumber(Math.max(0, value), 0);
    title = `${formatNumber(time, 1)}. saniye`;
    subtitle =
      time < params.pArrival
        ? `Kırılma ${params.distance} km ötede başladı`
        : time < params.sArrival
          ? `Yıkıcı dalgaya ${seconds(Math.ceil(params.sArrival - time))} saniye`
          : time < params.ruptureArrival
            ? 'Güçlü sarsıntı'
            : slip < params.slip - 0.02
              ? `Fay kırılıyor: ${formatNumber(slip, 1)} m`
              : `Zemin ${formatNumber(params.slip, 1)} m kaydı`;
    const toX = (second) => (second / state.closeup.duration) * width,
      middle = height / 2;
    context.fillStyle = 'rgba(255,255,255,.16)';
    context.fillRect(0, middle - 0.5, width, 1);
    let m = 1e-6;
    for (let i = 0; i < state.closeup.motion.length; i += 9) m = Math.max(m, Math.abs(state.closeup.motion[i]));
    for (const [until, color] of [
      [state.closeup.duration, 'rgba(255,255,255,.26)'],
      [time, '#ffb27a'],
    ]) {
      context.beginPath();
      for (let x = 0; x <= toX(until); x += 0.5) {
        const index = Math.min(state.closeup.motion.length - 1, Math.floor((x / width) * state.closeup.motion.length));
        const y = middle - (state.closeup.motion[index] / m) * (middle - 3);
        x ? context.lineTo(x, y) : context.moveTo(x, y);
      }
      context.strokeStyle = color;
      context.lineWidth = 1.1;
      context.stroke();
    }
    context.font = '600 12px "Plus Jakarta Sans",sans-serif';
    for (const [second, label] of [
      [params.pArrival, 'P'],
      [params.sArrival, 'S'],
      [params.ruptureArrival, 'Fay'],
    ]) {
      context.fillStyle = '#9fe3f5';
      context.fillRect(toX(second) - 0.5, 0, 1, height);
      context.fillText(label, toX(second) + (label === 'S' ? -11 : 4), 10);
    }
    context.fillStyle = '#fff';
    context.fillRect(toX(time) - 0.75, 0, 1.5, height);
    startLabel = '0 sn';
    endLabel = state.closeup.duration + ' sn';
  } else if (state.mode === 'depth') {
    const year = uniforms.uYear.value,
      largest = Math.max(...quarterCounts);
    title = String(Math.floor(year));
    subtitle = '';
    quarterCounts.forEach((count, i) => {
      const quarter = 1990 + i / 4,
        x = 9 + ((quarter - 1990) / 36.7) * (width - 18),
        barHeight = Math.max(1.5, Math.sqrt(count / largest) * (height - 12));
      context.fillStyle = quarter <= year ? '#ff8a45' : 'rgba(255,255,255,.28)';
      context.fillRect(x, height - 10 - barHeight, Math.max(1.4, (width - 18) / 147 - 1), barHeight);
    });
  } else if (state.mode === 'place') {
    title = '';
    subtitle = '';
  }
  if ($('buyuk').textContent !== title) $('buyuk').textContent = title;
  if ($('alt1').textContent !== subtitle) $('alt1').textContent = subtitle;
  const axisLabels = $('eks').children;
  axisLabels[0].textContent = startLabel;
  axisLabels[1].textContent = endLabel;
  canvas.classList.toggle(
    'sar',
    state.mode === 'earthquake' || state.mode === 'trigger' || state.mode === 'closeup' || state.mode === 'overview',
  );
  if (state.station && state.quake && !$('sism').hidden) {
    const canvas = $('sis'),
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
    context.beginPath();
    for (let x = 0; x <= (width * Math.max(0, time)) / state.quake.end; x += 0.5) {
      const y = middle - stationMotion((x / width) * state.quake.end) * (middle - 2);
      x ? context.lineTo(x, y) : context.moveTo(x, y);
    }
    context.strokeStyle = '#9fe3f5';
    context.lineWidth = 1.1;
    context.stroke();
    const text =
      state.station.name +
      (time < state.station.pArrival
        ? `, dalga ${formatNumber(Math.round(state.station.distance))} km ötede`
        : time < state.station.sArrival
          ? `, güçlü dalgaya ${formatNumber(Math.ceil(state.station.sArrival - time))} saniye`
          : `, ${formatNumber(Math.max(1, Math.round(state.station.sArrival)))}. saniyede sarsıldı`);
    if ($('siset').textContent !== text) $('siset').textContent = text;
  }
}

/* Drag the chart to move through time */
{
  const canvas = $('cizim'),
    scrubTo = (event) => {
      const box = canvas.getBoundingClientRect(),
        fraction = clamp((event.clientX - box.left) / box.width);
      if (state.mode === 'closeup') state.closeup.time = fraction * state.closeup.duration;
      else if (state.mode === 'overview') {
        const year = 1935 + fraction * 91;
        let index = EARTHQUAKES.findIndex((quake, j) => year < (EARTHQUAKES[j + 1]?.year ?? 2025));
        state.overviewTime =
          year < 1939
            ? 0
            : year >= 2024
              ? OVERVIEW_END
              : clamp(
                  (index +
                    0.75 +
                    0.25 *
                      clamp(
                        (year - EARTHQUAKES[index].year) /
                          Math.max(1, (EARTHQUAKES[index + 1]?.year ?? 2025) - EARTHQUAKES[index].year),
                      )) *
                    OVERVIEW_STEP,
                  0,
                  OVERVIEW_END - 0.01,
                );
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
    if (!canvas.classList.contains('sar')) return;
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
      setPlayButton('Durdur');
    }
    state.scrubbing = false;
  };
}
