// Mouse and touch on the map.
import { $, clamp, formatNumber } from '../utils.js';
import { BOUNDS, distanceKm, findPlace, xToLon, zToLat } from '../geo.js';
import { state } from '../state.js';
import { districts, faults, provinces } from '../data.js';
import { groundY } from '../scene/height.js';
import { camera, uniforms } from '../scene/scene.js';
import { faultPoints, faultUniforms } from '../scene/faults.js';
import {
  catalogFixedDepth,
  catalogMagnitudes,
  catalogPositions,
  catalogRows,
  catalogSize,
  catalogYears,
} from '../scene/catalog.js';
import { placeStation } from '../station.js';
import { triggerAt } from '../modes/trigger.js';
import { showPlace } from '../modes/place.js';
import { scratch } from './labels.js';
import { updateTimeline } from './timeline.js';
import { pauseFilm } from '../film/film.js';

$('sahne').addEventListener(
  'wheel',
  () => {
    state.flight = null;
    state.touched = true;
  },
  { passive: true },
);

let pressedAt = null;

$('sahne').addEventListener('pointerdown', (e) => {
  pressedAt = [e.clientX, e.clientY];
  $('ipucu').hidden = true;
  $('sonuc').innerHTML = '';
});

$('sahne').addEventListener('pointermove', (e) => {
  if (pressedAt && e.buttons && Math.hypot(e.clientX - pressedAt[0], e.clientY - pressedAt[1]) > 6) {
    state.flight = null;
    state.touched = true;
  }
});

$('sahne').addEventListener('pointerup', (e) => {
  if (state.mode === 'film') {
    if (
      !state.filmJustPaused &&
      pressedAt &&
      !e.button &&
      Math.hypot(e.clientX - pressedAt[0], e.clientY - pressedAt[1]) < 6
    )
      pauseFilm(false);
    state.filmJustPaused = false;
    return;
  }
  if (
    !pressedAt ||
    e.button ||
    state.mode === 'closeup' ||
    Math.hypot(e.clientX - pressedAt[0], e.clientY - pressedAt[1]) > 6
  )
    return;
  const r = $('sahne').getBoundingClientRect(),
    x = e.clientX - r.left,
    y = e.clientY - r.top;
  if (state.depthView > 0.4) {
    let q = -1,
      m = 18;
    for (let i = 0; i < catalogSize; i++) {
      if (catalogYears[i] > uniforms.uYil.value || (catalogFixedDepth[i] && $('olculu').checked)) continue;
      scratch.fromArray(catalogPositions, i * 3).project(camera);
      const d =
        Math.hypot(((scratch.x + 1) / 2) * state.width - x, ((1 - scratch.y) / 2) * state.height - y) -
        (catalogMagnitudes[i] - 3) * 3;
      if (d < m) {
        m = d;
        q = i;
      }
    }
    if (q >= 0) {
      const s = catalogRows[q],
        p = $('ipucu');
      p.textContent = `M ${formatNumber(+s[3], 1)}, ${formatNumber(+s[2], 1)} km derinde${catalogFixedDepth[q] ? ' (varsayılan)' : ''}, ${s[4].split('-').reverse().join('.')}`;
      p.hidden = false;
      p.style.transform = `translate(${clamp(x + 12, 8, state.width - p.offsetWidth - 8)}px,${Math.max(8, y - 48)}px)`;
    }
    return;
  }
  scratch
    .set((x / state.width) * 2 - 1, 1 - (y / state.height) * 2, 0.5)
    .unproject(camera)
    .sub(camera.position);
  let t = (0.05 - camera.position.y) / scratch.y;
  if (t < 0) return;
  const yon = scratch.clone();
  for (let i = 0; i < 4; i++) {
    const q = yon.clone().multiplyScalar(t).add(camera.position);
    t = (Math.max(0, groundY(xToLon(q.x), zToLat(q.z))) - camera.position.y) / yon.y;
  }
  const q = yon.multiplyScalar(t).add(camera.position),
    b = xToLon(q.x),
    n = zToLat(q.z);
  if (state.mode === 'trigger') {
    if (b > BOUNDS.w + 0.3 && b < BOUNDS.e - 0.3 && n > BOUNDS.s + 0.2 && n < BOUNDS.n - 0.2) triggerAt(b, n);
    return;
  }
  if (state.mode === 'earthquake') {
    if (state.quake && b > BOUNDS.w + 0.3 && b < BOUNDS.e - 0.3 && n > BOUNDS.s + 0.2 && n < BOUNDS.n - 0.2) {
      placeStation(b, n);
      updateTimeline();
    }
    return;
  }
  const il = findPlace(provinces, b, n);
  if (!il) return;
  if (state.mode === 'place' && (state.place.i || state.place.a) === il.a) {
    const c = findPlace(
      districts.filter((o) => o.i === il.a),
      b,
      n,
    );
    if (c && c !== state.place) {
      showPlace(c);
      return;
    }
  }
  showPlace(il);
});

let hoverQueued = 0;

$('sahne').addEventListener('pointermove', (e) => {
  if (
    e.pointerType === 'touch' ||
    e.buttons ||
    state.mode === 'film' ||
    state.mode === 'closeup' ||
    state.depthView > 0.3 ||
    hoverQueued
  )
    return;
  hoverQueued = 1;
  requestAnimationFrame(() => {
    hoverQueued = 0;
    const r = $('sahne').getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    scratch
      .set((x / state.width) * 2 - 1, 1 - (y / state.height) * 2, 0.5)
      .unproject(camera)
      .sub(camera.position);
    const t = (0.05 - camera.position.y) / scratch.y,
      p = $('ipucu');
    let id = -1;
    if (t > 0) {
      const q = scratch.multiplyScalar(t).add(camera.position),
        b = xToLon(q.x),
        n = zToLat(q.z);
      let m = uniforms.uW.value * 100 * 2.4;
      for (const f of faultPoints) {
        const d = distanceKm(f, [b, n]);
        if (d < m) {
          m = d;
          id = f[2];
        }
      }
    }
    faultUniforms.uF.value = id;
    if (id < 0) {
      p.hidden = true;
      return;
    }
    const f = faults[id];
    p.textContent = `${f.t ? f.t[0].toLocaleUpperCase('tr') + f.t.slice(1) + (f.t.includes('yanal') ? ' atımlı' : '') + ' fay' : 'Fay'}, ${formatNumber(Math.round(f.uz))} km${f.v ? `, yılda ${formatNumber(f.v, 1)} mm` : ''}`;
    p.hidden = false;
    p.style.transform = `translate(${clamp(x + 16, 8, state.width - p.offsetWidth - 8)}px,${Math.max(8, y - 44)}px)`;
  });
});

$('sahne').addEventListener('pointerleave', () => {
  faultUniforms.uF.value = -1;
  if (state.depthView < 0.3) $('ipucu').hidden = true;
});
