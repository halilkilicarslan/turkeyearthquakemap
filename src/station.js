// Virtual seismometer: arrival times and an illustrative motion curve.
import { $, clamp } from './utils.js';
import { S_WAVE_SPEED, distanceKm, latToZ, lonToX } from './geo.js';
import { state } from './state.js';
import { CITIES } from './content/cities.js';
import { groundY } from './scene/height.js';
import { stationMarker } from './scene/station-marker.js';
import { stationLabel } from './ui/labels.js';

export function placeStation(b, e, ad) {
  if (!ad) {
    let m = 1e9,
      q;
    for (const [a, x, y] of CITIES) {
      const d = distanceKm([x, y], [b, e]);
      if (d < m) {
        m = d;
        q = a;
      }
    }
    ad = m < 6 ? q : `${q} yakını`;
  }
  const x = lonToX(b),
    z = latToZ(e);
  let ts = 1e9,
    tp = 1e9,
    dm_ = 1e9;
  for (const q of state.quake.k) {
    const d = Math.hypot(x - q[0], z - q[1]) * 100;
    ts = Math.min(ts, q[2] + d / S_WAVE_SPEED);
    tp = Math.min(tp, q[2] + d / 6);
    dm_ = Math.min(dm_, d);
  }
  state.station = {
    b,
    e,
    ad,
    ts,
    tp,
    d: dm_,
    g: clamp(1.25 / (1 + dm_ / 55), 0.07, 1),
    tur: state.station?.tur || Math.random() * 99,
  };
  stationMarker.position.set(x, groundY(b, e) + 0.03, z);
  stationMarker.visible = true;
  $('sism').hidden = false;
  stationLabel.s.textContent = ad;
  stationLabel.w = ad.length * 8.6;
}

export const stationMotion = (t) => {
  const { ts, tp, g, tur: q } = state.station,
    gu = (a, b, c) => Math.sin(t * a + q) * 0.5 + Math.sin(t * b + q * 2.1) * 0.32 + Math.sin(t * c + q * 0.7) * 0.28;
  let v = 0;
  if (t > tp) v += gu(5.1, 7.7, 3.9) * Math.min(1, (t - tp) / 1.5) * Math.exp(-(t - tp) / 22) * 0.26;
  if (t > ts)
    v += gu(1.9, 3.1, 2.4) * Math.min(1, (t - ts) / 2.5) * Math.exp(-Math.max(0, t - ts - state.quake.son * 0.35) / 17);
  return v * g;
};
