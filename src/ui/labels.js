// Map labels and their collision handling.
import * as THREE from 'three';
import { $, clamp, formatNumber, reducedMotion, smoothstep } from '../utils.js';
import { DEPTH_SCALE, distanceKm, latToZ, lonToX, xToLon, zToLat } from '../geo.js';
import { state } from '../state.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { CITIES } from '../content/cities.js';
import { districts } from '../data.js';
import { PATCHES, groundY, patchAt } from '../scene/height.js';
import { camera, controls, uniforms } from '../scene/scene.js';
import { patchListeners } from '../scene/patches.js';
import { DEPTH_MARKS } from '../scene/depth-frame.js';
import { stationMarker } from '../scene/station-marker.js';
import { OVERVIEW_END } from '../modes/overview.js';
import { filmTime } from '../film/film.js';

const labelLayer = $('etiket');

const createLabel = (a, c, v) => {
  const s = document.createElement('span');
  if (c) s.className = c;
  s.textContent = a;
  labelLayer.append(s);
  return { s, v, a };
};

const cityLabels = CITIES.map(([a, b, e]) => {
  const l = createLabel(a, '', new THREE.Vector3(lonToX(b), groundY(b, e) + 0.02, latToZ(e))),
    k = document.createElement('b');
  l.s.append(k);
  l.k = k;
  return l;
});

const seaLabels = [
  ['Karadeniz', 34.4, 42.32],
  ['Akdeniz', 31.4, 35.95],
  ['Ege Denizi', 25.75, 38.5],
].map(([a, b, e]) => createLabel(a, 'd', new THREE.Vector3(lonToX(b), 0, latToZ(e))));

const depthLabels = DEPTH_MARKS.map((k) =>
  createLabel(k + ' km', 'd', new THREE.Vector3(lonToX(26), -k * DEPTH_SCALE, latToZ(35.8))),
);

const lossLabels = Array.from({ length: 8 }, () => createLabel('', 'k', new THREE.Vector3()));

const gapLabels = [
  ["Marmara, 1766'dan beri sessiz", 28.2, 40.9],
  ["Yedisu, 1784'ten beri sessiz", 40.3, 39.55],
].map(([a, b, e]) => createLabel(a, 'f', new THREE.Vector3(lonToX(b), 0.05, latToZ(e))));

const faultLabels = [
  ['Kuzey Anadolu Fayı', 34.6, 41.12],
  ['Doğu Anadolu Fayı', 39.2, 38.62],
  ['Kuzey Anadolu Fayı', 38.6, 40.08],
].map(([a, b, e]) => createLabel(a, 'n', new THREE.Vector3(lonToX(b), groundY(b, e) + 0.03, latToZ(e))));

export const stationLabel = createLabel('', 'f', stationMarker.position);

stationLabel.w = 0;

const districtLabels = Array.from({ length: 40 }, () => createLabel('', '', new THREE.Vector3()));

let labelledPlace = null;

let labelledArea = null;

patchListeners.push((l) => {
  for (const e of [...cityLabels, ...faultLabels, ...districtLabels])
    if (e.v) {
      const b = xToLon(e.v.x),
        n = zToLat(e.v.z);
      if (l.includes(patchAt(b, n))) e.v.y = groundY(b, n) + 0.004;
    }
  labelledArea = null;
});

export const allLabels = [
  ...cityLabels,
  ...seaLabels,
  ...depthLabels,
  ...lossLabels,
  ...gapLabels,
  ...faultLabels,
  ...districtLabels,
];

export const scratch = new THREE.Vector3();

export function updateLabels() {
  const dolu = [...state.blockedAreas];
  const kt = $('kart');
  if (!kt.hidden) {
    const r = kt.getBoundingClientRect();
    dolu.push([r.left, r.top, r.right, r.bottom]);
  }
  const koy = (l, g, w, orta = 1, dy = 0) => {
    if (g) {
      scratch.copy(l.v).project(camera);
      const cx = ((scratch.x + 1) / 2) * state.width,
        y = ((1 - scratch.y) / 2) * state.height + dy,
        x = orta ? cx - w / 2 : cx + 7;
      g = scratch.z < 1 && x > 4 && x + w < state.width - 4 && y > 10 && y < state.height - 12;
      if (g)
        for (const q of dolu)
          if (x < q[2] && x + w > q[0] && y - 9 < q[3] && y + 9 > q[1]) {
            g = false;
            break;
          }
      if (g) {
        dolu.push([x - 3, y - 10, x + w + 3, y + 10]);
        l.s.style.transform = `translate(${x.toFixed(1)}px,${(y - 10).toFixed(1)}px)`;
      }
    }
    const q = g ? '' : 'none';
    if (l.s.style.display !== q) l.s.style.display = q;
  };
  const ku =
    (state.mode === 'earthquake' || state.mode === 'film') && state.lossProgress > 0.15
      ? EARTHQUAKES[state.selected].kume
      : [];
  lossLabels.forEach((l, i) => {
    const k = ku[i];
    if (k) {
      const t = k.ad + ' ' + formatNumber(Math.round(k.n * smoothstep(clamp(state.lossProgress))));
      if (l.s.textContent !== t) l.s.textContent = t;
      l.v.copy(k.v);
      l.v.y = k.y + k.h * 0.96 * uniforms.uBy.value;
    }
    koy(l, !!k, k ? k.ad.length * 8.4 + 56 : 0, 1, -12);
  });
  koy(stationLabel, !!state.station && !CITIES.some((q) => q[0] === state.station.ad), stationLabel.w, 1, -24);
  gapLabels.forEach((l) =>
    koy(
      l,
      ((state.mode === 'overview' && state.overviewTime >= OVERVIEW_END) ||
        (state.mode === 'film' && filmTime > 141 && l === gapLabels[0])) &&
        state.depthView < 0.3,
      l.a.length * 7.6,
    ),
  );
  faultLabels.forEach((l, i) =>
    koy(
      l,
      state.depthView < 0.3 &&
        ((state.mode === 'overview' && state.overviewTime >= OVERVIEW_END && i < 2) ||
          (state.mode === 'film' && filmTime > 5 && filmTime < 20 && i < 2) ||
          (state.mode === 'earthquake' &&
            !(state.lossProgress > 0.15) &&
            (i === 1 ? /^(2020a|2023)/.test(EARTHQUAKES[state.selected].k) : EARTHQUAKES[state.selected].y < 2000))),
      l.a.length * 7.4,
      1,
      i === 2 ? -22 : -20,
    ),
  );
  depthLabels.forEach((l) => koy(l, state.depthView > 0.6, 50, 0));
  if (labelledPlace !== state.place) {
    labelledPlace = state.place;
    const L_ = state.place ? districts.filter((c) => c.i === (state.place.i || state.place.a)) : [];
    districtLabels.forEach((l, i) => {
      const c = L_[i];
      l.on = !!c;
      if (c) {
        l.s.textContent = c.a;
        l.w = c.a.length * 7.4;
        l.v.set(lonToX(c.c[0]), groundY(...c.c) + 0.015, latToZ(c.c[1]));
      }
    });
  }
  if (state.mode !== 'place' || !state.place) {
    const yk =
        camera.position.distanceTo(controls.target) < 1.5 &&
        state.depthView < 0.3 &&
        districts.length &&
        PATCHES.some((q) => q.H),
      a = yk ? Math.round(controls.target.x * 6) + ',' + Math.round(controls.target.z * 6) : null;
    if (a !== labelledArea) {
      labelledArea = a;
      labelledPlace = null;
      const L_ = yk
        ? districts
            .map((c) => [distanceKm(c.c, [xToLon(controls.target.x), zToLat(controls.target.z)]), c])
            .filter((c) => c[0] < 75 && !CITIES.some((q) => q[0] === c[1].a || q[0] + ' Merkez' === c[1].a))
            .sort((a, b) => a[0] - b[0])
            .slice(0, state.width < 700 ? 7 : camera.position.distanceTo(controls.target) < 0.7 ? 20 : 14)
        : [];
      districtLabels.forEach((l, i) => {
        const c = L_[i]?.[1];
        l.on = !!c;
        if (c) {
          const a = c.a.replace(/ Merkez$/, '').replace('Elâzığ', 'Elazığ');
          l.s.textContent = a;
          l.w = a.length * 7.4;
          l.v.set(lonToX(c.c[0]), groundY(...c.c) + 0.004, latToZ(c.c[1]));
        }
      });
    }
  } else labelledArea = null;
  districtLabels.forEach((l) => koy(l, ((state.mode === 'place' && state.place) || labelledArea) && l.on, l.w || 0));
  const uz = camera.position.distanceTo(controls.target),
    kac = state.width < 700 ? (uz > 14 ? 6 : 10) : uz > 11 ? 10 : uz > 6.5 ? 16 : 26;
  cityLabels.forEach((l, i) => {
    const v =
        state.quake &&
        !(state.mode === 'film' && state.lossProgress > 0) &&
        state.quake.t >= state.quake.var[i] &&
        state.quake.t < state.quake.top &&
        state.quake.var[i] < state.quake.son + 34
          ? state.quake.var[i]
          : 0,
      m = v ? Math.max(1, Math.round(v)) + ' sn' : '';
    if (l.k.textContent !== m) {
      l.k.textContent = m;
      if (m && !reducedMotion) {
        l.s.classList.add('vur');
        setTimeout(() => l.s.classList.remove('vur'), 1000);
      }
    }
    koy(
      l,
      (state.mode !== 'place' || !state.place) && i < kac && !ku.some((k) => k.ad === l.a),
      l.a.length * 7.5 + (m ? 42 : 0),
    );
  });
  seaLabels.forEach((l) => koy(l, uz > 9 && state.depthView < 0.4, l.a.length * 7));
}
