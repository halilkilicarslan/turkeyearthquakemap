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

catalogYears.forEach((t, i) => {
  if (catalogMagnitudes[i] >= 4) quarterCounts[Math.min(146, Math.floor((t - 1990) * 4))]++;
});

export function updateTimeline() {
  if (state.mode === 'film') return;
  $('zaman').hidden = state.mode === 'place';
  const c = $('cizim'),
    d = Math.min(devicePixelRatio || 1, 2),
    w = c.clientWidth,
    h = c.clientHeight;
  if (w && c.width !== Math.round(w * d)) {
    c.width = Math.round(w * d);
    c.height = Math.round(h * d);
  }
  const g = c.getContext('2d');
  g.setTransform(d, 0, 0, d, 0, 0);
  g.clearRect(0, 0, w, h);
  let a = '',
    b = '',
    e1 = '',
    e2 = '';
  const alan = (f, x1, x2, im, rk) => {
    const pt = new Path2D();
    pt.moveTo(0, h - 1);
    for (let x = 0; x <= w; x += 2) pt.lineTo(x, h - 1 - f(x1 + (x / w) * (x2 - x1)) * (h - 7));
    pt.lineTo(w, h - 1);
    pt.closePath();
    g.fillStyle = 'rgba(255,255,255,.17)';
    g.fill(pt);
    const X_ = clamp((im - x1) / (x2 - x1)) * w;
    g.save();
    g.beginPath();
    g.rect(0, 0, X_, h);
    g.clip();
    g.fillStyle = rk;
    g.fill(pt);
    g.restore();
    g.beginPath();
    for (let x = 0; x <= w; x += 2) {
      const y = h - 1 - f(x1 + (x / w) * (x2 - x1)) * (h - 7);
      x ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.strokeStyle = 'rgba(255,255,255,.65)';
    g.lineWidth = 1.2;
    g.stroke();
    if (X_ > 0 && X_ < w) {
      g.fillStyle = '#fff';
      g.fillRect(X_ - 0.75, 0, 1.5, h);
    }
  };
  if (state.mode === 'overview') {
    const i = Math.floor(state.overviewTime / OVERVIEW_STEP),
      bit = state.overviewTime >= OVERVIEW_END,
      y = bit
        ? 2026
        : state.overviewTime < 0
          ? 1939
          : i >= EARTHQUAKES.length
            ? 2023
            : EARTHQUAKES[i].y +
              ((EARTHQUAKES[i + 1]?.y || 2023) - EARTHQUAKES[i].y) *
                clamp(state.overviewTime / OVERVIEW_STEP - i - 0.75, 0, 0.25) *
                4;
    const top = (t) =>
      EARTHQUAKES.reduce((s, q) => s + (q.k_ && q.y + (q.k === '1999b' ? 0.3 : 0) <= t ? q.k_.o : 0), 0);
    a = bit ? '1939–2023' : String(Math.floor(y));
    b = bit
      ? `14 deprem, ${formatNumber(TOTAL_DEATHS)} can kaybı`
      : `${formatNumber(top(Math.floor(y) + 0.9))} can kaybı`;
    alan((t) => top(t) / TOTAL_DEATHS, 1935, 2026, y, 'rgba(255,138,69,.62)');
    e1 = '1935';
    e2 = '2026';
  } else if (state.quake) {
    const s = clamp(state.quake.t, 0, state.quake.top);
    a =
      state.lossProgress > 0 || state.aftershockDay > 0
        ? state.aftershockDay > 0 && EARTHQUAKES[state.selected].art && state.mode === 'earthquake'
          ? `${Math.min(30, Math.ceil(state.aftershockDay))}. gün`
          : `${Math.round(state.quake.top)}. saniye`
        : `${Math.round(s)}. saniye`;
    b =
      state.mode === 'earthquake' && state.aftershockDay > 0 && EARTHQUAKES[state.selected].art
        ? `${formatNumber(EARTHQUAKES[state.selected].arG.filter((q) => q <= state.aftershockDay).length)} artçı`
        : s < state.quake.son
          ? `${formatNumber(Math.round(state.quake.km(s)))} km kırıldı`
          : `${formatNumber(Math.round(state.quake.uz))} km kırıldı`;
    if (
      state.quake.t >= state.quake.top &&
      !(state.aftershockDay > 0 && EARTHQUAKES[state.selected].art && state.mode === 'earthquake')
    )
      b = `${formatNumber(Math.round(state.quake.uz))} km kırıldı`;
    alan((t) => state.quake.km(t) / state.quake.uz, 0, state.quake.top, s, 'rgba(255,138,69,.62)');
    e1 = '0 sn';
    e2 = Math.round(state.quake.top) + ' sn';
  } else if (state.mode === 'closeup') {
    const t = state.closeup.t,
      p = state.closeup.P,
      k = state.closeup.kayma(),
      sn = (x) => formatNumber(Math.max(0, x), 0);
    a = `${formatNumber(t, 1)}. saniye`;
    b =
      t < p.tP
        ? `Kırılma ${p.d} km ötede başladı`
        : t < p.tS
          ? `Yıkıcı dalgaya ${sn(Math.ceil(p.tS - t))} saniye`
          : t < p.tF
            ? 'Güçlü sarsıntı'
            : k < p.D - 0.02
              ? `Fay kırılıyor: ${formatNumber(k, 1)} m`
              : `Zemin ${formatNumber(p.D, 1)} m kaydı`;
    const X_ = (v) => (v / state.closeup.SURE) * w,
      o = h / 2,
      mx = state.closeup.mx || (state.closeup.mx = 1);
    g.fillStyle = 'rgba(255,255,255,.16)';
    g.fillRect(0, o - 0.5, w, 1);
    let m = 1e-6;
    for (let i = 0; i < state.closeup.iv.length; i += 9) m = Math.max(m, Math.abs(state.closeup.iv[i]));
    for (const [v, rk] of [
      [state.closeup.SURE, 'rgba(255,255,255,.26)'],
      [t, '#ffb27a'],
    ]) {
      g.beginPath();
      for (let x = 0; x <= X_(v); x += 0.5) {
        const i = Math.min(state.closeup.iv.length - 1, Math.floor((x / w) * state.closeup.iv.length));
        const y = o - (state.closeup.iv[i] / m) * (o - 3);
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.strokeStyle = rk;
      g.lineWidth = 1.1;
      g.stroke();
    }
    g.font = '600 12px "Plus Jakarta Sans",sans-serif';
    for (const [v, n] of [
      [p.tP, 'P'],
      [p.tS, 'S'],
      [p.tF, 'Fay'],
    ]) {
      g.fillStyle = '#9fe3f5';
      g.fillRect(X_(v) - 0.5, 0, 1, h);
      g.fillText(n, X_(v) + (n === 'S' ? -11 : 4), 10);
    }
    g.fillStyle = '#fff';
    g.fillRect(X_(t) - 0.75, 0, 1.5, h);
    e1 = '0 sn';
    e2 = state.closeup.SURE + ' sn';
  } else if (state.mode === 'depth') {
    const y = uniforms.uYil.value,
      mx = Math.max(...quarterCounts);
    a = String(Math.floor(y));
    b = '';
    quarterCounts.forEach((n, i) => {
      const t = 1990 + i / 4,
        x = 9 + ((t - 1990) / 36.7) * (w - 18),
        q = Math.max(1.5, Math.sqrt(n / mx) * (h - 12));
      g.fillStyle = t <= y ? '#ff8a45' : 'rgba(255,255,255,.28)';
      g.fillRect(x, h - 10 - q, Math.max(1.4, (w - 18) / 147 - 1), q);
    });
  } else if (state.mode === 'place') {
    a = '';
    b = '';
  }
  if ($('buyuk').textContent !== a) $('buyuk').textContent = a;
  if ($('alt1').textContent !== b) $('alt1').textContent = b;
  const s = $('eks').children;
  s[0].textContent = e1;
  s[1].textContent = e2;
  c.classList.toggle(
    'sar',
    state.mode === 'earthquake' || state.mode === 'trigger' || state.mode === 'closeup' || state.mode === 'overview',
  );
  if (state.station && state.quake && !$('sism').hidden) {
    const q = $('sis'),
      w = q.clientWidth,
      h = q.clientHeight;
    if (!w) return;
    if (q.width !== Math.round(w * d)) {
      q.width = Math.round(w * d);
      q.height = Math.round(h * d);
    }
    const g = q.getContext('2d');
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    const o = h / 2,
      t = Math.min(state.quake.t, state.quake.top);
    g.fillStyle = 'rgba(255,255,255,.16)';
    g.fillRect(0, o - 0.5, w, 1);
    g.beginPath();
    for (let x = 0; x <= (w * Math.max(0, t)) / state.quake.top; x += 0.5) {
      const y = o - stationMotion((x / w) * state.quake.top) * (o - 2);
      x ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.strokeStyle = '#9fe3f5';
    g.lineWidth = 1.1;
    g.stroke();
    const m =
      state.station.ad +
      (t < state.station.tp
        ? `, dalga ${formatNumber(Math.round(state.station.d))} km ötede`
        : t < state.station.ts
          ? `, güçlü dalgaya ${formatNumber(Math.ceil(state.station.ts - t))} saniye`
          : `, ${formatNumber(Math.max(1, Math.round(state.station.ts)))}. saniyede sarsıldı`);
    if ($('siset').textContent !== m) $('siset').textContent = m;
  }
}

/* Drag the chart to move through time */
{
  const c = $('cizim'),
    git_ = (e) => {
      const r = c.getBoundingClientRect(),
        f = clamp((e.clientX - r.left) / r.width);
      if (state.mode === 'closeup') state.closeup.t = f * state.closeup.SURE;
      else if (state.mode === 'overview') {
        const y = 1935 + f * 91;
        let i = EARTHQUAKES.findIndex((d, j) => y < (EARTHQUAKES[j + 1]?.y ?? 2025));
        state.overviewTime =
          y < 1939
            ? 0
            : y >= 2024
              ? OVERVIEW_END
              : clamp(
                  (i +
                    0.75 +
                    0.25 *
                      clamp((y - EARTHQUAKES[i].y) / Math.max(1, (EARTHQUAKES[i + 1]?.y ?? 2025) - EARTHQUAKES[i].y))) *
                    OVERVIEW_STEP,
                  0,
                  OVERVIEW_END - 0.01,
                );
      } else if (state.quake) {
        state.quake.t = f * state.quake.top;
        if (state.quake.t < state.quake.son + 40) {
          state.lossProgress = 0;
          state.aftershockDay = 0;
          const d = EARTHQUAKES[state.selected];
          if (state.mode === 'earthquake') {
            if (d.isik) d.isik.material.uniforms.uL.value = 0;
            if (d.art) d.art.material.uniforms.uGun.value = 0;
            updateLosses();
          }
        }
      }
      updateTimeline();
    };
  c.onpointerdown = (e) => {
    if (!c.classList.contains('sar')) return;
    state.scrubbing = true;
    c.setPointerCapture(e.pointerId);
    git_(e);
  };
  c.onpointermove = (e) => {
    if (state.scrubbing) git_(e);
  };
  c.onpointerup = c.onpointercancel = () => {
    if (state.scrubbing && state.mode === 'overview' && state.overviewTime < OVERVIEW_END) {
      state.playing = true;
      setPlayButton('Durdur');
    }
    state.scrubbing = false;
  };
}
